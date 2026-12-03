# راپورونه او احصائیې

نېټه: ۲۰۲۶-۱۱-۳۰

دا Backend د ټاکلې مودې شمېرې په ورځ او حالت راټولوي. د ناروغ نوم، تشخیص،
دوا یا د ریکارډونو IDs نه ورکوي. Frontend charts وروسته جوړېږي.

## جوړښت او اجازه

`reportRoutes → protect/role → reportValidation → reportController → موجود models → AuditLog`

| API | مجاز رولونه | د مودې field |
| --- | --- | --- |
| GET /api/reports/appointments | hospital_admin، receptionist او doctor؛ doctor یوازې خپل | Appointment.startAt |
| GET /api/reports/prescriptions | hospital_admin او doctor؛ doctor یوازې خپل | Prescription.createdAt |
| GET /api/reports/safety-checks | hospital_admin او doctor؛ doctor یوازې خپل | SafetyCheck.checkedAt، یوازې mode:simulated |

Patient او دواړه pharmacist رولونه دا عمومي راپورونه نه ویني؛ د هغوی
تایید شوې اړیکې او خپل reports لا راتلونکی کار دی. Receptionist ته clinical
راپور یا export نه ورکول کېږي. GET او CSV هماغه role/ownership اجازه کاروي.
د doctor خپل ریکارډونه د login `User._id` له مخې ټاکل کېږي.

## په Postman کې JSON راپور

۱. `npm run dev` وچلوئ، signin وکړئ او token په **Authorization → Bearer Token**
کې واچوئ. GET ته Body مه لېږئ.

```http
GET http://localhost:5000/api/reports/appointments?from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/reports/prescriptions?from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/reports/safety-checks?from=2026-11-01&to=2026-11-30
```

د دواړو نېټو ورځې شاملې دي. Default `to` د کابل نن ورځ او default `from`
تر هماغې پای نېټې ۲۹ ورځې مخکې دی؛ ټولې ۳۰ ورځې. اعظمي موده **۹۰ ورځې** ده.
`from` او `to` باید `YYYY-MM-DD`، صحیح او په ترتیب وي. د کابل د ورځې پیل
شامل او د بلې ورځې نیمه شپه خارج ده. API UTC startAt/endAt هم ورکوي.

بریالی ځواب `200` او `report` لري:

```json
{
  "report": {
    "type": "prescriptions",
    "scope": "own_doctor_records",
    "period": {
      "from": "2026-11-01",
      "to": "2026-11-30",
      "timeZone": "Asia/Kabul",
      "startAt": "2026-10-31T19:30:00.000Z",
      "endAt": "2026-11-30T19:30:00.000Z",
      "days": 30
    },
    "generatedAt": "2026-11-30T05:00:00.000Z",
    "total": 2,
    "byStatus": { "draft": 1, "signed": 0, "legacy": 1, "other": 0 },
    "rows": [
      { "date": "2026-11-29", "status": "draft", "count": 1 },
      { "date": "2026-11-29", "status": "legacy", "count": 1 }
    ],
    "mode": "not_applicable",
    "notice": "Prescription counts include academic simulated approvals and legacy records; not clinical authorization."
  }
}
```

دا شمېرې خیالي مثال دی. `total` ټول records، `byStatus` د حالتونو مجموعه
او `rows` د موجودو ورځو/حالتونو شمېرې دي. بې‌record ورځو ته row نه جوړېږي؛
خالي راپور total صفر، status counts صفر او rows تش لېست لري.

