# Login، Session او Logout — ساده پښتو لارښود

تازه کول: ۲۰۲۶-۱۲-۲۲

## حسابونه یوازې اډمین جوړوي

عامه Signup پاڼه، لینک او `POST /api/auth/signup` لرې شوي دي؛ پخوانی API
اوس `404` ورکوي. موجود حسابونه او Login نه دي حذف شوي. اډمین په Users کې
Create user account کاروي، یا له خپل Bearer token سره `POST /api/auth/users`
ته name، email، password او role لېږي. بې‌ټوکنه غوښتنه `401` او غیرadmin
غوښتنه `403` ده. د جوړېدو ځواب `201` او `user` لري؛ د اډمین token نه بدلوي.
همدا لاره د patient حساب هم جوړوي؛ د ناروغ طبي ریکارډ جلا ثبتېږي.

که DB په بشپړ ډول نوی وي او اډمین نه لري، لومړی اډمین د باوري DB مسؤول
له کنټرول شوې لومړنۍ تنظیمونې غواړي. عامه bootstrap لاره نه شته. موجود
اډمین مه حذفوئ؛ د نورو حسابونو لپاره هماغه اډمین وکاروئ.

اړوند تایید: د auth/backend ټولې ۴۶ ازموینې او د Login، Users، Doctors او
بڼې ۵۲ جلا browser cases په هدفمند اجراوو کې بریالي شول. د زړو Login
سرلیکونو تمې د اوسني فورم سره برابرې او هماغه دوه cases بیا وچلېدل.
Production build هم بریالی دی؛ بشپړ project suite بیا نه دی چلول شوی.

هر بریالی signin اوس خپل `AuthSession` لري. د هماغه login token د `sid`
په وسیله session ته نښلي. له logout وروسته هماغه session بندېږي او token
بیا protected لارو ته لاسرسی نه لري. د حساب نور loginونه فعال پاتې کېږي.

## ۱. Session څه شی دی؟

Session د یوه login ریکارډ دی، لکه په Postman یا یوه وسیله کې ننوتل.
په MongoDB کې `authsessions` collection دا معلومات ساتي:

| Field | معنا |
| --- | --- |
| `user` | د User حساب ID |
| `lastActivityAt` | د Login یا وروستي څرګند فعالیت وخت |
| `expiresAt` | د وروستي فعالیت ۳۰ دقیقې وروسته د ناستې پای |
| `revokedAt` | د logout وخت؛ په فعال session کې `null` |
| `createdAt` / `updatedAt` | د ریکارډ د ثبت او بدلون وختونه |

خام token او password په دې collection کې نه ساتل کېږي. JWT د `id`،
`sid`، `iat` او `exp` معلومات لري او د `HS256` په وسیله لاسلیک کېږي.
د هر signin نوی session ID د هماغه حساب tokenونه له یو بل څخه جلا کوي.

## د بې‌فعالیتۍ نوی چلند

ناسته له ۳۰ دقیقو بې‌فعالیتۍ وروسته بندېږي. Frontend د کاروونکي باوري
keyboard، pointer، click، wheel او touch پېښې څاري؛ یوازې خلاصه پاڼه، mousemove،
visibility/focus، اتومات خبرتیاوې او نور API لوستل وخت نه اوږدوي. له ۲۸ دقیقو
وروسته غیر مزاحم خبرداری او «کار ته دوام ورکړئ» تڼۍ ښکاري؛ فورم نه پاکېږي.

JWT لا هم یو ساعت اعتبار لري، خو مجاز فعالیت یې مخکې له ختمېدو تازه کوي.
په فعال کار کې د ناستې لپاره ټاکلی یو ساعته وروستی حد نشته. هره خوندي لاره
بیا هم session، idle deadline، revokedAt، فعال User او authVersion ګوري.
ختم، لغوه یا د بند شوي حساب token د activity له لارې بېرته نه فعالېږي.

```http
POST /api/auth/activity
Authorization: Bearer <current-token>
Content-Type: application/json

{"idleForMs": 0}
```

