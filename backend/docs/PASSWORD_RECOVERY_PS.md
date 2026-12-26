# د پاسورډ بېرته جوړولو او OTP پښتو لارښود

نېټه: ۲۰۲۶-۱۲-۲۶ — وروستی ترتیب: ټول کوډونه د روغتون اډمین ته

## اوسنی حالت

د کاروونکي په ښکاره غوښتنه، د ټولو حسابونو OTP د روغتون د اډمین یوه عمومي ایمیل ته ځي. کاروونکی خپل د حساب ایمیل لیکي، خو کوډ له اډمین څخه اخلي. دا د اډمین په مرسته د پاسورډ بېرته جوړول دي؛ د کاروونکي خپل ایمیل ته مستقیم کوډ نه ځي.

د اډمین اخیستونکی، د Resend ازمایښتي لېږونکی او پټه کیلي محلي او په موجود Render خدمت کې تنظیم شول. د «Hospital Rx - Email connection test» حقیقي پیغام provider په HTTP 200 ومنله. دا د provider منل ثابتوي؛ Inbox ته رسېدل د ترلاسه کوونکي تایید غواړي. د اړیکې ازموینې پاسورډ نه دی بدل کړی او OTP یې نه دی مصرف کړی. اتومات کوډي ازموینې لا هم mock کاروي؛ پټه کیلي یوازې په ignored .env او Render Environment کې ساتل کېږي.

## ۱. د هېر شوي پاسورډ بشپړ بهیر

۱. په Login پاڼه کې **Forgot password?** ووهئ.
۲. د خپل حساب ثبت شوی ایمیل ولیکئ او **Send verification code** ووهئ. اوسنی پاسورډ نه غواړي.
۳. که فعال حساب موجود وي، سیستم شپږ عددي کوډ د روغتون اډمین ته لېږي. د محرمیت لپاره د موجود، ناموجود، بند او حذف شوي حساب ظاهري ځواب یو شان دی.
۴. له اډمین سره اړیکه ونیسئ. اډمین باید ستاسو هویت په مستقیم ډول تایید کړي؛ یوازې ورته نوم یا تلیفون بسنه نه کوي.
۵. اډمین په خپل Inbox یا Spam کې پیغام ګوري. ایمیل د غوښتونکي **د حساب ایمیل، د غوښتنې ډول او کوډ** لري؛ د بل کس کوډ باید درنه کړي. اډمین ته خپل نوی پاسورډ مه ورکوئ.
۶. په فورمه کې د اډمین کوډ، نوی پاسورډ او د نوي پاسورډ تکرار ولیکئ. لږ تر لږه ۱۲ توري او تر ۷۲ UTF-8 bytes پورې پاسورډ وکاروئ.
۷. **Verify and change password** ووهئ. له بریا وروسته **Back to sign in** ووهئ او په نوي پاسورډ ننوځئ. پخوانۍ ناستې نور نه منل کېږي.

کوډ پنځه دقیقې اعتبار او پنځه د تایید هڅې لري. د بل کوډ غوښتلو لپاره یوه دقیقه تم شئ؛ نوی کوډ پخوانی باطلوي. Refresh پټ معلومات نه ساتي؛ `/reset-password` کې ایمیل او لا معتبر کوډ بیا لیکلای شئ. پخواني reset لینکونه او token-only API نور نه کار کوي. له تازه کوډ سره کار وکړئ.

## ۲. په خپل حساب کې د پاسورډ بدلول

۱. **My account → Change password** پرانیزئ.
۲. اوسنی پاسورډ ولیکئ او **Send verification code** ووهئ.
۳. کوډ د روغتون اډمین ته ځي؛ د هویت له تایید وروسته یې ترې واخلئ.
۴. کوډ، نوی پاسورډ او تکرار ولیکئ؛ **Verify and change password** ووهئ.
۵. له بریا وروسته په نوي پاسورډ بیا ننوځئ. پخوانۍ ناستې باطلېږي.

دا کوډ د هماغه حساب، profile نسخه او اوسني session سره تړلی دی. په بل browser/session کې نوی کوډ وغواړئ. د حساب ایمیل او پټ معلومات په browser storage کې نه ساتل کېږي.

د اډمین موجود **Users → کاروونکی → Reset user password** د بل حساب د reset جلا لاره ده؛ د اډمین خپل پاسورډ او ثبت شوی دلیل غواړي. دغه لاره OTP نه غواړي؛ اډمین خپل حساب له دې لارې نه شي بدلولای. دا فیچر د Login لپاره دوه‌پړاویزه ننوتنه نه ده.

## ۳. لېږونکی او اخیستونکی