- Appointment حالتونه scheduled، checked_in، in_progress، completed، cancelled او no_show دي.
- Prescription حالتونه draft او signed دي؛ اوسنی signed یوازې academic simulated approval دی. بې‌status پخوانۍ نسخه legacy او ناپېژندل شوی حالت other شمېرل کېږي. JSON/CSV notice د clinical authorization نشتوالی څرګندوي.
- د نسخې شمېر د content revision شمېر نه دی؛ یو prescription record یو ځل شمېرل کېږي.
- Safety report د ساتل شوو simulated check **هڅې** شمېري. د یوې نسخې څو checks جلا شمېرې دي.
- Safety clear/warning/unknown پخوانۍ پایلې دي؛ freshness نه بیا حسابوي او د اوسني خوندي والي، signing یا unique prescriptions شمېر نه دی.
- Safety JSON/CSV تل simulated notice لري: **unsuitable for actual patient care**. نامعلوم mode records نه شمېري.

## په Postman کې CSV

هماغه درخواست ته `format=csv` ورزیات کړئ:

```http
GET http://localhost:5000/api/reports/appointments?from=2026-11-01&to=2026-11-30&format=csv
```

ځواب `text/csv` او attachment filename لري. په Postman کې **Save response →
Save to a file** وکاروئ؛ یا د خپلې نسخې **Send and Download** انتخاب وکاروئ.
له سرور څخه filesystem ته نوی export folder نه جوړېږي.

ستنې `row_type,report_type,scope,mode,notice,date,status,count` دي. لومړی
`summary` row total ښيي؛ ورپسې `daily` rows راځي. خالي راپور هم summary row
لري، نو د simulated mode/notice معلومات نه ورکېږي. `X-Safety-Mode` او
`X-Safety-Notice` headers هم د safety exports لپاره شته.
CSV ته یوازې ثابت labels، تایید شوې نېټې او شمېرې ځي؛ user-entered طبي متن نه ځي.

## Audit، validation او حدود

بریالی JSON راپور `report_viewed` او CSV `report_exported` audit ثبتوي.
actor، type، from/to، scope، format او وخت د سرور له خوا ټاکل کېږي؛ request
body، token، تشخیص او بشپړ report په audit کې نه نقلېږي. Audit ناکام شي،
API generic `500` ورکوي او راپور نه لېږي. Event د راپور چمتو کېدل ثابتوي؛
د شبکې په بل سر کې د فایل لوستل یا download بشپړېدل نه ثابتوي.

- query یوازې from، to او format=json/csv مني؛ scope IDs، status او اضافي fields `400` دي.
- ناممکنه نېټه، سرچپه یا له ۹۰ ورځو لویه موده، تکراري parameters او ناسم format `400` دي.
- ورک/expired/revoked token `401`؛ غیرمجاز رول `403`؛ ناموجود report `404` دی. Inventory لاندې غځونه لري.
- DB یا audit failure generic `500` ورکوي؛ نیمګړې شمېرې نه ښيي.
- ځوابونه `Cache-Control: no-store` لري. راپور اصلي clinical records نه بدلوي؛ یوازې خپل audit زیاتوي.
- دا aggregate counts دي؛ د ناروغانو row export، مالي راپور او پرمختللي pharmacy metrics لا نه شته.

د [تنظیماتو او audit لارښود](ADMIN_SETTINGS_API.md) کې د report events کتنه او
د دواړو modules ۳۴ focused tests تشریح شوي دي.

## د اوسني inventory راپور — ۲۰۲۶-۱۲-۰۲

`GET /reports/inventory?pharmacyId=PHARMACY_ID&format=json` یا format=csv.
یوازې admin یا د همدې approved/active درملتون خپل pharmacist؛ doctor/receptionist/patient اجازه نه لري.
دا د موجود stock snapshot دی، historical date-range balance نه دی؛ from/to نه مني.
د هر Medicine ID batches، totalUnits، usableUnits او expiredUnits راټولوي. تر۵۰۰ medicines حد لري.
JSON/CSV هماغه scope لري؛ د client شخصي متن CSV ته نه ځي. Audit ناکامي راپور نه ورکوي.
Catalog notice هر response کې simulated حالت ښيي. `/pharmacies/:id/inventory/summary` ساده counters هم لري.