`idleForMs` له وروستۍ پېښې څخه تېرې شوې ۰–۶۰۰۰۰ میلی‌ثانیې دي. نور فیلډونه
او query نه منل کېږي. دا route د انسان د هویت ثبوت نه دی؛ د مجاز client څرګند
activity signal دی. سرور د خپلې نېټې له مخې وخت حسابوي؛ زاړه یا هممهاله requests
نوی وخت نه شاته کوي. ځواب `token` او `session: {id, lastActivityAt, expiresAt}` لري.
همدا session معلومات په signin او `/api/auth/me` کې هم ورکول کېږي.

Frontend نوی فعالیت تر نږدې ۳۰ ثانیو پورې یوځای کوي؛ که نوی فعالیت نه وي،
activity request نه لېږي. د ځواب JWT خوندي کاروي؛ عادي لیکنې په پټه نه تکراروي.
د Local Storage په `hospital-rx-session` کې یوازې token او د ناستې وخت/ID ساتل
کېږي، پاسورډ یا د فورم معلومات نه پکې ثبتېږي. Refresh هماغه پاتې وخت ساتي.
د یوه browser په ټبونو کې activity، نوی token او logout همغږي کېږي. بېلې وسیلې
خپلې ناستې لري. که ذخیره بنده وي، په اوسني ټب کې کار کوي؛ د ټبونو همغږي نه لري.

که شبکه ناکامه شي، خبرداری ښکاري؛ له وروستي تایید شوي server deadline څخه
وروسته حتی محلي فعال ټب وځي. د browser له خوب/بیا ښکاره کېدو وروسته وخت بیا
ګوري، نو ځنډېدلی timer ناسته نه راژوندۍ کوي. د پخوانیو session ریکارډونو لپاره
چې lastActivityAt نه لري، createdAt د ۳۰ دقیقو د پیل وخت ګڼل کېږي.

Postman خپله انساني فعالیت نه لېږي: د فعال token په وسیله پورته POST ازمویلای
شئ، نوی token د راتلونکو غوښتنو لپاره وکاروئ. یوازې پرله‌پسې GET ناسته نه اوږدوي.

د ۲۰۲۶-۱۲-۲۲ تایید: د backend ټولې ۴۹۹ ازموینې بریالۍ شوې. د frontend
۴۵۷ جلا browser ازموینې د بشپړ پوښښ او هدفمنو بیا ازموینو له لارې بریالۍ شوې.
لومړني پراخ چک کې د ګډ navbar زړې mock تمې او عمومي status/شمېرو selectors
سم شول؛ د ناروغانو یا نسخو اجازې نه دي پراخې شوې. د چټ تڼۍ ثابت پلنوالی د
ژبې په بدلېدو کې د Navbar د خوځېدو پخوانۍ ستونزه هم حل کوي.
د مجازي ساعت ازموینې ۸۰ دقیقې فعال کار، د نیمګړي فورم ساتل، ۲۸ دقیقو خبرداری،
۳۰ دقیقو وتل، Refresh، د شبکې ناکامي او د دوو ټبونو همغږي تاییدوي.
Production build بریالی دی؛ د bundle د لوی حجم پخوانۍ خبرتیا لا پاتې ده.

د JWT یا session له اعتبار څخه چې کوم یو لومړی ختم شي، لاسرسی بندېږي.
MongoDB د TTL index په وسیله ختم شوي sessions وروسته پاکوي؛ دا background
پاکول سمدستي نه وي. `protect` د نېټې چک په هره غوښتنه کې سمدستي کوي.

## ۲. کوم فایلونه بدل شوي؟

- `models/AuthSession.js`: له User سره د session اړیکه او د اعتبار وختونه.
- `controller/authController.js`: signin session جوړوي او logout یې بندوي.
- `middleware/authMiddleware.js`: JWT، session او د User موجودیت چک کوي.
- `routes/authRoutes.js`: د logout لاره او `Cache-Control: no-store`.
- `controller/authController.test.js`: د login او logout د سم کار ازموینې.

