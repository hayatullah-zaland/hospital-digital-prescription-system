# د روغتون تنظیمات او اداري Audit

نېټه: ۲۰۲۶-۱۱-۳۰

## اصلي تنظیمات — ۲۰۲۶-۱۲-۲۳

Settings اوس د روغتون پېژندنه او اړیکې، د Inventory د نښو حدونه، شخصي رنګ/ژبه،
د حساب امنیت او د اډمین لپاره Users/Audit لینکونه په منظمو کارتونو کې لري.
نوم، لوګو، اړیکې او د سټاک حدونه په database کې دي؛ یوازې اډمین یې بدلوي.
شخصي Light/Dark او English/Pashto/Dari انتخابونه په همدې براوزر کې په خپله ساتل کېږي؛
د بل کاروونکي یا بل براوزر تنظیم نه بدلوي. ټولې ژبې د عناصرو LTR ځای ساتي.

د `GET/PATCH /api/settings/hospital` نوي عددي فیلډونه:

| Field | Default | منل شوی حد | اغېز |
| --- | --- | --- | --- |
| lowStockThreshold | 10 | بشپړ عدد، 1–1000000 | په هره د کار وړ جوپه کې همدومره یا لږ واحدونه د کم سټاک نښه اخلي |
| expiryWarningDays | 30 | بشپړ عدد، 1–365 | په راتلونکو دومره ورځو کې ختمېدونکې د کار وړ جوپه نښه کېږي |

```json
{
  "version": 0,
  "lowStockThreshold": 25,
  "expiryWarningDays": 14,
  "reason": "Fictional inventory alert policy"
}
```

دا هماغه admin-only PATCH دی: اوسنی version او دلیل غواړي؛ 409 زوړ version،
400 ناسم/بې‌بدلونه غوښتنه او 403 غیر اډمین دي. String، fraction، صفر، منفي او
له حده بهر عدد نه منل کېږي. نه لېږل شوی فیلډ ساتل کېږي. بدلون او before/after
متني audit په یوه atomic عملیات کې ساتل کېږي. عام branding لا یوازې نوم/لوګو ورکوي.
پخواني اسناد چې دا فیلډونه نه لري، default ارزښتونه لولي؛ GET په DB کې نه لیکي.

د مجازې فارمسي `GET /api/pharmacies/:id/inventory` اوس `alertSettings` او
`checkedAt` هم ورکوي. د هرې batch په `alerts` کې `lowStock` او `expiringSoon`
boolean نښې دي. سرور یې د خوندي شوو حدونو او خپل اوسني وخت له مخې محاسبه کوي.
صفر سټاک او ختمې شوې جوپې دواړه نښې نه اخلي؛ د نورو فارمسیو جوپې نه شاملېږي.
Inventory پاڼه نښې او کارېدلي حدونه ښيي؛ د تنظیم له بدلون وروسته Reload inventory
ووهئ. دا د هرې جوپې د پاملرنې نښې دي، د دوا د ټولو جوپو ګډ مقدار یا push پیغام نه دي.
د سټاک سپارلو، ختمېدو، نسخې او درملو د خوندیتوب قواعد نه بدلوي.

د امنیت کارت خپل پروفایل او د اډمین Users/Audit برخو ته لینکونه لري. د ۳۰ دقیقو
بې‌فعالیتۍ قانون او ثابت Asia/Kabul وخت د معلوماتو لپاره ښکاري؛ له دې پاڼې نه بدلېږي.

د عملي ازموینې لپاره اډمین په Settings کې حدونه او دلیل ولیکي او Save وکړي.
Refresh وروسته ارزښتونه وګوري. فارمسیست په Inventory کې Reload inventory ووهي؛
د کم مقدار/نږدې ختمېدو خیالي batch نښې وګوري. بیا د Settings رنګ او ژبه بدله او
Refresh کړي. غیر اډمین شخصي بڼه بدلولای شي، د روغتون د سمون فورمه نه ویني.

## د ۲۰۲۶-۱۲-۲۲ نوم او لوګو

یوازې `hospital_admin` د موجود `PATCH /api/settings/hospital` له لارې د روغتون
`hospitalName` او نوی `logo` بدلولای شي. د نورو پنځو رولونو غوښتنې په سرور کې
`403` اخلي؛ بې‌ټوکنه غوښتنه `401` ده. اوسنی `version` او دلیل بیا هم اړین دي.

