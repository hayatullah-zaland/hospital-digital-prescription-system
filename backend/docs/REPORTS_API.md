# راپورونه او احصائیې

تازه کول: ۲۰۲۶-۱۲-۲۹

د راپورونو پاڼه شپږ ډوله راپورونه، د نېټو چټک انتخاب، د حالت فلټر، د تېرې
برابرې مودې پرتله، رنګه چارټونه، جدول، CSV او چاپ/PDF لري. عمومي راپورونه
د ناروغ نوم، تشخیص او شخصي ریکارډ نه خپروي؛ د موجودۍ او سپارلو راپورونه
یوازې د مجاز درملتون د کټلاګ نومونه او ټولیزې شمېرې ښيي.

## جوړښت او اجازه

`reportRoutes → protect/role → reportValidation → reportController → موجود models → AuditLog`

| API | مجاز رولونه | د مودې field |
| --- | --- | --- |
| GET /api/reports/appointments | hospital_admin، receptionist او doctor؛ doctor یوازې خپل | Appointment.startAt |
| GET /api/reports/prescriptions | hospital_admin او doctor؛ doctor یوازې خپل | Prescription.createdAt |
| GET /api/reports/safety-checks | hospital_admin او doctor؛ doctor یوازې خپل | SafetyCheck.checkedAt، یوازې mode:simulated |
| GET /api/reports/patients | hospital_admin او receptionist | Patient.createdAt؛ د جنسیت وېش |
| GET /api/reports/dispensing | hospital_admin او خپل مجاز pharmacist؛ pharmacyId اړین دی | DispenseRecord.createdAt |
| GET /api/reports/inventory | hospital_admin او خپل مجاز pharmacist؛ pharmacyId اړین دی | اوسنی stock snapshot؛ from/to نه مني |

Patient حساب راپورونو ته اجازه نه لري. دواړه pharmacist رولونه یوازې د
خپلو approved/active او د مناسب ډول درملتونونو موجودي او سپارل ویني.
Receptionist ته clinical راپور یا export نه ورکول کېږي. JSON، CSV او چاپ
هماغه role/ownership اجازه کاروي؛ doctor د ټولو مریضانو د ثبت راپور نه ویني.
د doctor خپل ریکارډونه د login `User._id` له مخې ټاکل کېږي.

## په Postman کې JSON راپور

۱. `npm run dev` وچلوئ، signin وکړئ او token په **Authorization → Bearer Token**
کې واچوئ. GET ته Body مه لېږئ.

