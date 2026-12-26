# د هېر شوي پاسورډ بېرته جوړول

نېټه: ۲۰۲۶-۱۲-۲۶

## په خپل حساب کې د پاسورډ بدلولو OTP

دا د **My account → Change password** نوې طریقه ده. د لاندې هېر شوي پاسورډ لینک جلا بهیر دی؛ دواړه د ثبت شوي ایمیل مالکیت تاییدوي.

۱. خپل حساب پرانیزئ او **Change password** ووهئ.
۲. اوسنی پاسورډ ولیکئ؛ **Send verification code** ووهئ.
۳. د حساب ثبت شوی ایمیل او Spam برخه وګورئ. شپږ عددي کوډ یوازې همدې ایمیل ته لېږل کېږي؛ په فورمه کې د بل ایمیل ټاکل نه شته.
۴. کوډ، نوی پاسورډ او د نوي پاسورډ تکرار ولیکئ. **Verify and change password** ووهئ.
۵. له بریا وروسته ټولې پخوانۍ ناستې باطلېږي؛ په نوي پاسورډ بېرته ننوځئ.

کوډ پنځه دقیقې او پنځه د تایید هڅې لري. له یوې دقیقې وروسته بل کوډ غوښتلای شئ؛ نوی کوډ پخوانی باطلوي. Refresh یا د بل browser/session کارول نوی کوډ غواړي. کوډ، پاسورډ او challenge په browser storage کې نه ساتل کېږي. د تایید فورمه ناسم کوډ او پټ پاسورډونه له خطا وروسته تشوي.

**د ایمیل خدمت لا نه دی تنظیم شوی:** هماغه لاندې Resend تنظیم اړین دی. تر تنظیم مخکې API د 503 روښانه ځواب ورکوي او پاسورډ نه بدلوي؛ ازموینې خیالي ایمیل خدمت کاروي. د provider منل د Inbox رسېدل نه تضمینوي.

د اډمین له خوا د **بل کاروونکي** موجود password reset د اډمین په خپل پاسورډ او ثبت شوي دلیل خوندي پاتې دی؛ OTP نه غواړي. اډمین خپل پاسورډ له همدې OTP لارې بدلوي. دا د ټول سیستم دوه‌پړاویزه ننوتنه نه ده؛ د profile د ایمیل بدلولو پخوانۍ اجازه لا د اوسني پاسورډ تایید غواړي.

### په Postman کې

د خپل حساب Bearer token وکاروئ؛ `version` د `GET /api/auth/me/profile` له `profileVersion` څخه واخلئ.

```http
POST /api/auth/me/password/otp
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{"password":"YOUR_CURRENT_PASSWORD","version":0,"language":"ps"}
```

بریالی ځواب `challenge`, `expiresIn: 300`, `resendAfter: 60` لري؛ اصلي کوډ یوازې ایمیل ته ځي. بیا:

```http
PATCH /api/auth/me/password
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{"password":"YOUR_CURRENT_PASSWORD","version":0,"challenge":"CHALLENGE_FROM_RESPONSE","otp":"CODE_FROM_EMAIL","newPassword":"YOUR_NEW_PASSWORD"}
```

لږ تر لږه ۱۲ توري، تر ۷۲ UTF-8 bytes پورې نوی پاسورډ وکاروئ. بې کوډه پخوانی PATCH payload نور کار نه کوي. ناسم/ختم/پنځه ځله هڅول شوی کوډ 403 دی؛ زوړ یا باطل session 401 دی. د بل کوډ تر غوښتلو مخکې یوه دقیقه تم شئ؛ 429 حد په frontend او backend دواړو کې شته.

### د ساتنې حدود

د `PasswordChangeOtp` جلا collection یوازې bcrypt hash ساتي؛ TTL پاکول لري او په بیک‌اپ/restore کې نه شاملېږي. هڅې په DB کې په اټومي ډول شمېرل کېږي؛ پاسورډ، audit او د کوډ مصرف په یوه transaction کې بشپړېږي. د حساب/ایمیل/ناستې/نسخې بدلون کوډ بې‌اعتباره کوي. د همدې برخې اوسنی عمومي حد په هر process کې د هر حساب ۲۰ غوښتنې په ۱۵ دقیقو کې دی؛ دا د څو سرورونو ګډ distributed limiter نه دی. حقیقي ایمیل لا نه دی ازمویل شوی.