په frontend کې: Hospital settings پرانیزه، Hospital name ولیکه، Hospital logo
وټاکه، دلیل ولیکه او Save hospital settings ووهه. ټاکل یوازې مخکتنه ده.
د اډمین په اوسني براوزر کې لوګو او نوم په Navbar کې سمدستي تازه کېږي؛
Login یوازې منځ ته برابر لوګو او «Sign in with your hospital account to continue.»
لارښوونه ښيي. د روغتون نوم، د سیستم فرعي نوم او Welcome back پکې نشته.
نور براوزرونه معلومات په Refresh کې لولي. نوم د ژبې په بدلېدو نه ژباړل کېږي. بشپړ
نوم د اوږدوالي پر مهال د عنصر په title کې هم شته؛ ترتیب تل LTR پاتې کېږي.

د ټاکلو اصلي فایل PNG/JPEG او تر ۵ MB پورې دی. براوزر یې له پرې کولو پرته
په شفاف ۱۲۸×۱۲۸ PNG کې برابروي؛ د پروفایل د انځورونو پخوانی crop نه بدلېږي.
Backend یوازې محدود PNG/JPEG data URL مني: تر ۱۱۰۰۰۰ متني تورو او ۸۰ KiB
decoded bytes، canonical base64 او موجود signature/dimension checks. SVG،
بهرني URL، ناسم bytes او نامناسب PNG ابعاد نه مني. دا checks د بشپړ سروري
image decoder بدیل نه دي. د settings JSON حد 160 KiB دی؛ نور API حدونه ثابت دي.

د `logo` نه لېږل پخوانی لوګو ساتي؛ `"logo": ""` یې لرې کوي او د صلیب اصلي
نښه ښکاره کېږي. نوم نه پاکېږي. پخواني اسناد چې logo نه لري هم لوستل/سمېږي.
لوګو، نوم، version او history په هماغه یوه atomic update کې دي. زوړ version،
بې‌بدلونه غوښتنه او ناکامه لیکنه نوی لوګو نه خپروي. Audit د logo لپاره یوازې
د انځور د شته والي `Image set` نښه، actor، وخت او دلیل ساتي؛ عکسونه په history
کې نه نقلوي. د بدیل انځور پخواني bytes او د بېرته راګرځولو archive نه ساتي.

```http
GET http://localhost:5000/api/settings/branding
```

دا نوی عام، یوازې لوستل کېدونکی مسیر د Login لپاره له ټوکن پرته کار کوي.
ځواب یې یوازې `branding: { hospitalName, logo }` دی. Contacts، version،
history، updatedBy او داخلي ID نه ورکوي؛ query parameters نه مني. GET په DB
کې سند نه جوړوي او `Cache-Control: no-store` لري. د DB خطا عمومي `500` ده؛
Login په اصلي نوم/نښه کار ته دوام ورکوي. د بشپړو settings لوستل لا هم ننوتل غواړي.

اړونده کتنه: ۳۸ د Settings/Reports/Audit API، ۷ د لارښود او ۴۰ جلا browser
ازموینې په هدفمند اجراوو کې بریالۍ شوې؛ frontend build هم بریالی دی، د موجود
لوی bundle خبرتیا لري. نوی عام read د login د ازموینې له auth-write شمېر څخه
جلا شو او هماغه case بیا بریالی شو. د تصویر ناسمه ټاکنه، د Save ناکامي،
وروسته Refresh، لوګو لرې کول، زوړ عام read، ټول رولونه، درې ژبې او د پخواني
پروفایل د عکس چلند وکتل شول. API جلا موقتي MongoDB او browser مصنوعي ځوابونه
کاروي؛ د روغتون عادي DB ته ډیمو معلومات نه دي لیکل شوي. بشپړ suite نه دی تکرار شوی.

اډمین د روغتون عام نوم او د اړیکو معلومات سموي. هر تنظیماتي سمون له
دلیل، actor، وخت، version او before/after سره ساتل کېږي. د راپورونو کتنه
او export هم audit لري. دا د ټولو پخوانیو modules عمومي audit لا نه دی.

## Models او د غوښتنې تګ

`settings routes → protect/admin → validation → settings controller → HospitalSettings`

`audit routes → protect/admin → validation → audit controller → AuditLog + settings.history + prescription.signature.audit + pharmacy.history`

- `models/HospitalSettings.js`: د یوه روغتون singleton سند، version او embedded history.
- `models/AuditLog.js`: د report_viewed/report_exported events collection او د ګډ audit entry schema.
- `controller/hospitalSettingsController.js`: public-safe read او د version په شرط سمون.
- `controller/auditController.js`: د report، settings، academic signature او pharmacy audit ګډ لېست، ترتیب، filters او pagination.
- `middleware/hospitalSettingsValidation.js` او `reportValidation.js`: محدود input/query validation په validator.

