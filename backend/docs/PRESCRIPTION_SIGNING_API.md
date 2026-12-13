# د نسخې تعلیمي لاسلیک او د محتوا تصدیق

نېټه: ۲۰۲۶-۱۱-۳۰

دا برخه یوازې **academic simulation** ده. د معتبر clinical provider نشتوالی
نه پټوي او د واقعي ناروغ لپاره د نسخې منظوري نه ورکوي. د سرور HMAC نښه د
ساتل شوې محتوا بدلون معلوموي؛ د ډاکټر شخصي certificate یا قانوني لاسلیک نه دی.
په ټولو بریالیو ځوابونو کې `mode: simulated`، notice او
`usableForClinicalCare: false` شته. عمومي Prescription GET هم notice په
`signature.payload` کې ساتي. `status: signed` یوازې له دې evidence سره ولولئ.

## فایلونه او اړیکې

هماغه موجود فولډرونه کاروو:

- `routes/prescriptionRoutes.js`: د sign او signature دوې لارې.
- `middleware/prescriptionSigningValidation.js`: validator، allowlist او د پاسورډ هڅو محدودیت.
- `controller/prescriptionSigningController.js`: بیا authentication، اجازه، evidence او atomic save.
- `controller/prescriptionSignature.js`: HMAC-SHA256 جوړول او timing-safe verification.
- `models/Prescription.js`: د نسخې دننه signature payload او audit.

`Prescription → Patient/User/Doctor/Appointment` هماغه موجودې اړیکې دي.
`signature.payload.safetyEvidence.id` د موجود ثابت `SafetyCheck` reference دی.
د diagnosis، medicines/ingredients، catalog، patient او doctor د تایید وخت
کاپۍ ساتل کېږي. پاسورډ، JWT او signing key نه ساتل کېږي.

## ۱. یو ځل جلا key تنظیم کړئ

له `JWT_SECRET` څخه جلا ۳۲ random bytes پکار دي. په خپل local terminal کې:

```powershell
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(32).toString('hex'))"
```

جوړ شوی ۶۴ حرفي hex ارزښت یوازې په خپل local `.env` کې واچوئ:

```dotenv
PRESCRIPTION_SIGNING_KEY_V1=YOUR_GENERATED_64_HEX_CHARACTERS
```

بیا سرور restart کړئ. Secret GitHub ته مه لېږئ؛ `JWT_SECRET` یې بدیل نه دی.
د دې کمپیوټر په ignored local `.env` کې جلا random key تنظیم شوی؛ ارزښت یې
نه دی خپور شوی او په commit کې نه شاملېږي. د نوي clone لپاره پورته تنظیم
بیا پکار دی. بې key یا ناسم key سره POST `503` ورکوي او نسخه نه بدلوي.
همدا key د وروسته verification لپاره
وساتئ او خوندي backup یې ولرئ. د V1 key بدلول پخوانۍ نښې invalid کوي؛ key
rotation/keyring لا نه دی جوړ شوی. هر startup ته نوی key مه جوړوئ.

## ۲. Draft او SafetyCheck چمتو کړئ

د فعال profile لرونکي doctor په حساب signin وکړئ. د Postman
**Authorization → Bearer Token** کې token واچوئ.

خپل وخت ته رسېدلی `in_progress` ملاقات، catalog Draft او د همدې revision
بشپړ `clear` simulated check پکار دي. [Draft](PRESCRIPTION_DRAFT_API.md) او
[SafetyCheck](PRESCRIPTION_SAFETY_API.md) لارښودونه وګورئ.

د خیالي `clear` مثال: دوه خیالي دواوې، د هغوی د هر ingredient pair څرګند
`no_demo_interaction` rule او یو mapped خیالي allergy چې له دواوو سره برابر
نه وي. د حقیقي درملو قواعد مه اټکلوئ. یوه دوا چې distinct pair ونه لري، د
موجود evaluator له مخې `unknown` پاتې کېږي؛ signing دا قاعده نه بدلوي.

