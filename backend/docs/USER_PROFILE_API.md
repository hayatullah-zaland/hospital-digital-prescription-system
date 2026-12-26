# د کاروونکو پروفایل، پاسورډ او ړنګول

د ۲۰۲۶-۱۲-۲۶ وروستی ترتیب: د ټولو حسابونو OTP د اډمین مرکزي ایمیل ته ځي؛ اخیستونکی د سرور PASSWORD_RESET_ADMIN_EMAIL دی. اډمین هویت تاییدوي او د سم حساب کوډ ورکوي. Login → Forgot password هم د لینک پر ځای ایمیل/OTP/نوی پاسورډ کاروي؛ تفصیل په PASSWORD_RECOVERY_PS.md کې دی. د Resend پټه کیلي تنظیم شوه او د اړیکې یوه حقیقي ازموینه provider ومنله؛ Inbox ته رسېدل جلا تایید غواړي.

نېټه: ۲۰۲۶-۱۲-۱۹

## بشپړ شوی کار

د همدې ورځې وروستی UI سمون: د خپل حساب فورمه اوس انځور، نوم، تخلص او ایمیل
ښيي؛ د پاسورډ فورمه اختیاري پرانیستل کېږي. د اډمین پروفایل د تماس اضافي خانې
لري. خپل ساده Save پخوانی phone/address ساتي او موجود API کاروي. پروفایل د
navbar او د sidebar په سر کې له ګډ AuthContext څخه تازه کېږي.

هر login لرونکی کاروونکی خپل نوم، تخلص، ایمیل، تلیفون، پته او انځور سمولای
شي. د User حساب د اړیکې معلومات د Patient طبي/portal تماسونو جلا معلومات دي؛
طبي ریکارډونه په دې فورمه نه بدلېږي. پخوانی `name` هماغسې ساتل شوی؛ پخواني
بشپړ نومونه په اتومات نه وېشل کېږي. `lastName` اختیاري نوی field دی.

اډمین د `Users → Edit profile` له لارې د کاروونکي معلومات سموي، پاسورډ یې
reset کوي او غیر اډمین حساب ړنګوي. د اډمین خپل پاسورډ د `My account` له
لارې بدلېږي. رول، pharmacy membership او patient link جلا اداره کېږي.
د دې پړاو له لارې role escalation یا د طبي لاسرسي اجازه نه ورکول کېږي.

## API

ټولې لارې Bearer token او `Cache-Control: no-store` غواړي.

| Method | Route | اجازه |
| --- | --- | --- |
| GET | `/api/auth/me/profile` | خپل بشپړ پروفایل |
| PATCH | `/api/auth/me/profile` | خپل پروفایل او د خپل پاسورډ تایید |
| POST | `/api/auth/me/password/otp` | خپل پاسورډ تایید او ایمیل ته کوډ غوښتل |
| PATCH | `/api/auth/me/password` | د ایمیل کوډ په تایید خپل پاسورډ بدلول |
| GET | `/api/auth/users/:id/profile` | یوازې اډمین |
| PATCH | `/api/auth/users/:id/profile` | اډمین، خپل پاسورډ او دلیل |
| PATCH | `/api/auth/users/:id/password` | اډمین د بل کاروونکي پاسورډ reset کوي |
| DELETE | `/api/auth/users/:id` | اډمین غیر اډمین حساب ړنګوي |

GET profile د `user` لاندې دا fields ورکوي:
`id,name,lastName,email,phone,address,avatar,role,isActive,profileVersion,createdAt`.
Password، history، hash او authVersion نه ورکوي. خپل login/getMe یوازې
`lastName/avatar` د موجودوالي په صورت کې زیاتوي؛ د بل کاروونکي عکس عام directory
یا user list ته نه ځي. په پروفایل کې د سرور له خوا ټاکل شوی role یوازې لوستل کېږي.

د پروفایل PATCH بشپړ editable form لېږي؛ اختیاري خانې په `""` پاکېږي:

```json
{
  "name": "Fictional Ahmad",
  "lastName": "Zaland",
  "email": "patient.demo@example.test",
  "phone": "+93700000000",
  "address": "Fictional address",
  "avatar": "",
  "version": 0,
  "password": "ExamplePassphrase123!"
}
```

