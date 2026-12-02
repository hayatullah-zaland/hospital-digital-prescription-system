# د ناروغ Portal او تایید شوی account link

دا د پوهنتون خیالي demo لپاره دی. Identity verification د اډمین مسؤولیت دی؛
د نوم، email یا phone د ورته والي له مخې اتومات ریکارډ نه نښلوو.
Mutation عملیات د MongoDB replica-set transaction او atomic audit غواړي.
Base: `http://localhost:5000/api`، خپل Bearer token وکاروئ.

## د اډمین کار

د patient رول حساب د موجود `/auth/users` له لارې جوړ کړئ. بیا:

`GET /patients/:patientRecordId/account-link` اوسنی link/version ورکوي؛ لومړی version صفر دی.

`POST /patients/:patientRecordId/account-link`

```json
{
  "userId": "PATIENT_USER_ID",
  "version": 0,
  "identityVerified": true,
  "reason": "Fictional patient identity checked by administrator"
}
```

Patient record ID او patient login User ID جلا دي. یو فعال حساب یوازې له یوه patient سره نښلي،
او یو patient یوازې یو فعال حساب لري. لومړی link version۱ دی. Receptionist په دې پړاو کې link نه شي ورکولای؛
دا حساس عملیات یوازې admin ته دي. Role patient او explicit identityVerified:true ضرور دي.
د فعال حساب د بدلولو لپاره لومړی لغوه کړئ؛ silent reassignment نشته:

`POST /patients/:id/account-unlink`

```json
{ "version": 1, "reason": "Fictional link revoked after identity review" }
```

Unlink نسخه۲ کوي؛ د هماغه پخواني token راتلونکی Portal request `403` اخلي.
Re-link په تازه version او نوي verification کېږي. د پخواني او نوي حساب IDs، actor، reason او version په audit کې پاتې دي.
Concurrent link یوازې یو winner لري؛ د audit ناکامي link هم rollback کوي. د هویت حقیقي اسناد په API کې نه اخلو.

## د خپل patient حساب کار

- `GET /me/patient`: خپل نوم، birth date، gender، phone او address؛ audit/داخلي actor fields نه خپروي.
- `GET /me/appointments`: یوازې خپل ملاقاتونه.
- `GET /me/history`: یوازې خپل finalized طبي یادښتونه؛ draft نه ښيي، correctionOf پخوانی تړاو ساتي.
- `GET /me/prescriptions`: یوازې signed نسخې، signed snapshot، cancellation او delivery حالت. Draft/legacy نسخې نه ښيي.
- `GET /me/dispenses`: د خپل patient ورکړل شوي درمل.
- `GET /me/allergies`: خپل مستند حساسیتونه او verificationStatus.

Lists page/limit (default۱/۱۰، تر۵۰) لري. Patient ID په query/body نه شي ټاکل کېدای؛
سرور یې د active link له مخې اخلي. نااړوند حساب، بل رول یا بې link حساب اجازه نه لري.
Signed snapshot د HMAC له کتنې وروسته ښودل کېږي؛ invalid/unavailable signature محتوا نه خپروي.
Valid integrity د clinical safety یا د cancellation نشتوالي معنا نه لري. د signed correction
original/replacement اړیکې هم ښکاري؛ replacement draft تر sign کېدو پورې طبی محتوا نه ښيي.

`PATCH /me/patient/contact`

```json
{ "phone": "+93 700 111 222", "address": "Fictional updated address" }
```

یوازې phone/address، لږ تر لږه یو field. نوم، gender، birth date او role patient نه شي بدلولای.
Contact او audit په transaction کې دي؛ هممهاله unlink د link lock سره serialize کېږي.

`POST /me/allergy-reports`

```json
{ "substance": "Fictional unknown substance", "kind": "allergy", "reaction": "Fictional reported reaction" }
```

سرور تل `patient_reported/unconfirmed` او بې ingredient mapping ثبتوي. Patient یې confirmed نه شي ټاکلای.
دا د اوسني allergy checking input برخه ده؛ unmapped self-report د coverage ناپېژندل شوې پایله جوړوي، نه clear.
فعال doctor یې د خپل روان ملاقات له لارې په موجود allergy PATCH کې review/map کوي؛
د clinician review پرته patient خپله clinical راپور نه تاییدوي. Duplicate substance/kind `409` دی.
د self-report لپاره appointment نه جوړوو؛ actor او وخت د record او atomic audit له لارې ساتل کېږي.

CareAssignment د کاروونکي پخوانۍ پرېکړې له مخې لا ځنډېدلی دی. Portal نورو ډاکټرانو ته نوی عمومي clinical لاسرسی نه ورکوي.
Patient self-booking او clinical cross-doctor sharing په دې پړاو کې نه دي. ټولې دوايي پایلې simulated او
د حقیقي ناروغ د درملنې لپاره نامناسبې دي. Patient link د pharmacy memberships څخه جلا model دی.