`warning`، `unknown` او incomplete coverage نه منل کېږي. Override نشته.
زوړ content/revision، بدل allergy/rule/catalog او inactive medicine د
تازه evidence بدیل نه دي؛ اړتیا وي Draft refresh او نوی check وکړئ.
د پخواني SafetyCheck ځواب `usableForSigning: false` د clinical استعمال لپاره
هماغسې false دی؛ نوی endpoint یوازې څرګنده منل شوې academic منظوري کوي.

## ۳. په Postman کې تایید

```http
POST http://localhost:5000/api/prescriptions/{{prescriptionId}}/sign
Content-Type: application/json
```

**Body → raw → JSON**:

```json
{
  "revision": 1,
  "safetyCheckId": "YOUR_SAFETY_CHECK_ID",
  "password": "YOUR_CURRENT_DOCTOR_PASSWORD",
  "mode": "simulated",
  "acknowledgeSimulation": true
}
```

خپل اوسنی revision، د همدې نسخې check ID او خپل پاسورډ ورکړئ. Client
signer، hash، audit، status یا clinical mode نه شي ټاکلای.

بریالی ځواب `200` دی:

- `prescription.status: signed` او هماغه content revision؛ لاسلیک متن نه بدلوي.
- `signature.algorithm: HMAC-SHA256`، `keyId: academic_hmac_v1` او `value`.
- `payload`: server-owned author/time، snapshots، contentHash او safety evidence.
- `signature.audit`: actor، action، target، revision، mode او وخت.
- `mode: simulated`، notice او `usableForClinicalCare: false`.

Status، signature او embedded audit په **یوه atomic Prescription update**
کې ساتل کېږي. د `draft/revision/__v` شرط او `__v` زیاتول د هممهاله sign/edit
یا مخکې لوستل شوي Draft save مخه نیسي. دوه concurrent approvals یوازې یو
`200` لري؛ بل `409`. بیا sign کول `409` دی، پخوانی timestamp نه بدلېږي.

له تایید وروسته عادي PATCH او نوی check-safety `409` ورکوي. د DELETE لاره
نشته. پخواني SafetyCheck records په DB کې پاتې دي؛ د هغوی پخواني GET routes
یوازې د روان Draft لپاره دي. Correction، cancellation او signed history
بیا جلا پړاوونه دي؛ د ډیمو د سمولو لپاره DB record په لاس مه بدلوئ.

## ۴. د ساتل شوې محتوا تصدیق

```http
GET http://localhost:5000/api/prescriptions/{{prescriptionId}}/signature
```

GET ته Body یا query مه لېږئ. خپل doctor او د موجودې prescription-read
اجازې له مخې admin یې لوستلای شي. د کتنې لپاره فعال profile یا روان ملاقات
نه غواړي؛ بل doctor `404` او نور roles `403` اخلي.

بریالی ځواب `200`، `verification.integrity: valid` او `signature` لري.
`valid` یوازې د هماغه سرور له key سره د ساتل شوې محتوا بشپړتیا ښيي. اوسني
allergies، د دوا طبي خوندیتوب، د مسلکي جواز اعتبار یا قانوني identity نه تاییدوي.
د catalog/profile وروسته بدلون پخوانۍ کاپي نه بدلوي. د prescription متن یا
payload بدلون `409` او integrity:invalid ورکوي؛ بدل payload نه خپروي.
د key نشتوالی `503` او integrity:unavailable دی، د تایید بریا نه ده.

د HMAC input د payload هماغه ساتل شوی ordered JSON دی؛ hash د Draft د ثابت
field ترتیب له موجود `prescriptionSafetyContent` څخه جوړېږي. دا public-key
signature نه ده؛ د پټ key لرونکی server نښه جوړولای او verify کولای شي.

## Audit، راپورونه او محدودیتونه