`version` د تازه GET له `profileVersion` څخه واخلئ، د پخواني status endpoint
`authVersion` ورسره مه ګډوئ. د اډمین PATCH ته `reason` هم اضافه کړئ؛ password
د اډمین خپل اوسنی پاسورډ دی. نامعلوم fields رد کېږي. تلیفون تش یا د اختیاري +
سره ۷–۱۵ شمېرې دی. نوم ۲–۱۰۰، تخلص ۰–۱۰۰، پته ۰–۳۰۰ plain-text توري دي.

د خپل پاسورډ د بدلولو مخکې `POST /api/auth/me/password/otp` ته اوسنی `password`،
د profile `version` او اختیاري `language` ولېږئ. له بریالي ځوابه challenge واخلئ،
او کوډ له اډمین څخه واخلئ. بیا د پاسورډ بدلولو body:

```json
{
  "password": "ExamplePassphrase123!",
  "newPassword": "AnotherPassphrase456!",
  "version": 0,
  "challenge": "CHALLENGE_FROM_RESPONSE",
  "otp": "CODE_FROM_ADMINISTRATOR"
}
```

نوی پاسورډ لږ تر لږه ۱۲ توري او تر ۷۲ UTF-8 بایټو پورې وي. تشې نه ترې لرې
کېږي. د بل حساب د اډمین reset ته `reason` ورزیات او `challenge`/`otp` ترې لرې کړئ. دا د login شویو حسابونو change
او د اډمین تایید شوی reset دی؛ د عام forgot-password/email recovery د جلا
بهیر او د ایمیل خدمت د تنظیم لپاره [PASSWORD_RECOVERY_PS.md](PASSWORD_RECOVERY_PS.md) وګورئ.
اډمین باید د حساب مالک په جلا ډول وپېژني او نوی پاسورډ په مناسب شخصي ډول ورکړي.
د بل حساب admin reset په اتومات email نه استوي او د بل login پر وخت forced password change نه لري؛ د خپل حساب بدلون اوس د ایمیل OTP غواړي.

DELETE body:

```json
{
  "password": "ExamplePassphrase123!",
  "reason": "Fictional duplicate account",
  "version": 0
}
```

دا soft deletion دی: `deletedAt` ټاکي، حساب inactive کوي، authVersion زیاتوي،
avatar پاکوي او له Users لېست څخه یې لرې کوي. اصلي User ID، ایمیل، نوم او
تاریخ ساتي، څو prescriptions/messages/audit اړیکې ماتې نه شي. ایمیل نه خلاصوي،
فزیکي پاکول یا قانوني data erasure نه دی. عادي status endpoint یې بیا نه فعالوي.
نه ځان او نه بل اډمین حساب ړنګېږي. د حذف شوې هویت پخواني پیغامونه/اسناد پاتې کېږي.

## انځور او sessions

Frontend د PNG/JPEG تر ۵MB فایل مني، منځ یې مربع crop کوي او ۱۹۲×۱۹۲ JPEG
ته یې بیا رسموي؛ metadata نه نقلوي. Backend یوازې محدود PNG/JPEG base64 data
URL مني، تر ۸۰KiB decoded اندازې، canonical base64 او د فایل ابتدایي signature
سره. PNG dimensions هم تر ۵۱۲ پورې محدودېږي. دا د عکس بشپړ server decoder یا
malware scanner نه دی؛ خراب فایل ښايي په browser کې تصویر ونه ښيي. SVG او
بهرني URL نه منل کېږي. انځور په User document کې `select:false` ساتل کېږي؛ نوی
فولډر، فایل upload server یا package نه دی اضافه شوی. د `/api/auth` JSON حد
۱۶۰KiB دی، نورې لارې پخوانی حد ساتي.

د پاسورډ او ایمیل بدلون د همدې حساب authVersion زیاتوي؛ ټول پخواني sessions
له راتلونکي request څخه باطل دي. د اډمین reset د اډمین خپل session نه بندوي.
یوازې نوم/عکس/تماس بدلول session نه بندوي. عکس او پاسورډ په localStorage کې نه ساتل کېږي.

User save د Mongoose optimistic concurrency له لارې profileVersion/history
او authVersion له هماغه سند سره یوځای ساتي. هممهاله target بدلونونه stale
غوښتنې ته 409 ورکوي. د اډمین د تایید لوستل او د بل User save ګډ transaction
نه دي؛ د actor هممهاله revoke پر وړاندې د څو سندونو atomic تضمین نه لري.
له مخکې روان requests په بېرته ګرځېدونکي ډول نه لغوه کوي.