د تنظیماتو سمون او history په یوه atomic update کې دي. که دوه اډمینان
هماغه version سم کړي، یو بریالی او بل `409` اخلي؛ د لومړي insert لپاره
هم `_id: hospital` unique شرط همدا ساتنه کوي. جلا AuditLog لیکنې ته د
تنظیماتو بدلون نه سپارل کېږي، نو نیم تنظیمات/نیم audit نه رامنځته کېږي.
Report events په جلا collection کې دي؛ ګډ audit API دواړه سرچینې ښيي.

## ۱. تنظیمات لوستل

`npm run dev` وچلوئ او signin وکړئ. د ټولو شپږو رولونو معتبر token د
**Authorization → Bearer Token** له لارې دا public-safe معلومات لوستلای شي:

```http
GET http://localhost:5000/api/settings/hospital
```

Body مه لېږئ. تر لومړي سمون مخکې default hospitalName، تش logo/contact fields،
`timeZone: Asia/Kabul`، `version:0` او `updatedAt:null` راځي. GET په DB کې
سند نه جوړوي. History او updatedBy په عام ځواب کې نه ښکاري؛ دا طبي معلومات نه دي.

## ۲. اډمین تنظیمات سموي

د hospital_admin token وکاروئ. **Body → raw → JSON**:

```http
PATCH http://localhost:5000/api/settings/hospital
Content-Type: application/json
```

```json
{
  "version": 0,
  "hospitalName": "Fictional Teaching Hospital",
  "address": "Fictional clinic address",
  "phone": "+93 700 123 456",
  "email": "clinic@example.test",
  "reason": "Set the public clinic contact information"
}
```

بریالی ځواب `200` او تازه `settings` لري؛ version `1` کېږي. راتلونکي
PATCH ته هماغه تازه numeric version ولېږئ. یوازې اړین fields لېږلای شئ؛
نور ساتل کېږي. د optional logo/address/phone/email د پاکولو لپاره `""` منل کېږي.
HospitalName او reason باید تش نه وي. بې‌بدلونه PATCH `400` دی.
Public fields کې د ادارې عمومي contact ولیکئ؛ د ناروغ طبي معلومات مه لیکئ.

| field | حد |
| --- | --- |
| hospitalName | له trim وروسته ۲–۱۰۰ |
| logo | محدود PNG/JPEG data URL یا تش متن؛ پورته نوی قرارداد وګورئ |
| address | تر ۳۰۰، optional |
| phone | تر ۲۵؛ ۷–۱۵ digits، اختیاري + او د ښودلو spaces/()- |
| email | تر ۱۰۰، valid email یا تش متن |
| reason | هر سمون کې اړین، ۲–۵۰۰ |

متني fields plain text دي؛ HTML/control characters نه منل کېږي. logo د پورته
محدود data URL قرارداد لري. پښتو نوم
او دلیل ساتل کېږي. version، actor، history، time او د لیکوال انتخاب د client
اختیار نه دی؛ client یوازې د اوسني version شمېره د conflict کتنې لپاره لېږي.

Timezone فعلاً ثابت **Asia/Kabul** دی؛ clinical mode/source، signing keys،
appointment slot policy او privilege settings په دې API کې نه بدلېږي.
اوسنی ثابت scheduling/safety منطق په پټه نه بدلېږي.

## ۳. Audit کتل

یوازې hospital_admin token:

```http
GET http://localhost:5000/api/audit-logs
GET http://localhost:5000/api/audit-logs?action=hospital_settings_updated
GET http://localhost:5000/api/audit-logs?action=report_exported&from=2026-11-01&to=2026-11-30
GET http://localhost:5000/api/audit-logs?actorId=USER_ID&page=1&limit=10
```

ځواب `logs`، `period` او `pagination` لري. Default لس، max پنځوس entries؛
نوی event لومړی، د برابر وخت لپاره `_id` ثابت ترتیب ورکوي. Pagination د
report، settings او academic signature د **ګډ** لېست له مخې ده. actorId د User حساب ID دی.

