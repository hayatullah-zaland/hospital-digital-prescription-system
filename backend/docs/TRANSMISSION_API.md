# تعلیمي Prescription Transmission

## Frontend تازه حالت — ۲۰۲۶-۱۲-۱۴

د خپل Doctor په verified signed prescription کې د approved/active درملتون ټاکنه
او مستقیم send POST شته. یوازې pharmacyId او UUID requestId لېږي؛ د نامعلومې پایلې
retry هماغه body په حافظه کې ساتي. Browser storage ته طبي محتوا نه ځي. د Sidebar
**Prescription transmissions** لېست او detail د موجود scoped GET له لارې لوستل کېږي.
Detail stored signed snapshot ښيي؛ cryptographic verification نه ادعا کوي. د pharmacist
acknowledge/accept/reject، batch allocation، dispensing او history frontend اوس هم شته.
عمومي Inventory frontend هم اوس شته؛ د Pharmacy او Transmission له جزئیاتو څخه پرانیستل کېږي. Backend منطق نه دی بدل
شوی. [د frontend ترتیب او حدود](../../frontend/README.md).

دا یوازې د خیالي معلوماتو simulated workflow دی، د حقیقي ناروغ د درملنې لپاره مناسب نه دی.
MongoDB replica set پکار دی؛ standalone ته mutations `503` ورکوي. د کاروونکي عادي DB په اتومات نه بدلوو.
MongoDB transactions د prescription lock، pharmacy permission lock، delivery او audit لیکنې یوځای ساتي.
د Pharmacy داخلي `__v` lock له concurrent revoke/suspend سره ټکر کوي؛ domain version یې نه بدلوي.

## په Postman کې

Base: `http://localhost:5000/api`؛ هر request ته خپل Bearer token وکاروئ.
د Draft، SafetyCheck او Signing موجود ترتیب په PRESCRIPTION_SIGNING_API.md کې دی.
د sign body ته دا **اختیاري** field زیات کړئ؛ د transmission لپاره ضرور دی:

```json
{
  "dispensePlan": [{ "medicineId": "PRESCRIBED_MEDICINE_ID", "quantity": 10 }]
}
```

دا د sign د نورو fields ترڅنګ ورزیاتېږي. ترتیب او شمېر د نسخې د medicines سره برابر وي؛
quantity د همدې catalog درمل د stock واحدونو صحیح شمېر دی، د dose له متن څخه نه اټکل کېږي.
دا مقدارونه د signature payload برخه دي او HMAC یې ساتي. د پخوانۍ signed نسخې مقدار په پټه نه زیاتوو؛
هغه نسخه transmission نه مني. که اړتیا وي، لغوه او نوې نسخه د خپل روان ملاقات څخه جوړه کړئ.

1. Doctor: `POST /prescriptions/:id/transmissions`، body:

```json
{ "pharmacyId": "APPROVED_PHARMACY_ID", "requestId": "UUID_V4" }
```

نوی delivery `201`، هماغه request/body retry `200/replayed:true` دی. هره نسخه یوازې یو destination لري؛
دویم destination یا نوی requestId conflict دی. Rejected delivery په بل درملتون کې اتومات نه تکرارېږي؛
transfer لا جلا workflow غواړي، څو double dispensing رامنځته نه شي.

2. Sender doctor، admin یا recipient pharmacist: `GET /prescription-transmissions` او `GET /prescription-transmissions/:id`.
List: page/limit (تر۵۰)، pharmacyId او status. Pharmacist یوازې خپل active، approved/type-matched pharmacy ویني.
Detail د لاسلیک شوي payload ثابت snapshot هم لري؛ عمومي patient history نه ورکوي.
3. Recipient pharmacist: `POST /prescription-transmissions/:id/acknowledge`، بیا `/accept` یا `/reject`:

```json
{ "version": 0, "reason": "Fictional receipt for academic demonstration" }
```