پاسورډ/انځور/شخصي profile متن audit ته نه نقلېږي؛ یوازې actor، action، target،
version، وخت او د اډمین دلیل ثبتېږي. Audit history د موجود ګډ admin list برخه ده.
نوي actions: `user_profile_updated`, `user_password_changed`, `user_password_reset`, `user_deleted`.

د تایید بدلونونو حد په هر process کې د هر حساب لپاره په ۱۵ دقیقو کې ۲۰ هڅې
دی. د ناسم اوسني پاسورډ 403 ځواب login نه ختموي. اصلي session 401 login ختموي.
دا د ګډو instances لپاره distributed rate limiter نه دی.

## لاسي ازموینه

۱. Backend بیا چالان او frontend تازه کړئ؛ موجوده .env یا DB مه پاکوئ.
۲. په خیالي patient حساب `My account` پرانیزئ؛ تخلص، تلیفون، پته او انځور ورکړئ.
۳. خپل پاسورډ ولیکئ او `Save profile` ووهئ. Header باید نوم/انځور تازه کړي؛ refresh یې وساتي.
۴. ناسم اوسنی پاسورډ ورکړئ؛ خطا ښکاري، معلومات نه بدلېږي او login پاتې وي.
۵. په `Change password` کې اوسنی پاسورډ ولیکئ او `Send verification code` ووهئ؛ اډمین ته لېږل شوی کوډ، نوی پاسورډ او تکرار یې ولیکئ. `Verify and change password` باید بیا login ته یوسي. حقیقي ایمیل لومړی تنظیم غواړي؛ [د OTP لارښود](PASSWORD_RECOVERY_PS.md).
۶. زوړ پاسورډ باید ناکام او نوی بریالی شي. په دوهم browser کې پخوانی token هم باید 401 شي.
۷. اډمین `Users → Edit profile` کې د بل حساب نوم/تماس سم کړي؛ خپل پاسورډ او دلیل ولیکي.
۸. د بل حساب پاسورډ reset کړي؛ د هغه token باطلېږي، د اډمین login پاتې کېږي.
۹. د خیالي غیر اډمین حساب `Delete user` کې دلیل، د اډمین پاسورډ او checkbox ورکړئ.
۱۰. حساب باید له لېست څخه لرې شي، login یې بند شي، پخواني ریکارډونه پاتې وي.
۱۱. د دوو خلاصو فورمو لومړی save بریالی او دوهم stale save باید 409 شي؛ `Reload profile` ووهئ.
۱۲. درې ژبې، light/dark، موبایل او د انځور Remove وازمویئ. ترتیب LTR ثابت دی.

Postman کې هم پورته GET/PATCH/DELETE وکاروئ. یو عادي user د بل حساب admin
لارو ته 403 اخلي. د رول، isActive، password hash یا history د profile PATCH له
لارې لېږل 400 دي. حقیقي رازونه، د ناروغ معلومات او عکسونه د ډیمو لپاره مه کاروئ.

## د ازموینو پایله

د ۲۰۲۶-۱۲-۱۹ بشپړ backend run: **۴۸۵ بریالۍ، صفر ناکامې**، د نوي module ۱۱
ازموینې پکې شاملې دي. ټولې جلا موقتي MongoDB کاروي. Focused browser run:
**۳۸ بریالۍ** (`profile`, `auth`, `accounts`, `appearance`)؛ mocked API کاروي.
Production build بریالی دی؛ د موجود لوی bundle advisory warning لا شته.
د desktop dark او ۳۲۰px mobile screenshots بڼه هم کتل شوې ده.

```text
cd backend
node --test --test-concurrency=2
cd ../frontend
npx playwright test profile.spec.js auth.spec.js accounts.spec.js appearance.spec.js
npm run build
```

که Vite مخکې فعال وي، د `PLAYWRIGHT_BASE_URL` ارزښت د هغه URL ته وټاکئ، څو
د دوهم dev server lock خطا رانشي. په دې run کې موجود localhost:5173 کارول شوی؛
د کاروونکي dev server نه دی بند شوی او اصلي DB ته د ازموینې معلومات نه دي لیکل شوي.
