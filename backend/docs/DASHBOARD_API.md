# د روغتون د ډشبورډ Backend

نېټه: ۲۰۲۶-۱۱-۲۹

دا API د موجودو معلوماتو شمېرې ورکوي. د ۲۰۲۶-۱۲-۰۶ بنسټیز frontend Dashboard
جوړ شوی؛ د [frontend لارښود](../../frontend/README.md) یې استعمال تشریح کوي.
هر رول یوازې د خپل موجود لاسرسي شمېرې ویني؛ د ناروغ نومونه، تشخیص،
password او د ریکارډونو IDs په summary کې نه راځي.

## فایلونه او کار

`dashboardRoutes → protect → dashboardValidation → dashboardController → موجود models`

نوی collection نه جوړېږي. `middleware/dashboardValidation.js` نېټه ګوري،
او `controller/dashboardController.js` د role او ownership له مخې شمېرې اخلي.
خبرتیاوې د login حساب `User._id` سره تړلې دي؛ د doctor شمېرې همدا ID کاروي.

| Role | د summary معلومات |
| --- | --- |
| hospital_admin | ټول users، patients، doctor profiles/فعال profiles، د ټاکلې ورځې ملاقاتونه، ټول prescriptions او catalog drafts؛ خپل unread notifications |
| receptionist | patients، doctor profiles/فعال profiles او د ټاکلې ورځې ټول ملاقاتونه؛ خپل unread notifications |
| doctor | د ټاکلې ورځې خپل ملاقاتونه، خپلې ټولې نسخې/catalog drafts او خپل medical records: total/drafts/finalized؛ خپل unread notifications |
| patient | خپل unread notifications؛ clinicalData.available=false، ځکه verified patient link لا نشته |
| hospital_pharmacist / external_pharmacist | خپل unread notifications؛ pharmacyData.available=false، ځکه pharmacy membership لا نشته |

Admin ته د نورو حسابونو unread شمېرې نه ورکول کېږي. Receptionist ته
clinical-record یا prescription شمېرې نه ورکول کېږي. Doctor د بل doctor
شمېرې نه شي ټاکلای. غیرفعال یا بې-profile doctor هم یوازې خپل پخواني شمېرې
لولي؛ دا د نوې نسخې یا بل mutation اجازه نه زیاتوي.

## Postman

۱. `npm run dev` وچلوئ. خپل حساب ته signin وکړئ او token په
**Authorization → Bearer Token** کې واچوئ. GET ته Body مه لېږئ.

```http
GET http://localhost:5000/api/dashboard/summary
```

Default ورځ د **Asia/Kabul** نن ورځ ده؛ د کمپیوټر timezone ته نه ګوري.
د یوې بلې ورځې لپاره:

```http
GET http://localhost:5000/api/dashboard/summary?date=2026-11-29
```

بریالی ځواب `200` دی او `summary` لري. د doctor یوه لنډه بېلګه:

```json
{
  "summary": {
    "role": "doctor",
    "scope": "own_doctor_records",
    "generatedAt": "2026-11-29T05:00:00.000Z",
    "period": {
      "date": "2026-11-29",
      "timeZone": "Asia/Kabul",
      "startAt": "2026-11-28T19:30:00.000Z",
      "endAt": "2026-11-29T19:30:00.000Z"
    },
    "notifications": { "unread": 0 },
    "appointments": {
      "total": 1,
      "scheduled": 1,
      "checked_in": 0,
      "in_progress": 0,
      "completed": 0,
      "cancelled": 0,
      "no_show": 0
    },
    "prescriptions": { "total": 2, "catalogDrafts": 1 },
    "medicalRecords": { "total": 1, "drafts": 1, "finalized": 0 }
  }
}
```

شمېرې دلته خیالي مثال دی؛ ستاسې DB به خپل معلومات وښيي.
یوازې appointments د ټاکلې ورځې دي. نور counters د ټولو وختونو دي.
د ورځې پیل شامل او د بلې ورځې پیل خارج دی؛ د کابل نیمه شپه په UTC کې
د تېرې ورځې `19:30` ده. په تشه ورځ ملاقاتونه صفر وي؛ نور موجود totals نه صفر کېږي.

۲. د doctor او بل doctor په جلا tokenونو ازموینه وکړئ؛ د هر یوه خپل شمېر
باید ښکاره شي. Patient یا pharmacist token د روغتون شمېرې نه ښيي؛ د
ناجوړو اړیکو پر ځای `available:false` ښکاره کوي.

۳. د [خبرتیاوو لارښود](NOTIFICATION_API.md) له مخې ځان ته خبرتیا ولېږئ.
`notifications.unread` زیاتېږي؛ له mark-read وروسته کمېږي.

## Validation او حدود

- یوازې `date=YYYY-MM-DD` query منل کېږي؛ `doctorId`، `patientId` او نور fields `400` دي.
- ناممکنه نېټه لکه `2026-02-30`، تکراري date یا ناسم format `400` دی.
- ورک، expired یا logout شوی token `401` دی.
- DB ناکامي generic `500` ورکوي؛ نیمګړې summary یا غلط صفر نه ښيي.
- ځواب `Cache-Control: no-store` لري؛ په GET هېڅ record نه بدلېږي.
- څو counts یو atomic snapshot نه دي؛ د هممهاله بدلون پر مهال لږ توپیر ممکن دی.
- Medical-record finalized شمېر corrections هم د جلا records په توګه شمېري؛ دا د unique patients شمېر نه دی.
- د safety پایلو current/clear شمېر نه ښيي؛ د نسخې safety باید په خپل API کې وکتل شي.

د ۲۰۲۶-۱۲-۰۲ غځونه: patient چې active verified link ولري د خپلو appointments، finalizedNotes او
signedPrescriptions counts اخلي؛ scope یې own_patient_records دی. بې link حساب available:false اخلي.
Pharmacist د خپلو approved/active/type-matched pharmacies شمېر، batches او د transmission حالتونو counts
اخلي؛ scope own_pharmacy_records دی. Revoke/suspend راتلونکی request محدودوي. پخواني مثالونه بې link حالت ښيي.
دا counts څو queries دي؛ atomic snapshot، unique medication count یا current clinical safety نه دي.
Charts/trends لا نه دي جوړ شوي. بنسټیز frontend اوس د همدې summary شمېرې،
د ملاقاتونو د کابل ورځې filter او د link/membership د نشتوالي پیغامونه ښيي.