د signin ترتیب: input validation → password چک → session او token جوړول →
session په DB کې ثبتول → ځواب. که token جوړ نه شي یا session ثبت نه شي،
signin بریالی ځواب او token نه لېږي.

د protected غوښتنې ترتیب:

```text
Bearer token → JWT signature/expiry → sid → active AuthSession → User → role → controller
```

د ساده لوستلو لپاره لومړی model، بیا `signin`، وروسته `protect` او په پای
کې `logout` ولولئ. `req.authSession` د سرور له چک څخه راځي؛ د client له
Body څخه نه اخیستل کېږي. Logout د هماغه ریکارډ `revokedAt` بدلوي.

## ۳. موجودې auth لارې

Base URL: `http://localhost:5000`.

| Method | Endpoint | موخه |
| --- | --- | --- |
| POST | `/api/auth/signin` | ننوتل، نوی session او token |
| POST | `/api/auth/logout` | د اوسني token session بندول |
| GET | `/api/auth/me` | د ننوتلي حساب معلومات |
| GET | `/api/auth/admin` | د hospital_admin د اجازې چک |
| POST | `/api/auth/users` | د اډمین له خوا حساب جوړول |

د اډمین د حساب جوړول یوازې User جوړوي؛ د token لپاره signin پکار دی. د signin ځواب خپل
پخواني `message`، `token` او `user` fields ساتي. ټول auth ځوابونه `no-store`
دي. د logout لپاره هر رول خپل معتبر token کارولای شي.

## ۴. پخواني tokenونه

له دې بدلون مخکې tokenونه `sid` نه لري. له server restart وروسته هغوی
protected لارو ته **401** ورکوي. د خپل موجود حساب په email/password یو ځل
بیا signin وکړئ او نوی token وکاروئ. د User، Patient، Doctor، Appointment
یا Prescription معلوماتو پاکولو ته اړتیا نشته.

## ۵. په Postman کې ازموینه

د Backend په Terminal کې:

```powershell
npm run dev
```

لومړی signin وکړئ. **Body → raw → JSON** وټاکئ او د خپل موجود حساب email
او password ورکړئ؛ لاندې یوازې خیالي مثال دی:

```http
POST http://localhost:5000/api/auth/signin
```

```json
{
  "email": "patient@example.test",
  "password": "ExamplePassphrase123!"
}
```

تمه: **200 OK** او `Signin successful`. له ځواب څخه `token` کاپي کړئ؛ دې ته
دلته **Token A** وایو. په لاندې غوښتنو کې **Authorization → Bearer Token**
وټاکئ او همدا token پکې واچوئ.

خپل حساب وګورئ:

```http
GET http://localhost:5000/api/auth/me
```

تمه: **200 OK** او `user` معلومات. GET ته Body مه لېږئ.

اوس په هماغه Token A logout وکړئ؛ Body نه غواړي:

```http
POST http://localhost:5000/api/auth/logout
```

تمه: **200 OK**:

```json
{
  "message": "Logout successful"
}
```

بیا هماغه Token A د `/api/auth/me` لپاره وکاروئ. تمه: **401 Unauthorized**:

```json
{
  "message": "Your session has ended. Please signin again"
}
```

له همدې token سره دوهم logout هم **401** ورکوي. د بیا کار لپاره signin
وکړئ او نوی token واخلئ. دا هماغه پخواني حساب ته نوی session جوړوي.

## ۶. دوه loginونه جلا وازمویئ

1. په یوه حساب signin وکړئ او Token A وساتئ.
2. بیا په هماغه حساب signin وکړئ او Token B وساتئ.
3. د A په وسیله `/api/auth/logout` ولېږئ؛ **200**.
4. د A په وسیله `/api/auth/me` ولېږئ؛ **401**.
5. د B په وسیله `/api/auth/me` ولېږئ؛ **200**.

Logout یوازې د هماغه token session بندوي. په Body کې د بل `sid`، `sessionId`
یا `userId` لېږل د بل login واک نه درکوي؛ اوسنی session له token اخیستل کېږي.

## ۷. خطاګانې او حدود