```http
GET http://localhost:5000/api/reports/appointments?from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/reports/prescriptions?from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/reports/safety-checks?from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/reports/patients?from=2026-11-01&to=2026-11-30&status=female
GET http://localhost:5000/api/reports/dispensing?pharmacyId=PHARMACY_ID&from=2026-11-01&to=2026-11-30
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

Frontend د همدغې ټاکلې مودې بې‌ریکارډه ورځې په صفر ښيي؛ اصلي rows نه
بدلوي. `comparison` د تېرې برابرې مودې period، previousTotal، change او percent
لري. د تېر صفر او اوس مثبت شمېر لپاره percent:null وي، نه Infinity یا ۱۰۰٪.
د پرتله دواړو خواوو ته هماغه رول، pharmacy او status فلټر پلي کېږي. دا اوس
ثبت شوي حالتونه شمېري؛ د پخواني وخت د حالتونو ثابت snapshot نه دی.

اختیاري `status` د راپور له ډول سره سم دی: د ملاقات شپږ عادي حالتونه،
د نسخې draft/signed/legacy، د Safety clear/warning/unknown، او د ثبت راپور
male/female/other/unspecified. `all` مه لېږئ؛ د ټولو لپاره status حذف کړئ.
د سپارلو راپور status نه مني، ځکه جزوي عملیات د بشپړې نسخې حالت نه دی.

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

لومړنۍ ستنې `row_type,report_type,scope,mode,notice,date,status,count` دي. ورپسې
period_from، period_to، previous_total، count_change او percent_change راځي.
د پرتله درې شمېرې یوازې د summary قطار لري؛ null سلنه تشه ساتل کېږي. لومړی
`summary` row total ښيي؛ ورپسې `daily` rows راځي. خالي راپور هم summary row
لري، نو د simulated mode/notice معلومات نه ورکېږي. `X-Safety-Mode` او
`X-Safety-Notice` headers هم د safety exports لپاره شته.
CSV ته یوازې ثابت labels، تایید شوې نېټې او شمېرې ځي؛ user-entered طبي متن نه ځي.

## Audit، validation او حدود

بریالی JSON راپور `report_viewed` او CSV یا چاپ `report_exported` audit ثبتوي.
actor، type، from/to، scope، format او وخت د سرور له خوا ټاکل کېږي؛ request
body، token، تشخیص او بشپړ report په audit کې نه نقلېږي. Audit ناکام شي،
API generic `500` ورکوي او راپور نه لېږي. Event د راپور چمتو کېدل ثابتوي؛
د شبکې په بل سر کې د فایل لوستل یا download بشپړېدل نه ثابتوي.

- query له ټاکلي ډول سره سم from، to، اختیاري status او format=json/csv/print مني. dispensing ټاکلی pharmacyId هم غواړي. د doctorId/patientId له لارې scope بدلول او اضافي fields `400` دي.
- ناممکنه نېټه، سرچپه یا له ۹۰ ورځو لویه موده، تکراري parameters او ناسم format `400` دي.
- ورک/expired/revoked token `401`؛ غیرمجاز رول `403`؛ ناموجود report `404` دی. Inventory لاندې غځونه لري.
- DB یا audit failure generic `500` ورکوي؛ نیمګړې شمېرې نه ښيي.
- ځوابونه `Cache-Control: no-store` لري. راپور اصلي clinical records نه بدلوي؛ یوازې خپل audit زیاتوي.
- دا ټولیزې شمېرې دي؛ د مریضانو شخصي قطارونو export او مالي/حسابدارۍ راپورونه پکې نه دي جوړ شوي.

د [تنظیماتو او audit لارښود](ADMIN_SETTINGS_API.md) کې د report events کتنه او
د دواړو modules ۳۴ focused tests تشریح شوي دي.

## د موجودۍ راپور

`GET /api/reports/inventory?pharmacyId=PHARMACY_ID&format=json` یا format=csv/print.
یوازې admin یا د همدې approved/active درملتون خپل pharmacist؛ doctor/receptionist/patient اجازه نه لري.
دا د موجود stock snapshot دی، historical date-range balance نه دی؛ from/to نه مني.
د هر Medicine ID نوم، کوډ، batches، totalUnits، usableUnits، expiredUnits،
expiringUnits او lowStock راټولوي. نوم د اوسني کټلاګ دی، نه د پخوانۍ نسخې
ثابت نوم. تر ۵۰۰ medicines حد لري. د روغتون lowStockThreshold او
expiryWarningDays کاروي؛ lowStock د هماغې دوا د ټولو نه‌ختمو واحدونو مجموعه
ګوري. موجودي یوازې د دې درملتون ثبت شوې بستې رانغاړي، نه بې‌بستې ټول کټلاګ.

اختیاري stock=low/expiring/expired/out د کم سټاک، نږدې انقضا، تاریخ‌تېرو
واحدونو او صفر نه‌ختمو واحدونو فلټر دی. د ټولو لپاره stock حذف کړئ. JSON،
CSV او چاپ یو شان فلټر لري. نوم/کوډ په CSV کې quote او د Excel د فورمول
له اجرا خوندي کېږي. Audit ناکامي راپور نه ورکوي.
Catalog notice هر response کې simulated حالت ښيي. `/pharmacies/:id/inventory/summary` ساده counters هم لري.

## د سپارلو راپور

د ټاکلي درملتون او ټاکلې مودې total د سپارلو **عملیات** دي؛ جزوي او وروستی
سپارل جلا شمېرل کېږي. units ټول سپارل شوي واحدونه، uniquePrescriptions هغه
جلا نسخې دي چې په دې موده کې لږ تر لږه یو سپارل لري. د بشپړو نسخو شمېر
نه ادعا کوي. daily rows د count او units دواړه لري؛ topMedicines تر لسو
درملو پورې د سپارلو واحدونه ښيي. د کتلو او Export پر مهال فعال غړیتوب
بیا کتل کېږي. CSV د ورځې عملیات او واحدونه لري، د مریض ID نه لري.

## چاپ او د Frontend استعمال

۱. Reports کې د راپور کارت/ډول وټاکئ؛ Today، وروستۍ ۷، ۳۰ یا ۹۰ ورځې یا
لاسي موده وکاروئ. د اړتیا پر مهال status، gender یا درملتون وټاکئ.
۲. Generate report ووهئ. د فلټرونو تر بدلون وروسته بیا راپور جوړ کړئ؛
د پخوانیو فلټرونو Export تر بیا جوړېدو بندېږي.
۳. د جدول search/sort او ۲۵-قطاریزې پاڼې یوازې کتنه بدلوي. CSV او چاپ د
**سرور د ټاکلو فلټرونو ټول قطارونه** لري، نه یوازې ښکاره/لټول شوې پاڼه.
۴. Print / Save PDF نوی `format=print` JSON راپور غواړي، audit یې ثبتوي،
بیا د براوزر Print dialog خلاصوي. هلته Save as PDF وټاکئ. په سرور کې
PDF فایل نه جوړېږي. یوازې د روغتون لوګو/نوم، راپور، لنډیز، چارټونه او
ټول قطارونه چاپېږي؛ Navbar، Sidebar او د چټ خبرې نه چاپېږي.

د نوي راپور/چاپ چمتو کېدل د وروسته Download بشپړېدل یا چاپېدل نه تضمینوي.
ناوخته یا لغوه شوې غوښتنه د بل ډول راپور د چاپ لامل نه کېږي. د طب،
نسخو او Safety د simulated استعمال محدودیتونه په Export کې هم ساتل کېږي.

## د دې بدلون کتنه

د reports/admin او pharmacy workflow دوو اړوندو suites ټولې ۷۳ کتنې بریالۍ
دي. د CSV او د زړو بې‌جنسیت ریکارډونو د وروستي بدلون اړوندې کتنې بیا جلا
وچلېدې. د راپورونو ۳۷ بېلابېلې browser cases د لومړۍ اجرا او هدفمندو بیا
کتنو له لارې بریالۍ شوې. ۳۲۰ پکسله فون، QHD، پښتو/دري، تیاره بڼه، د
چاپ جلا سند، ټول قطارونه، سمې شمېرې او د ناوخته چاپ لغوه کېدل وکتل شول.
ازموینې جلا موقتي DB یا API mocks کاروي. Production build بریالی دی؛ د
موجود لوی JavaScript bundle خبرتیا پاتې ده. د ټولو modules بشپړ suite د
دې محدود report بدلون لپاره بیا نه دی چلول شوی.

## آنلاین تایید — ۲۰۲۶-۱۲-۲۹

د کوډ commit `d0b25f0` په `https://bost-lt3e.onrender.com` کې خپور شو؛ د
Render خپرونه `dep-dcpmd30ae00c7395mgp0` په live حالت کې ده. د عادي API
له لارې ۵۷ آنلاین کتنې بریالۍ شوې: health، نوې Reports فایل، د شپږو ډولونو
JSON/CSV/print، ټولیزې شمېرې، د تېرې مودې حدود، جنسیت/حالت/موجودۍ فلټرونه،
د ۹۰ ورځو حد، د ډاکټر خپل ریکارډونه او د فارمسست د خپل درملتون اجازه.
نامجاز راپور او بل درملتون ته لاسرسی هم رد شو. د دې کتنې درې login ناستې
بېرته logout شوې. طبي ریکارډونه نه دي بدل شوي؛ عادي report audit ثبتونه جوړ شول.
د براوزر ډیزاین او چاپ کتنې پورته په جلا محلي ازموینو کې ترسره شوې.