### د OTP د بدلون ازموینې

د ۲۰۲۶-۱۲-۲۶ اړوند backend ازموینې **۴۶/۴۶** بریالۍ دي (`passwordRecoveryController`, `profileController`, `databaseBackup`)؛ خیالي ایمیل او جلا موقتي MongoDB کاروي. د profile/recovery browser ازموینې **۲۰/۲۰** بریالۍ دي؛ ناسم کوډ، بې تنظیمه ایمیل، د تکراري لېږلو مخنیوی، پټ معلومات، admin reset او درې ژبې/۳۲۰px موبایل رانغاړي. Production build هم بریالی دی؛ د مخکېني لوی bundle خبرداری لا شته. دا د حقیقي ایمیل رسېدلو ازموینه نه ده.

## اوسنی حالت

کوډ او درې‌ژبنۍ پاڼې جوړې دي. کاروونکي وویل چې د ایمیل خدمت حساب نه لري؛ نو حقیقي ایمیل لېږل لا نه دي فعال شوي. تر تنظیم مخکې پاڼه روښانه پیغام ښيي او د ایمیل د لېږلو جعلي بریا نه اعلانوي. موجود اډمین لا هم د **Users → کاروونکی → Password** له لارې، د خپل پاسورډ په تایید او د دلیل په ثبت، د بل کاروونکي پاسورډ بدلولای شي.

## ۱. د کاروونکي بهیر

۱. په Login پاڼه کې **Forgot password?** ووهئ.
۲. که د ایمیل خدمت فعال وي، د خپل حساب ایمیل ولیکئ او **Send reset link** ووهئ.
۳. Inbox او Spam وګورئ. د محرمیت لپاره سیستم نه وایي چې دا ایمیل په DB کې شته که نه.
۴. په ایمیل کې لینک پرانیزئ. لینک تر ۱۵ دقیقو معتبر دی او یوازې یو ځل کار کوي.
۵. نوی پاسورډ او تکرار یې ولیکئ؛ لږ تر لږه ۱۲ توري او تر ۷۲ UTF-8 bytes پورې. د پښتو او دري توري تر یوه byte زیات ځای نیسي.
۶. **Reset password** ووهئ. له بریا وروسته **Back to sign in** ووهئ او په نوي پاسورډ ننوځئ. اتومات Login نه کېږي؛ پخوانۍ ناستې باطلېږي.

نوی لینک پخوانی باطلوي. که لینک مو خلاص کړ او پاڼه مو Refresh کړه، د لینک پټ token د محرمیت لپاره له address bar پاک شوی وي؛ له خپل ایمیل څخه یې بیا پرانیزئ. یوازې د لینک GET پرانیستل پاسورډ نه بدلوي.

## ۲. د ایمیل خدمت چمتو کول

دا پروژه د **Resend HTTPS API** کاروي؛ نو نوی npm dependency نه غواړي. د Render وړیا خدمت عادي SMTP بندرونه بندوي، خو د HTTPS ایمیل API کارولای شو.