مجاز actions: `report_viewed`، `report_exported`، `hospital_settings_updated`
او `prescription_signed`. وروستی یوازې د academic simulated approval
metadata دی؛ په Prescription.signature.audit کې له تایید سره atomic ساتل
کېږي او له report/settings سره تر pagination مخکې یوځای کېږي. Clinical
محتوا نه ښيي؛ [د لاسلیک لارښود](PRESCRIPTION_SIGNING_API.md) وګورئ.

د ۲۰۲۶-۱۲-۰۱ pharmacy برخه هم ګډ audit ته نښلول شوې: `pharmacy_created`،
`pharmacy_updated`، `pharmacy_approved`، `pharmacy_suspended`،
`pharmacy_member_granted` او `pharmacy_member_revoked`. دا events د
`Pharmacy.history` له atomic بدلونونو څخه راځي؛ memberUser/membershipId یوازې
د غړیتوب محدود metadata دی. د [Pharmacy](PHARMACY_API.md) او
[Membership](PHARMACY_MEMBERSHIP_API.md) لارښودونه وګورئ.
from/to د event وخت محدودوي؛ د report دننه له ټاکل شوې مودې سره جلا معنا
لري. Default د کابل وروستۍ ۳۰ ورځې او max ۹۰ ورځې دي.

Settings event کې `previousVersion`، `version`، reason او changes لېست وي.
هر change یوازې field/before/after لري. Report event یوازې type، from/to،
scope او format لري. Audit GET خپله نوې event نه جوړوي، څو recursion نه شي.

## خطا او پاتې کار

- ناسم body/query/contact، اضافي fields، جعلي تاریخچه یا ناسم pagination `400` دی.
- ورک، expired یا logout شوی token `401` دی.
- غیرadmin settings PATCH او audit GET `403` دي.
- زوړ یا هممهاله conflict `409` دی؛ تازه GET واخلئ او نوی تصمیم وکړئ.
- DB ناکامي generic `500` ده؛ settings/history ناکامه atomic لیکنه دواړه نه بدلوي.
- ځوابونه no-store دي. د audit arbitrary POST/PATCH/DELETE او settings DELETE نشته.
- دا تاریخچه د مجاز API له لارې append کېږي؛ د DB مدیر د لاسرسي پر وړاندې cryptographic tamper-proof تضمین نه دی.
- پخوانیو auth، patients، catalog، prescriptions او نورو modules ته عمومي AuditLog لا نه دی نښلول شوی؛ پخوانۍ missing events نه اټکلېږي.
- رد شوې غوښتنې او login failures په دې audit کې نه ثبتېږي؛ امنیتي audit integration راتلونکی کار دی.
- د settings history archival او د اوږدمهاله audit ساتلو policy راتلونکې طرحه غواړي؛ history اوس نه حذفېږي.
- Refresh/security، pharmacy settings، patient preferences/theme، clinical signing او validated clinical provider د خپلو پړاوونو پاتې کارونه دي؛ academic signing اوس جلا شته.

## ازموینې

```powershell
node --test controller/reportsAdminController.test.js
```

د ۲۰۲۶-۱۱-۳۰ پایله: **۳۴ بریالۍ، صفر ناکامې**. Report scopes، CSV، کابل
نیمه شپه، ۹۰ ورځنی حد، simulated historical counts، audit-write failure،
settings defaults، before/after، version conflicts، concurrent first/later
edits، پښتو، ګډ audit pagination/filters، sessions او DB failures ازمویل شوي.
هر suite جلا موقتي MongoDB او خیالي معلومات کاروي؛ `.env` او عادي DB نه لولي.
`mongod` په PATH یا MONGOD_BINARY کې پکار دی. MongoDB باید `$unionWith`
ولري؛ همدا ګډ audit pipeline په موقتي local MongoDB کې ازمویل شوی دی.
دا د لومړي Report/Settings پړاو پایله وه. ورپسې academic signing د audit
سرچینه زیاته کړه؛ دواړه اغېزمن suites بیا وچلېدل: ۱۰۵ بریالۍ، صفر ناکامې.
دا د هماغه تاریخي پړاو پایله وه؛ وروستۍ ازموینې په BACKEND_STATUS.md کې دي.

د ۲۰۲۶-۱۲-۰۲ غځونه: User.history هم د combined audit برخه ده. د حساب isActive/authVersion بدلون
له خپل embedded audit سره atomic دی. Transmission، cancellation، dispensing، inventory او patient-link
events په AuditLog کې د خپل اصلي replica-set transaction برخه دي. Inventory report د report metadata
type:inventory او own_pharmacy_records scope لري. د ټولو پخوانیو modules عمومي failure/security logging لا نه دی بشپړ شوی.