- ناسم password یا ناموجود حساب: **401**؛ session نه جوړېږي.
- ناسم input: **400**؛ session نه جوړېږي.
- ورک، ناسم، ختم شوی یا revoked token/session: **401**.
- session باید د هماغه JWT د User حساب وي؛ د بل حساب session نه منل کېږي.
- د DB چک یا د logout ثبت ناکامي: **500**؛ سرور بریالی logout نه اعلانوي.
  بیا غوښتنه ولېږئ. د session د چک پر ناکامۍ لاسرسی نه ورکول کېږي.
- Logout بشپړ شویو عملیاتو ته بدلون نه ورکوي. راتلونکې protected غوښتنې
  نوی session چک کوي؛ هغه request چې مخکې یې اجازه اخیستې وي ښايي پای ته ورسېږي.

Refresh-token rotation، عمومي login/failure audit او staff provisioning policy لا پاتې دي.
د لاندې ۲۰۲۶-۱۲-۰۲ برخې sessions لېست/revoke او User active حالت زیات کړي دي.
عامه ثبت د وروستۍ غوښتنې له مخې لرې شو؛ د نوو حسابونو جوړول یوازې اډمین ته دي.

## ۸. اتومات ازموینې

```powershell
npm test
```

د auth/session suite **۳۳** ازموینې لري. له **۵۳ doctor**، **۲۶ appointment**
او **۲۷ Medical Records** او **۳۶ allergies** سره ټولې **۱۷۵** بریالۍ شوې دي. د ملاقاتونو fixtures هم
د اصلي signin له لارې session لرونکي tokenونه اخلي.

ازموینې د ټولو رولونو logout، جلا loginونه، revoke/expiry، پخواني tokenونه،
د User/session اړیکه، ټول protected API groups، concurrent logout او د DB
د ناکامۍ حالتونه پوښي. هر suite خپل temporary MongoDB او خیالي معلومات
کاروي؛ د عادي application `.env` نه لولي او عادي DB نه پاکوي.

## ۹. د حساب او sessions مدیریت — ۲۰۲۶-۱۲-۰۲

Admin: `GET /auth/users?page=1&limit=10`، محدود لېست له isActive او authVersion سره؛ password/history نه ښيي.
Admin: `PATCH /auth/users/:id/status`:

```json
{
  "isActive": false,
  "version": 0,
  "password": "YOUR_CURRENT_ADMIN_PASSWORD",
  "reason": "Fictional account suspended after review"
}
```

Version د user.authVersion دی. خپل password بیا تایید کړئ. Server status، authVersion او embedded history په یوه
optimistic atomic save کې ساتي. غیرفعال حساب نه login کوي او نه له زاړه token سره protected API ته ځي.
بیا فعالول isActive:true او تازه version غواړي؛ پخواني tokens بیا نه فعالېږي، نوی signin پکار دی.
د admin حساب بندول په دې endpoint کې نه منل کېږي؛ د وروستي اډمین د accidental lockout مخه نیسي.
Role او password په دې endpoint نه بدلېږي. Password نه په audit او نه په response کې ساتل کېږي.
User.history د admin `/audit-logs` له نورو سرچینو سره یوځای دی.

هر ننوتلی حساب: `GET /auth/sessions?page=1&limit=10` یوازې خپل فعال، اوسني authVersion sessions ښيي.
`currentSessionId` د موجود token session دی. خام tokens نه لېست کېږي.
`POST /auth/sessions/:sessionId/revoke` له `{}` body سره؛ یوازې خپل session لغوه کولای شئ.
تکراري revoke ثابت revokedAt ساتي؛ د بل حساب ID ته `404` ورکوي. د خپل اوسني session لغوه کول راتلونکی request بندوي.
پخواني ریکارډونه چې authVersion نه لري د صفر په توګه منل کېږي؛ له لومړي status بدلون وروسته زاړه tokens نه منل کېږي.
هغه عملیات چې مخکې اجازه یې اخیستې وي ښايي بشپړ شي؛ راتلونکي requests نوی User/session حالت چک کوي.