۱. په [Resend](https://resend.com) کې خپل حساب جوړ او خپل ایمیل تایید کړئ.
۲. د ټولو اصلي کاروونکو لپاره خپل د لېږلو domain په Resend کې تایید کړئ او د هماغه domain لېږونکی ایمیل وټاکئ. په دې پروژه کې `PASSWORD_RESET_FROM` یو ساده ایمیل دی، لکه `recovery@your-domain.example`؛ display name مه ورزیاتوئ.
۳. د API Keys له برخې څخه یوازې **Sending access** کیلي جوړه کړئ؛ که شونې وي، خپل لېږونکي domain ته یې محدوده کړئ.
۴. کیلي یوازې په محلي ignored `.env` او د Render په Environment کې وساتئ. کیلي په چټ، frontend، GitHub، screenshot یا عام سند کې مه شریکوئ.

د Resend ازمایښتي `onboarding@resend.dev` لېږونکی یوازې د Resend حساب خپل ایمیل ته د لومړنۍ ازموینې لپاره دی؛ د ټولو کاروونکو د پاسورډونو لپاره بدیل نه دی. که دا محدود ازمایښت کاروئ، د سیستم د خپل حساب ایمیل هم باید هماغه ستاسو حقیقي ایمیل وي. هېڅ موجود حساب یا ایمیل په اتومات ډول نه بدلول کېږي.

## ۳. محلي تنظیم

د backend موجود `.env` ته دا درې نومونه ورزیات کړئ؛ دا بېلګه placeholder لري، حقیقي کیلي نه ده:

```dotenv
RESEND_API_KEY=YOUR_PRIVATE_RESEND_KEY
PASSWORD_RESET_FROM=recovery@your-verified-domain.example
PASSWORD_RESET_APP_URL=http://localhost:5173
```

د frontend حقیقي محلي port وکاروئ او backend بیا چالان کړئ. د `PASSWORD_RESET_APP_URL` ارزښت یوازې origin وي: path، query، fragment او د ننوتلو معلومات مه ورزیاتوئ. په production کې HTTPS حتمي دی؛ محلي HTTP یوازې localhost/127.0.0.1 ته منل کېږي.

د `RESEND_API_KEY` حقیقي ارزښت د Resend له خوا په `re_` پیلېږي. د کیلي او لېږونکي د لیکنې سم شکل یوازې د تنظیم موجودیت ثابتوي؛ د domain تایید، د خدمت quota، deliverability او د inbox ترلاسه کېدل جلا دي.

## ۴. په Render کې فعالول

۱. د موجود `bost` خدمت Environment خلاص کړئ.
۲. `RESEND_API_KEY` او `PASSWORD_RESET_FROM` د خپلو حقیقي خوندي ارزښتونو سره تنظیم کړئ.
۳. د لینک لپاره `PASSWORD_RESET_APP_URL=https://bost-lt3e.onrender.com` وټاکئ. که دا نه وي ټاکل شوی، د Render باوري `RENDER_EXTERNAL_URL` کارول کېږي. د ادرس د بدلون پر مهال explicit ارزښت هم نوی کړئ.
۴. Save/Deploy وکړئ. د خدمت حساب یا کیلي له تنظیم پرته کوډ په خپله ایمیل نه شي لېږلای.
۵. Login → Forgot password ته لاړ شئ. فورمه باید فعاله وي؛ بیا یوازې د خپل حساب د ایمیل په غوښتنه حقیقي ازموینه وکړئ.

د دې فیچر د جوړولو پر مهال هېڅ حقیقي ایمیل نه دی لېږل شوی، موجود حساب نه دی reset شوی، د ایمیل خدمت حساب نه دی جوړ شوی او پټه کیلي نه ده تنظیم شوې.

## ۵. د Postman ازموینه

دا لارې عامې دي او د Login token نه غواړي. خپل سرور URL وکاروئ.

`GET /api/auth/recovery-status` یوازې `enabled: true/false` ورکوي؛ کیلي یا د لېږونکي ایمیل نه خپروي. که غیر فعال وي، لومړی پورته تنظیم بشپړ کړئ.

`POST /api/auth/forgot-password`:

```json
{
  "email": "your-real-account-email@example.com",
  "language": "ps"
}
```

`language` اختیاري دی؛ `en`، `ps` او `fa` منل کېږي. د فعال، ناموجود، بند او حذف شوي حساب لپاره HTTP 202 او یو شان عمومي پیغام راځي. HTTP 202 د ایمیل inbox ته رسېدل نه تضمینوي. خدمت چې تنظیم نه وي، هر ایمیل ته 503 ورکوي. د provider ناکامي په عمومي server log کې ثبتېږي؛ شخصي ایمیل، token او کیلي نه چاپېږي.

`POST /api/auth/reset-password`:

```json
{
  "token": "THE_64_HEX_CHARACTERS_FROM_YOUR_EMAIL_LINK",
  "newPassword": "YOUR_NEW_PRIVATE_PASSPHRASE"
}
```

دا دواړه placeholder ارزښتونه په خپل محلي Postman کې بدل کړئ؛ حقیقي token یا پاسورډ مه شریکوئ. بریالی ځواب HTTP 200 دی. پخوانی/ناسم/ختم شوی لینک 400 ورکوي. د بریالي reset وروسته زوړ پاسورډ او زاړه Bearer tokens باید ونه منل شي؛ نوی پاسورډ باید Login وکړي.

## ۶. د جوړښت او امنیت مهمې خبرې

- نوی `PasswordRecovery` model په موجود `models` فولډر کې دی؛ هر User یوازې یو ریکارډ لري. په DB کې د ۳۲ تصادفي bytes لینک SHA-256 hash ساتل کېږي، خام token نه ساتل کېږي.
- د فعالې غوښتنې د بیا لېږلو وقفه یوه دقیقه ده. د هر IP لپاره په ۱۵ دقیقو کې پنځه forgot او لس reset هڅې منل کېږي. دا in-memory محدودوونکي دي؛ د څو سرورونو ګډ distributed محدودوونکی نه دی.
- ایمیل یوازې د DB ثبت شوي ادرس ته ځي؛ client د بل recipient یا return URL اجازه نه لري. د لینک origin له باوري environment اخلو، د request Host/Origin څخه نه.
- ایمیل په HTTP ځواب پسې په شالید کې لېږل کېږي؛ د معلوم او نامعلوم حساب ځواب یو شان دی او لږ تر لږه لنډ ځنډ لري. دا د ټولو احتمالي timing توپیرونو رسمي تضمین نه دی.
- د provider له تایید مخکې لینک د کار وړ نه دی. که provider ناکام شي، هماغه token پاکېږي. که بهیر د restart پر مهال پرې شي، ممکن ایمیل ونه رسېږي؛ تر وقفې وروسته نوی لینک وغواړئ. دوامدار delivery queue، webhook او اتومات retry په دې پړاو کې نشته.
- په token کې د ایمیل، role یا طبي معلوماتو پر ځای یوازې تصادفي راز وي. د ایمیل په متن کې طبی معلومات او د ناروغ نوم نه لېږل کېږي. open/click tracking د امنیتي ایمیلونو لپاره بند وساتئ.
- ریښتینی لینک token د URL په `#fragment` کې ساتي؛ browser یې HTTP path/query یا referrer ته نه لېږي. پاڼه یې له address bar پاکوي او یوازې په حافظه کې یې ساتي؛ نه په localStorage او نه په sessionStorage کې.
- د لینک وخت، `sent` حالت، د حساب فعالیت، هماغه ایمیل او `authVersion` ټول د سرور له خوا چک کېږي. د حساب بندول، حذفول، د ایمیل یا پاسورډ بدلول پخوانی لینک بې اعتباره کوي.
- د پاسورډ بدلون، `authVersion` زیاتول، `user_password_recovered` audit او د لینک مصرف په یوه MongoDB transaction کې کېږي. د بشپړ reset لپاره replica set پکار دی. د هممهاله reset غوښتنو یوازې یوه بریالۍ کېږي. د `profileVersion` زیاتېدل زاړه د profile فورمې هم تازه لوستلو ته اړ کوي.
- پخوانۍ ناستې د `authVersion` د بدلون له امله سمدستي بې اعتباره کېږي. signed prescriptions، role او طبي ریکارډونه نه بدلېږي.
- د بیک‌اپ وسیله `passwordrecoveries` نه نقلوي؛ restore باید پخوانی د پاسورډ لینک بېرته فعال نه کړي. `.env` او د ایمیل کیلي هم په بیک‌اپ کې نشته.

سرچینې: [د Resend ایمیل API](https://resend.com/docs/api-reference/emails/send-email)، [د کیلي محدودې اجازې](https://resend.com/docs/dashboard/api-keys/permissions)، [د Resend رسمي ازمایښتي لېږونکي محدودیت](https://github.com/resend/resend-skills/blob/main/skills/resend/SKILL.md)، [د Render بهرنیو اړیکو محدودیت](https://render.com/docs/outbound-connections).

## ۷. بشپړې شوې ازموینې

**۱۵ نوې recovery backend ازموینې، ۶۹ اړوندې auth/profile/backup backend ازموینې او ۲۱ بېلابېلې auth/recovery browser ازموینې** بریالۍ شوې. د وروستي ژبني سمون وروسته درې د ژبو/موبایل ازموینې بیا بریالۍ شوې؛ production build هم بریالی دی. د پخواني لوی JavaScript bundle خبر لا پاتې دی.

ازموینو خپل موقتي replica set او د Resend HTTP mock کارولي؛ حقیقي ایمیل او اصلي DB ته لاسرسی نه و. د لینک بیا کارول، وخت تېرېدل، د حساب بندېدل/حذف/د ایمیل بدلون، د پخوانیو ناستو رد، زاړه legacy حسابونه، concurrent reset، د ناکام audit rollback، provider failure، request limits او له بیک‌اپ څخه د recovery tokens ایستل وازمویل شول. د حقیقي ایمیل رسېدل د خدمت له تنظیم وروسته جلا ازموینه غواړي.