حالتونه `queued → received → accepted/rejected` دي. هر بدلون تازه version غواړي؛ received version عموماً۱ دی.
Signature هر mutation کې بیا کتل کېږي. Revoked/suspended غړی له موجود token سره هم نه شي کارولای.
4. لیکونکی doctor: `POST /prescriptions/:id/cancel`:

```json
{ "requestId": "UUID_V4", "reason": "Fictional cancellation before dispensing" }
```

Cancellation جلا immutable record لري؛ signed محتوا او HMAC نه بدلېږي. Delivery cancelled کېږي؛
که کوم مقدار مخکې ورکړل شوی وي، دا endpoint لغوه کول ردوي. Clinical returns/بعد له dispensing corrections جلا کار غواړي.
`GET /prescriptions/:id/signature` cancellation هم ښيي؛ valid integrity د فعال clinical order معنا نه لري.

هر successful send/transition/cancel په هماغه transaction کې AuditLog لري. رد شوې غوښتنې success audit نه لري.
نوي models په models، controller، middleware او routes په موجودو فولډرونو کې دي؛ dependency نه ده زیاته شوې.

## د signed نسخې تړلې اصلاح

فعال لیکونکی doctor: `POST /prescriptions/:id/corrections`

```json
{
  "appointmentId": "OWN_IN_PROGRESS_VISIT_FOR_THE_SAME_PATIENT",
  "requestId": "UUID_V4",
  "reason": "Fictional dosage correction before dispensing"
}
```

اصلي نسخه باید signed، valid، نه لغوه او هېڅ مقدار یې نه وي ورکړل شوی. هماغه patient او doctor ته
رسېدلی in_progress ملاقات غواړي؛ زاړه completed ملاقات ته clinical edit نه ورکوي.
سرور اصلي نسخه په دلیل لغوه کوي، delivery cancelled کوي او یوه نوې catalog draft له مستقل ID سره جوړوي.
`PrescriptionCorrection` original/replacement/doctor/visit/reason/time اړیکه ساتي؛ اصلي محتوا او HMAC نه بدلېږي.
نوی draft د پخوانۍ محتوا کاپي ده؛ موجود PATCH کې یې سم کړئ، snapshot د اړتیا پر مهال refresh کړئ،
بیا تازه safety check او نوی password-confirmed sign وکړئ. پخوانی safety/signature نوي draft ته نه کاپي کېږي.
نوې نسخه خپل نوی signed dispensePlan غواړي. یوازې یوه مستقیمه correction په هر original؛ لړۍ د replacement له مخې غځېږي.
هماغه request/body retry موجود replacement ورکوي. Cancellation، draft، correction link، audit او خبرتیا یو transaction دی.
`GET signature` او patient Portal د correction اړیکې هم ښيي؛ patient ته unsigned draft محتوا نه خپروي.
له dispensing وروسته دا endpoint correction/return نه مني؛ د حقیقي clinical returns workflow جلا اړتیا ده.

## Frontend — ۲۰۲۶-۱۲-۱۳

Doctor د خپلې signed catalog نسخې په verified signature برخه کې cancellation او
correction forms لري. مستقیم POST calls یوازې reason/requestId او د correction لپاره
appointmentId لېږي. UI د همدې ناروغ own reached in_progress ملاقاتونه په paginated
GET لولي؛ Backend وروستۍ اجازه او dispensing limit تاییدوي. بریا signature بیا لولي
یا د نوي replacement Draft جزئیات پرانیزي؛ اصلي signed ریکارډ نه بدلېږي.
د نامعلومې پایلې وروسته هماغه UUID/body په حافظه کې ساتل کېږي، د status GET یې نه
ورکوي او explicit retry ورته body لېږي. Storage ته reason/body نه ځي. لاسي ګامونه
په `frontend/README.md` کې دي. Backend application منطق په دې پړاو کې نه دی بدل شوی.