- `PASSWORD_RESET_FROM`: هغه ادرس چې Resend ترې ایمیل لېږي. د لومړني ازمایښت لپاره `onboarding@resend.dev` دی.
- `PASSWORD_RESET_ADMIN_EMAIL`: د اډمین مرکزي اخیستونکی. د کاروونکي ورکړی عمومي Gmail په ignored محلي `.env` او Render کې تنظیم شوی؛ په source code کې نه دی hard-code شوی.
- د فورمې `email`: یوازې د هغه حساب پېژندنه ده چې پاسورډ یې بدلېږي؛ د ایمیل اخیستونکی نه ټاکي.

Client نه شي کولای `recipient`، لېږونکی یا return URL بدل کړي. د اډمین اخیستونکی چې بدل شي، زاړه کوډونه نه منل کېږي. د حسابونو اصلي ایمیلونه او رولونه نه بدلېږي.

## ۴. د Resend حساب او حقیقي ایمیل فعالول

۱. [د Resend حساب جوړول](https://resend.com/signup) پرانیزئ. د اډمین په هماغه عمومي ایمیل حساب جوړ او ایمیل تایید کړئ.
۲. د API Keys له برخې **Sending access** کیلي جوړه کړئ. کیلي په چټ، frontend، GitHub یا screenshot کې مه شریکوئ.
۳. په Render کې د موجود `bost` خدمت **Environment** پرانیزئ او کیلي د `RESEND_API_KEY` په نوم وساتئ.
۴. لاندې موجود ارزښتونه وګورئ؛ خپل حقیقي اډمین ایمیل وکاروئ:

```dotenv
RESEND_API_KEY=YOUR_PRIVATE_RESEND_KEY
PASSWORD_RESET_FROM=onboarding@resend.dev
PASSWORD_RESET_ADMIN_EMAIL=YOUR_RESEND_ACCOUNT_EMAIL
PASSWORD_RESET_APP_URL=https://bost-lt3e.onrender.com
```

۵. Save/Deploy وکړئ. د محلي کار لپاره هماغه کیلي یوازې په backend/.env کې وساتئ او backend بیا چالان کړئ؛ محلي APP_URL د frontend origin ته وټاکئ، لکه `http://localhost:5173`.
۶. `GET /api/auth/recovery-status` باید `enabled: true` وښيي. دا یوازې د تنظیم لیکنې موجودیت ښيي؛ د provider اجازه یا Inbox رسېدل نه ثابتوي.
۷. د خپل یوه خیالي حساب لپاره له Login څخه OTP وغواړئ؛ اډمین باید په خپل حقیقي Inbox/Spam کې کوډ وویني. بیا په هماغه حساب کې کوډ او نوی پاسورډ وکاروئ. د ټولو اصلي کاروونکو پاسورډونه د ازموینې لپاره مه بدلوئ.

د Resend ازمایښتي لېږونکی یوازې د **Resend حساب خپل ایمیل** ته لېږلای شي. زموږ اوسنی مرکزي اډمین ترتیب ورسره برابر دی، که Resend حساب په هماغه اخیستونکي ایمیل جوړ شي. دا د پوهنتون لومړنی ازمایښت دی. د روغتون د خپل لېږونکي ایمیل او له دې محدودیت څخه د وتلو لپاره د خپل domain تایید او هماغه domain FROM ادرس وکاروئ. د خدمت quotas او د ایمیل رسېدل د provider پورې تړلي دي.

## ۵. په Postman کې عام Forgot password

دا لارې د Login token نه غواړي. د خپل سرور URL وکاروئ.

```http
POST /api/auth/forgot-password
Content-Type: application/json

{"email":"REGISTERED_ACCOUNT_EMAIL","language":"ps"}
```

`language` اختیاري دی؛ `en`، `ps` او `fa` منل کېږي. HTTP 202 عمومي منل شوی ځواب دی، د ایمیل Inbox ته رسېدل نه تضمینوي. د حساب موجودیت او کوډ په ځواب کې نه خپرېږي. خدمت چې نه وي تنظیم، 503 ورکوي.

د اډمین له ایمیل څخه سم کوډ واخلئ:

```http
POST /api/auth/reset-password
Content-Type: application/json

{"email":"REGISTERED_ACCOUNT_EMAIL","otp":"CODE_FROM_ADMINISTRATOR","newPassword":"YOUR_NEW_PRIVATE_PASSPHRASE"}
```

بریالی ځواب 200 دی. ناسم، ختم، مصرف شوی یا پنځه ځله هڅول شوی کوډ 400 دی. نوی Login باید په نوي پاسورډ بریالی او په زاړه پاسورډ ناکام شي.

## ۶. په Postman کې د خپل پاسورډ بدلول

د خپل حساب Bearer token وکاروئ؛ `version` د `GET /api/auth/me/profile` له `profileVersion` څخه واخلئ:

```http
POST /api/auth/me/password/otp
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{"password":"YOUR_CURRENT_PASSWORD","version":0,"language":"ps"}
```

له بریالي ځوابه `challenge` واخلئ. کوډ د اډمین له ایمیل څخه راواخلئ:

```http
PATCH /api/auth/me/password
Content-Type: application/json
Authorization: Bearer YOUR_TOKEN

{"password":"YOUR_CURRENT_PASSWORD","version":0,"challenge":"CHALLENGE_FROM_RESPONSE","otp":"CODE_FROM_ADMINISTRATOR","newPassword":"YOUR_NEW_PASSWORD"}
```

ناسم یا ختم کوډ 403 دی؛ زوړ session 401 دی. له بریا وروسته ټولې پخوانۍ ناستې باطلېږي.

## ۷. جوړښت او حدود

- `PasswordRecovery` او `PasswordChangeOtp` جلا collections د کوډ bcrypt hash ساتي؛ خام کوډ او نوی پاسورډ په DB/audit/log کې نه ساتل کېږي. TTL ریکارډونه پاکوي؛ کوډ په هر request کې د وخت له مخې هم چک کېږي.
- په `PasswordRecovery.tokenHash` کې د پخواني unique index نوم ساتل شوی، خو اوس یوازې د هرې نوې غوښتنې تصادفي داخلي پېژندنه ده؛ نور reset-link راز نه دی. دا د موجود DB د index ړنګولو اړتیا لرې کوي. زاړه بې codeHash لینکونه نه منل کېږي.
- د کوډ پنځه هڅې په DB کې اټومي شمېرل کېږي؛ IP بدلول یې له سره نه پیلوي. یوه دقیقه resend وقفه د هر حساب لپاره په DB کې ده. عام forgot/reset هم په ۱۵ دقیقو کې د هر IP لپاره پنځه/لس غوښتنې مني؛ دا وروستی limiter په هر process کې دی، distributed نه دی.
- ایمیل په HTTP ځواب پسې په شالید کې لېږل کېږي. د provider له منلو مخکې کوډ نه منل کېږي؛ ناکام لېږل هماغه غوښتنه پاکوي. Restart لېږل پرې کولای شي؛ دوامدار queue او اتومات retry لا نشته. له وقفې وروسته بیا کوډ وغواړئ.
- د حساب بندول، حذفول، د ایمیل/پاسورډ بدلول یا د اډمین اخیستونکي بدلول پخوانی کوډ بې‌اعتباره کوي. د عام Forgot password کوډ په بل حساب او د My account کوډ په بله ناسته کې نه کار کوي.
- د پاسورډ بدلون، د پخوانیو ناستو باطلول، audit او د کوډ مصرف په یوه MongoDB replica-set transaction کې کېږي. د هممهاله تایید یوازې یوه غوښتنه بریالۍ کېږي. ناسمې هڅې له transaction بهر شمېرل کېږي، څو rollback یې له سره صفر نه کړي.
- بیک‌اپ دواړه OTP collections، پخوانۍ ناستې او `.env` نه نقلوي؛ restore یې هم نه مني. دا فیچر د نسخو لاسلیکونه، طبي معلومات یا د کاروونکو رولونه نه بدلوي.
- د اډمین ایمیل د حسابونو د بېرته جوړولو مرکزي ځای دی. اډمین باید یوازې د هویت له تایید وروسته، په شخصي ډول، د سم حساب کوډ ورکړي. کاروونکی خپل نوی پاسورډ پخپله ټاکي.

## ۸. ازموینې

وروستۍ اړوندې کوډي ازموینې: **۳۸ backend او ۲۱ browser بریالۍ**. خیالي ایمیل خدمت او جلا موقتي MongoDB کارول شوي؛ اصلي DB یا حقیقي ایمیل په دغو اتومات ازموینو کې نه دی کارول شوی. د ټولو کوډونو مرکزي لېږل، د حساب تړاو، زاړه لینکونه، پنځه هڅې، expiry، resend، concurrent تایید، audit rollback، د پخوانیو ناستو رد، admin reset او درې ژبې/موبایل وازمویل شول. Production build بریالی دی. ورپسې د حقیقي Resend اړیکې جلا پیغام HTTP 200 قبول شو؛ د Inbox تایید او د کاروونکي له فورمې د OTP عملي ازموینه جلا پاتې دي.

سرچینې: [د Resend د ازمایښتي لېږونکي محدودیت](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)، [د ایمیل API](https://resend.com/docs/api-reference/emails/send-email)، [د کیلي محدودې اجازې](https://resend.com/docs/dashboard/api-keys/permissions).