Admin د `GET /api/audit-logs?action=prescription_signed` له لارې یوازې د
تایید محدود metadata لولي. نوی event د report او settings له تاریخچې سره
تر pagination مخکې یوځای کېږي. Diagnosis، dosage او signature secret د
audit لېست ته نه ځي. Prescription reports جلا `signed` شمېر او په JSON/CSV
کې د academic approvals یادونه لري؛ clinical authorization نه ثابتوي.

د content/signature/audit لیکنه atomic ده؛ د catalog/allergy/appointment او
profile څو reads یو ګډ transaction نه دي. د evidence پرتله د لوستلو تر
وخت پورې ده، له وروستي read وروسته نور source بدلون ممکن دی. د همدې لپاره
دا flow clinical approval یا د source concurrency بشپړ تضمین نه دی.

په API کې د signed متن سمون/حذف نشته. د مستقیم DB لاسرسی یا د signing key
غلا جلا اعتماد دی؛ audit د DB administrator پر وړاندې cryptographic
tamper-proof archive نه دی. د password-confirmation limiter په یوه server
process کې د حساب پر بنسټ دی؛ distributed store د راتلونکي deployment کار دی.

له غلط پاسورډ څخه پنځه هڅې په ۱۵ دقیقو کې منل کېږي؛ ورپسې `429` دی.
تازه signin دا محدودیت نه پاکوي. سم پاسورډ لرونکې غوښتنې د غلطو هڅو شمېر
نه زیاتوي. د غلط پاسورډ audit لا نه جوړېږي؛ عمومي security audit پاتې دی.

| HTTP | معنا |
| --- | --- |
| 400 | ناسم body/ID/revision، اضافي fields/query، بې simulation consent |
| 401 | ناسم session یا approval password |
| 403 | role، profile یا د خپل روان ملاقات اجازه نشته |
| 404 | نسخه، patient یا د همدې نسخې check په مجاز scope کې نشته |
| 409 | legacy/signed، stale evidence، warning/unknown، concurrent change یا invalid integrity |
| 429 | د approval password ډېرې ناکامې هڅې |
| 503 | لازمه signing key نشته یا ناسمه ده |
| 500 | عمومي DB/verification ناکامي؛ جزوي منظوري نه ورکوي |

Clinical signing، معتبر knowledge provider، signed corrections/cancellation،
approved pharmacy/membership او transmission لا پاتې دي. راتلونکی demo
transmission هم باید simulation label وساتي او یوازې خیالي pharmacy وکاروي.

## ازموینې

### Frontend — ۲۰۲۶-۱۲-۱۳

Doctor د خپل catalog Draft په Safety Check برخه کې د current، complete، clear او
هماغه revision له پایلې وروسته د لاسلیک فورمه ویني. Frontend د هرې دوا مقدارونه په
لاس غواړي او dispensePlan په اصلي ترتیب لېږي، څو لاسلیک د راتلونکي pharmacy جریان
لپاره مقدارونه هم وساتي. سرور لا هم د ټولو اجازو، password او تازه evidence وروستی تایید کوي.
خپل Doctor او Admin د signed جزئیاتو له لارې signature GET او بیا verification کوي؛
یوازې valid ځواب ثابت snapshots/مقدارونه/metadata ښيي. Cancellation او correction
metadata لوستل کېږي؛ د جوړولو controls هم اوس په TRANSMISSION_API.md کې بیان شوي دي. د Frontend لاسي ګامونه
په `frontend/README.md` کې دي. Backend منطق او key په دې پړاو کې نه دي بدل شوي.

### د Backend ازموینې

```powershell
node --test controller/prescriptionDraftController.test.js controller/reportsAdminController.test.js
```

د Draft/SafetyCheck/Signing او report/audit اړوند suites جلا موقتي MongoDB
او خیالي fixtures کاروي؛ `.env` او عادي DB نه لولي. `mongod` یا
`MONGOD_BINARY` ته اړتیا لري. د دې پړاو وروستۍ پایله په BACKEND_PLAN کې ده.
