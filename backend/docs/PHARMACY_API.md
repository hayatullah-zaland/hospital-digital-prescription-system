# د درملتونونو ثبت او اداري تایید

د ۲۰۲۶-۱۲-۱۳ frontend تازه حالت: Sidebar **Pharmacies** کې لټون، paging، ثبت،
جزئیات، contact سمون، تایید او suspension شته. Admin لیکي، Doctor/Pharmacists
یوازې د موجود API scope له مخې لولي. غړیتوب هم په جزئیاتو کې شته؛
[د frontend لارښود](../../frontend/README.md) یې د اوسني چلند او ازموینو مرجع ده.
لاندې د ۲۰۲۶-۱۲-۰۱ متن د هغه پړاو تاریخي راپور دی؛ Transmission/dispensing
backend وروسته جوړ شوی، frontend یې لا راتلونکې برخه ده.

نېټه: ۲۰۲۶-۱۲-۰۱

دا د transmission د جوړېدو بنسټ دی. `Pharmacy` د خیالي روغتون یا بهرني
درملتون code، نوم، contact، approvalStatus، isActive او version ساتي.
ټول records `mode: simulated` او notice لري؛ د پوهنتون خیالي ډیمو لپاره دي.
نسخې لېږل، ترلاسه کول او dispensing لا نشته. اوس غړیتوب هم جوړ شوی؛
[د Membership لارښود](PHARMACY_MEMBERSHIP_API.md) د دویم پړاو بشپړ قرارداد لري.

`pharmacyRoutes → protect/role → pharmacyValidation → pharmacyController → Pharmacy`

اډمین ثبت، contact سمون، approve او suspend کوي. Doctor یوازې approved
او active directory ګوري. Pharmacists یوازې د خپل active membership او
مناسب type approved/active records ویني. Patient/receptionist ته directory
نه ورکول کېږي. دا APIs clinical ریکارډ نه خپروي.

## Postman ترتیب

`npm run dev` وچلوئ؛ د admin په حساب signin وکړئ او token په
**Authorization → Bearer Token** کې واچوئ. base URL: `http://localhost:5000/api`.

**۱. ثبت** — `POST /pharmacies`، Body → raw → JSON:

```json
{
  "code": "DEMO-PHARM-A",
  "name": "Fictional Teaching Pharmacy",
  "type": "hospital",
  "address": "Fictional Street",
  "phone": "+93 700 000 001",
  "email": "pharmacy@example.test",
  "reason": "Register fictional academic pharmacy"
}
```

د بهرني خیالي درملتون لپاره `type: external` او جلا code ورکړئ.
بریالی ځواب `201` او `{pharmacy}` دی. `_id` وساتئ. حالت `pending`،
`isActive: false` او `version: 0` دي؛ دواړه ډولونه څرګند admin approval غواړي.
Code trim/uppercase کېږي، unique او ثابت دی؛ type هم وروسته نه بدلېږي.
Address/phone/email اختیاري دي او له نه لېږلو سره تش متن ساتي.

**۲. تایید** — `POST /pharmacies/{{pharmacyId}}/approve`:

```json
{
  "version": 0,
  "reason": "Approve fictional pharmacy for academic demonstration"
}
```

ځواب `200` دی: `approvalStatus: approved`، `isActive: true` او `version: 1`.
دا د ډیمو داخلي اداري اجازه ده. Doctor اوس دا درملتون په directory کې ویني.

**۳. کتنه او لټون** — GET ته Body مه لېږئ:

```http
GET /pharmacies
GET /pharmacies?search=DEMO&type=hospital&page=1&limit=10
GET /pharmacies?approvalStatus=pending
GET /pharmacies/{{pharmacyId}}
```

`approvalStatus` filter یوازې admin کاروي. Search د name/code عادي متن
لټوي؛ regex نه اجرا کوي. Default limit لس او max پنځوس دی. Doctor ته یوازې
approved/active records، د نورو لپاره `404` دي. Directory کې history،
createdBy او نور اداري actor fields نه ښکاري؛ admin audit جلا endpoint لري.

**۴. جزوي contact سمون** — `PATCH /pharmacies/{{pharmacyId}}`:

```json
{
  "version": 1,
  "address": "Corrected Fictional Street",
  "email": "",
  "reason": "Correct fictional public contact details"
}
```

نوي version ته پام وکړئ؛ ټول records له response څخه تازه version کاروي.
نوم، address، phone او email سمېدای شي؛ پاتې fields هماغسې ساتل کېږي.
تش contact field پاکوي. Name ۲–۱۰۰، address تر ۳۰۰، phone تر ۲۵، email تر
۱۰۰ او reason ۲–۵۰۰ حرفونو پورې دي. Pashto متن منل کېږي؛ HTML/control
characters نه منل کېږي. Phone ۷–۱۵ digits او email معتبر format غواړي.

**۵. ځنډول** — `POST /pharmacies/{{pharmacyId}}/suspend`:

```json
{
  "version": 2,
  "reason": "Suspend fictional pharmacy access"
}
```

Approved pharmacy `suspended` او inactive کېږي؛ pending نه suspend کېږي.
Doctor ته سمدستي د راتلونکې غوښتنې په لوستلو کې نه ښکاري. Suspended record
بیا approve کېدای شي؛ اوسنی version او نوی reason غواړي. Duplicate state
request `409` دی. حذف نشته او code تر suspension وروسته هم محفوظ دی.

## Atomic audit او حدود

Create او هر edit/approval له actor/time/reason او version سره په
`Pharmacy.history` کې ساتل کېږي. Update، version او history د یوه document
په atomic save کې دي؛ optimistic concurrency هممهاله save `409` کوي.
هیڅ بدلون د خپل audit پرته نه ساتل کېږي. تش سمون `400` او زوړ version
`409` دی. Retry ته تازه GET او response version وکاروئ.

Admin audit:

```http
GET /audit-logs?action=pharmacy_created
GET /audit-logs?action=pharmacy_updated
GET /audit-logs?action=pharmacy_approved
GET /audit-logs?action=pharmacy_suspended
```

Pharmacy history د report/settings/signature له audit سره تر sorting او
pagination مخکې یوځای کېږي؛ د date/actor/action هماغه موجود filters کاروي.
History د API له لارې نه سمېږي یا حذفېږي؛ د اوږدمهاله archival policy او
د مستقیم DB لاسرسي پر وړاندې cryptographic حفاظت لا جلا کار دی.

ناسم input `400`، session `401`، role `403`، ناموندل شوی scoped ID `404`،
duplicate code/state/version `409` او DB failure عمومي `500` ورکوي. ټول
ځوابونه `Cache-Control: no-store` لري. حسابونه یوازې اډمین جوړوي؛ عامه ثبت
د وروستۍ غوښتنې له مخې لرې شوی دی. نور security/clinical محدودیتونه په پلان کې دي.

## ازموینې

```powershell
node --test controller/pharmacyController.test.js controller/reportsAdminController.test.js
```

لومړۍ پایله: ۲۰ Pharmacy او ۳۴ Report/Audit/Settings، ټولې **۵۴ بریالۍ،
صفر ناکامې**. Role/doctor scopes، session، input، partial edits، پښتو،
duplicate code، concurrent saves، atomic failure او ګډ audit ازمویل شوي.
Suite جلا موقتي MongoDB او خیالي معلومات کاروي؛ `.env` او عادي DB نه لولي.
نوي folders یا dependencies نه دي جوړ شوي. دا د لومړي registry commit پایله وه؛
د دویم membership پړاو وروستۍ focused پایله ۷۷ بریالۍ، صفر ناکامې ده.
Transmission لا راتلونکی کار دی.
