# د Frontend پیل

## د فایلونو نوی تنظیم — ۲۰۲۶-۱۲-۲۶

د اپلېکېشن ټول کوډ اوس په `src` کې دی: `components`، `contexts`، `pages`،
`api`، `utils`، `locales`، `styles` او `assets/fonts`. د براوزر ازموینې په
`tests/e2e`، د Node ازموینې په `tests/unit` او ثابت favicon په `public` کې دي.
دا د کاروونکي د نویو فولډرونو ښکاره غوښتنه ده؛ پخوانی درې-folder شرط بدل شو.
`npm run dev`، `npm run build` او د Playwright npm کمانډونه هماغه دي.
[د frontend او backend بشپړه نقشه](../backend/docs/PROJECT_STRUCTURE_PS.md) وګورئ.
لاندې پخواني نېټه‌لرونکي یادښتونه د هماغو پړاوونو تاریخچه ده.

د تنظیم تایید: ۷ unit، ۴۹ ټاکلې mock/browser او ۱۱ حقیقي محلي browser/API/DB کتنې
بریالۍ شوې؛ production build هم بریالی دی. د لوی bundle پخوانی خبر لا شته.
د API عمومي جعلي فلټرونه یوازې د سرور `/api/` نیسي، څو د `src/api` سرچینه بنده نه کړي.

## اوونیز Google Drive بیک‌اپ — ۲۰۲۶-۱۲-۲۶

Settings → Database backup اوس د Google Drive جلا کارت لري: د نښلېدو حالت، وروستی
خوندي شوی فایل، راتلونکی اوونیز وخت، د حالت تازه کول او د اوسني اډمین پاسورډ له تایید وروسته
د شخصي Apps Script فایل ډاونلوډ. درې ژبې، ثابت LTR او د موبایل بڼه ساتل کېږي.
یوازې ډاونلوډ د فعالېدو مانا نه لري؛ کاروونکی په Google کې یو ځل اجازه ورکوي او لومړی فایل ګوري.
د archive پاسورډ frontend ته نه راځي. ګامونه په
[اوونیز لارښود](../backend/docs/WEEKLY_BACKUP_GOOGLE_DRIVE_PS.md) کې دي.

## د پاسورډ OTP او د اډمین مرکزي ایمیل — ۲۰۲۶-۱۲-۲۶

Login → Forgot password د حساب ایمیل غواړي؛ که حساب فعال وي، شپږ عددي
کوډ د روغتون اډمین ته ځي. کاروونکی کوډ له اډمین څخه اخلي، نوی پاسورډ او
تکرار لیکي. اوسنی پاسورډ نه غواړي. پخواني reset لینکونه نور نه کار کوي.
My account → Change password هم اډمین ته کوډ لېږي؛ هلته اوسنی پاسورډ هم اړین دی.
ټولې فورمې درې ژبې، ثابت LTR ترتیب، light/dark او موبایل بڼه لري. کوډ او
پاسورډ په browser storage کې نه ساتل کېږي؛ له بریا وروسته نوی Login پکار دی.

اخیستونکی د سرور PASSWORD_RESET_ADMIN_EMAIL دی؛ client یې نه شي بدلولای.
اډمین باید هویت تایید او یوازې د سم حساب کوډ ورکړي. کوډ پنځه دقیقې/پنځه
هڅې او یوه دقیقه resend وقفه لري. د بل حساب د اډمین مستقیم reset جلا پاتې دی.

د اډمین اخیستونکی، ازمایښتي sender او پټه Resend کیلي محلي/Render کې تنظیم
شول. د اړیکې حقیقي پیغام provider په HTTP 200 ومنله؛ Inbox ته رسېدل لا د
کاروونکي تایید غواړي. پټ ارزښتونه په Git او frontend کې نه ساتل کېږي. د Resend حساب
باید په همدې اخیستونکي ایمیل جوړ شي، که onboarding@resend.dev sender کاروئ.
[د تنظیم او Postman بشپړ لارښود](../backend/docs/PASSWORD_RECOVERY_PS.md).

## د ډیټابېس بیک‌اپ — ۲۰۲۶-۱۲-۲۶

په **Settings → Database backup** کې یوازې اډمین د خپل اوسني پاسورډ په تایید
او د ۱۶–۱۲۸ تورو جلا بیک‌اپ پاسورډ په ټاکلو `.hrxbackup` فایل ښکته کوي.
فورمه RHF/Zod، درې ژبې، ثابت LTR ترتیب، د موبایل بڼه او Light/Dark لري.
پاسورډونه په براوزر یا DB کې نه ساتل کېږي؛ د تایید تکراري پاسورډ سرور ته نه ځي.
تر بریا وروسته فیلډونه تشېږي؛ د چمتو کېدو وروستۍ نېټه د فایل د خوندي کېدو
تضمین نه دی. براوزر ته restore یا د روان DB د بدلولو تڼۍ نشته.

بیک‌اپ لاسي دی: تر ۲۰ MiB غیرکمپرس شوي archive، ۵۰ زره ریکارډونو او عادي
collections پورې. sessions او د سرور کیلي نه پکې ساتل کېږي؛ د نسخې موجوده
signing key جلا وساتئ. د جلا DB restore او عملي تایید ګامونه په
[BACKUP_RECOVERY_PS.md](../backend/docs/BACKUP_RECOVERY_PS.md) کې دي.

## د نسخې چاپ او PDF — ۲۰۲۶-۱۲-۲۶

د ډاکټر یا مجاز اډمین په **Prescription details** کې، د لاسلیک له بریالي
تایید وروسته **Print prescription** تڼۍ ښکاري. تڼۍ تازه تایید شوی snapshot
لولي او مخکتنه پرانیزي. **Print / Save PDF** د براوزر د چاپ کړکۍ خلاصوي؛
هلته خپل پرنټر یا Save as PDF ټاکل کېږي. A4 اندازه وکاروئ؛ د براوزر اضافي
Headers/Footers بندول د پاک چاپ لپاره مناسب دي.

پاڼه د روغتون نوم، ګرد لوګو، پته او اړیکې له تنظیماتو اخلي. د مریض نوم،
د زېږېدو نېټه، د نسخې ډاکټر، د ثبت شمېره، نېټه، تشخیص، درمل، لارښوونې
او مقدارونه له لاسلیک شوي snapshot څخه دي؛ د چاپ کوونکي نوم نه ورسره
بدلېږي. د روغتون اوسني اړیکې د لاسلیک شوې طبي محتوا برخه نه ګڼل کېږي.
که د اړیکو تنظیمات ونه لوستل شي، موجود عام نوم او لوګو کارېږي.

چاپ د نسخې د حالت موجود GET کاروي او نوې backend لیکنه نه کوي. Draft،
لغوه، بدله شوې یا ناتایید شوې نسخه د دې تڼۍ له لارې نه چاپېږي. له مخکتنې
وروسته هم د Print پر مهال بیا تایید کېږي؛ ناکامي کاغذي مخ پټوي. Sidebar،
چټ، د ننوتلي حساب معلومات او نورې پاڼې د چاپ برخه نه دي. درې ژبې، ثابت
LTR، Bahij Zar، سپین کاغذ په Light/Dark کې او څوپاڼیزې نسخې ملاتړ لري.
د پوهنتون د ازمایښتي کار نښه پر کاغذ پاتې کېږي.

کتنه: ۲۳ اړوند browser ازموینې او production build بریالي دي. د اصلي
نسخه‌لیکونکي نوم، د چاپ تازه تایید، د لغوه کېدو بندیز، focus، فون او
د لاسلیک/لغوه کولو پخوانۍ قاعدې کتل شوي. د دریو ژبو لنډې ازمایښتي نسخې
هره یوه یوه A4 پاڼه ده؛ د ۲۰ اوږدو درملو ازموینه پنځه پاڼې ده او وروستۍ
کرښه هم پکې شته. PDF پاڼې په انځورونو کې وکتل شوې؛ فزیکي پرنټر نه دی
ازمویل شوی. ټول طبي معلومات خیالي دي او اصلي database نه بدلېږي.

## د برخو رنګین ستنې او دایروي وېش — ۲۰۲۶-۱۲-۲۴

د Activity overview هره ستنه د یوې برخې موجود شمېر ښيي: ناروغان، ټول
ډاکټران، کاروونکي، نسخې او د ټاکلې کابل ورځې ملاقاتونه. د هرې ستنې رنګ
جلا دی، نوم یې لاندې او شمېر پورته دی. د View chart data جدول د شمېر
د لاسرسي او مودې معلومات هم ښيي. Doctor، Patient او Pharmacist یوازې خپلې
مجازې شمېرې ویني؛ د یوه اصلي شمېر فرعي حالتونه بیا نه ورسره جمع کېږي.

پخوانۍ دایره یوازې د ټاکلې ورځې ملاقاتونه وېشل؛ په صفر ورځ کې یې خړوالی
د خرابوالي معنا نه لرله. اوس عادي لید **Records by section** د ښکاره شوو
برخو ریکارډونه وېشي، نو شته ناروغان او ډاکټران د صفر ملاقاتونو له امله
نه پټېږي. دا د بېلابېلو برخو ریکارډونه دي، د جلا اشخاصو شمېر نه دی.
د **Chart view** انتخاب د ملاقاتونو حقیقي حالتونو ته هم بدلېږي. درملتون
د شته لېږدونو حالتونه هماغسې لیدلای شي. حقیقي صفر خړ چارت او څرګند پیغام
لري؛ ورک یا بې اجازې معلومات نه جوړېږي. د موجود dashboard API مجازې
شمېرې کارېږي؛ د اوو ورځو پخوانی backend trend لا شته، خو دا ستنې یې نه کاروي.

کتنه: ۲۴ اړوند Edge browser ازموینې او production build بریالي دي؛ د رولونو
ساحه، صفر/ورک معلومات، د دایرې دواړه لیدونه، درې ژبې، animation او د فون،
ټابلیټ، QHD او 4K عرضونه کتل شوي. Desktop او پښتو موبایل بڼه هم وکتل شوه.
دا ازموینې خیالي API ځوابونه کاروي؛ اصلي ریکارډونه نه بدلوي.

## ګرد لوګو او د براوزر ټب نښه — ۲۰۲۶-۱۲-۲۴

د Navbar لوګو پخوانۍ کوچنۍ اندازه او ګرد چوکاټ لري؛ `object-contain`
د انځور اصلي تناسب ساتي. هماغه خوندي شوی لوګو د Login، خوندي پاڼو او
هر نوي پرانیستل شوي ټب favicon دی. د اډمین له بریالي Save وروسته په
اوسني ټب کې هم تازه کېږي؛ Refresh یې بیا له عام branding API څخه لولي.
که لوګو نه وي یا د لوستلو غوښتنه ناکامه شي، د روغتون ګډه نښه کارېږي.
د لوګو د پورته کولو موجود PNG/JPEG قواعد او د اډمین اجازه ساتل کېږي.

## د فونونو بڼه — ۲۰۲۶-۱۲-۲۴

په عمودي او افقي فون کې Navbar لنډ دی او اصلي تڼۍ لږ تر لږه ۴۴px لوړوالی
لري. د مرستندوی تڼۍ په فون کې یوازې د روباټ نښه ښيي؛ نوم یې د screen reader
لپاره شته. مېنو د محتوا پر سر په چپ اړخ کې خلاصېږي، خپل لېست دننه خوځوي
او پاڼه نه ښکته کوي. د بهر ځای په لمس، Escape یا د لینک په ټاکلو بندېږي؛
د پرانیستې مېنو تر شا د محتوا تڼۍ غیر فعالې وي. Navbar او د Sidebar عکس ثابت دي.

فورمې په فون کې ۱۶px input متن لري، څو iOS د لیکلو پر مهال بې ځایه zoom
ونه کړي. د چټ کړکۍ د `visualViewport` له لوړوالي او ځای سره بدلېږي، څو
کیبورډ د لیکلو ځای او Send پټ نه کړي. د سکرین څنډو لپاره safe-area مراعاتېږي؛
د کاروونکي خپل zoom نه بندېږي. لوی جدولونه په خپله برخه کې افقي scroll لري.
درې ژبې، ګډ Bahij Zar فونټ او ثابت LTR ترتیب ساتل کېږي.

د فون اته اندازې: 320×568، 360×640، 375×667، 390×844، 412×915،
430×932، 667×375 او 844×390. د ګډ چوکاټ او چټ اړوند ۲۷ browser ازموینې
او production build بریالي شول؛ د Navbar له لینک څخه د پرانیستې مېنو
تړل په کوچني او افقي فون کې هم جلا تایید شول. په Edge کې touch/mobile
تمثیل، درې ژبې، فورمه، جدول، keyboard focus او د کیبورډ د visual viewport
تمثیل کتل شوي؛ په حقیقي iPhone/Android وسیلو کې لا جلا کتنه پکار ده.
ازموینې خیالي API ځوابونه کاروي او د کاروونکي database نه بدلوي.

## د QHD او نورو سکرینونو بڼه — ۲۰۲۶-۱۲-۲۴

د کاروونکي ۳۶ انچه مانیټر Resolution د `2560×1440` QHD دی. د Navbar او
کاري پاڼو ثابت ۱۶۰۰px/۱۰۰rem عرضونه لرې شول؛ لېستونه، تفصیل، حساب او
فورمې د Sidebar تر څنګ موجود عرض کاروي. د input مناسب اعظمي عرض ساتل شوی،
څو لنډ معلومات په ډېر اوږدو فیلډونو کې نه لیکل کېږي.

په ټولو ژبو کې ګډ سایز له عادي desktop څخه تر لوی سکرین پورې د
`clamp(87.5%, 0.625vw, 125%)` له مخې بدلېږي؛ په QHD کې root اندازه ۱۶px ده.
Zoom یا د ژبې ځانګړی سایز نه کارېږي. چارتونه د Dashboard د حقیقي عرض له
مخې یو یا دوه کالمونه لري او په لویو سکرینونو کې لوړوالی هم زیاتېږي.
Messages د پردې له لوړوالي سره غځېږي. د جدول او ګراف د اړتیا وړ افقي
scroll په خپله اړونده برخه کې پاتې کېږي؛ معلومات نه پټېږي.

د responsive کتنې اندازې: 320×812، 768×1024، 1024×768، 1366×768،
1920×1080، 2560×1440 او 3840×2160. Dashboard، د ناروغانو لېست، ثبت،
تفصیل، Messages، د Navbar عرض او د ټولې پاڼې افقي overflow کتل کېږي.
په QHD کې Light/Dark او د درې ژبو ثابت LTR ترتیب هم ارزول کېږي.
دا د ګډ frontend بڼې بدلون دی؛ Backend او د ثبت قواعد نه بدلېږي.

## د چټ‌بوټ نوې بڼه — ۲۰۲۶-۱۲-۲۴

د Navbar مرستندوی د Indigo/Emerald رنګونه، د روغتون ځانګړې روباټ نښه،
روښانه سرلیک او د پیل درې جلا کارتونه لري. پوښتنې په Indigo بالون او
ځوابونه په جلا لوستل کېدونکي کارت کې ښکاري. د کاپي، مرستې موضوعاتو، د
ځواب انتظار او لیکلو ځایونه منظم شوي دي. د نوي چټ، Stop، Retry، countdown
او اوسني مخ د لارښود پخوانی کار ساتل شوی؛ Groq API او کیلي نه دي بدل شوي.

Light/Dark، درې ژبې، Bahij Zar او ثابت LTR ترتیب کاروي. کړکۍ په ښي اړخ
کې په ثابت لوړوالي پاتې کېږي؛ خبرې دننه خوځېږي او لیکلو ځای ښکاره وي.
د animation لپاره د reduced-motion انتخاب منل کېږي. نوی dependency یا
فولډر نه دی جوړ شوی؛ تکراري زاړه chatbot CSS قواعد یوځای شوي دي.

کتنه: د چټ اړوند browser ازموینې او production build؛ د پیل درې کارتونه،
د کیبورډ focus، تړل/پراخول، خبرې، خطاوې، کاپي او پښتو/دري موبایل بڼه
کتل کېږي. د دې بڼې د کتنې AI ځوابونه mock دي؛ نوي حقیقي AI غوښتنې نه لېږل کېږي.

## اصلي Settings — ۲۰۲۶-۱۲-۲۳

Settings د روغتون معلومات، د سټاک د نښو حدونه، شخصي رنګ/ژبه او د امنیت لینکونه
په جلا کارتونو کې ښيي. یوازې اډمین عمومي تنظیمات له version او دلیل سره خوندي کوي.
د کم سټاک default حد ۱۰ واحدونه او د ختمېدو مخکینۍ موده ۳۰ ورځې ده؛ Inventory
د خوندي شوو حدونو له مخې د سرور نښې ښيي. له بدلون وروسته Inventory بیا تازه کړئ.
شخصي ژبه او Light/Dark په همدې براوزر کې سمدستي ساتل کېږي. وخت Asia/Kabul او
د بې‌فعالیتۍ موده ۳۰ دقیقې ده؛ دا دوه دلته یوازې لوستل کېدونکي معلومات دي.


## د فیلډونو مناسب عرض — ۲۰۲۶-۱۲-۲۳

د فورمو پاڼې پراخې پاتې دي، خو د نوم، شمېرې، ایمیل او نورو لنډو معلوماتو
input/select تر ۲۶rem زیات نه غځېږي. اوږده textarea تر ۶۴rem پورې ځای لري.
ګډ فیلډونه د فورمې د حقیقي عرض له مخې یو، دوه یا درې کالمونه لري؛ د هرې
جلا برخې کالمونه د هماغې برخې له عرض سره برابرېږي. په موبایل کې یو کالم
او په ټولو ژبو ثابت LTR ترتیب، ګډ فونټ، validation او ثبت پخوانی جریان ساتل کېږي.


## د فورمو بشپړ عرض — ۲۰۲۶-۱۲-۲۳

د کاروونکي د وروستۍ غوښتنې له مخې د فورمو پخواني تنګ او منځ ته برابر
حدونه لرې شول. د ثبت پاڼې، inline ثبت او د سمون پر مهال ګډ چوکاټ د Navbar
او Sidebar تر څنګ ټول موجود عرض نیسي. په پراخو مانیټرونو کې د `max-w-6xl`
عمومي حد هم د فورمو لپاره نه پلي کېږي؛ د ناروغ، ډاکټر حساب، Users، ملاقات،
نسخې، طبي یادښت، تنظیماتو، پروفایل، خبرتیا او پیغام فورمې دا عرض کاروي.

د ناروغ شخصي او اړیکې برخې د فورمې په لږ تر لږه ۸۴۰px عرض کې څنګ په څنګ
دي، او خپلوان درې کالمونه لري. د حساب او حساسیت فیلډونه له ۶۰۰px وروسته
دوه کالمونه اخلي. CSS container query د فورمې حقیقي عرض ګوري، څو د Sidebar
په کوچني کولو یا تنګ سکرین کې مناسب ترتیب پاتې شي. په موبایل کې یو کالم،
هماغه ګډ فونټ، ژباړې، Light/Dark او ثابت LTR ترتیب ساتل کېږي. دا برخه د
لاندې پخواني «محدود عرض او منځ ته برابر ځای» یادښت بدلوي.

## د فورمو ګډه نوې بڼه — ۲۰۲۶-۱۲-۲۳

د ثبت، سمون او اړوندو عملي ګامونو ۳۰ فورمې اوس `workspace-form` ګډ سټایل
کاروي. `FormPresentation.jsx` د نښې لرونکی سرلیک او د معلوماتو شمېره لرونکې
برخې برابروي؛ د ناروغ شخصي معلومات، اړیکې او خپلوان جلا دي. د ډاکټر مسلکي
فیلډونه او د طبي یادښت معاینه په پراخ سکرین کې دوه کالمه او په موبایل کې
یو کالم لري. نور موجود فیلډونه، ټاکونکي او تاییدونه خپل ترتیب ساتي.

د خوندي کولو تڼۍ له فیلډونو په کرښه بېلېږي؛ په کوچني موبایل کې د پای تڼۍ
بشپړ عرض نیسي. Inputs د hover، keyboard focus، خطا او بند حالت څرګندې بڼې
لري. د ثبت جلا پاڼې محدود عرض، منځ ته برابر ځای او نرم سیوری لري. نښې او
نرم Indigo/Emerald رنګونه د موجود theme متغیرونه کاروي. نوې لارښوونې ژباړل
شوې؛ Light/Dark، ګډ Bahij فونټ او د ټولو ژبو ثابت LTR ترتیب ساتل شوي.

دا د بڼې بدلون دی: React Hook Form/Zod، API، رولونه، حساس معلومات، requestId،
دوه‌ځلي لېږلو مخنیوی او «خوندي کړه او بل ثبت کړه» جریان نه دي بدل شوي.
Login، د چټ مکالمه او د لېستونو فلټرونه جلا بڼه ساتي. د بڼې لپاره نوی فولډر
یا dependency نشته؛ اړوندې موجودې ازموینې او build د تایید لپاره کارېږي.

## په ټولو ثبتونو کې یو شان اسانتیا — ۲۰۲۶-۱۲-۲۳

د ناروغانو په څېر اوس Users، Doctors، Appointments، Ingredients، Medicines،
Pharmacies، Interaction rules او د ناروغ Allergies کې عادي ثبت تازه لېست ته
ستنېږي. د بریا پیغام، د ثبت پېژند او «ثبت شوی ریکارډ وګوره» لینک ښکاري؛ که
ریکارډ په روانه پاڼه کې وي، قطار یې په رنګ بېلېږي. ځینې لېستونه د نوم یا
ملاقات د وخت له مخې ترتیبېږي؛ نوی ریکارډ تل د لومړۍ پاڼې لومړی قطار نه وي،
خو د بریا مستقیم لینک یې له لټون پرته خلاصوي.

«خوندي کړه او بل ثبت کړه» د سرور له تایید وروسته نوې تشه فورمه پرانیزي.
پاسورډ، ټاکل شوي حسابونه، انځور، د درملو اجزا او د ملاقات وخت هم پاکېږي؛
د ناکامۍ پر مهال لیکل شوي معلومات پاتې کېږي. د ثبت پر مهال تڼۍ بندې وي.
د درملو، اجزاوو، حساسیتونو او قواعدو عادي ثبت زاړه URL فلټرونه پاکوي؛
د فارمسیو عادي ثبت محلي فلټرونه هم پاکوي. د پرله‌پسې فورمې له لغوه کولو سره
لېست له سروره تازه لوستل کېږي. د Doctor account ځانګړې پاڼه لا هم login جوړوي
او د هماغه ډاکټر د مسلکي پروفایل فورم ته ځي.

د طبي یادښت او نسخې نوې مسوده عادي خوندي کولو سره خپل لېست ته ځي؛ د بریا
له لینک څخه یې جزئیات خلاص او بیا finalize، safety check یا sign ترسره کړئ.
د «بل ثبت» انتخاب د ملاقاتونو لېست پرانیزي، څو لومړی بله مناسبه لیدنه وټاکل
شي او د مخکیني ناروغ معلومات په نوې مسوده کې تکرار نه شي. د سمون فورمې
لا هم د هماغه ریکارډ جزئیاتو ته ځي. لاسلیک، سپارل، د حالت بدلون او غړیتوب
خپل تایید لرونکی کاري جریان ساتي؛ پیغامونه په خپله مکالمه کې پاتې کېږي او
اعلان له بریالي لېږلو وروسته خپله «بل اعلان جوړ کړئ» تڼۍ لري.

په Inventory کې د نوي batch لپاره هم «بل ثبت» شته. د نامعلوم ځواب پر مهال
فیلډونه نه تشېږي؛ یوازې هماغه requestId او ثبت بیا هڅه کېږي. له تایید وروسته
راتلونکی batch نوی requestId اخلي. تعدیل، سټاک تاریخ او اجازې نه دي بدل شوي.
یوازې د بریا ID، لینک او د ژباړې پیغام په history یا لنډمهاله حافظه کې ساتل
کېږي؛ پاسورډ او د فورمې طبي معلومات browser storage ته نه ځي. نوی فولډر،
dependency یا backend API نه دی جوړ شوی.

## د مریض پرله‌پسې ثبت — ۲۰۲۶-۱۲-۲۳

په نوې Patient فورمه کې «ناروغ خوندي کړه» له بریالي POST وروسته د ناروغانو
تازه لېست پرانیزي. نوی ریکارډ د server د نوي-لومړی ترتیب له مخې ښکاري، په
رنګ او «نوی ثبت شوی» نښه بېلېږي؛ د بریا پیغام او د ریکارډ د کتلو لینک هم شته.
«خوندي کړه او بل ثبت کړه» په همدې پاڼه پاتې کېږي؛ یوازې له تایید شوي بریالي
ثبت وروسته ټول فیلډونه تشېږي او د نوم ځای focus اخلي. د ناکامۍ پر مهال لیکل شوي
معلومات ساتل کېږي. دواړه تڼۍ د ثبت پر مهال بندې وي؛ Enter عادي خوندي کول دي.
دا تڼۍ د نوي ثبت لپاره ده؛ د پخواني ریکارډ سمون خپل details ته ستنېږي.
د بریا نښې یوازې د وروستي ثبت پېژندشمېره history state کې ساتي؛ د ناروغ فورم
او طبي معلومات localStorage ته نه ځي. API او د رولونو اجازې نه دي بدل شوي.

## د ژبو ګډ فونټ او اندازې — ۲۰۲۶-۱۲-۲۲

پښتو او دري دواړه د پروژې موجود Bahij Zar Regular/Bold کاروي. انګلیسي او
لاتین حسابي متن خپل Segoe UI fallback ساتي. د ټولو ژبو د متن، سرلیکونو،
فورمونو او تڼیو CSS اندازې او line-height یو شان دي؛ د ژبې ځانګړی zoom یا
root font-size نشته. موجود desktop 87.5% او mobile default root scale ساتل شوی.
د دواړو Bahij font-face لپاره size-adjust:120% واړه عربي توري لږ روښانه او
لوستونکي کوي، د کارتونو rem واټنونه نه غټوي. فونټونه محلي دي؛ فایلونه نه دي
بدل شوي، نوی فونټ سرور، dependency یا فولډر نه دی زیات شوی. ترتیب تل LTR دی.

## عامه حساب ثبت حذف شو — ۲۰۲۶-۱۲-۲۲

یوازې Login پاتې دی. عامه پاڼه، route، لینک او د ثبت ځانګړې ژباړې لرې شوې.
حسابونه موجود اډمین په Users > Create user account کې جوړوي؛ د ډاکټر حساب
هم د خوندي Doctor account فورم له لارې دی. دواړه POST /api/auth/users کاروي.
پخوانی عام API حذف دی. لاندې زړې نېټه‌لرونکې برخې د جوړولو تاریخي یادښتونه
دي؛ د عام ثبت پخواني توضیحات د اوسني استعمال لارښوونه نه ده.

## د ۳۰ دقیقو بې‌فعالیتۍ ناسته — ۲۰۲۶-۱۲-۲۲

د Login وروسته SessionActivity د حقیقي keyboard، click، pointer، wheel او touch
فعالیت څاري. له ۲۸ دقیقو بې‌فعالیتۍ وروسته غیر مزاحم خبرداری ښکاري او په
۳۰ دقیقو کې حساب وځي. «کار ته دوام ورکړئ» یا عادي کار ناسته تازه کوي؛ نیمګړی
فورم تر Logout مخکې نه پاکېږي. حرکت، focus، Refresh او اتومات polling په یوازې
ځان وخت نه اوږدوي. تر وروستي تایید شوي server deadline وروسته د شبکې له
ناکامۍ سره هم حساب وځي.

نوی فعالیت نږدې هرې ۳۰ ثانیې `POST /auth/activity` ته یوځای لېږل کېږي. نوی
JWT د اوسني session لپاره ځای پر ځای کېږي؛ د فعال کار پر مهال یو ساعته وروستی
حد نشته. خوندي API لیکنې په پټه نه تکرارېږي. په `hospital-rx-session` کې یوازې
token، د ناستې ID او وختونه ساتل کېږي؛ د فورم معلومات او password نه ساتل کېږي.
Refresh پاتې وخت ساتي، او د همدې browser ټبونه activity/token/logout همغږي کوي.
د بندې Local Storage په حالت کې یوازې د اوسني ټب حافظه کارول کېږي.

لاسي ازموینه: Login → فورم کې لیکل → تر ۲۸ دقیقو بې‌فعالیتي → خبرداری →
Continue working → فورم باید هماغسې پاتې وي. بیا ۳۰ دقیقې هېڅ فعالیت مه کوئ؛
Login ته ستنېدل او د token پاکېدل وګورئ. د مجازي ساعت اتومات ازموینې په
`tests/e2e/session.spec.js` کې ۸۰ دقیقې فعال کار، Refresh، دوه ټبونه او شبکه هم ګوري.
د Backend قرارداد په [AUTH_API.md](../backend/docs/AUTH_API.md) کې دی.

## د سیستم مرستندوی چټ — ۲۰۲۶-۱۲-۲۱

په Navbar کې د روباټ نښه د ټولو شپږو رولونو لپاره ښی چټ پینل پرانیزي.
د سیستم د کارولو پوښتنه ولیکئ یا له موضوعاتو یې وټاکئ. ځوابونه، تڼۍ او
لارښوونې د موجودې پښتو، دري او انګلیسي ژبې له انتخاب سره سمېږي؛ پینل په ښي
اړخ پاتې کېږي او اصلي مېنو نه بې‌ځایه کوي. د تلو تڼۍ یوازې د خپل رول مجازې
برخې ته ځي. د ناروغ شخصي برخه خپل ریکارډ ته د فعالې اړیکې شرط تشریح کوي.

دا د چمتو لارښودونو او کلیدي کلمو پر بنسټ محلي چټ دی؛ بهرنی تولیدي ماډل یا
نوی Backend endpoint نه کاروي او API کیلي ته اړتیا نه لري. نامعلومې پوښتنې
موضوعاتو ته راجع کوي. معلومات نه ثبتوي او د ناروغانو ریکارډونه نه لولي.
تر دېرشو وروستیو پوښتنو پورې خبرې په حافظه کې پاتې دي؛ په Clear chat، وتلو
یا refresh سره پاکېږي. د کیبورډ Escape، د تړلو تڼۍ او د پینل بهر کلیک یې تړي.
د سیسټم کارول تشریح کوي؛ حقیقي طبي مشوره نه ورکوي.

اړوند فایلونه: `src/components/SystemChatbot.jsx` او `src/utils/systemGuide.js`.
د محدودو ازموینو قومانده: `npm run test:chatbot`.

## د ناروغ د خپلوان تفصیلي معلومات — ۲۰۲۶-۱۲-۲۱

د ثبت او سمون په فورم کې د یوه خپلوان پنځه جلا اختیاري فیلډونه دي:
بشپړ نوم، د خپلولۍ ډول، د ټیلیفون شمېره، پته او اضافي معلومات.
شمېره د ناروغ د شمېرې په شان اعتبارسنجی لري. معلومات په Patient کې ساتل کېږي
او په تفصیلاتو کې په جلا کارت کې ښکاري. د پخواني `relatives` متن معلومات
د «خپلوانو پخواني معلومات» په نوم پاتې دي؛ په اتومات نه وېشل کېږي او نه ورکېږي.
د نویو فیلډونو ډکول اړین نه دي. تش فیلډ اړوند معلومات پاکوي.

## په Sidebar کې وتل — ۲۰۲۶-۱۲-۱۹

د Navbar د وتلو تڼۍ د Sidebar لاندې، د پخواني University project متن پر ځای
لېږدول شوې ده. په کوچني Sidebar کې یې نښه او ژباړل شوی title پاتې دي.
په موبایل کې لومړی مېنو پرانیزئ. د وتلو پخوانی API، د انتظار حالت او
د ناکامۍ پر مهال د بیا هڅې پیغام هماغسې کار کوي.

## د Overview ستنیز چارټ — ۲۰۲۶-۱۲-۱۹

د Dashboard کرښیز چارټ په رنګینو ستنو بدل شوی دی. د هرې ورځې معلومات
څنګ په څنګ ستنې او پورته حقیقي شمېرې لري؛ رنګونه د legend له برخو سره برابر دي.
صفر د صفر په توګه ښودل کېږي. د چارټ لوړوالی د پردې 40٪ دی، له ټاکلي لږ او
زیات حد سره. د دقیقو معلوماتو جدول، د حساب مجاز معلومات او دایروي چارټ ساتل شوي دي.
په موبایل کې لوړوالی 18rem دی او د چارټ دننه افقي scroll شمېرې د لوستلو وړ ساتي.

## د مانیټر لپاره کوچنۍ بڼه — ۲۰۲۶-۱۲-۱۹

له 768px پراخې پردې لپاره د لیکنو او rem واټنونو بنسټ له 16px څخه 14px ته
کم شوی دی. Navbar، sidebar او د پاڼو ګډ واټنونه لږ ځای نیسي. د Dashboard
اصلي کارتونه کوچني دي او دواړه چارټونه له 1024px څخه څنګ په څنګ ښکاري؛
لوړوالی یې د پردې له لوړوالي سره برابرېږي. شمېرې او د چارټ معلومات نه بدلېږي.
په اوږدو فورمونو او جدولونو کې scroll پاتې دی؛ د موبایل بنسټیز فونټ 16px دی.
د ژبو LTR ترتیب، Bahij Zar فونټ او light/dark رنګونه ساتل شوي دي.

## ثابت desktop Sidebar — ۲۰۲۶-۱۲-۱۹

په desktop کې navbar او sidebar د viewport په خپل ځای پاتې کېږي؛ main content
خپل scroll لري. عکس او نوم navbar ته نږدې شوي دي. اوږده مېنو په خپله جلا برخه
کې scroll کېږي، څو وروستي لینکونه هم لاسرسی ولري؛ عکس، لټون او footer نه خوځېږي.
د نوې پاڼې په پرانیستلو main بېرته سر ته ځي. د موبایل پخوانی collapse چلند ساتل کېږي.

## د sidebar مېنو لټون — ۲۰۲۶-۱۲-۱۹

د پروفایل لاندې د `Search menu` بکس د خپل مجاز مېنو برخې په نوم فلټر کوي.
English، پښتو او دري نومونه لټول کېږي؛ دا د ناروغانو یا طبي ریکارډونو database
search نه دی. Clear یا Escape ټولې برخې بېرته ښيي. په minimized sidebar کې
د لټون نښه sidebar پرانیزي او input ته focus ورکوي. د مېنو لینک په ټاکلو یا
sidebar toggle کولو لټون پاکېږي. د پروفایل انځور ثابت پاتې دی.

## د انځور مطابق sidebar پروفایل — ۲۰۲۶-۱۲-۱۹

د کاروونکي د وروستۍ غوښتنې له مخې دا قطار ثابت دی؛ انځور او نوم لینک نه دي
او کلیک یې My account نه پرانیزي. د حساب اداره د موجود My account menu له لارې کېږي.

د نوې مرجع مطابق، د sidebar په سر کې ۴۸px ګرد انځور چپ لوري ته، نوم یې
تر څنګ او لاندې د browser اړیکې Online/Offline نښه ښودل کېږي. ایمیل او
workspace متن نه ښودل کېږي. دا د خپل browser اړیکه ده، د نورو حسابونو live
presence نه ده. په minimized sidebar کې یوازې ۴۰px انځور پاتې کېږي.

## د انځور ساتل او ګرد sidebar — ۲۰۲۶-۱۲-۱۹

Sidebar اوس یوازې منځنی ګرد avatar ښيي؛ workspace، نوم او ایمیل ترې لرې شول.
په کوچنۍ بڼه کې avatar ۴۰px او په پراخه بڼه کې ۸۰px دی. لینک خپل accessible
نوم او د پروفایل د پرانیستلو عمل ساتي.

د عکس ټاکل preview دی؛ د ساتلو لپاره اوسنی پاسورډ او `Save profile` پکار دي.
د انځور د ناساتل شوي بدلون پر مهال فورمه ښکاره پیغام ورکوي. له بریالي Save
وروسته عکس د User په database record کې ساتل کېږي او login/refresh یې بېرته
راولي. د انځور محلي یا موقتي preview په localStorage کې نه ساتل کېږي.

## لنډ خپل پروفایل — ۲۰۲۶-۱۲-۱۹

`My account` اوس یوه کوچنۍ `User profile` پاڼه ده: انځور، نوم، تخلص او ایمیل.
د پاسورډ فورمه د `Change password` په کلیک پرانیستل کېږي او په تړلو پاکېږي.
د Save لپاره اوسنی پاسورډ د موجود API د تایید له مخې غوښتل کېږي. پخوانی
تلیفون او پته په database کې هماغسې ساتل کېږي؛ د اډمین پراخ پروفایل یې لا اداره کوي.

د sidebar په سر کې، د Dashboard پورته، خپل انځور، نوم او ایمیل ښکاري. Save
navbar او sidebar دواړه له ګډ AuthContext څخه سمدستي تازه کوي. Refresh معلومات
له database څخه اخلي. په minimized sidebar کې انځور پاتې کېږي، او د ژبې له
بدلون سره د معلوماتو او layout ځای نه بدلېږي.

د دې UI سمون ۲۲ اړوند browser checks بریالي دي؛ compact fields، اختیاري password،
د پخوانیو تماسونو ساتل، sidebar/navbar تازه کېدل، refresh او درې ژبې پکې کتل شوي.
Backend بیا نه دی بدل شوی؛ بشپړې backend ازموینې د دې کوچني UI سمون لپاره نه دي تکرار شوې.

## د کاروونکو پروفایل او امنیت — ۲۰۲۶-۱۲-۱۹

`My account` اوس خپل نوم، تخلص، عکس، ایمیل، تلیفون او پته سموي او خپل پاسورډ
بدلوي. `Users → Edit profile` د اډمین لپاره هماغه پروفایل او د بل حساب password
reset او soft delete لري. اډمین حسابونه له حذف خوندي دي. بدلونونه اوسنی پاسورډ
غواړي؛ ایمیل/پاسورډ بدلېدل ټول پخواني sessions باطلوي. نقش نه بدلېږي.

انځور په browser کې ۱۹۲px JPEG ته کوچنی کېږي؛ په database کې خوندي کېږي،
localStorage یا نوی upload فولډر نه لري. درې ژبې، Bahij Zar، ثابت LTR ترتیب او
shared theme کاروي. فورمې React Hook Form/Zod او مستقیم api calls لري.

[پښتو API، Postman او ازموینې لارښود](../backend/docs/USER_PROFILE_API.md).

## داخلي پیغامونه — ۲۰۲۶-۱۲-۱۸

اډمین، ریسپشنیسټ، ډاکټر او hospital pharmacist اوس `Messages` کارولی شي.
د انځور په بڼه لېست، څلور summary cards، inbox/sent، لټون، unread filter،
pagination، تفصیل، mark-read، نوی پیغام او reply لري. Navbar خپل unread شمېر
هرې ۳۰ ثانیې او د focus/online/read په وخت تازه کوي. ژبې English/Pashto/Dari،
light/dark او ثابت LTR ترتیب کاروي. په کوچني موبایل کې کنټرولونه لنډېږي.

هر page په مستقیم `api.get/post/patch` کار کوي. د sender او recipient پرته
بل حساب پیغام ته لاسرسی نه لري. Patient او external pharmacist په دې داخلي
staff module کې نه شاملېږي. Reply جلا پیغام دی؛ attachments یا websocket نشته.
د ځنډېدلي send retry په حافظه کې هماغه UUID او متن ساتي؛ refresh یې پاکوي.

د API، محدودیتونو او Postman/لاسي ازموینې ترتیب په
[د پیغامونو پښتو لارښود](../backend/docs/MESSAGES_API.md) کې دی.
د لومړني PDF لارښود ترڅنګ دا نوی module جلا مستند شوی دی.

Focused checks: `npx playwright test messages.spec.js notification-bell.spec.js navbar-clock.spec.js`
او `npm run build`. Backend: `node --test controller/messageController.test.js`.

## د معلوماتو ثبت او بشپړه لاسي ازموینه

له لومړي Admin څخه تر ناروغ، ملاقات، نسخې، درملتون، ذخیرې او Patient portal پورې
ګام په ګام ترتیب په [بشپړ پښتو PDF لارښود](../backend/docs/DATA_ENTRY_TEST_GUIDE_PS.pdf)
کې دی. د معلوماتو بېلګې، د هر ګام تمه شوې پایله، Postman، خطاګانې او چک لېست لري.
د راتلونکو سمونونو لپاره یې [متني سرچینه](../backend/docs/DATA_ENTRY_TEST_GUIDE_PS.md) هم شته.

## په Navbar کې نېټه او وخت — ۲۰۲۶-۱۲-۱۷

`NavbarClock` نېټه او ساعت څنګ په څنګ د `Asia/Kabul` له مخې ښيي. وخت هره ثانیه
د کمپیوټر له ساعت څخه تازه کېږي؛ نو د کاروونکي د کمپیوټر ساعت باید سم وي.
نېټه Gregorian ده او د درې واړو ژبو له locale سره ښودل کېږي. API نه کاروي.
په کمپیوټر کې د navbar منځ کې او په کوچنیو سکرینونو کې په جلا قطار کې پاتې کېږي؛
نېټه او وخت هېڅکله یو د بل لاندې نه راځي. د ژبې له بدلون سره یې ځای ثابت دی.

د کابل د نیمې شپې بدلون، اتومات ساعت، درې ژبې، او د ۳۲۰ تر ۱۳۶۶px پورې بڼه
په اړوندو browser checks کې کتل شوې؛ د موجود navbar د ژبې ترتیب هم بریالی دی.

## په Navbar کې اتومات خبرتیاوې — ۲۰۲۶-۱۲-۱۷

`NotificationBell` د ټولو ننوتلو حسابونو په navbar کې د خبرتیاوو نښه ښيي.
د خپل حساب نالوستل شوی شمېر له موجود `/notifications` API څخه اخلي؛ د غوښتنې
`limit=1` دی او د بل کاروونکي ID نه لېږي. badge تر `99+` پورې لنډېږي، خو اصلي
شمېر په ژباړل شوي accessible نوم کې شته. صفر او ناکام لوستل badge نه ښيي.

شمېر هرې ۳۰ ثانیې، د لارې په بدلېدو، بېرته کړکۍ ته په راتلو او د شبکې په
بېرته وصل کېدو تازه کېږي. په پټه پاڼه کې polling نه کېږي. د «لوستل شوې» له
بریالي عمل وروسته شمېر سمدستي بیا لوستل کېږي. پر نښه کلیک یوازې inbox پرانیزي؛
خبرتیا په خپله لوستل شوې نه نښه کوي. له logout وروسته timer او غوښتنې بندېږي.
دا عادي polling دی؛ WebSocket یا د browser بهر push notification نه دی.

د browser ازموینو ګډ `tests/e2e/browserTest.js` د navbar لوستل له اصلي database څخه جلا
ساتي؛ د خبرتیاوو ځانګړې ازموینې خپل واقعي شکلي mock ځوابونه کاروي.

ازموینه: د bell اته، Appearance شپږ، Notifications نولس، او د login، portal
او reports درې اړوند browser checks بریالي دي؛ ټول ۳۶ بېلابېل checks.
Production build هم بریالی دی. د موبایل او کمپیوټر Dark بڼه په انځورونو کې کتل شوې.

## د برخو کوچني لنډیزونه — ۲۰۲۶-۱۲-۱۷

د Patients، Doctors، Appointments، Prescriptions، Medical records، Allergies،
Catalog، Interaction rules، Pharmacies، Transmissions، Users، Sessions او Audit
لېستونه اوس د سر په برخه کې ګډ `SectionSummary` کارتونه لري. د Patient portal
د تاریخ لېستونه هم دا کارتونه کاروي. د Notifications، Inventory او Reports موجود
لنډیزونه د همدې `SummaryCards` بڼه کاروي؛ د Inventory لنډیز د جدول پورته راغلی.

د سرور ټول شمېر د پلي شویو سروري فلټرونو او موجود لاسرسي له مخې دی. د حالتونو
شمېرې یوازې د ښکاره پاڼې له ریکارډونو حسابېږي او په عنوان کې یې دا توپیر لیکل شوی.
د Users د محلي لټون پایلې هم په ښکاره شمېر کې حسابېږي؛ د سرور ټول شمېر جلا پاتې کېږي.
ورک ټول شمېر د `—` په نښه ښودل کېږي. نوي API calls یا د ټولو پاڼو پټ لوستل نشته.
کارتونه له English، پښتو، دري، ثابت LTR ترتیب او Light/Dark theme سره کار کوي.

ازموینه: د لنډیز ۱۸ browser checks او د اړوندو لېستونو، Notifications، Inventory
او Reports اته checks بریالي دي؛ production build هم بریالی دی.

## د پروژې بنسټ

React، JavaScript، Vite او Tailwind CSS. د کاروونکي د ۲۰۲۶-۱۲-۰۳ غوښتنې له مخې
Tailwind د پخوانۍ plain CSS پرېکړې پر ځای وکارول شو. DaisyUI نه کاروو.
د ۲۰۲۶-۱۲-۰۵ پخوانی درې source فولډرونو شرط د ۲۰۲۶-۱۲-۲۶ د فایلونو د تنظیم
نوې غوښتنې بدل کړ؛ اوسنی جوړښت د دې سند په پیل کې دی.

## د Dashboard پخوانۍ اووه ورځنۍ بڼه — ۲۰۲۶-۱۲-۱۷

Dashboard د کاروونکي د ورکړي reference له مخې د رنګینو metric cards، area-line
ګراف او حلقوي status چارت بڼه لري. Native SVG او موجود Lucide icons کاروي؛
نوې dependency یا فولډر نه دی ورزیات شوی. Theme variables، Indigo/Emerald،
Bahij Zar، درې ژبې، fixed LTR، desktop minimized rail او mobile collapse ساتل شوي.

- د هر رول مهم مجاز cards لومړی، نور totals لاندې دي. Bed occupancy یا Revenue
  جعلي شمېرې نه شته، ځکه پروژه یې modules نه لري.
- **Activity overview** د همدې `GET /dashboard/summary` نوي `trend` fields ښيي؛
  اضافي reports GET نه کوي او audit event نه جوړوي. Staff ټاکلې ورځ د اوو کابل
  ورځو وروستۍ ورځ ده؛ نور cards خپل څرګند all-time/selected-day معنا ساتي.
- Admin/Receptionist د patient registrations او appointments مجموعې، Doctor
  خپل appointments/created prescriptions، Patient خپل linked appointments او
  Pharmacist د خپلو فعالو مجازو pharmacy transmissions created مجموعې ویني.
- حلقوي chart د appointment یا transmission status یوه حقیقي مجموعه وېشي؛
  صفر مجموعه neutral ring لري. بې لاسرسي/ورک معلومات «—» او روښانه پیغام لري.
- **View chart data** د ګراف ټولې نېټې/شمېرې په جدول کې هم ښيي. د ګراف points
  tooltip/focus لري؛ په موبایل کې chart خپل horizontal scroll لري او پاڼه نه پراخوي.
- Refresh، نېټه، د خپل workspace action او notification inbox links کار کوي.

ازموینې: د Dashboard/Notification او Pharmacy workflow دوه focused Backend
suites بریالي دي (۵۶ checks). د Dashboard/Appearance شل browser cases بریالي شول؛ د نوي
charts تش حالت، access loss، درې ژبې، light/dark، mobile او minimized sidebar
ازمویل شوي. د وروستي unavailable-display سمون وروسته پنځه اړوند cases بیا
بریالي شول. وروستی production build بریالی دی؛ initial chunk 768.36 kB
(gzip 221.34 kB) دی او پخوانی chunk-size advisory لا شته. Desktop او پښتو/Dari
mobile screenshots بصري وکتل شول. د موجود server لپاره `PLAYWRIGHT_BASE_URL` باید د هغه واقعي
binding سره برابر وي؛ په دې کمپیوټر کې localhost د IPv6 listener کاروي.

## د نسخې بشپړ browser سفر — ۲۰۲۶-۱۲-۱۷

په frontend کې `npm run test:workflow` درې نوي live cases چلوي. هماغه موجود
جلا MongoDB، Vite/Express او خیالي حسابونه کاروي؛ `page.route` یا mock API نشته.
دا cases د `npm run test:live` هم برخه دي؛ ټول live cases اوس **۱۱** دي.

1. **بریالی تعلیمي جریان:** د ډاکټر UI structured Draft جوړوي، رښتینی simulated
   Safety Check بشپړ clear راځي، ډاکټر password/consent او د ۱۰ stock units پلان
   تاییدوي. Server د لاسلیک integrity تاییدوي او د signed نسخې PATCH ردوي.
   هماغه UI نسخه فعال مجاز درملتون ته لېږي. Pharmacist یې لومړی ترلاسه او بیا
   مني؛ په دوو UI عملیاتو کې ۴ او ۶ units سپاري. Stock له ۱۲ څخه ۸ او بیا ۲
   کېږي، دوه DispenseRecord او دوه immutable movements جوړېږي؛ د لاسلیک ارزښت
   هماغسې پاتې دی. د ډاکټر embedded signing audit او transactional transmission/
   dispensing audit جلا کتل کېږي. Verified patient خپل signed snapshot، delivery
   او دوا سپارلو مقدارونه په Portal کې ویني؛ د staff د dispensing reason متن
   Patient Portal API ته نه غوښتل کېږي.
2. **Interaction warning:** خیالي warning rule د ingredient pair لپاره وي.
   رښتینی check warning ورکوي؛ د لاسلیک UI نه پرانیستل کېږي او مستقیم API sign
   هم 409 ورکوي. Draft هماغسې پاتې وي؛ transmission/dispense نه جوړېږي او stock ۱۲ دی.
3. **Allergy warning:** د خیالي ناروغ mapped allergy د نسخې له ingredient سره
   برابره وي. همدا د UI او Backend لاسلیک بندښت، ثابت Draft او نه بدل شوی stock ګوري.

`seedWorkflowRecords()` یوازې اړین خیالي appointment، catalog/rules، allergy،
membership او batch چمتو کوي. د نسخې جوړول، check، sign، send، acknowledge، accept
او دوا سپارل په رښتیني browser UI کې کېږي. د ناروغ identity link د ازموینې د
setup لپاره د موجود admin API له لارې د transaction په مرسته جوړېږي.

پایله: **درې نوي live cases بریالي دي**. د دواړو warning حالتونه په لومړۍ دوره
کې بریالي شول؛ د بریالي جریان ناسم button selector د موجود
**Choose destination pharmacy** نوم ته سم شو او هماغه happy-path بیا بریالی شو.
د signing audit embedded ځای او د Patient Portal محدود dispensing fields هم د
اصلي قرارداد له مخې کتل کېږي؛ د staff reason د ناروغ په UI کې نه اټکلېږي.
د بشپړ dispensing پاڼه بصري هم وکتل شوه. Syntax او `git diff --check` بریالي دي؛
د test ports او خپل موقتي Database پاکېدل تایید شوي.

تولیدي UI/controllers نه دي بیا لیکل شوي؛ په دې پړاو کې یوازې test fixtures،
browser cases، npm command او د چلولو لارښود زیات شوي. د پخوانیو ۸ live cases،
۴۶۷ Backend checks او ۳۹۷ mock UI checks شواهد ساتل شوي؛ بې‌اړتیا عمومي دورې یا
production build بیا نه چلوو، ځکه production source/dependencies نه دي بدل شوي.

دا سفر د موجود academic hospital-pharmacy جریان ثبوت دی. Deployment، معتبر
clinical knowledge/signing او پخوانۍ ثبت شوې امنیتي تشې جلا پاتې موضوعات دي؛
synthetic check یا academic HMAC د حقیقي طبي استعمال اجازه نه ده.

## رښتینی API او Database integration — ۲۰۲۶-۱۲-۱۶

`npm run test:live` له frontend څخه رښتینی browser، Vite proxy، د اصلي Express
app لارې او جلا MongoDB replica set یوځای چلوي. `tests/e2e/live-api.e2e.js` هېڅ mock
`page.route` نه کاروي. عادي mock suite هماغه `npm run test:ui` دی؛ live فایل
`.e2e.js` نوم لري او یوازې خپل `playwright.live.config.js` یې ټاکي.

شرطونه: د دواړو موجودو backend/frontend npm dependencies نصب، Microsoft Edge،
او `mongod` په PATH کې وي. که اړتیا وي په PowerShell کې
`$env:MONGOD_BINARY='C:\Program Files\MongoDB\Server\5.0\bin\mongod.exe'`
وټاکئ. د test خپل ports **5181** او **5801** باید خالي وي. Vite د همدې project
دوهم dev process نه مني؛ د live ازموینې پر وخت بل frontend dev process بند کړئ.

- `backend/app.js` اوس هماغه موجود Express middleware/routes صادر کوي.
  `backend/server.js` عادي .env، MONGO_URI، index initialization او port 5000
  startup ساتي. د API قرارداد او صلاحیتونه په دې جلا کولو نه بدلېږي.
- `backend/tests/browserTestServer.js` د Playwright worker دننه خپل mongod په تصادفي
  loopback port، خپل mkdtemp فولډر او `hospital_rx_browser_tests` Database جوړوي.
  .env/MONGO_URI نه لولي. لنډمهالې JWT/signing keys او شپږ خیالي role حسابونه لري.
  د هر case reset یوازې له خپل نوم/host تایید وروسته کېږي. د ازموینې پای کې
  server/DB بندېږي او یوازې تایید شوی خپل temp فولډر پاکېږي.
- `HOSPITAL_RX_TEST_API_URL` یوازې د Vite test proxy override دی؛ عادي proxy
  بیا هم `http://127.0.0.1:5000` دی. د واقعي کاروونکو passwords یا tokens په
  repository کې نه دي اچول شوي؛ د دې fixture password یوازې خیالي ازموینې ته دی.

اته جلا live cases دا برخې ګوري:

1. رښتینی login، server session، refresh persistence او بې‌لیکنې settings GET.
2. د اډمین UI له لارې hashed patient login، جلا Patient record نه جوړول او د
   اډمین token ساتل؛ نوی حساب په رښتیني browser کې ننوتلای شي.
3. ناسم approval password، version-safe deactivate/reactivate، embedded audit
   او د پخوانیو tokens باطل پاتې کېدل.
4. د بل خپل session بندول او د current browser logout په DB او localStorage کې.
5. دوه admin browserونه، settings 409 conflict، atomic history او Audit UI filters.
6. پنځه غیرادمین رولونه: public contacts لوستل، admin API 403 او خپل sessions.
7. Staff read smoke: Patients، Doctors، Appointments، Medicines، Ingredients،
   Interaction rules، Medical records، Allergies، legacy Prescriptions، د خالي
   Transmission لېست او د مثبت appointment count رښتینی audited report.
8. د فعال pharmacy membership له مخې directory/stock، transaction-based verified
   patient link، خپل portal/history/allergies او recipient notification لوستل.

پایله: **اته بېلابېلې live cases بریالۍ شوې**. لومړنۍ دوره ۵/۶ وه؛ د history
د test query لپاره `select('+history')` اړین و، ځکه model یې په عادي read کې پټوي.
په بل focused run کې دغه case او pharmacy/portal case بریالي شول؛ staff smoke کې
د ingredient نوم پر ځای د rule outcome تمه سمه شوه، ځکه اصلي API د pair IDs
ورکوي. وروستۍ staff-only بیاازموینه بریالۍ وه. تولیدي منطق ته د دغو دوو
ازمایښتي تمو د سمولو لپاره بدلون نه و پکار؛ بریالۍ cases بې‌اړتیا بیا نه دي چلېدلې.

د ګډ app د جلا کېدو لپاره د Backend بشپړ `npm test -- --test-reporter=dot`
suite هم چلېدلی: **۴۶۷ بریالۍ، صفر ناکامې**. Frontend production build بریالی دی؛
د پخواني 765.19 kB initial chunk advisory حالت هماغه دی. د مخکینۍ ۳۹۷-case mock
UI دورې بریالۍ شواهد ساتل شوي؛ په دې test/setup پړاو کې ټول mock suite بیا نه دی تکرار شوی.
دا live suite د signed prescription د جوړولو، safety/sign/send/dispense ټول browser
سفر، production deployment یا معتبر clinical knowledge/signature تصدیق نه دی.
د دغو workflows موجود Backend suites او mock UI tests جلا شواهد دي؛ د واقعي
ناروغانو لپاره clinical اعتبار نه ادعا کېږي.

## وروستۍ دوې Frontend برخې — ۲۰۲۶-۱۲-۱۶

### ۱. Users او My sessions

- **Users** یوازې hospital_admin ته ښکاري. `GET /auth/users?page&limit` د سرور
  pagination کاروي؛ د نوم/email لټون یوازې په ښکاره پاڼه کې دی، د ټول DB لټون نه دی.
- **Create user account** د موجود AccountForm، RHF/Zod او `POST /auth/users` له
  لارې له شپږو موجودو رولونو حساب جوړوي. د اډمین token نه بدلوي. عام Signup بیا
  هم role selector نه لري؛ د doctor profile، patient link او pharmacy membership
  جلا موجودې پاڼې کاروي. عمومي role-change/password-recovery API نه اټکلېږي.
- **Change status** دلیل، د اډمین اوسنی password او څرګند checkbox تایید غواړي.
  `PATCH /auth/users/:id/status` یوازې isActive/version/reason/password لېږي؛
  version هماغه server authVersion دی. اډمین حسابونه دلته نه غیرفعالېږي.
  هر بدلون پخواني tokens باطلوي؛ بیا فعالول نوی login غواړي. Password نه ساتل
  کېږي او د ناکام تایید وروسته پاکېږي. یوازې د همدې endpoint دقیق
  `Approval password is incorrect` ځواب session نه ختموي؛ نور 401 logout کوي.
- د conflict، permission یا نامعلومې لیکنې وروسته پخوانی form پاکېږي او تازه
  Users GET کېږي. لیکنه په اتومات ډول نه تکرارېږي؛ تازه حالت باید بیا وکتل شي.
- **My sessions** ټولو شپږو رولونو ته شته؛ `GET /auth/sessions?page&limit` یوازې
  د خپل حساب active/unexpired sessions ښيي. currentSessionId له سرور راځي.
  د بلې خپلې ناستې بندول څرګند تایید او `POST /auth/sessions/:id/revoke {}` غواړي؛
  د اوسني browser بندول موجود logout کاروي، server session او local token دواړه
  پاکوي. Device/IP معلومات API نه لري، نو جعلي معلومات نه ښیو.

### ۲. Hospital settings او Audit history

- **Hospital settings** ټولو ننوتلو رولونو ته public-safe contacts ښيي:
  `GET /settings/hospital` نه لیکي؛ default version 0 هم ملاتړ لري.
- یوازې اډمین **Edit hospital contacts** لري. RHF/Zod د plain text، نوم، phone،
  email او reason حدود ګوري. `PATCH /settings/hospital` یوازې بدل شوي contact
  fields، numeric version او reason لېږي؛ optional contacts په تش متن پاکېږي.
  Timezone ثابت Asia/Kabul دی. Clinical policy، signing keys او theme دلته نه بدلېږي.
- د stale version یا نامعلومې لیکنې وروسته تازه GET او پاک form راځي؛ blind retry
  نشته. Settings/history د موجود Backend له atomic ساتنې کار اخلي.
- **Audit history** یوازې اډمین ته read-only ده: `GET /audit-logs` from/to، action،
  actorId او page/limit لېږي. د کابل وروستۍ ۳۰ ورځې default، inclusive ۱–۹۰ ورځې حد
  دی. Apply filters څرګند دی؛ pagination او refresh پلي شوي filters ساتي، draft
  filter بدلونونه په پټه نه لېږي. ټول ۲۴ موجود backend actions انتخاب لري.
- اصلي actor/target IDs، وخت، reason، version، before/after او report metadata ښيي.
  نومونه، reasons او API ارزښتونه نه ژباړو؛ متن په React کې escape کېږي. دا د
  ثبت شوو events کتنه ده؛ د پخوانیو modules ټول events، login failures او رد شوې
  غوښتنې لا بشپړ audit نه لري. د audit د بدلولو یا حذفولو UI نشته.

دواړه برخې مستقیم api.get/post/patch، ګډ theme او en/ps/fa ژباړې کاروي؛ ټول
layout LTR پاتې دی، mobile collapse او desktop minimize ساتل شوي. نوې سرچینه،
dependency یا فولډر نه دی جوړ شوی. له token او بڼې پرته د حساب، password، audit
او settings معلومات browser storage ته نه ځي.

ازموینې: `npm run test:accounts` او `npm run test:admin-settings`؛ ټولې **۳۲**
نوې browser cases بریالۍ دي. Mock API او خیالي معلومات دي؛ حقیقي DB نه بدلوي.
د بشپړ Frontend milestone suite پایله: **۳۹۵/۳۹۷** په لومړۍ عمومي دوره کې بریالۍ
شوې. د ژبې د فایل د dev-server تازه کېدو له امله د allergy یو case بیا load شوی
و؛ جلا بیا ازموینه یې بریالۍ شوه. د Catalog چټکو پرله‌پسې filters یو حقیقي race
وښود: زاړه render params کله ناکله پخوانی form/ingredient انتخاب غورځاوه.
`CatalogPage.filter/changePage` اوس وروستی browser URL لولي؛ د همدې Catalog ټولې
**۱۴** cases له سمون وروسته بریالۍ شوې. نو د **۳۹۷ بېلابېلو checks** وروستۍ
تایید شوې پایلې بریالۍ دي؛ ټول suite بیا بې‌اړتیا نه دی تکرار شوی. د ثابتو tests
expectations نه دي کمزوري شوي. دا د mocked API ازموینې دي، نه live DB integration.

وروستی `npm run build` بریالی دی؛ initial JS **765.19 kB**، gzip **220.56 kB** دی.
د 500 kB chunk پخوانی advisory لا شته؛ دا build failure نه دی. د Backend کوډ او
database نه دي بدل شوي، نو د Backend پخواني suites په دې frontend پړاو کې بیا
نه دي چلېدلي. `git diff --check` هم بریالی دی.

د پلان دواړه پاتې Frontend ډلې اوس موجودې دي. وروستی حقیقي API/DB integration
او deployment ارزونه لا جلا کار دی؛ معتبر clinical knowledge/signing، ځنډېدلی
CareAssignment، refresh tokens او د public signup privilege provisioning معلومې
تېرو تشې په دې UI کار نه حل کېږي. د تعلیمي modules شتون د production clinical
سیستم د بشپړېدو معنا نه لري.

## راپورونه او تحلیلونه — ۲۰۲۶-۱۲-۱۵

Sidebar **Reports** د Admin، Doctor، Receptionist او دواړو Pharmacist رولونو لپاره
دی. Patient دا پاڼه نه لري. Backend د JSON او CSV لپاره بیا خپله اجازه ګوري؛
د client د ډولونو لېست د سرور authorization بدیل نه دی.

1. **Report type** د Admin لپاره appointments/prescriptions/safety-checks/inventory،
   د Doctor لپاره لومړي درې، Receptionist ته یوازې appointments او Pharmacist ته
   یوازې inventory ښيي. Doctor scope د خپل User حساب له مخې سرور ټاکي؛ د بل
   doctor یا patient ID هېڅ report query ته نه لېږو.
2. د نېټو راپور کې **From date (Kabul)** او **To date (Kabul)** وټاکئ او **Generate
   report** ووهئ. لومړنی انتخاب د کابل وروستۍ ۳۰ ورځې دی؛ دواړه حدود شامل دي.
   صحیح Gregorian نېټه او له ۱ تر ۹۰ ورځو منظمه موده RHF/Zod ګوري؛ سرور هم بیا
   اعتبارسنجي کوي. د browser timezone د نېټو مانا نه بدلوي. Report په mount کې
   اتومات نه غوښتل کېږي، ځکه هر بریالی read خپل audit ثبتوي.
3. `GET /reports/:type` یوازې from/to/format:json لېږي. Server total، byStatus او
   date/status rows ورکوي. **Displayed report** server scope، generatedAt او پلي
   شوې موده ښيي. Counts by status او Daily totals د همدې مجموعو ساده CSS ګرافونه
   دي؛ نوې chart dependency نه ده نصب شوې. ورځنی ګراف د حالتونو مجموعې جمع کوي؛
   یوازې د records لرونکې ورځې ښيي، د بې‌ریکارډ ورځو لپاره اټکلي rows نه جوړوي.
4. Table هره پاڼه د بشپړ راستانه شوي bounded راپور ۲۵ rows ښيي؛ دا client paging
   دی، API ته page/status اضافي query نه ځي. تش راپور صفر totals او څرګند empty
   state لري. Prescription count د ریکارډ شمېر دی، revision شمېر نه دی؛ academic
   signed، cancelled signed او legacy records پکې شاملېږي. Safety شمېر د تاریخي
   simulated check هڅې دی، نه unique نسخې یا د اوسني خوندیتوب تایید.
5. Inventory کې موجود PharmacyPicker د approved/active pharmacy له ټاکلو سره
   `GET /reports/inventory?pharmacyId&format=json` لولي. Pharmacist یوازې د خپل
   مناسب active membership pharmacy ته لاسرسی لري؛ نور stock APIs نه لولي.
   from/to نه لېږل کېږي. Snapshot د هر Medicine ID batches/totalUnits/usableUnits/
   expiredUnits ښيي؛ aggregate cards هم له همدغو rows جمع کېږي. نومونه نه اټکلوي
   او catalog permission نه پراخوي. Unexpired واحدونه clinical safety یا د دوا
   current eligibility نه ثابتوي. Server له ۵۰۰ medicines زیات راپور په 409 ردوي.
6. **Download CSV** یوازې د بریالي JSON راپور وروسته فعال دی. د فورم فلټر بدل
   شي، تر نوي Generate پورې بندېږي؛ پخوانی ښکاره راپور خپل applied filters ښکاره
   ساتي. د ډول بدلون پخوانی راپور پاکوي. CSV د پلي شوو فلټرونو په format:csv
   مستقیم له سروره Blob اخلي؛ د جدول له اوسني page څخه فایل نه جوړوي.
7. CSV نوی server aggregate او جلا audited request دی؛ له مخکیني JSON snapshot
   سره د معلوماتو بدلون ممکن دی. Browser ته د download پیل پیغام ورکول کېږي،
   نه د disk save د بشپړېدو ادعا. Export JSON/error په اټکل CSV نه ګرځوو. اصلي
   server bytes او English CSV ستونې/notice نه بدلېږي. Inventory فایل simulated
   نوم لري؛ د دې CSV پنځه ستونې د inventory API هماغه محدود قالب دی.
8. ناکام JSON پخوانۍ شمېرې پټوي؛ retry د Generate له لارې نوی read دی. CSV failure
   فایل نه جوړوي، او 403/404 پخوانی ښکاره راپور هم پاکوي. 401 Login ته ځي. DB/audit
   failure نیمګړی راپور نه ښيي. Reads/export خپل audit زیاتوي، خو clinical records
   نه بدلوي. Report/CSV/filter data په browser storage کې نه ساتل کېږي.

درې ژبې، ګډ theme variables، Bahij Zar، ثابت LTR او کوچنی Sidebar ساتل شوي.
نوي folders، dependencies، backend logic یا shared Auth بدلون نشته. راپورونه
تعلیمي aggregate counts دي؛ patient row export، مالي راپور، validated clinical
تحلیل او historical inventory balance پکې نشته.
قرارداد: [REPORTS_API.md](../backend/docs/REPORTS_API.md).

تایید: **۲۶ بېلابېلې focused ازموینې بریالۍ** — ۲۵ browser cases او یوه د نېټو
د حدونو ازموینه. د کارتونو/جدول د وروستي برابرولو وروسته درې ظاهري cases بیا
وچلېدل؛ ټول executions ۲۹ دي. Role choices/ownership، د کابل default د بل browser
timezone لاندې، ۹۰ ورځې، chart aggregation، empty/table paging، exact CSV bytes،
dirty filters، inventory scope، audit/export failure، revoked access او 401 پوښل
شوي. Desktop او ps/fa dark mobile بڼه او د ۷۳ UI متنونو ژباړې وکتل شوې.
Build او staged whitespace check بریالي دي؛ د initial chunk پخوانی >500 kB advisory
شته (شاوخوا ۷۴۴ kB، gzip ۲۱۶ kB). Mock APIs کارول شوي؛ حقیقي database/audit ته
نه دي لیکل شوي او live report workflow end-to-end نه دی چلول شوی. Backend code
نه دی بدل شوی، نو backend suite بیا نه ده چلول شوې.

```powershell
npm run test:reports
```

اوس دوه لویې frontend ډلې پاتې دي: Users/sessions او Settings/audit؛ ورپسې وروستۍ
ګډه کتنه. پخواني نېټه‌لرونکي یادښتونه د هماغه پړاو تاریخي حالت ښيي.

## خبرتیاوې — ۲۰۲۶-۱۲-۱۵

1. د هر رول په حساب Sidebar **Notifications** یا د Dashboard **Open notification
   inbox** پرانیزئ. `GET /notifications` یوازې خپل inbox لولي؛ client د بل recipient
   ID نه لېږي. **Notification status** ټولې، unread یا read خبرتیاوې فلټر کوي؛
   filter بدلول لومړۍ پاڼې ته ځي. Pagination د سرور page/limit کاروي.
2. **Unread across your inbox** د حساب ټول unread شمېر دی؛ د filter/page شمېر نه دی.
   **Refresh inbox** تازه read کوي او د ناکامې کتنې پر مهال پخواني معلومات پټوي.
   د اعلان اصلي title/message نه ژباړو؛ یوازې UI labels/feedback ژباړېږي.
3. **View notification** جلا recipient-only `GET /notifications/:id` لولي. یوازې
   پرانیستل readAt نه بدلوي. **Mark as read** تش `{}` په PATCH `/:id/read` لېږي؛
   د سرور readAt ښيي او تڼۍ وروسته ورکېږي. Retry هماغه idempotent PATCH دی؛ لومړی
   readAt نه بدلوي. Mark-unread، edit او delete APIs نشته او UI یې نه جوړوي.
4. د **Back to inbox** په تګ سره count له سره لوستل کېږي؛ Dashboard ته ستنېدل هم
   summary تازه لولي. Live push/WebSocket/polling او global unread badge نه دي جوړ شوي.
5. یوازې Admin **Send announcement** ویني. `/auth/users?page&limit=50` د حسابونو
   موجود لېست لولي؛ ټول رولونه انتخابېدای شي. انتخاب د account pages په بدلون کې
   ساتل کېږي. Recipient د User account ID دی؛ Patient record/Doctor profile ID نه دی.
6. د ترلاسه کوونکي حساب، title له ۲ تر ۱۰۰ او message له ۲ تر ۵۰۰ plain-text تورو
   ولیکئ. HTML/control characters رد کېږي. له confirmation وروسته مستقیم POST
   یوازې recipientId/title/message/requestId لېږي؛ type، actor او readAt سرور ټاکي.
   عمومي اداري پیغام کې تشخیص، دوا، پاسورډ او شخصي طبي معلومات مه لیکئ.
7. بریا recipient/reference ښيي؛ Admin ته د بل حساب notification detail لینک نه
   ورکوي. لېږونکی حتی Admin هم د بل recipient inbox نه شي لوستلای. **Create another
   announcement** نوی تش فورم جوړوي. لېږل شوي اعلانونه خپل sender outbox نه لري.
8. Network/5xx نامعلومه پایله original normalized body او UUID په React حافظه کې
   قلف ساتي؛ fields بند وي او **Retry same announcement** عین غوښتنه بیا لېږي.
   د accounts reload pending body نه بدلوي. Server replayed:true له duplicate پرته
   پخوانۍ بریا تاییدوي. 400/403/404/409 وروسته نوی send تر بریالي account reload بند
   وي؛ fields ساتل کېږي. اتومات write retry نشته. له مخه وتل/refresh pending معلومات
   پاکوي؛ Abort د server commit نه لغوه کوي. د اعلان له بیا جوړولو مخکې ترلاسه
   کوونکي سره پایله وګورئ. Clinical/message/retry data browser storage ته نه لیکو.
9. Workflow ډول د موجود backend له خوا verified patient ته عمومي نسخه خبرونه
   ورکوي؛ UI د patient لپاره **Open patient portal** لینک ښيي. Portal اوسنی active
   verified link جلا غواړي. Notification د clinical access بدیل نه دی؛ detail کې
   clinical staff APIs یا د ناروغ اټکلي IDs نه کاروو. Unlinked patient خپل عمومي inbox
   لوستلای شي. Appointment automation، email، SMS او push په دې پړاو کې نشته.

هماغه shared theme، ثابت LTR، Bahij Zar او English/Pashto/Dari کارول شوي.
نوي folders/dependencies، backend logic یا shared Auth بدلون نشته.
قرارداد: [NOTIFICATION_API.md](../backend/docs/NOTIFICATION_API.md).

تایید: **۲۹ focused browser ازموینې بریالۍ** — ۱۹ نوې Notification او ۱۰ اغېزمنې
Dashboard ازموینې. شپږ رولونه، own inbox، فلټر/paging، explicit mark-read، server
readAt، updated counts، plain-text validation، recipient paging، exact UUID/body
retry، 400/403/404/409، safe text rendering، 401 او ps/fa dark mobile LTR پوښل شوي.
Desktop/mobile screenshots او د module د ۶۴ متنونو ps/fa ژباړې وکتل شوې. Build او
staged whitespace check بریالي دي؛ د initial chunk پخوانی >500 kB advisory شته
(شاوخوا ۷۳۱ kB، gzip ۲۱۲ kB). دا mocked API browser tests دي؛ اصلي DB ته اعلان نه
دی لېږل شوی او live notification workflow end-to-end نه دی چلول شوی. Backend suite
بیا نه ده چلول شوې، ځکه backend application کوډ نه دی بدل شوی.

له دې برخې وروسته درې لویې frontend ډلې پاتې دي: Reports/analytics، Users/sessions،
Settings/audit؛ بیا وروستۍ ګډه کتنه.

```powershell
npm run test:notifications
```

که Vite له مخکې روان وي، د هماغه سرور URL په `PLAYWRIGHT_BASE_URL` کې ورکړئ؛
په یوه پروژه کې دوهم Vite مه چلوئ. Browser tests خیالي API ځوابونه کاروي.

## کوچنی Sidebar — ۲۰۲۶-۱۲-۱۴

په ۷۶۸ پکسلو او لویه پرده کې د Header د مېنو تڼۍ Sidebar له ۲۴۰ څخه ۸۰ پکسلو
ته کوچنی کوي. نښې، فعال لینک او د کیبورډ لاسرسی پاتې دي؛ متنونه د screen reader
لپاره ساتل کېږي او د ماوس په وړلو د هرې نښې ژباړل شوی نوم ښکاري. بیا کلیک یې
بشپړ پراخوي. د پاڼې په بدلولو کوچنی حالت پاتې کېږي؛ browser refresh عادي پراخ حالت
راولي. په موبایل کې پخوانی open/close او د لینک له ټاکلو وروسته تړل ساتل شوي.
درې ژبې Sidebar چپ لوري ته ساتي او light/dark هماغه ګډ رنګونه کاروي.

درې focused browser tests بریالي شول: د ژبو ثابت ترتیب، کوچني Sidebar کې
د کیبورډ/فعال لینک کار او د موبایل navigation. Light/dark desktop screenshots
وکتل شول؛ build بریالی دی. Backend یا database نه دي بدل شوي.

## د ناروغ شخصي پاڼه او تایید شوی حساب — ۲۰۲۶-۱۲-۱۴

### د Browser له لارې کتنه

1. د ناروغ **login account** باید `patient` رول ولري او د روغتون Patient record
   هم موجود وي. دا دوه جلا ریکارډونه او جلا IDs دي؛ یو بل په اتومات نه جوړوي.
2. د Admin په حساب **Patients → View → Patient portal access** ته لاړ شئ.
   **Patient login account** کې موجود patient حساب وټاکئ. لېست `/auth/users`
   page/limit لولي، یوازې patient رول ښيي او انتخاب د پاڼې په بدلون کې ساتي.
   که په دې پاڼه کې patient نه وي، بله account page وګورئ یا login حساب لومړی ثبت کړئ.
3. د کس هویت په مستقیم ډول تایید کړئ، checkbox ووهئ، دلیل ولیکئ او
   **Link verified account** تایید کړئ. ورته نوم، تلیفون یا ایمیل د هویت ثبوت نه دی.
   مستقیم POST د `userId/version/reason/identityVerified:true` له لارې دی.
   فعال link د بل حساب په ټاکلو نه بدلېږي؛ لومړی یې باید لغوه کړئ.
4. Admin **Revoke access** له دلیل او confirmation سره اوسنی version لېږي؛ دا د
   ناروغ account یا clinical record نه حذفوي. د ناروغ موجود token ته هم راتلونکی
   portal request بندېږي. له لغوه کولو وروسته بیا explicit verified link جوړېدای شي.
5. د patient په حساب ننوزئ او Sidebar **Patient portal** پرانیزئ. **Overview** خپل
   نوم، زېږون، جنس، تماس او د پنځو برخو لینکونه ښيي. بې verified active link حساب
   معلومات نه ویني؛ د Admin د تایید لارښوونه او read retry ویني.
6. **Update my contact** یوازې phone/address سموي. phone له ۷ تر ۱۵ digits، اختیاري
   country code او display separators مني؛ address تر ۳۰۰ plain-text تورو دی او
   تشول یې پته پاکوي. نوم، جنس، زېږون او role editable نه دي. مستقیم PATCH یوازې
   phone/address لېږي؛ patientId یا userId نه لېږي.
7. **Appointments، Medical history، Prescriptions، Allergies and sensitivities،
   Dispense history** جلا server-paginated cards دي. `/me/*` یوازې page/limit اخلي؛
   د ناروغ پېژند سرور له اوسني link څخه ټاکي. Staff detail APIs یا links نه کاروي.
   Backend یوازې finalized طبي تاریخچه او signed نسخې خپروي؛ draft پکې نشته.
8. د نسخې snapshot یوازې `integrity:valid` وخت ښودل کېږي؛ invalid/unavailable
   ځواب کې محتوا پټه ده، حتی که payload ورسره وي. Cancellation او linked correction
   references، delivery status او quantity/dispensed جلا ښکاري. Valid HMAC د اوسني
   اعتبار یا clinical safety ثبوت نه دی. بدیله draft نسخه یوازې reference لري؛
   محتوا ته staff link نه جوړېږي. نالېږل شوې نسخه په اټکل received نه ښیو.
9. **Report an allergy or sensitivity** کې substance له ۲ تر ۱۵۰ او reaction له
   ۲ تر ۵۰۰ plain-text توري غواړي. POST یوازې substance/kind/reaction لېږي؛ server
   source:patient_reported، verificationStatus:unconfirmed او بې ingredient mapping
   ټاکي. د تایید، ردولو، mapping، edit/delete اجازه د ناروغ په UI کې نشته.
10. نامعلومه پایله، validation/conflict یا duplicate وروسته write تر تازه GET بند
    وي. **Reload and review** یا Admin **Reload current access** اوسنی حالت لولي؛
    اتومات write retry نشته. ناکام fields په حافظه کې تر review پورې پاتې وي.
    له مخه وتل/refresh یې پاکوي؛ Abort د server commit د لغوه کېدو ضمانت نه دی.
    د لغوه link `403` پخوانۍ ښکاره clinical معلومات پټوي؛ `401` Login ته ځي.

Clinical معلومات، patient IDs او ناکام body په localStorage/sessionStorage کې نه
ساتو. API کې چې doctor/pharmacy/medicine نوم نه وي populated، دقیق reference ID
ښیو؛ نوم نه اټکلوو. هماغه shared themes، انګلیسي/پښتو/دري، ثابت LTR، Bahij Zar او
RHF/Zod کارول شوي. نوي فولډرونه، dependencies یا backend/Auth بدلونونه نشته.
Portal mutations د موجود MongoDB replica-set transactions غواړي. دا تعلیمي
simulation ده؛ د واقعي ناروغ د درملنې لپاره نه ده.

قرارداد: [PATIENT_PORTAL_API.md](../backend/docs/PATIENT_PORTAL_API.md).
اوس د frontend څلور لویې ډلې پاتې دي: Notifications، Reports/analytics،
Users/sessions، Settings/audit؛ ورپسې وروستۍ ګډه کتنه.

تایید: **۳۲ بېلابېلې focused browser ازموینې بریالۍ** — ۲۳ نوې Portal/link او
۹ اغېزمنې patient management ازموینې. د دواړو runونو ټول executions ۳۴ دي؛ د ژباړې
له سمون وروسته دوه mobile cases بیا وچلېدل. Identity checkbox، versioned link/revoke/
relink، picker paging، role boundaries، 409/503/unknown outcomes، contact validation،
پنځه scoped lists، signed integrity gating، cancellation/corrections، self-report او
revocation/401 پوښل شوي. Desktop او ps/fa dark mobile screenshots وکتل شول؛ د
module ټول ۱۰۶ UI متنونه د دواړو ژبو ژباړې لري. Build بریالی دی؛ د initial chunk
پخوانی >500 kB advisory شته (شاوخوا ۷۱۸ kB، gzip ۲۰۹ kB). Mock APIs او خیالي معلومات
کارول شوي؛ د واقعي DB transactions end-to-end نه دي چلول شوي. Backend suite بیا نه
ده چلول شوې، ځکه backend application کوډ نه دی بدل شوی.

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:5173'
npm run test:portal
```

## د دواوو ذخیره — ۲۰۲۶-۱۲-۱۴

Sidebar **Medicine inventory** د Admin، hospital_pharmacist او external_pharmacist
لپاره دی. approved/active pharmacy وټاکئ او **Open pharmacy inventory** ووهئ. د
Pharmacy details او Transmission details **Manage pharmacy inventory** هم هماغه
مخ ته ځي. Doctor، Patient او Receptionist stock routes نه لري؛ backend د مناسب
فعال غړیتوب او pharmacy type اجازه په هر request کې بیا ګوري.

1. څلور summary cards د batches، ټول units، unexpired او expired units شمېرونه
   ښيي. Batch list د expiry له مخې server ترتیبوي؛ expired/zero batches هم د حساب
   لپاره پاتې دي. Summary، batch list او movements جلا reads دي، ګډ atomic snapshot
   نه دي. د summary checkedAt د کابل له مخې ښودل کېږي.
2. **Receive stock batch** کې Admin او hospital_pharmacist د موجود MedicinePicker
   له search/paging/retry څخه فعال medicine ټاکي او **Use this medicine** وهي.
   د picker پخوانی default Add medicine line چلند د نسخو لپاره ساتل شوی.
3. external_pharmacist د Catalog GET اجازه نه لري؛ UI دا endpoint نه غواړي او د
   اډمین ورکړل شوی Medicine ID په څرګند valid reference field کې اخلي. Server یې
   current active simulated eligibility تاییدوي. د رولونو اجازه نه ده پراخه شوې.
4. Batch number له ۲ تر ۸۰ plain-text توري، quantity له ۱ تر ۱۰۰۰۰۰۰ بشپړ stock
   units، دقیق future expiry او دلیل له ۲ تر ۵۰۰ تورو غواړي. datetime-local تل
   **Asia/Kabul** دی؛ `+04:30` په دقیق UTC instant بدلېږي، د کمپیوټر timezone نه کاروي.
   ناممکنې نېټې هم ردوي. د بستو/dose اتومات conversion نشته. Server batch number
   trim/uppercase کوي؛ medicine، pharmacy، batch number او expiry وروسته ثابت دي.
5. Confirmation وروسته مستقیم `POST /pharmacies/:id/inventory/batches` یوازې
   medicineId/batchNumber/expiresAt/quantity/requestId/reason لېږي. Duplicate batch
   او د current medicine ناسم حالت backend ردوي؛ client actor/status نه ټاکي.
6. د batch **Adjust stock** اوسنی batch.version او immutable metadata راښيي.
   مثبت delta ذخیره زیاتوي؛ منفي یې کموي. صحیح غیرصفر delta تر یو میلیون او وروستی
   balance له ۰ تر ۱۰۰۰۰۰۰ پورې غواړي. Expired batch ته زیاتوالی منع دی؛ منفي write-off
   منل کېږي. POST adjustments یوازې delta/version/requestId/reason لېږي. تازه GET
   نسخه د بل نوي بدلون لپاره وکاروئ؛ batch edit/delete controls نشته.
7. د POST انتظار کې form، Cancel، paging او Reload بند دي. Network/5xx نامعلومه
   پایله original body، values او UUID په React حافظه کې قلف ساتي. **Reload inventory**
   GETونه تازه کوي خو pending body/version نه بدلوي. **Retry same stock request**
   عین body بیا لېږي؛ اتومات retry نشته. د 400/403/404/409 وروسته نوی write تر reload
   بند دی؛ failed fields پاتې وي. له مخه وتل/browser refresh حافظه پاکوي؛ له نوي
   عملیات مخکې movements کې request reference وګورئ. Abort د server commit نه ردوي.
8. Receipt API د expiry future validation د replay lookup څخه مخکې کوي؛ که د retry
   تر وخت expiry تېر شوی وي، بیا غوښتنه 400 کېدای شي. د موجود requestId movement
   وګورئ؛ نوی receipt په اټکل مه جوړوئ. UI د pending replay لپاره نوی expiry/UUID نه جوړوي.
9. **Stock movements** receipt/adjustment/dispense، reason، actor/batch/medicine/request
   references، delta او د هماغه عملیات وروسته balance ښيي. دا historical balance دی،
   current stock نه دی. Medicine/actor نومونه API نه populate کوي؛ UI نومونه نه اټکلوي.
   Batch او movements paging مستقل دي. Summary/movements مستقل retry لري، Refresh
   پخوانی failed data پټوي او mutation بریا ټولې کتنې تازه کوي. History immutable ده.

React Hook Form/Zod، مستقیم Axios calls، shared themes، درې ژبې، ثابت LTR او Bahij
Zar ساتل شوي. نوي folders/dependencies، backend logic یا Auth بدلون نشته. ټول
معلومات خیالي دي؛ د واقعي ناروغ لپاره نه دي. Mutations د موجود MongoDB replica-set
transactions غواړي. ذخیره اوس له frontend ثبتېږي؛ د نسخې dispensing لپاره batches
له همدې مخه برابرولای شئ. Procurement، package conversion، پرمختللي stock alerts
او clinical returns جلا پاتې کار دی.

`npm run test:inventory` خیالي API browser cases چلوي؛ اصلي DB نه بدلوي.
[د Inventory API قرارداد](../backend/docs/INVENTORY_API.md).
راتلونکی frontend پړاو **Patient Portal او د ناروغ د حساب تایید شوې اړیکه** ده.

تایید: **۳۴ بېلابېلې focused browser ازموینې بریالۍ شوې** — ۲۲ نوې Inventory،
۱۰ Dashboard/navigation او ۲ د موجود prescription/MedicinePicker برخې. د مجازو رولونو
ورود، درې منع شوي رولونه، دقیق POST/query fields، confirmation/pending locks، د کابل
expiry د America/Los_Angeles browser timezone سره، ناممکنه/پخوانۍ نېټه، صحیح quantity،
مثبت/منفي/expired write-off، balance حدود، UUID/body/version replay له reload وروسته،
409، read/retry/empty، مستقل paging، session expiry او درې ژبې وازمویل شول. لومړي
run کې ۳۰ تېرې شوې؛ د څلورو test request counters HTML/JavaScript هم شمېرل، نو یوازې
API ته محدود او هماغه څلور بیا بریالي شول. د وروستي sidebar active state او د ثبت
وروسته تازه batch/summary/movements د کتنې لپاره ۶ اغېزمن cases بیا بریالي شول؛
د ښکاره request reference او خوندي retry لپاره ۳ cases هم جلا تایید شوي.
Desktop او پښتو/دري dark mobile screenshots وکتل شول؛ د نوي module متنونه ps/fa
ژباړې لري. وروستی build بریالی دی؛ د initial bundle پخوانی >500 kB advisory شته
(شاوخوا ۷۰۲ kB، gzip ۲۰۵ kB). ازموینو موجود Vite 5173 وکاراوه؛ اصلي DB ته نه دي
لیکل شوي او live MongoDB end-to-end stock flow نه دی چلول شوی. Backend logic او
Auth نه دي بدل شوي، نو بشپړې suites بیا نه دي تکرار شوې.

## د درملتون پروسس او دوا ورکول — ۲۰۲۶-۱۲-۱۴

**Prescription transmissions → View** اوس د خپل approved/active درملتون د فعال
hospital_pharmacist یا external_pharmacist لپاره **Pharmacy processing** لري.
Admin او sender Doctor جزئیات او د دوا ورکولو تاریخچه لولي؛ د pharmacist پر ځای
عملیات نه شي کولای. Backend په هر mutation کې مناسب غړیتوب، pharmacy type، signed
integrity او cancellation بیا ګوري. د missing snapshot لپاره UI عملیات نه وړاندې کوي.

1. د queued نسخې **Pharmacy action → Acknowledge receipt** وټاکئ. دلیل له ۲ تر ۵۰۰
   ساده تورو ولیکئ او **Confirm pharmacy action** تایید کړئ. POST acknowledge یوازې
   اوسنی numeric version او reason لېږي. Received نسخه کې Accept یا Reject ټاکئ؛
   دواړه جلا POST او خپل دلیل غواړي. Queued مستقیم acceptance/dispensing نه لري.
2. Accepted یا partially_dispensed نسخه کې **Allocate dispensing batches** ووهئ.
   `GET /pharmacies/:id/inventory?page=1&limit=10` د هماغه درملتون ذخیره لولي.
   API د دوا/search فلټر نه لري؛ UI د همدې پاڼې مناسب batches ښيي: نه ختم شوي،
   ذخیره لرونکي او له پاتې prescribed medicine IDs سره برابر. د نورو لپاره paging
   شته؛ Refresh/Retry شته او ټاکل شوې rows/مقدارونه د پاڼو تر منځ ساتل کېږي.
3. **Add batch** سره له ۱ تر ۲۰ distinct batches وټاکئ، بشپړ stock units ولیکئ.
   څو batches د یوې دوا لپاره منل کېږي؛ UI یې مجموعي مقدار د نسخې له پاتې مقدار سره
   پرتله کوي. Expired، zero-stock، foreign pharmacy او نابلده دوا نه ټاکل کېږي.
   Stock/expiry بیا د submit پر وخت له ټاکل شوي metadata سره کتل کېږي؛ دا معلومات
   snapshot دي او server وروستی موجود stock په transaction کې تاییدوي.
4. **Confirm dispensing** دلیل او confirmation غواړي. مستقیم POST dispense یوازې
   version، UUID v4 requestId، reason او ordered `{batchId, quantity}` lines لېږي.
   Client medicine/pharmacy/actor/dispensed/status نه ټاکي. Dose متن د stock مقدار
   نه بدلوي. جزوي ورکړه partially_dispensed او د ټولو پاتې مقدارونو ورکړه dispensed
   کوي. Stock، dispensing record، movement او audit backend په یوه transaction کې ساتي.
5. د POST انتظار کې fields، Cancel او د مخ Reload بند دي. د status-change ناکامي
   بیا write بندوي؛ **Reload transmission** باید وروستی حالت ولولي، ځکه دا غوښتنې
   UUID replay نه لري. د دوا ورکولو 400/403/404/409 هم د نوې لیکنې مخکې reload غواړي.
6. د network/5xx نامعلوم dispensing لپاره هماغه body/UUID په React حافظه کې تړلی
   پاتې کېږي. **Reload transmission** او **Refresh dispensing history** یې نه ورکوي؛
   حتی که اوسنی حالت dispensed شوی وي، **Retry same dispensing request** هماغه پخوانی
   version او ordered lines لېږي. Server replay stock بیا نه کموي. اتومات retry نشته.
   له مخه وتل یا browser refresh حافظه پاکوي؛ له نوي عملیات مخکې تاریخچه وګورئ.
   له مخه وتلو سره request abort کېږي، خو server ښايي له مخکې ثبت بشپړ کړی وي.
7. **Dispensing history** د sender Doctor، Admin او اړوند Pharmacists لپاره scoped
   GET dispenses/page/limit لولي. Reason، وخت، pharmacist/request/batch/medicine IDs
   او مقدارونه ښيي؛ API نومونه نه populate کوي. Pagination، loading، empty/error،
   retry او refresh شته. ناکام refresh پخوانۍ تاریخچه پټوي. Edit/Delete نشته.
8. Rejected، cancelled او dispensed حالتونه نوې لیکنه نه لري. له دوا ورکولو وروسته
   clinical returns، transfer او correction جلا workflow غواړي؛ دلته نه دي جوړ شوي.

React Hook Form/Zod، مستقیم Axios calls، درې ژبې، ثابت LTR، Bahij Zar، shared theme
او responsive بڼه کارېږي. Clinical contents/reasons/retry bodies storage ته نه ځي.
نوې dependency، فولډر، backend logic یا shared Auth بدلون نشته. ټول عملیات خیالي
تعلیمي ازمایښتونه دي؛ د حقیقي ناروغ درملنه نه تاییدوي. Transactions او ثابت signing
key د موجود backend شرطونه دي.

ذخیره باید له مخکې موجوده وي؛ اوس یې له پورته Inventory frontend څخه برابرولای شئ.
Stock receipt، adjustment، summary او movements مخونه پورته تشریح شوي دي.
`npm run test:processing` د همدې برخې mocked
browser cases چلوي؛ اصلي database نه بدلوي.
[Transmission قرارداد](../backend/docs/TRANSMISSION_API.md)،
[Inventory/dispensing قرارداد](../backend/docs/INVENTORY_API.md).

تایید: **۴۶ focused browser tests په یوه run کې بریالي شول** — ۲۰ نوي processing
او ۲۶ د transmission اړوند پخواني cases. د دواړو Pharmacist رولونو عملیات، Admin/
Doctor read-only، queued/received transitions، دلیل/confirmation، هر نوی version،
جزوي/بشپړ dispensing، distinct batches او ۲۰-row حد، stock/expiry/pharmacy/medicine
فلټرونه، مجموعي پاتې مقدار، pending controls، 409/404، نامعلومه پایله، reload سره
هماغه ordered UUID/body replay، history paging/retry او session expiry وازمویل شول.
Desktop او پښتو/دري dark mobile screenshots وکتل شول؛ د نوي module ټول UI متنونه
ژباړې لري. Production build بریالی دی؛ د initial bundle پخوانی >500 kB advisory
شته (شاوخوا ۶۸۲ kB، gzip ۲۰۱ kB). ازموینې mock API ځوابونه کاروي؛ اصلي DB ته
نه دي لیکل شوي او live transaction/stock end-to-end جریان نه دی چلول شوی. Backend
منطق او shared Auth نه دي بدل شوي، نو بشپړې suites بیا نه دي تکرار شوې.

## تایید شوي درملتون ته د نسخې لېږل — ۲۰۲۶-۱۲-۱۴

د خپلې signed catalog نسخې په verified signature برخه کې **Send to pharmacy** شته.
دا یوازې د لیکونکي Doctor لپاره ده؛ cancelled، corrected، draft، legacy، invalid
signature او بې dispensePlan نسخې یې نه لري. فعال Doctor او وروستۍ اجازه backend
بیا ګوري. د Admin او نورو رولونو لپاره د لېږلو فورم نشته.

1. **Choose destination pharmacy** ووهئ. د درملتون نوم/code ولټوئ او approved/active
   درملتون وټاکئ. Hospital او External ډولونه دواړه منل کېږي. د ټاکنې لېست paging،
   retry او refresh لري؛ ټاکل شوی درملتون د پاڼو او لټون تر منځ ساتل کېږي.
2. **Confirm prescription transmission** د confirmation وروسته مستقیم
   `POST /prescriptions/:id/transmissions` ته یوازې pharmacyId او UUID v4 requestId
   لېږي. Patient، medicines، مقدار، role او signature client نه بدلوي. سرور signed
   dispensePlan، integrity، cancellation، own doctor او pharmacy approval بیا ګوري.
3. هره نسخه یوازې یو مقصد لري. د rejected نسخې بل درملتون ته انتقال او بیا لېږل
   دلته نشته؛ backend duplicate destination/request conflict ردوي. بریالی send
   د transmission جزئیاتو GET ته ځي؛ queued حالت د pharmacy acceptance معنا نه لري.
4. د send انتظار کې destination، Cancel، signature verification، outer Refresh او
   cancellation/correction controls بند دي. د network/5xx نامعلومې پایلې لپاره هماغه
   requestId/body په React حافظه کې ساتل کېږي؛ **Retry same transmission request**
   هماغه غوښتنه تکراروي. اتومات retry او browser storage نشته. له دې پاڼې وتل یا
   refresh key له منځه وړي؛ له نوي send مخکې **Review transmissions** وګورئ. د پاڼې
   پرېښودلو پر مهال client request لغوه کېږي، څو ناوخته ځواب مسیر بدل نه کړي؛ سرور
   ښايي تر هغه مخکې لیکنه بشپړه کړې وي. د یوې
   نسخې unique destination سرور ساتي، خو دا د ټولو navigation حالاتو durable retry نه دی.
5. Sidebar **Prescription transmissions** او د Pharmacy details **View pharmacy
   transmissions** لېست ته ځي. مجاز Admin ټول، Doctor خپل، Pharmacists د خپلو فعالو
   approved/type-matched memberships درملتونونو لېږل شوي ریکارډونه لولي. Patient او
   Receptionist دا routes نه لري؛ pharmacy membership عمومي patient history نه ورکوي.
6. `GET /prescription-transmissions` یوازې pharmacyId/status/page/limit کاروي؛
   د prescriptionId، نوم، نېټې یا patient لټون API نشته. UI یې نه اختراع کوي. List
   raw IDs ښيي، ځکه API نومونه نه populate کوي. Detail scoped GET د لېږلو حالت،
   references، version، وختونه، ثابت signed snapshot او quantity/dispensed/remaining
   ښيي. د دوا نوم د snapshot له medicine ID څخه اخلي؛ current Catalog نه راولي.
7. د transmission detail GET د signature cryptographic verification نه کوي.
   UI یې stored snapshot بولي؛ verified approval یا د دوا ورکولو اجازه نه اعلانوي.
   Missing snapshot خام references او څرګند پیغام ساتي؛ معلومات نه اټکلوي. ناکام
   refresh پخوانۍ محتوا پټوي، په ځانګړي ډول که غړیتوب revoke یا pharmacy suspend شي.

ټول معلومات خیالي دي او د واقعي ناروغ د درملنې لپاره مناسب نه دي. Send د backend
موجود MongoDB replica-set transactions او ثابت signing key غواړي. نوی فولډر،
dependency، backend یا shared Auth بدلون نشته. مستقیم api calls، RHF/Zod، درې ژبې،
ثابت LTR، Bahij Zar، light/dark او responsive بڼه کارېږي.

`npm run test:transmissions` د خیالي API browser ازموینې چلوي؛ د اصلي database
send نه کوي. د recipient Pharmacist acknowledge/accept/reject او dispensing frontend
اوس په پورته برخه کې تشریح شوی. [د backend قرارداد](../backend/docs/TRANSMISSION_API.md).

تایید: **۸۳ بېلابېلې browser ازموینې په focused runs کې بریالۍ شوې** — ۲۶ نوې
transmission، ۲۱ signing، ۲۱ cancellation/correction، ۱۰ Dashboard او ۵ appearance.
په لومړي run کې ۸۰ تېرې شوې؛ یوه نوې ازموینه د lazy page تر ښکاره کېدو مخکې د
پخواني مخ تکراري متن لوست. څرګند heading انتظار یې سم شو. د send lifecycle وروستۍ
کتنې څلور focused cases بیا تېر کړل، چې دوه یې نوي leave/pending-cancellation cases دي.
ټولې بریالۍ suites بې ضرورته بیا نه دي تکرار شوې. UUID/body، pending locks، approved
picker/search/paging/retry، roles، 404/409/503، stale/missing snapshots، empty/invalid
filters، session expiry، درې ژبې او LTR وکتل شول. Desktop او پښتو/دري dark mobile
screenshots هم وکتل شول؛ ټول نوي متنونه ps/fa ژباړې لري. وروستی build بریالی دی؛ د
initial bundle پخوانی >500 kB advisory شته (شاوخوا ۶۶۵ kB، gzip ۱۹۷ kB). ازموینې
خیالي API ځوابونه لري؛ د اصلي MongoDB سره end-to-end send نه دی چلول شوی. Backend
منطق او shared Auth نه دي بدل شوي، نو بشپړې suites بیا نه دي چلول شوې.

## د درملتونونو ثبت، تایید او غړیتوب — ۲۰۲۶-۱۲-۱۳

Sidebar **Pharmacies** د Admin، Doctor او دواړو Pharmacist رولونو لپاره دی.
Patient او Receptionist لاسرسی نه لري. Admin ټول حالتونه لټوي؛ Doctor یوازې
approved/active او Pharmacist یوازې خپل مناسب فعال غړیتوب لرونکي درملتونونه ویني.
وروستۍ اجازه backend په هر request کې بیا ګوري.

1. Admin په **Register pharmacy** کې code، name، type، اختیاري address/phone/email
   او دلیل ثبتوي. `POST /pharmacies` نوی pending/inactive record جوړوي. Code او
   type ثابت دي. د ثبت، contact او membership فورمونه React Hook Form/Zod کاروي.
2. لېست `GET /pharmacies` ته search/type/page/limit او یوازې د Admin لپاره
   approvalStatus لېږي. لټون، paging، loading، empty/error او retry حالتونه شته.
3. **View pharmacy** د scoped GET له لارې جزئیات راوړي. Admin په **Edit pharmacy
   contacts** کې نوم او اړیکې سموي؛ تش contact پاکېږي. PATCH یوازې د منل شوو
   contact fields، دلیل او اوسنی numeric version لېږي؛ code/type نه لېږي.
4. **Approve pharmacy** او **Suspend pharmacy** د دلیل او confirmation وروسته
   جلا POST کاروي. Pending/Suspended تاییدېږي؛ Approved ځنډېږي. Suspension ټول
   غړي بندوي، بیا approval یوازې نه‌لغوه شوي غړي بېرته فعال لاسرسي ته پرېږدي.
5. **Pharmacy memberships** یوازې Admin ته GET کوي. Active/revoked/all filter او
   paging لري. API نومونه نه populate کوي؛ roster اصلي User IDs ښيي، نوم نه اټکلوي.
6. **Grant membership** د موجود `/auth/users` لېست پاڼه په پاڼه لولي او یوازې له
   pharmacy.type سره برابر رول ښيي. ټاکنه په paging کې ساتل کېږي. POST یوازې
   userId/version/reason لېږي؛ role/actor/status سرور ټاکي. د نوي pharmacist حساب
   جوړولو frontend لا نه دی شامل؛ Admin یې د موجود `POST /auth/users` له لارې جوړوي.
7. **Revoke membership** دلیل او confirmation غواړي؛ suspended pharmacy کې هم
   revoke کېږي. بیا grant هماغه پخوانی membership ID ساتي. تر ۵۰ distinct حسابونو
   حد backend پلي کوي؛ UI د revoked حسابونو حذف نه وړاندې کوي.
8. Contact/approval/membership ټول یو pharmacy version کاروي. Mutation response
   جزئیات او roster تازه کوي. د roster او detail version نابرابري membership write
   بندوي. 409/نامعلومه ناکامي معلومات ساتي؛ **Reload pharmacy** په څرګنده تایید تازه
   ریکارډ راوړي. اتومات write retry نشته؛ له تکرار مخکې خوندي شوی حالت وګورئ.

مستقیم api.get/api.post/api.patch، درې ژبې، ثابت LTR، Bahij Zar، light/dark او
mobile بڼه کارول کېږي. رمزونه یا طبي معلومات په browser storage کې نه ساتل کېږي.
نوی فولډر، dependency، backend بدلون یا د اجازو پراخوالی نشته. دا خیالي directory
ده؛ د clinical کار لپاره مناسبه نه ده. Transmission او dispensing frontend اوس پورته
تشریح شوي؛ عمومي Inventory frontend هم اوس په پورته برخه کې شته.

`npm run test:pharmacies` خیالي API browser ازموینې چلوي؛ اصلي DB نه بدلوي.
قراردادونه: [PHARMACY_API.md](../backend/docs/PHARMACY_API.md) او
[PHARMACY_MEMBERSHIP_API.md](../backend/docs/PHARMACY_MEMBERSHIP_API.md).

تایید: **۳۶ browser tests بریالي شول** — ۲۱ د درملتونونو، ۱۰ Dashboard او ۵ appearance.
د رولونو scope، دقیق body/query، د ثبت validation، contact edit/pending controls،
تایید/ځنډول/بیا تایید، grant/revoke/regrant او هر نوی ګډ version، account paging،
roster filters، stale version، 409/500، empty/retry او invalid ID وازمویل شول.
د Patient/Receptionist رد ته څرګند انتظار هم په جلا focused بیاکتنه کې شته.
Desktop او پښتو/دري dark mobile screenshots وکتل شول؛ ټول نوي UI متنونه ژباړې لري.
اصلي DB نه دی بدل شوی او shared Auth/backend logic نه دي بدل شوي، نو بشپړې suites
بیا نه دي چلول شوې. Build بریالی دی؛ د initial bundle پخوانی >500 kB advisory شته.
د signed نسخې لېږلو frontend اوس پورته تشریح شوی.

## د تعامل ازمایښتي قواعد — ۲۰۲۶-۱۲-۱۳

Sidebar **Interaction rules** اوس د Admin، hospital_pharmacist او Doctor لپاره شته.
لومړي دوه رولونه قاعده ثبتوي؛ Doctor یوازې لېست او جزئیات لولي. Receptionist، Patient
او external_pharmacist دا routes او API معلومات نه شي غوښتلای. Backend خپله اجازه بیا ګوري.

1. **Interaction rules** لېست `GET /interaction-rules` لولي. د جز فلټر او paging
   یوازې ingredientId/page/limit لېږي. د outcome یا نوم query نشته؛ UI یې نه اختراع کوي.
   لېست raw Ingredient IDs ښيي، ځکه API نومونه نه populate کوي. هر پېژند د جز لینک لري.
2. **Register interaction rule** کې د First ingredient او Second ingredient لپاره
   موجود IngredientPicker کارېږي: لټون، retry، paging او د ټاکنې ساتل شته. دوه بېلابېل
   اوسني خیالي اجزا وټاکئ؛ د هماغه جز تکرار client او server دواړه ردوي.
3. Outcome په څرګنده `warning` یا `no_demo_interaction` وټاکئ. وروستۍ پایله یوازې
   د خیالي تمرین منفي بېلګه ده؛ د حقیقي تعامل نشتوالی یا clinical safety نه ثابتوي.
   د ثابت ثبت تایید وروسته `POST /interaction-rules` یوازې ingredientIds او outcome
   لېږي. Source، mode، actor، pairKey، severity یا طبي evidence client نه ټاکي.
4. د انتظار پر مهال فورم، Cancel او Refresh بند دي. بریا د جزئیاتو GET ته ځي.
   Backend IDs په canonical ترتیب ساتي؛ سرچپه جوړه هماغه یوه قاعده ده او 409 ورکوي.
   Duplicate او نورې تېروتنې ټاکنې ساتي. **View rules for first ingredient** د موجودې
   جوړې په کتلو کې مرسته کوي. له نامعلومې لیکنې مخکې تازه لېست وګورئ؛ اتومات retry نشته.
5. د جزئیاتو `GET /interaction-rules/:id` ثابت outcome، pairKey، source/notice، actor
   او createdAt ښيي. د دوو اجزاوو نومونه د هغوی له GET څخه په موازي ډول لوستل کېږي.
   دا current Catalog نومونه دي، د rule snapshots نه دي. که یو نوم unavailable وي،
   قاعده او اصلي پېژند ساتل کېږي او Retry/Reload شته؛ د نوم له نشتوالي څخه safe نه اټکل کېږي.
6. د Ingredient details څخه **View interaction rules for this ingredient** هم شته.
   د قواعدو PATCH/DELETE نشته، نو Edit/Delete controls نه جوړوو. د حقیقي provider،
   severity، evidence، rule correction/import او version management کار لا جلا پاتې دی.
7. نوې قاعده د نسخې پخوانۍ ساتل شوې ارزونه په خپله نه بدلوي. خپل Draft کې Safety
   Check بیا ولولئ/وچلوئ؛ اړوند input بدلون پخواني شواهد stale کولای شي. یوازې قواعد
   ثبتول د academic signing شرایط، warning یا unknown نه override کوي.

مستقیم api.get/api.post، React Hook Form او Zod کارېږي. IngredientPicker نه دی بدل شوی؛
نوي helpers یوازې error/outcome متنونه ګډوي، request wrapper نه جوړوي. درې ژبې، ثابت
LTR، Bahij Zar او light/dark/mobile ساتل شوي. نوې dependency یا فولډر نشته.
`npm run test:interactions` د خیالي API browser ازموینې چلوي؛ اصلي DB نه بدلوي.
Backend قرارداد: [INTERACTION_API.md](../backend/docs/INTERACTION_API.md).
د درملتونونو ثبت، تایید او غړیتوب frontend اوس پورته تشریح شوی.

تایید: **۴۹ browser tests په یوه run کې بریالي شول** — ۱۹ نوي rules، ۱۵ catalog/
ingredient selection، ۵ appearance او ۱۰ dashboard/navigation cases. د دوو مجازو
لیکونکو ثبت، Doctor read-only، درې منع شوي رولونه، دقیق body/query، duplicate جوړه،
confirmation، pending controls، picker retry/paging، ناکام writes، partial ingredient
lookup، empty/invalid filters او session expiry وازمویل شول. Desktop او پښتو/دري dark
mobile بڼه وکتل شوه؛ د نوي module ټول UI متنونه ژباړې لري. ازموینو موجود Vite 5173
سرور وکاراوه او mock API ځوابونه یې لرل؛ اصلي DB نه دی بدل شوی. وروستی build بریالی
دی؛ د initial bundle پخوانی advisory شته (شاوخوا ۶۳۲ kB، gzip ۱۹۰ kB). Backend او
shared Auth نه دي بدل شوي، نو بشپړې frontend/backend suites بیا نه دي چلول شوې.

## د لاسلیک شوې نسخې لغوه کول او اصلاحي مسوده — ۲۰۲۶-۱۲-۱۳

د خپل Doctor د signed catalog نسخې په جزئیاتو کې، د signature بریالی تصدیق د
**Cancellation and correction** برخه پرانیزي. Admin یوازې شواهد لولي. لغوه شوې،
legacy، draft او invalid/unavailable signature نسخې دا controls نه لري. فعال Doctor
profile او د مخکې ورکړل شوې دوا محدودیت Backend په هر mutation کې بیا ګوري.

1. **Cancel signed prescription** ووهئ. ساده دلیل له ۲ تر ۵۰۰ تورو ولیکئ؛ `<`، `>`،
   newline او کنټرولي توري نه منل کېږي. په تایید کې `POST /prescriptions/:id/cancel`
   یوازې reason او نوی UUID v4 requestId لېږي. اصلي signed محتوا/HMAC نه بدلېږي؛
   cancellation جلا immutable record دی او موجود delivery cancelled کېږي.
2. د cancellation بریا signature GET بیا لولي، دلیل او وخت ښکاره کوي او د بیا mutation
   controls پټوي. عمومي Prescription status هماغه signed پاتې کېږي؛ دا UI یې په پټه
   cancelled ته نه بدلوي. Current integrity د فعال order یا dispensing اجازه نه ده.
3. د اصلاح لپاره لومړی مستقل Cancel مه وهئ. **Create prescription correction** خپله
   اصلي نسخه لغوه کوي او نوې تړلې Draft جوړوي. خپل رسېدلی `in_progress` ملاقات د
   همدې ناروغ لپاره وټاکئ؛ اصلي ملاقات completed کېدای شي. د ملاقاتونو GET یوازې
   patientId/status/page/limit لېږي؛ Backend doctor scope محدودوي. Paging، retry او
   refresh شته؛ راتلونکی، completed، د بل Doctor او ناموجود Patient ملاقات نه ښودل کېږي.
4. **Confirm prescription correction** وروسته `POST /prescriptions/:id/corrections`
   یوازې appointmentId، reason او UUID v4 requestId لېږي. نوی replacement جلا ID او
   revision 1 لري؛ د هغه جزئیات پرانیستل کېږي. **Edit prescription draft** کې کاپي شوې
   دواوې/متن وارزوئ او سم یې کړئ؛ ضرورت وي snapshots تازه کړئ. بیا نوې safety ارزونه،
   څرګنده موافقه، مقدارونه او نوی لاسلیک پکار دي. پخوانی check/signature نه کاپي کېږي.
5. د اصلي signed نسخې signature برخه cancellation او original/replacement لینکونه
   ښيي. په هر original یوازې یوه مستقیمه correction شته؛ د replacement وروسته اصلاح
   خپله نوې اړیکه جوړوي. د unsigned replacement په عمومي GET کې د اصل رابطه نه راځي؛
   د اصل له verified signature څخه یې تړاو وګورئ.
6. که کوم مقدار مخکې ورکړل شوی وي، حتی partial، سرور دا دواړه عملیات په 409 ردوي.
   UI د signature له GET څخه د dispensing balance نه شي اټکلولای؛ سرور وروستی واک لري.
   د حقیقي clinical return یا له dispensing وروسته correction flow په دې برخه کې نشته.
7. د شبکې/5xx نامعلومې پایلې وروسته هماغه requestId/body یوازې په حافظه کې ساتل کېږي.
   **Check latest prescription status** یا **Verify signature again** یې له ورکولو پرته
   signature بیا لولي. که بریا معلومه شي، د موجودې پایلې/بدیل لینک کاروئ؛ که نه،
   **Retry same prescription request** هماغه پېژند او دلیل/ملاقات بیا لېږي. اتومات retry
   نشته. د نامعلومې غوښتنې دلیل او ملاقات نه بدلېږي؛ عمومي Refresh details هم بند وي.
8. Browser refresh یا له دې پاڼې وتل حافظه پاکوي؛ طبي reason یا request body په
   localStorage/sessionStorage کې نه ساتل کېږي. له بېرته راتلو وروسته وروستی verified
   حالت/تړاو وګورئ. Backend unique records د دویم cancellation/correction مخه نیسي.
   400/403/404/409 fields ساتي او بیا سمون ته یې پرېږدي؛ 401 Login ته ځي. 503 د
   سرور تنظیماتو کتنه غواړي. د transaction لپاره MongoDB replica set ضرور دی.

فایلونه په موجود components او frontend root کې دي؛ نوي فولډرونه یا dependencies
نشته. ساده api.get/api.post، React Hook Form، Zod، درې ژبې، ثابت LTR او ګډ theme کارېږي.
`npm run test:prescription-actions` خیالي browser API ازموینې چلوي؛ اصلي DB نه بدلوي.
Backend قرارداد: [TRANSMISSION_API.md](../backend/docs/TRANSMISSION_API.md).
د ازمایښتي درملیزو تعاملاتو د قواعدو مدیریت اوس شته؛ پورته برخه وګورئ.

تایید: **۶۰ جلا اړوند browser cases** تایید شوې — ۲۱ د cancellation/correction،
۲۱ signing او ۱۸ Draft/history. په لومړني ۵۹-case run کې ۳۹ پخوانۍ ټولې تېرې شوې؛
د نوي selector د paging ټاکنه سمه شوه او د cancellation خیالي ځوابونو createdAt
بشپړ شو. بیا د نوي module ټولې ۲۱ ازموینې بریالۍ شوې، د signed replacement د
بلې اصلاح د اړیکې نوې case هم پکې شامله ده. دقیق POST fields، UUID replay، pending
locks، confirmation، validation، اجازه، expiry، 409/503 او status recovery تایید شول.
Desktop او پښتو/دري dark mobile بڼه وکتل شوه، ژباړې بشپړې دي او وروستی build بریالی دی.
د initial bundle پخوانی advisory لا شته: شاوخوا ۶۲۲ kB، gzip ۱۸۷ kB. API ځوابونه mock
دي؛ اصلي DB نه دی بدل شوی. Auth او Backend application کوډ نه دي بدل شوي، نو بشپړه
frontend/backend suite بیا نه ده چلول شوې.

## تعلیمي لاسلیک او تصدیق — ۲۰۲۶-۱۲-۱۳

د خپل Doctor د Draft په Safety Check برخه کې، د همدې revision تازه، بشپړه clear
ازمایښتي پایله د **Academic prescription signing** فورمه پرانیزي. Warning، unknown،
stale یا incomplete پایلې نه شي override کېدای؛ سرور اجازه او inputs بیا تاییدوي.

1. خپل رسېدلی `in_progress` ملاقات، فعال Doctor profile او catalog Draft ولرئ.
   نوی simulated check وکړئ یا وروستۍ پایله ولولئ. دا حقیقي clinical منظوري نه ده.
2. د هرې دوا **Total stock units** په اصلي ترتیب کې، له ۱ تر ۱۰۰۰۰۰۰ صحیح شمېر
   ولیکئ. دا د stock واحدونه دي؛ له دوز څخه نه محاسبه کېږي. مقدارونه د لاسلیک
   په ثابت payload کې خوندي کېږي او د راتلونکي pharmacy transmission لپاره لازم دي.
3. د تعلیمي ازمایښت څرګنده موافقه وټاکئ او اوسنی پاسورډ تایید کړئ. **Sign academic
   prescription** یوازې revision، safetyCheckId، password، mode:simulated،
   acknowledgeSimulation:true او dispensePlan لېږي. پاسورډ نه trim کېږي او تر ۷۲ UTF-8
   bytes محدود دی؛ له هرې لېږل شوې هڅې وروسته پاکېږي او په localStorage کې نه ساتل کېږي.
4. د انتظار پر مهال فورمه، د Safety لوستلو/جوړولو تڼۍ او Refresh details بندې وي.
   POST په خپله نه تکرارېږي. بریا جزئیات بیا GET کوي او signed نسخه د سمون/ارزونې
   controls نه لري. Status په خپله د signature integrity تایید نه دی.
5. خپل Doctor او Admin د signed جزئیاتو **Academic signature verification** کې
   `GET /prescriptions/:id/signature` لولي. یوازې integrity:valid د تایید نښه، ثابت
   patient/doctor نومونه، signed revision، مقدارونه او metadata ښيي. د تصدیق تکرار
   پخوانۍ بریا پاکوي؛ invalid، unavailable او شبکيزې تېروتنې یې پر ځای بریا نه ښيي.
6. د سرور په ځواب کې cancellation او linked corrections هم ښکاري؛ د هغوی د جوړولو
   controls په پورته برخه کې جوړ شوي دي. Valid HMAC د قانوني هویت، اوسني طبي خوندیتوب یا دوا
   ورکولو اجازه نه ده. زاړه لاسلیکونه چې quantity plan نه لري، څرګند محدودیت ښيي.
7. د `/sign` ځانګړی `401: Approval password is incorrect` Login نه ختموي؛ پاسورډ بیا
   ولیکئ. نور 401 ځوابونه session پاکوي او Login ته ځي. 429 له ۱۵ دقیقو وروسته بیا
   هڅه غواړي؛ 503 د سرور د جلا signing key تنظیم غواړي. Key frontend ته نه راځي.
8. په 409 کې جزئیات تازه کړئ، Draft او medicine snapshots بیا وګورئ او نوی بشپړ clear
   check وکړئ. د نامعلومې POST پایلې وروسته له بیا هڅې مخکې Refresh details وکړئ؛
   کېدای شي سرور لاسلیک کړی وي. لاسلیک شوې محتوا نه شي په عادي Edit بدلېدای.

دوه نوي components په موجود components فولډر کې دي. مستقیم api.get/api.post،
React Hook Form، Zod، درې ژبې، ثابت LTR، Bahij Zar او ګډ light/dark theme کارېږي.
`npm run test:signing` خیالي API browser tests چلوي؛ اصلي DB نه بدلوي.
د Backend بشپړ قرارداد: [PRESCRIPTION_SIGNING_API.md](../backend/docs/PRESCRIPTION_SIGNING_API.md).
د signed نسخې traceable cancellation او linked correction Draft اوس شته؛ پورته برخه وګورئ.

د دې پړاو پایله: د frontend ټولې **۱۶۷ browser ازموینې په یوه run کې بریالۍ شوې**؛
۲۱ نوې د signing/verification ازموینې او ۱۴۶ پخوانۍ دي. بشپړه suite ځکه وچلول شوه
چې د ګډ AuthContext د 401 مدیریت کې محدوده استثنا زیاته شوه. د انتظار تڼۍ، دقیق
body او quantities ترتیب، validation، consent، warning/stale/unknown مخنیوی، ناسم
پاسورډ، expiry، 429/503 او invalid/unavailable signature شواهد تایید شول. د Admin/Doctor
لوستل، زاړه بې‌quantity لاسلیکونه او cancellation/correction metadata هم ازمویل شول.
Desktop او پښتو/دري dark mobile انځورونه وکتل شول؛ نوې UI ژباړې بشپړې دي.
وروستی build بریالی دی؛ د initial bundle پخوانی advisory لا شته (۶۱۱ kB، gzip ۱۸۵ kB).
دا mocked API ازموینې دي؛ اصلي database او Backend application کوډ نه دي بدل شوي،
نو Backend suites بیا نه دي چلول شوې.

## د نسخې ازمایښتي ارزونه — ۲۰۲۶-۱۲-۱۳

د نسخې په جزئیاتو کې خپل Doctor د `catalog_v1` Draft لپاره **Prescription safety check**
ویني. عادي `api.get()` او `api.post()` کارېږي؛ نوی API wrapper یا فولډر نشته.
سرور فعال Doctor profile او د هماغه اصلي رسېدلي `in_progress` ملاقات اجازه تاییدوي؛
Admin، نور رولونه، signed او legacy نسخې د دې برخې controls نه لري.

1. Doctor → Prescriptions → خپل Draft پرانیزئ. وروستۍ ارزونه په خپله لوستل کېږي.
   یوازې د سرور `Safety check not found` ځواب تش حالت ښيي؛ ناموجود ناروغ/نسخه خطا ده.
2. **Run new simulated check** یوازې numeric `revision` د
   `POST /prescriptions/:id/check-safety` له لارې لېږي. سرور دواوې، پایلې او hashes جوړوي.
   د انتظار پر مهال تڼۍ بندې وي؛ ناکامه لیکنه په خپله نه تکرارېږي.
3. د حساسیت او تعامل جلا findings، warning/unknown/clear، coverage، نیمګړي معلومات،
   ارزول شوی revision، وخت، source او hashes وګورئ. طبي نومونه او متنونه نه ژباړل کېږي.
   Clear یوازې د پوښل شوو خیالي معلوماتو پایله ده؛ د واقعي خوندیتوب یا دوا ورکولو اجازه نه ده.
4. **Read latest check** د `GET /prescriptions/:id/safety-checks/latest` له لارې
   تازه‌والی بیا پرتله کوي. Current یوازې د وروستي server read وخت ښيي، ژوندی تضمین نه دی.
   Stale دلیلونه، لکه د revision، catalog، allergy یا rule بدلون، په څرګنده ښودل کېږي.
5. **Saved safety check ID** کې پخوانی ۲۴ توری پېژند ولیکئ؛ **Read saved check**
   `GET /prescriptions/:id/safety-checks/:checkId` لولي. دا جلا عمومي history list نه دی؛
   Backend یې نه لري. پخوانی revision د اوسني Draft revision پر ځای نه ټاکل کېږي.
6. په 409 کې **Refresh details** ووهئ، Draft سم کړئ او د اړتیا پر وخت د دواوو کاپۍ
   په څرګنده تازه کړئ. بیا نوې ارزونه وکړئ. له نامعلومې شبکيزې خطا وروسته له بیا POST
   مخکې وروستۍ ارزونه ولولئ؛ هر بریالی POST نوی ثابت record جوړوي.
7. Completed ملاقات یا inactive profile حتی د پخوانۍ ارزونې لوستل هم بندوي.
   په 401 کې Login ته ستنېږئ. ارزونې او طبي معلومات په localStorage کې نه ساتل کېږي.

درې ژبې، Bahij Zar، ثابت LTR ترتیب او light/dark/mobile د ګډ theme له لارې ساتل کېږي.
`npm run test:safety` د خیالي API ځوابونو browser ازموینې چلوي؛ اصلي database نه بدلوي.
د backend قرارداد: [PRESCRIPTION_SAFETY_API.md](../backend/docs/PRESCRIPTION_SAFETY_API.md).
د څرګندې تعلیمي موافقې سره academic signing او signature verification اوس شته؛ پورته برخه وګورئ.

د دې پړاو تایید: ۳۵ جلا browser cases بریالي شول (۱۷ safety او ۱۸ prescriptions).
لومړني run کې ۳۰ تېرې شوې؛ د متن نښې، د test د Sign out غلط انتخاب او د picker
د paging مبهم انتخاب سم شول، بیا پاتې پنځه هم بریالۍ شوې. د فایلونو د بدلون پر
مهال د Vite reload پرې شوې ازموینه هم له ثابت کوډ سره تېره شوه. Desktop او پښتو/دري
dark mobile بڼه وکتل شوه؛ د نوې برخې ټولې ژباړې شته. وروستی build بریالی دی؛
د ګډ initial bundle د ۵۰۰ kB پخوانی advisory لا شته (شاوخوا ۵۹۶ kB، gzip ۱۸۱ kB).
Backend application کوډ نه دی بدل شوی، نو د Backend suite بیا نه ده چلول شوې.

## د نسخې Draft جوړول او سمون — ۲۰۲۶-۱۲-۱۲

دا برخه د موجود `POST /prescriptions/drafts`، `PATCH /prescriptions/:id`،
list GET او detail GET سره نښلول شوې. Doctor خپل prescriptions ویني؛
Admin د Backend د موجودې عمومي اجازې له مخې یوازې لوستلای شي. Receptionist،
Patient او دواړه Pharmacist رولونه د staff دې مخونو ته اجازه نه لري؛ د هغوی
portal/pharmacy مخونه جلا APIs کاروي. د Admin بشپړ audited clinical access
د موجود Backend معلوم حد دی؛ دا UI یې امنیتي پراختیا نه ادعا کوي.

### لاسي ازموینه

1. یو فعال Doctor profile، خیالي Patient، فعاله Catalog دوا او د خپل ډاکټر
   رسېدلی `in_progress` ملاقات ولرئ. Scheduled، completed، راتلونکی او
   د بل ډاکټر ملاقات د Draft لیکلو اجازه نه ورکوي.
2. د ملاقات له جزئیاتو **Create prescription draft** پرانیزئ. سرور Patient
   او Doctor له ملاقات/session اخلي؛ د client له Body څخه نه ټاکل کېږي.
3. Diagnosis له ۲ تر ۵۰۰ تورو ولیکئ. **Choose active medicine** کې دوا وټاکئ
   او **Add medicine line** ووهئ. د نوم/code لټون، retry او paging شته؛
   ټاکلې دوا او لیکل شوي fields د لټون/ژبې په بدلېدو نه ورکېږي.
4. هره کرښه Dosage، Frequency او Duration له ۱ تر ۱۰۰ تورو غواړي؛
   Instructions اختیاري او تر ۳۰۰ تورو دي. دا متنونه د ډاکټر لیکنې دي؛
   دوز، واحدونه یا clinical accuracy نه محاسبه کېږي. له ۱ تر ۲۰ بېلابېلې
   دواوې شته؛ د هماغې دوا بیا Add بند دی، Remove کرښه لرې کوي.
5. Notes اختیاري او تر ۱۰۰۰ تورو دي. **Save prescription draft** یوازې
   appointmentId، diagnosis، medicineId/دوز fields او notes لېږي. سرور
   format، draft status، revision 1، medicine/ingredient snapshots او source ټاکي.
   نوی POST هر ځل جلا Draft جوړوي؛ د ورته ملاقات د Draft unique شرط نشته.
6. په جزئیاتو کې خوندي شوي medicine/ingredient snapshots، قوت، form،
   catalogVersion، د ډاکټر متن او revision وګورئ. د Catalog راتلونکی بدلون
   په خپله دا کاپۍ نه بدلوي. یوازې د Draft کتنه یې د دوا د اوسني خوندیتوب
   یا dispensing اجازه نه ده.
7. **Edit prescription draft** د هماغه اصلي روان ملاقات اجازه بیا چک کوي.
   PATCH یوازې بدل شوي diagnosis/notes او numeric revision لېږي. د Notes
   پاکول تش متن لېږي. بې بدلون سمون نه لېږل کېږي.
8. د یوې medicine کرښې زیاتول، لرې کول یا دوز/تکرار/مودې/لارښوونو بدلون
   ټول لېست بیا لېږي او سرور یې له اوسني فعال Catalog څخه بیا جوړوي.
   د **Explicitly refresh all medicine snapshots…** checkbox هماغه بې‌بدلونه
   لېست په څرګنده تازه کوي. د notes/diagnosis-only سمون پخوانۍ کاپۍ ساتي.
   د لېست تازه کول ممکن د غیرفعالې/ناموجودې دوا یا له ۴۰ distinct اجزاوو
   پورته composition له امله رد شي؛ Backend یې وروستۍ کتنه کوي.
9. د زړې revision یا state conflict 409 لیکلي معلومات ساتي؛ Back to prescription
   او Edit بېرته پرانیزئ څو وروستۍ revision واخلئ او بدلون بیا وارزوئ.
   د profile/visit 403 او catalog 404 هم متن ساتي؛ 401 Login ته ستنېږي.
   د ناکامې لیکنې له نامعلومې پایلې وروسته له بیا POST مخکې لېست وګورئ؛
   create API client idempotency key نه لري.
10. Sidebar **Prescriptions** خپل مجاز لېست، patient filter او paging لري.
    د ناروغ او ملاقات له پاڼو **Patient prescriptions** هم شته. دا د ناروغ
    ټولې مجازې نسخې دي؛ API د appointment یا status filter نه لري او UI یې نه لېږي.
    پخواني free-text او signed records یوازې لوستل کېږي، په خپله catalog Draft
    ته نه اوړي. Signed label د signature integrity یا cancellation حالت تایید نه دی.

نوي فایلونه په موجودو components/pages او frontend root کې دي. React Hook
Form، useFieldArray او Zod کارېږي. CatalogNotice، د ناروغ picker، formatter،
theme او ژباړې بیا کارول شوي. نوې dependency، source فولډر یا Backend منطق
نه دی زیات شوی. درې ژبې، ثابت LTR، Bahij Zar، light/dark او mobile ساتل شوي؛
دوز، نومونه او طبي متن نه ژباړل کېږي او په localStorage کې نه ساتل کېږي.

د همدې prescription revision لپاره simulated SafetyCheck مخ اوس شته؛
academic signing او verification هم شته؛ pharmacy جریانونه لا پاتې دي. Draft edit
تاریخي revisions جلا نه ساتي؛ د signing په وخت ثابت snapshot/audit د جلا API کار دی.

### د نسخې د برخې ازموینې

۴۳ جلا browser cases تایید شوې: ۱۸ prescriptions، ۱۶ appointments او ۹ patients.
لومړنۍ ۴۲ ټولې بریالۍ شوې؛ وروسته د اصلي ملاقات د اړیکې/ناکامو لیکنو نوی
case او د شلو دواوو د حد پراخه paging case هم بریالي شول. API ځوابونه
خیالي mock دي؛ دا د حقیقي Backend/Database بشپړه end-to-end ازموینه نه ده.
د English desktop او پښتو/دري dark mobile انځورونه هم وکتل شول؛ د ۶۴ UI
متنونو دواړه ژباړې تایید شوې. `npm run test:prescriptions` د دې برخې ۱۸
cases چلوي. Production build بریالی دی؛ د لومړني ګډ JavaScript د شاوخوا
584 kB حجم پخوانۍ خبرتیا لا شته. نوې prescription پاڼې lazy loading لري.

## د دواوو او اجزاوو فهرست — ۲۰۲۶-۱۲-۱۲

په Sidebar کې **Medicine catalog** د Admin، Hospital pharmacist او Doctor
لپاره شته. دننه **Medicines** او **Ingredients** جلا لېستونه لري. د دواوو
source/notice او د simulated محدودیت نښې ښکاره دي؛ فهرست د حقیقي ناروغ
د درملنې، د دوا خوندیتوب تایید یا stock موجودیت ضمانت نه دی.

دا برخه ټولې اووه موجودې لارې کاروي: د Ingredient ثبت/list/detail او د
Medicine ثبت/list/detail/PATCH. Admin او Hospital pharmacist لیکلای شي؛
Doctor یوازې فعالې دواوې او ټول اجزا لولي. Receptionist، Patient او
External pharmacist UI او API ته اجازه نه لري. Backend وروستۍ اجازه ټاکي.

### لاسي ازموینه

1. په Admin یا Hospital pharmacist حساب Login وکړئ؛ **Medicine catalog →
   Ingredients → Register ingredient** وټاکئ. یو خیالي code/name ثبت کړئ.
   Code له ۲ تر ۴۰ انګلیسي تورو، شمېرو، `-` او `_` دی، په توري یا شمېره
   پیلېږي. Name له ۲ تر ۱۵۰ تورو دی. سرور code uppercase ساتي؛ duplicate 409 دی.
2. د جزء جزئیات source، sourceVersion او notice ښيي. اجزا د PATCH/DELETE
   API نه لري؛ نوم او code یې نه بدلېږي. د تېروتنې لپاره سم جزء په نوي code ثبت کړئ.
3. **Medicines → Register medicine** خلاص کړئ. code/name، Strength او Form
   ولیکئ. Strength له ۱ تر ۸۰ تورو ښودنیز متن دی؛ دوز یا واحدونه نه محاسبه کوي.
4. په **Choose simulated ingredient** کې موجود جزء وټاکئ او **Add ingredient**
   ووهئ. له ۱ تر ۱۰ بېلابېل اجزا اړین دي. هر انتخاب په جلا لېست کې پاتې
   کېږي؛ بیا ټاکل یې duplicate نه زیاتوي. له ۱۰ پورته Add بندېږي؛ Remove یې لرې کوي.
5. Notes اختیاري او Active medicine boolean دی. Save یوازې مجاز fields او
   ingredient IDs لېږي؛ source، notice، actors او snapshots سرور ټاکي.
6. جزئیات د اجزاوو مخونو ته لینک لري. **Edit medicine** د دوا نوم، قوت، بڼه،
   اجزا، Notes او active حالت بدلوي؛ code ثابت پاتې کېږي. د حالت بدلون
   confirmation غواړي. د حذف API نشته؛ غیرفعالول د record ړنګول نه دي.
7. PATCH یوازې بدل شوي fields او د وروستي GET/PATCH numeric version لېږي.
   تش Notes پاکېږي. بې بدلون سمون locally بندېږي. 409 لیکلي معلومات ساتي؛
   **Reload catalog record** د ناخوندي بدلونونو له تایید وروسته تازه ریکارډ راوړي.
8. نوم/code Search، Form، Active status او Filter by ingredient وازمویئ.
   paging فلټرونه ساتي. د جزء له detail څخه **View medicines with this ingredient**
   هماغه فلټر پرانیزي. Ingredient لېست یوازې search/page/limit لېږي.
9. د Doctor حساب وکاروئ: ثبت/سمون تڼۍ نشته؛ inactive دوا detail په سرور کې
   404 ده. `isActive=false` په UI کې د فعالو دواوو محدودیت ښيي. Reader ته
   د ناروغ ملاقات پکار نه دی؛ فهرست د ناروغانو شخصي ریکارډونو اجازه نه زیاتوي.

Loading، retry، empty، 400/403/404/409 او expired-session 401 feedback شته.
د network د نامعلومې لیکنې له پایلې وروسته له بیا ثبتولو مخکې لېست وګورئ؛
create API client idempotency key نه لري. API اوس یوازې وروستی updatedBy/time
ساتي؛ د فهرست بشپړه immutable audit history یا ingredient correction flow نه لري.

`CatalogForm` د ثبت/سمون ګډه فورمه ده، `MedicineIngredients` څو اجزا ساتي،
او موجود `IngredientPicker` بیا کارول شوی. Picker اوس اختیاري دوهم argument
کې ټاکل شوی record هم ورکوي؛ پخوانی allergy callback خپل ID هماغسې اخلي.
نوي فولډرونه، کتابخانې او Backend منطق نه دي زیات شوي. درې ژبې، ثابت LTR،
Bahij Zar، theme او mobile بڼه ساتل شوې؛ نومونه او API values نه ژباړل کېږي.

د ملاقات لپاره structured prescription Draft مخونه د همدې ورځې په بله برخه
کې جوړ شول؛ پورته لارښود وګورئ. Safety، signing او pharmacy مخونه لا ورپسې دي.

### د Catalog ازموینې

۳۱ جلا browser cases تایید شوې: ۱۵ Catalog او ۱۶ Allergies. لومړنۍ ۳۰ ټولې
بریالۍ وې؛ د لسو اجزاوو نوی حد، د فلټر د ټاکلي ID ساتنه، وروستۍ ژباړې او
د پخواني allergy mapping اړوند څلور focused cases هم بریالي شول.
ازموینې فرضي API ځوابونه کاروي؛ د حقیقي Database سره end-to-end ازموینه نه ده.
د English desktop او پښتو/دري dark mobile انځورونه وکتل شول. Production build
بریالی دی؛ د ګډ لومړني JavaScript د شاوخوا 571 kB حجم خبرتیا لا شته.
نوې Catalog پاڼې lazy loading لري. `npm run test:catalog` د دواړو Catalog
test فایلونو ۱۵ cases چلوي؛ د خپل روان Vite لپاره `PLAYWRIGHT_BASE_URL` وکاروئ.

## د Login ساتل له Refresh وروسته — ۲۰۲۶-۱۲-۱۲

د کاروونکي په غوښتنه AuthContext یوازې Login token په `localStorage` کې
ساتي. د اپ په بیا پرانیستلو کې `/api/auth/me` د token اعتبار، حساب او رول
تاییدوي. تر ځواب مخکې د session د کتنې پیغام ښکاري او پخوانۍ پاڼه نه
پرانیستل کېږي. په دې توګه د ناروغ/ملاقات مستقیم URL هم له Refresh وروسته پاتې کېږي.

د لاسي ازموینې لپاره یو ځل Login وکړئ، یوې خوندي پاڼې ته لاړ شئ او Refresh
وکړئ؛ حساب او URL باید پاتې وي. Sign out وکړئ او بیا Refresh کړئ؛ Login
باید ښکاره شي او `hospital-rx-token` باید پاک وي. د ختم شوي/لغوه شوي token
هر 401 یې پاکوي. د Backend موقتي ناکامي token نه پاکوي؛ Try again یا
Return to sign in شته. د ذخیرې بندېدل اوسنی Login نه بندوي، خو persistence نه لري.
د theme/language پخوانی key ساتل کېږي؛ password، user object او طبي معلومات
نه ذخیره کېږي. د سرور د token یو ساعته expiry نه دی بدل شوی.

ازموینه: د ګډ AuthContext د بدلون له امله بشپړ Frontend browser suite وچلېد؛
ټولې ۹۶ ازموینې بریالۍ شوې. Refresh/401، Logout، د تایید تر ځواب انتظار،
د سرور اصلي رول، network retry او blocked storage هم پکې دي. API ځوابونه
فرضی دي؛ عادي Database نه دی بدل شوی. Production build بریالی دی؛ د ګډ
لومړني bundle د شاوخوا 560 kB حجم پخوانۍ خبرتیا لا شته.

## د ۲۰۲۶-۱۲-۱۲ بله برخه: د ناروغ حساسیتونه

دا برخه د PatientAllergy موجود POST، list GET، detail GET او PATCH کاروي؛
اختیاري mapping د موجود Ingredient GET/search/pagination له لارې کېږي.
نوي فولډرونه، کتابخانې یا Backend منطق نه دي زیات شوي. مخونه یوازې د Doctor
رول دي. سرور فعال doctor profile او له همدې ناروغ سره خپل رسېدلی
`in_progress` ملاقات غواړي. یوازې پخوانی یا `completed` ملاقات اجازه نه ورکوي.
بل ډاکټر د خپل روان ملاقات له اجازې سره د ناروغ پخواني حساسیتونه هم ویني؛
دا د Medical Records د نورو ډاکټرانو یادښتونو ته اجازه نه زیاتوي.

### لاسي ازموینه

1. Admin/Receptionist ملاقات ثبت او Check in کوي؛ ټاکل شوی Doctor یې د وخت
   تر رسېدو وروسته Start visit کوي. خپل فعال Doctor profile ولرئ.
2. د ملاقات په جزئیاتو کې **Patient allergies** وټاکئ. د ناروغ په پاڼه کې هم
   همدا لینک شته؛ که روان ملاقات ونه لرئ، د اجازې پیغام ښکاري.
3. **Record allergy report** وټاکئ. **Reported substance**، **Report kind**،
   **Reported reaction** او **Report source** ولیکئ. Notes اختیاري دي.
   نوی راپور تل **Unconfirmed** دی؛ په ثبت کې status، version یا server metadata نه لېږو.
4. د جزء د ټاکلو لپاره **Optional ingredient mapping → Select a simulated ingredient**
   وټاکئ، ولټوئ او یو موجود جزء غوره کړئ. ټاکنه په paging کې ساتل کېږي.
   یوازې `ingredientId` لېږل کېږي؛ snapshot او سرچینه سرور ټاکي. دا اړیکه
   لاسي او simulated ده، د نومونو اتومات برابرول یا معتبر clinical safety نه ده.
5. **Save allergy report** جزئیات پرانیزي. **Edit or review report** د سمون
   فورمه ده؛ هر سمون **Update reason** له ۳ تر ۵۰۰ تورو غواړي.
6. یوازې بدل شوي fields او د وروستي GET/PATCH numeric `version` لېږل کېږي.
   د Notes تشول `notes: ""` لېږي؛ د mapping لرې کول `ingredientId: null` لېږي.
   بې بدلون سمون نه لېږل کېږي. زوړ version یا duplicate راپور 409 ښيي او
   لیکلي معلومات نه پاکوي؛ **Reload report** له تایید وروسته تازه ریکارډ راوړي.
7. **Clinical review** کې Confirmed، Refuted یا Unconfirmed په څرګنده وټاکئ؛
   جلا دلیل او confirmation غواړي. عادي انتخاب د Backend قواعد کاروي:
   د substance، mapping، kind، reaction یا source بدلون تایید ناتایید شوی کوي؛
   یوازې Notes اوسنی تایید ساتي. د مادې بدلون پخوانی mapping پاکوي، مګر که
   هماغه یا بل جزء په څرګنده بیا وټاکئ. هماغه PATCH کې explicit review هم کېدای شي.
8. **Report history** هره پخوانۍ کاپي، دلیل، actor، ملاقات او وخت ساتي.
   پخوانۍ بې‌mapping کاپي ته د اوسني جزء معلومات نه زیاتېږي. Refuted راپورونه
   په عادي لېست کې پاتې دي؛ DELETE نشته. د ډول او تایید حالت فلټرونه او paging شته.
9. ملاقات Complete کړئ او لېست Refresh کړئ؛ راتلونکی API لاسرسی 403 کېږي،
   پخوانی لېست/فورمه نه ښودل کېږي. ختم شوی session Login ته ځي.

تش لېست د حساسیت نشتوالی نه تاییدوي. د network د نامعلومې لیکنې له پایلې
وروسته له بیا ثبتولو مخکې لېست وګورئ. API د نوم/kind duplicate او update
version ساتي، خو د create لپاره client idempotency key نه لري.

English، پښتو او دري د فورمو، validation او feedback لپاره کارېږي؛ د ناروغ
او catalog متن نه ژباړل کېږي. ثابت LTR ترتیب، Bahij Zar، light/dark او mobile
ساتل شوي. د تازه auth بدلون له مخې یوازې token په localStorage کې ساتل کېږي؛
راپورونه او د فورمې طبي معلومات نه ذخیره کېږي.
د allergy-check preview او prescription safety مخونه د راتلونکو برخو کار دی؛
دا د حساسیت د راپورونو مدیریت دی، د دوا خوندیتوب معتبره ارزونه نه ده.
د دواوو او اجزاوو catalog مخونه د همدې ورځې په بله برخه کې جوړ شول؛ پورته لارښود وګورئ.

### د حساسیتونو د برخې ازموینې

۴۱ جلا browser cases تایید شوې: ۱۶ allergies، ۱۶ appointments او ۹ patients.
لومړی run کې ۳۸ له ۳۹ بریالۍ وې؛ د تاریخچې د ورته متن لپاره test locator
سم شو. بیا هماغه case او دوه نوي retry/validation cases ټول بریالي شول.
دا ازموینې فرضي API ځوابونه کاروي؛ د حقیقي Backend/Database بشپړه
end-to-end ازموینه نه ده. English desktop او پښتو/دري dark mobile انځورونه
وکتل شول. د ۶۲ مستقیمو UI متنونو دواړه ژباړې هم چک شوې.

`npm run test:allergies` د دې برخې ازموینې چلوي. که خپل Vite server په 5173
چلېږي، په PowerShell کې لومړی `$env:PLAYWRIGHT_BASE_URL='http://localhost:5173'`
وټاکئ، څو ازموینه هماغه server وکاروي؛ دوهم Vite process ته اړتیا نشته.
`npm run build` بریالی دی. د لومړني ګډ JavaScript bundle د شاوخوا 558 kB
حجم لپاره د Vite خبرتیا لا شته؛ نوې پاڼې lazy loading لري.

## د ۲۰۲۶-۱۲-۱۲ برخه: طبي یادښتونه او خپله لیکلې تاریخچه

دا برخه د Medical Records موجود شپږ API کارونه نښلوي: create، list، detail،
draft PATCH، finalize او correction. ټولې لارې د doctor رول دي؛ اډمین او
Receptionist ته طبي یادښتونه نه ښکاره کېږي. سرور د بل ډاکټر ریکارډ 404 ګرځوي.
فعال Doctor profile د لیکلو لپاره اړین دی؛ د غیرفعال پروفایل ډاکټر خپل پخواني
یادښتونه لوستلای شي، خو د لیکلو هڅه 403 ښيي او لیکلي معلومات ساتل کېږي.

### لاسي ازموینه

1. د ټاکل شوي ډاکټر په حساب Login وکړئ. یو خپل پیل شوی یا بشپړ ملاقات ولرئ
   چې د پیل وخت یې رسېدلی وي؛ جوړول او check-in د Appointments پخوانی جریان دی.
2. د ملاقات جزئیات خلاص کړئ او **Create medical note** وټاکئ. Scheduled ملاقات
   دا تڼۍ نه لري؛ مستقیم URL هم تشه د لیکلو فورمه نه ښيي.
3. **Symptoms** او **Diagnosis** ولیکئ؛ **Observations** اختیاري دي. تودوخه په
   °C او وزن په kg ولیکئ، یا خانې تشې پرېږدئ. **Save draft** یې ثبتوي.
4. په جزئیاتو کې **Edit medical note** Draft بدلوي. که اندازې پاکې کړئ،
   `vitals: {}` لېږل کېږي؛ که یوه وساتئ، هماغه عدد له خپل واحد سره لېږل کېږي.
   د عدد بڼه چک کېږي؛ دا validation د طبي تشخیص یا د اندازې د روغتیایي ارزونې وسیله نه ده.
5. خوندي شوی یادښت په دقت وګورئ. **Finalize note** تایید غواړي او بې Body
   POST لېږي. وروستی شوی یادښت د مستقیم سمون او حذف تڼۍ نه لري.
6. که اصلاح پکار وي، **Correction reason** کې ۳–۵۰۰ توري ولیکئ او
   **Create correction draft** تایید کړئ. نوی Draft په جلا ID پرانیستل کېږي؛
   **View original note** پخوانی finalized ریکارډ ښيي. نوی Draft سم او بیا finalize کړئ.
7. د یوه وروستي ریکارډ لپاره دوهمه مستقیمه correction په Backend کې 409 ده؛
   **View visit notes** وکاروئ او موجوده اصلاح پرانیزئ. د وروستۍ finalized اصلاح
   لپاره بله تړلې اصلاح جوړېدلای شي. اصل او ټولې اصلاحګانې په لېست کې پاتې کېږي.
8. **Medical records** په Sidebar کې خپل لېست، pagination او Draft/Finalized
   فلټر لري. **Filter by patient** د ناروغ لټون کاروي. **Clear filters** ټول
   محدودوونکي فلټرونه پاکوي. د ملاقات او ناروغ له پاڼو هم مربوطو یادښتونو ته تللای شئ.

د ورته ملاقات دوهم اصلي Draft، ناسمه معاینه، finalized edit او هممهاله بدلون
409 ورکوي؛ فورمه معلومات ساتي او **View visit notes** د بیا کتلو لار ده.
**Refresh details** وروستی ریکارډ راوړي. د finalize/correction پر مهال فورمه،
Refresh او Edit بندېږي. د network د نامعلومې پایلې وروسته د بیا ثبت له هڅې
مخکې لېست وګورئ؛ دا API د client read-version یا idempotency key قرارداد نه لري.

طبي متنونه، نومونه او د اصلاح دلیل نه ژباړل کېږي. د UI ټول نوي پیغامونه او
validation په English، پښتو او دري دي؛ LTR ترتیب، Bahij Zar، light/dark او
موبایل بڼه ساتل شوې. د سرور وختونه د کابل له مخې ښودل کېږي.

نوي فایلونه په موجودو `components` او `pages` کې دي. `MedicalRecordForm`
د ثبت او سمون ګډه فورمه ده؛ React Hook Form او Zod کاروي. د وخت لپاره د
ملاقاتونو موجود formatter او د ناروغ لپاره موجود picker بیا کارول شوي دي.
نوې کتابخانه، فولډر یا Backend منطق نه دی زیات شوی.

د اوسني API حد: دا د همدې ډاکټر خپله لیکلې تاریخچه ده، د ټولو ډاکټرانو ګډ
clinical history نه ده. د Patient Portal خپل finalized records به د هغه جلا
module په مخ کې راشي. CareAssignment او د اډمین audited clinical access لا جلا پاتې کار دی.
د حساسیتونو ثبت او review د همدې ورځې په بله برخه کې جوړ شول؛ پورته لارښود وګورئ.

### د دې برخې ازموینې

د طبي یادښتونو ۱۵، ملاقاتونو ۱۶ او ناروغانو ۹ browser ازموینې تایید شوې.
د ژباړل شوې غورنۍ لپاره د ازموینې selector سم شو؛ اغېزمنې درې ازموینې بیا
بریالۍ شوې. د اصلاح نوی Draft سمول او finalize کول هم وازمویل شول، او اصل
پر خپل حال پاتې شو. API ځوابونه په فرضي معلوماتو mock شوي وو؛ دا د حقیقي
Database سره end-to-end ازموینه نه وه او د ناروغانو معلومات نه دي بدل شوي.
د English desktop او پښتو/دري dark mobile انځورونه هم وکتل شول.

`npm run test:medical-records` یوازې د دې برخې browser ازموینې چلوي.
`npm run build` بریالی دی. Vite د ګډ لومړني JavaScript فایل د شاوخوا 543 kB
حجم خبرتیا ورکوي؛ نوې طبي پاڼې په lazy loading جلا دي، خو د ګډ bundle
کوچنی کول لا پاتې دي.

## د ۲۰۲۶-۱۲-۱۱ برخه: د ملاقاتونو مدیریت

دا برخه د موجود Appointment Backend د ټولو شپږو لارو لپاره مخونه لري:
د خالي وختونو GET، د ملاقات POST، د لېست GET، د جزئیاتو GET، د حالت PATCH او د reschedule POST.
نوي فولډرونه، کتابخانې یا Backend منطق نه دي زیات شوي.

### لاسي ازموینه

1. یو ثبت شوی Patient ریکارډ او د فعال Doctor پروفایل له اوونیزو کاري وختونو سره ولرئ.
2. د اډمین یا Receptionist په حساب **Appointments → Book appointment** پرانیزئ.
3. ناروغ او ډاکټر د نوم له لټون او پاڼو څخه وټاکئ. د Patient ریکارډ ID او
   د Doctor د User حساب ID کارول کېږي؛ په لاس د ID لیکلو اړتیا نشته.
4. نن یا راتلونکې مناسبه نېټه وټاکئ. له سرور څخه راغلی ۳۰ دقیقې خالي وخت
   وټاکئ او **Book appointment** کېکاږئ. معلومات او تاریخچه به پرانیستل شي.
5. په لېست کې نېټه/حالت فلټر کړئ. د **Filter by patient or doctor** له لارې
   ناروغ او ډاکټر هم ټاکلای شئ. **Apply filters** یې عملي کوي؛ **Clear filters** یې پاکوي.
   ډاکټر یوازې خپل ملاقاتونه ګوري او د بل ډاکټر فلټر نه لري.
6. د Receptionist یا اډمین په حساب جزئیات خلاص کړئ او **New status → Checked in**
   وټاکئ. **Update status** له تایید وروسته حالت بدلوي.
7. د هماغه ټاکل شوي ډاکټر په حساب Login وکړئ. د ملاقات د وخت له رسېدو وروسته
   **In progress** او د معاینې په پای کې **Completed** وټاکئ.
8. د اډمین/Receptionist په حساب scheduled یا checked_in ملاقات **Cancelled** کولای شئ؛
   ۳–۳۰۰ توري دلیل او تایید غواړي. **No show** یوازې د scheduled ملاقات د پای له وخت وروسته شته.
9. یوازې scheduled ملاقات **Reschedule appointment** لري. ناروغ او ډاکټر هماغه وي؛
   نوې نېټه، نوی خالي وخت او دلیل وټاکئ. تایید یې کړئ او دواړه وختونه په تاریخچه کې وګورئ.
10. **Refresh details** وروستی حالت له سرور څخه اخلي. د بشپړ، لغوه یا نه حاضر شوي
    ملاقات لپاره د بیا پرانیستلو یا حذف تڼۍ نشته.

د خوندي کولو پر مهال د فورمې کنټرولونه بندېږي. د booking/reschedule په 409 کې
خالي وختونه تازه کېږي او پخوانی ټاکل شوی وخت پاکېږي؛ ناروغ، ډاکټر او دلیل ساتل کېږي.
د حالت د ټکر په 409 کې **Refresh details** وکاروئ. که network ناکام شي، د ثبت د
بیا تکرارولو مخکې لېست وګورئ؛ اوسنی Backend د booking لپاره idempotency key نه مني.
401 ناستې ختموي او Login ته ځي. لغوه کول او reschedule تاریخچه نه پاکوي.

ټول وختونه د **Asia/Kabul** له مخې ښودل کېږي، حتی که کمپیوټر بله سیمه ولري.
په DB کې UTC وختونه خپل ځای لري. پښتو، دري، انګلیسي، Light/Dark او موبایل شته؛
ژبه د مخ ترتیب نه اړوي او طبي نومونه، دلیلونه او API ارزښتونه نه ژباړل کېږي.

فایلونه: `src/utils/appointments.js` د ګډو حالتونو او کابل وخت لپاره،
`AppointmentPersonPicker` د ناروغ/ډاکټر لټون لپاره، `AppointmentBookingForm`
د ثبت او reschedule لپاره، `AppointmentActions` د حالتونو لپاره او `AppointmentStatus`
د حالت نښې لپاره کارېږي. درې پاڼې `AppointmentsPage`، `AppointmentBookingPage` او
`AppointmentDetailsPage` دي. د Dashboard حالتونه هم هماغه ګډ نومونه کاروي.

ازموینې: ۱۶ Appointment، ۱۰ Dashboard او ۵ Appearance browser tests، ټولې **۳۱ بریالۍ**.
که Vite په 5173 کې له مخکې روان وي، د frontend له terminal څخه:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:5173'
npm run test:appointments
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

ازموینې د خیالي API ځوابونو له لارې دي؛ د کاروونکي اصلي database ته معلومات نه لیکي.
د کمپیوټر او پښتو/دري موبایل screenshots هم وکتل شول.
Production build بریالی دی؛ د اصلي JavaScript chunk د شاوخوا 526 kB اندازې مشورتي
warning لا شته. د Backend suite بیا نه ده چلول شوې؛ Backend منطق نه دی بدل شوی.

دا د موجود staff Appointment API مخونه بشپړوي. د Patient Portal ملاقاتونه به
د هماغه جلا portal API له مخې په خپل پړاو کې راشي. Patient self-booking او اتومات
appointment notifications په موجود Backend کې لا نشته. عمومي audit او د زاړه
client read-version بشپړ ساتنه هم د دې API اوسني محدودیتونه دي.
راتلونکی Frontend module **Medical Records او د ناروغ طبي تاریخچه** دی.

## د ۲۰۲۶-۱۲-۱۱ برخه: د ډاکټر اوونیز کاري وختونه

په Doctors کې پروفایل پرانیزئ او **Edit weekly availability** وټاکئ.
اډمین د هر ډاکټر، او ډاکټر یوازې د خپل پروفایل وختونه بدلولای شي.
Receptionist او نور ډاکټران یوازې مجاز وختونه ویني؛ د سمون تڼۍ نه لري.

د **Add time period** له لارې ورځ، پیل او پای وټاکئ. مثلاً شنبه 08:00–12:00
او 12:00–14:00 منل کېږي، خو 10:00–14:00 له لومړي وخت سره ګډ دی او نه منل کېږي.
وختونه د کابل دي؛ API ته تل په ۲۴ ساعته HH:mm بڼه لېږل کېږي. د براوزر د وخت
انتخابوونکی کېدای شي د کمپیوټر د سیمه‌ییز تنظیم له مخې AM/PM وښيي.
تر ۲۸ وختونو زیات نه منل کېږي. د بلې ورځې تر سهاره غځېدلی وخت په یوه قطار کې مه لیکئ.

**Save availability** ټول اوونیز مهالویش د موجود
`PATCH /api/doctors/:doctorUserId/availability` له لارې بدلوي؛ نور مسلکي معلومات
او موجود ملاقاتونه نه بدلوي. د ټولو قطارونو لرې کول او خوندي کول تایید غواړي.
**Cancel** لیکلي بدلونونه پرېږدي او پروفایل له سرور څخه تازه راوړي.
د ناکامې غوښتنې پر مهال لیکلي وختونه ساتل کېږي، د خوندي کولو پر مهال تڼۍ بندېږي،
او د ختمې شوې ناستې 401 ځواب بېرته Login ته بیایي.

فورمه `src/components/DoctorAvailabilityForm.jsx` کې ده؛ React Hook Form او Zod کاروي.
نوې کتابخانه، فولډر یا Backend بدلون نشته. په درې واړو ژبو، Light/Dark او موبایل
کې د پخواني LTR ترتیب او Bahij Zar فونټ مراعات شوي.
د Backend اوسنی قرارداد د فورمې له پرانیستلو څخه د هر زوړ بدلون مخنیوی نه تضمینوي؛
409 د خوندي کولو د هممهاله ټکر لپاره ښودل کېږي. د ملاقاتونو جوړولو UI راتلونکی ګام دی.

ازموینې: build بریالی دی؛ Vite د اصلي JavaScript شاوخوا 509 kB chunk لپاره
د اندازې مشورتي warning ورکوي. د ډاکټرانو ۱۴ browser cases په focused اجراوو کې
تایید شول؛ اصلي database ته یې معلومات نه دي لیکلي. API ځوابونه خیالي دي.
د نوې فورمې desktop او پښتو/دري mobile screenshots هم وکتل شول.

## چلول

لومړی په یوه terminal کې backend چالان کړئ. د backend خپل local `.env` او MongoDB باید تنظیم وي:

```powershell
cd backend
npm run dev
```

بیا د پروژې له root څخه په بل terminal کې frontend چالان کړئ:

```powershell
cd frontend
npm install
npm run dev
```

هغه localhost لینک خلاص کړئ چې Vite یې ښيي؛ عموماً `http://localhost:5173` وي.
په موجود حساب Login وکړئ؛ له Create an account لینک څخه نوی حساب ثبتولای شئ.
Login او Signup دواړه په کوچني، منځني کارت کې دي؛ د کارت اعظمي پلنوالی ۴۴۸px دی.
Vite د `/api` غوښتنې `http://127.0.0.1:5000` ته لېږي؛ backend کې CORS بدلون ته اړتیا نشته.
که Vite له مخکې روان وي، هماغه لینک وکاروئ یا پخوانی terminal په `Ctrl+C` بند کړئ.

## لومړۍ برخه: Login او Logout

- Email/password او د رول انتخاب، React Hook Form او Zod validation.
- د password ښکاره کول او پټول، loading او د خطا پیغامونه.
- Login: `POST /api/auth/signin`؛ ټاکلی role له email/password سره لېږل کېږي.
  سرور یې له ثبت شوي رول سره پرتله کوي؛ انتخاب د حساب صلاحیت نه بدلوي.
- د حساب خوندي پاڼه: `GET /api/auth/me` نوم، email او role ښيي.
- Logout: `POST /api/auth/logout` اوسنی server session بندوي.
- `401` ختم یا باطل session پاکوي او Login ته مو بیايي.
- د حساب د لوستلو او Logout د شبکې خطا بیا هڅه کېدای شي.
- عامه حساب ثبت حذف دی. اډمین د Users فورم یا `POST /api/auth/users` له لارې
  د ټاکلي رول حساب جوړوي؛ د خپل token او Login ځای نه بدلوي.
- د ۲۰۲۶-۱۲-۰۷ غوښتنې له مخې د role انتخاب یوازې په Login کې دی؛ شپږ رولونه لري.
  د حساب له موجود رول سره برابر انتخاب وکاروئ. د patient او staff دواړو
  حسابونه اډمین جوړوي؛ پخوانی عام API نور نشته.

د ۲۰۲۶-۱۲-۱۲ وروستۍ غوښتنې له مخې token په `hospital-rx-token` localStorage
key کې ساتل کېږي. له Refresh یا browser بیا پرانیستلو وروسته `/auth/me`
session تاییدوي؛ user او role له سرور اخلو، له ذخیره شوي User object څخه نه.
تر تایید مخکې خوندي پاڼې نه ښکاره کېږي. د Login token عمر په backend کې یو
ساعت دی؛ Refresh دا موده نه غځوي او refresh-token API نه دی زیات شوی.
هر 401 او بریالی Logout token پاکوي؛ د network/5xx ناکامي token ساتي او Retry
ښيي. که browser ذخیره بنده کړي، Login په حافظه کې کار کوي، خو Refresh یې نه ساتي.
Password او طبي معلومات نه ذخیره کېږي. LocalStorage د JavaScript له لارې
لوستل کېږي؛ د XSS پر وړاندې د HttpOnly cookie ساتنه نه لري.
که Logout ناکام شي، خطا ښودل کېږي او بیا هڅه کولای شئ؛ بریالی Logout یې session بندوي.
د frontend route ساتنه د server د permission بدیل نه ده؛ backend اصلي اجازه چک کوي.

اوس password recovery او patient account-link UI لا نه دي جوړ شوي.
د production لپاره frontend hosting باید
SPA fallback او د `/api` reverse proxy هم تنظیم کړي؛ د Vite proxy یوازې development دی.

## دویمه برخه: Dashboard او ګډه بڼه — ۲۰۲۶-۱۲-۰۶

له Login وروسته `/` Dashboard دی؛ د Sidebar له My account لینک څخه `/account` ته ځئ.
ګډ Header د menu تڼۍ، د حساب نوم او Logout لري. Sidebar په desktop کې ښکاري
او راټولېږي؛ په موبایل کې د menu تڼۍ یې خلاصوي او د لینک له ټاکلو وروسته بندېږي.
نوي source فولډرونه او نوي کتابتونونه نه دي زیات شوي.

`GET /api/dashboard/summary` د backend مجازې شمېرې اخلي:

- Admin: users، patients، doctor profiles/فعال doctors، ملاقاتونه او نسخې.
- Receptionist: patients، doctors او ملاقاتونه؛ clinical شمېرې نه لري.
- Doctor: خپل ملاقاتونه، نسخې، draft نسخې او medical records.
- Patient: د تایید شوي account link له لارې خپل counts؛ بې link حساب ته لارښوونه ښکاري.
- دواړه pharmacist roles: د خپلو approved/active memberships pharmacy/batch او transmission counts؛ بې membership حساب ته لارښوونه ښکاري.
- هر حساب: یوازې خپلې unread notifications.

د admin/receptionist/doctor د نېټې filter یوازې appointments بدلوي؛ timezone
Asia/Kabul دی. نور counts د ټولو وختونو دي. Patient appointments هم د ټولو
وختونو دي. Batch count expired او تش batches هم شمېري؛ signed prescription
count cancelled نسخې هم شاملولای شي. دا شمېرې current clinical safety نه تاییدوي.

Refresh، loading، error او Try again شته. د لوستلو د ناکامۍ پر مهال پخوانۍ شمېرې
نه ښکاري او ورک معلومات په صفر نه بدلېږي. Backend د role او اړیکې اصلي اجازه
چک کوي؛ frontend یوازې راستانه شوي معلومات ښيي. Charts، patient tables او نور
modules په دې پړاو کې نه دي جوړ شوي.

د لاسي ازموینې لپاره دواړه serverونه چالان او Login وکړئ؛ Dashboard وګورئ،
د ملاقات نېټه بدله کړئ، Sidebar راټول/خلاص کړئ، My account ته لاړ شئ او Logout وکړئ.
د patient او pharmacist لپاره موجود verified link/membership د summary شرط دی.

```powershell
npm run build
npm run preview
```

Build د Vite له لارې dist جوړوي. node_modules، dist او پټ env فایلونه Git کې نه ساتو.
Node.js باید د package.json د engines شرط پوره کړي؛ دا نصب په Node 24 کې ازمویل شوی.

## درېیمه برخه: د ناروغانو ثبت او معلومات — ۲۰۲۶-۱۲-۰۷

Sidebar کې Patients لینک Admin، Receptionist او Doctor ته ښکاري.

- `/patients`: د نوم یا ټیلیفون لټون او لس-لس ریکارډونو pagination؛ Search تش کړئ
  او بیا Search کېکاږئ څو ټول مجاز ریکارډونه ووینئ.
- `/patients/new`: Admin او Receptionist ناروغ ثبتوي. نوم، د زېږېدو نېټه او
  ټیلیفون اړین دي؛ جنس او پته اختیاري دي. راتلونکې نېټه او ناسم ټیلیفون نه منل کېږي.
- `/patients/:id`: د ناروغ نوم، د زېږېدو نېټه، جنس، ټیلیفون، پته او record ID.
- `/patients/:id/edit`: Admin او Receptionist معلومات سموي؛ د پتې پاکول هم شته.

Doctor یوازې د backend له خوا د خپلو ملاقاتونو یا نسخو پورې تړلي ناروغان ویني؛
ثبت او سمون نه شي کولای. Patient او دواړه pharmacist roles دغو staff پاڼو ته
لاسرسی نه لري. Frontend خوندي routes او د backend موجود permissions دواړه کارېږي.

د ناروغ record له User login حسابه جلا دی؛ دلته password یا User نه جوړېږي.
د patient account تایید/نښلول، medical history او allergy UI راتلونکې برخې دي.
د ثبت/سمون ګډ `PatientForm` د React Hook Form او Zod validation لري.
Loading، د ناکامۍ پیغام، Try again، Cancel او د ثبت/سمون بریالی پیغام شته.
د Save پر مهال فورم بندېږي؛ له ناکامۍ وروسته لیکل شوي معلومات ساتل کېږي.
که د ثبت ځواب د شبکې له امله ورک شي، تر بیا ثبت مخکې ناروغ په لېست کې ولټوئ.
د موجود backend PATCH لپاره د هممهاله سمونونو د version conflict ضمانت نشته.

موجود `GET/POST /api/patients` او `GET/PATCH /api/patients/:id` کارېږي؛
backend کوډ، database schema، dependencies او source فولډرونه نه دي بدل شوي.

د لاسي کتنې لپاره دواړه serverونه چالان کړئ، په Admin یا Receptionist حساب Login
وکړئ، Patients → Register patient ته لاړ شئ. خیالي معلومات ولیکئ او Save patient
کېکاږئ. بیا View، Edit patient، Search او Next/Previous وازمویئ.

`npm run test:patients` یوازې د دې برخې نهه browser tests چلوي. دا خیالي API
ځوابونه کاروي؛ اصلي database ته ریکارډ نه لیکي.

د دې پړاو پایله: Build بریالی شو. د ټولو ۲۷ browser cases له ډلې ۲۶ په لومړي
run کې بریالي شول؛ د Dashboard یوه پخوانۍ ټاکنه د Sidebar نوی Patients لینک
له stat card سره ګډاوه. ټاکنه یوازې stat card ته محدوده شوه او هماغه یوه ازموینه
بیا بریالۍ شوه. د ناروغانو ټولې نهه نوې ازموینې په لومړي run کې بریالۍ وې.
د desktop/mobile لېست او mobile فورم screenshots وکتل شول. د اصلي MongoDB سره
بشپړ end-to-end جریان نه دی ازمویل شوی؛ backend کوډ نه دی بدل او suites یې نه دي بیا چلول شوي.

## څلورمه برخه: Navbar، بڼه او درې ژبې — ۲۰۲۶-۱۲-۰۷

Navbar اوس د پروژې نښه، د Sidebar تڼۍ، د ژبې انتخاب، د بڼې تڼۍ، د حساب لنډ
معلومات او Logout لري. په پراخه پرده کې د حساب نښه My account ته لېږي؛ په
کوچنۍ پرده کې کنټرولونه په دوو منظم قطارونو کې راځي. Header له scroll سره پورته پاتې کېږي.

- د سپوږمۍ/لمر تڼۍ Light/Dark بدلوي. ټول اوسني فورمونه، جدولونه، کارتونه او
  error/success پیغامونه ګډ رنګیز متغیرونه کاروي. لومړی انتخاب د سیستم له بڼې اخیستل کېږي.
- English، پښتو او دری شته. Login، Signup، Sidebar، Dashboard، My account او
  د ناروغانو پاڼې، validation، loading او error پیغامونه ژباړل شوي دي.
- د ۲۰۲۶-۱۲-۰۸ وروستۍ غوښتنه: د ټولو ژبو لپاره د پاڼې ترتیب `dir="ltr"`
  ثابت دی. د ژبې انتخاب یوازې متن بدلوي؛ Navbar، Sidebar، د محتوا برخې، کارتونه،
  تڼۍ او د جدول ستونونه نه اړوي. Sidebar تل چپ لوري ته دی او د موبایل مېنو خپل پخوانی چلند لري.
- پښتو او دري متن د Bahij Zar اصلي Regular/Bold WOFF2 فونټونه کاروي. فایلونه د frontend
  په root کې دي او له خپل server څخه پورته کېږي؛ په وسیله کې د فونټ نصب ته اړتیا نشته.
  English خپل پخوانی فونټ ساتي. د فونټ سرچینه او اندازې په `src/assets/fonts/FONT_NOTES.txt` کې دي.

  د دې وروستي بدلون Build او پنځه focused appearance ازموینې بریالۍ شوې.
  ازموینې د Navbar، Sidebar، لومړي کارت او د جدول د لومړي ستون ثابت ځای تاییدوي؛
  browser د Bahij Zar دواړه فایلونه پورته کړل او د پښتو سرلیک glyphs یې په همدې
  اصلي web font رسم کړل. Desktop/mobile انځورونه هم وکتل شول. Backend نه دی بدل شوی.
- په `localStorage` کې `hospital-rx-preferences` د theme/language انتخابونه
  ساتي. Refresh او Logout یې نه پاکوي؛ AuthContext جلا `hospital-rx-token`
  ساتي. Password او د ناروغ معلومات نه ذخیره کېږي.
  که browser ذخیره بنده کړي، انتخابونه تر refresh پورې په حافظه کې کار کوي.
- د کاروونکو نومونه، پتې او ثبت شوي طبي معلومات نه ژباړل کېږي. API رولونه او
  نېټې نه بدلېږي. نېټې هماغه Gregorian دي؛ د native date input بڼه د browser پورې اړه لري.
- نوی source فولډر یا dependency نشته. د ناروغانو پاڼې د اړتیا پر وخت lazy-load
  کېږي، څو د لومړي ځل ښکته کېدونکی کوډ بې ضرورته لوی نه شي.

د راتلونکې پاڼې لپاره `usePreferences()` څخه `t` واخلئ او د ښکاره متن پر ځای
`t('English text')` ولیکئ؛ پښتو او دري متن په `src/locales/translations.js` کې زیات کړئ.
د theme لپاره `bg-surface`، `bg-canvas`، `text-ink`، `text-soft` او `border-line`
وکاروئ. موجود Indigo/Emerald رنګونه ساتل شوي دي.

د لاسي ازموینې لپاره د Navbar ژبه او بڼه بدله کړئ، Patients او My account ته
لاړ شئ، بیا Refresh وکړئ. انتخابونه او معتبر Login باید پاتې وي؛ session د
سرور له لارې تاییدېږي. همدا کنټرولونه د Login او Signup پر پاڼو هم شته.

`npm run test:appearance` د بڼې، ژبې، ثابت ترتیب، فونټ، موبایل، ذخیرې او refresh پنځه focused
browser tests چلوي. دا خیالي API ځوابونه کاروي او د کاروونکي database نه بدلوي.

د دې پړاو پایله: `npm run build` او ټولې ۳۲ browser ازموینې په یوه run کې
بریالۍ شوې: ۵ بڼه/ژبه، ۸ auth، ۱۰ Dashboard او ۹ ناروغان. د پښتو تیاره desktop
Navbar/Login او دري mobile Signup/ناروغ فورم screenshots وکتل شول.
Backend code نه دی بدل شوی؛ د backend suites بیا چلولو یا د اصلي DB د بدلولو
اړتیا نه وه. ازموینې د اصلي MongoDB سره د بشپړ end-to-end جریان بدیل نه دي.

## پنځمه برخه: د ډاکټرانو حسابونه او پروفایلونه — ۲۰۲۶-۱۲-۰۸

Doctors د Admin، Receptionist او Doctor په Sidebar کې ښکاري. د نوم، تخصص
یا څانګې له مخې Search او لس-لس ریکارډونو pagination شته. Admin د فعال/غیرفعال
پروفایلونو filter لري؛ نور مجاز کارکوونکي یوازې د backend فعاله directory ویني.
له حذف شوي User سره پاتې پروفایل ته Account unavailable ښودل کېږي او ناسم لینک نه جوړېږي.

د Admin لاسي جریان:

۱. په Admin حساب Login او Doctors → Add doctor profile خلاص کړئ.
۲. که Doctor login نه لرئ، Create doctor account کې نوم، email او password ولیکئ.
   دا د موجود `POST /api/auth/users` له لارې ثابت `doctor` رول جوړوي؛ د Admin
   اوسنی login نه بدلوي او password په browser storage یا navigation state کې نه ساتي.
۳. نوی حساب په خپله ټاکل کېږي. تخصص، څانګه او د ثبت شمېره ولیکئ او Save profile وکړئ.
   که حساب له مخکې موجود وي، په Doctor login account کې یې وټاکئ. حسابونه په
   ۵۰-۵۰ پاڼو راځي؛ Next accounts د نورو حسابونو پاڼه راوړي، یوازې doctor انتخابونه ښکاري.
۴. View کې معلومات وګورئ؛ Edit doctor profile د Admin لپاره څانګه، تخصص، د ثبت
   شمېره او فعال حالت سموي. د حالت بدلون تایید غواړي او پخواني ریکارډونه ساتي.

Receptionist پروفایل ګوري، خو حساب یا پروفایل نه شي جوړولای/سمولای. Doctor د
My doctor profile له لارې خپل پروفایل، حتی غیرفعال، ګوري او یوازې خپل تخصص سموي.
د بل Doctor سمون او د admin fields بدلون نه شي کولای. Patient او دواړه pharmacist
رولونه د دې staff پاڼو اجازه نه لري. Backend اصلي اجازه او حساس fields محدودوي؛
frontend د response نه ورکړل شوي registrationNumber معلومات نه ښيي.

د API URL د تړلي `User._id` پر بنسټ دی، د Doctor پروفایل `_id` نه کاروي.
د ثبت/سمون لپاره React Hook Form او Zod کارېږي؛ د Signup او admin account creation
د نوم/email/password فورم یو ګډ `AccountForm` دی. د doctor profile login له account
جوړولو جلا ګام دی: که پروفایل ثبت نه شي، login حساب پاتې کېږي؛ هماغه حساب وټاکئ
او د پروفایل معلومات سم کړئ، حساب بیا مه جوړوئ. د شبکې له نامعلوم ځواب وروسته
تر تکرار مخکې لېست وګورئ. Duplicate/conflict خطا لیکل شوي معلومات نه پاکوي.

موجود weekly availability په کابل وخت ښودل کېږي. د اوونیزو وختونو سمون، د
ملاقات slots/booking UI او بشپړ User management راتلونکې جلا برخې دي. د profile
غیرفعالول د login حساب بندول نه دي. Backend یوازې د غوښتنې پر مهال د هممهاله save
شخړې نیسي؛ د مخکې پرانیستي فورم د ټولو پخوانیو بدلونونو د version ساتنې ضمانت نشته.
پروفایل سمون availability ته لاس نه وروړي. پروفایل حذفول نه دي ورزیات شوي.

نوي source فولډرونه، dependencies، backend endpoints یا database schemas نشته.
نوي متنونه English، پښتو او دري لري؛ Light/Dark، د پښتو Bahij Zar او ثابت LTR
ترتیب ساتل شوي دي. نوې پاڼې او Dashboard/My account د اړتیا پر وخت lazy-load کېږي.

`npm run test:doctors` یوازې د ډاکټرانو لس browser cases چلوي. خیالي API responses
کاروي؛ له اصلي database سره حساب نه جوړوي او د اصلي DB د بشپړ end-to-end ازموینې بدیل نه دي.

پایله: Build بریالی شو او د دې بدلون اړوندې ټولې ۲۳ browser ازموینې په یوه run کې
بریالۍ شوې: ۱۰ د ډاکټرانو، ۸ auth/Signup او ۵ appearance. د directory د English
desktop، پښتو Dark او دري mobile screenshots بڼه وکتل شوه. د ژباړې نوې کلیدونه
په دواړو ژبو کې تایید شول. نور backend او د نامتاثرو frontend برخو suites بیا نه دي چلول شوي.

## فایلونه

- `index.html`: د browser لومړنی HTML او root.
- `src/main.jsx`: React پیلوي او CSS رااخلي.
- `src/App.jsx`: د Login، Signup، Dashboard، حساب، ناروغانو او ډاکټرانو routes.
- `src/api/http.js`: ګډ Axios client، `/api` او ۱۵ ثانیې timeout.
- `src/components/Brand.jsx`: د پروژې نوم او نښه.
- `src/components/AuthCard.jsx`: د Login او Signup ګډ کوچنی کارت.
- `src/components/Header.jsx`: سرلیک، Logout او د هغې خطا.
- `src/components/AppLayout.jsx`: ګډ Header، Sidebar او د خوندي پاڼو ځای.
- `src/components/StatCard.jsx`: د Dashboard د یوه count کارت.
- `src/components/ProtectedRoute.jsx`: مېلمه Login ته لېږي او د پاڼې allowed roles چک کوي.
- `src/components/PatientForm.jsx`: د ناروغ د ثبت او سمون ګډ فورم او validation.
- `src/components/AccountForm.jsx`: د Signup او Doctor account د ثبت ګډ فورم.
- `src/components/DoctorAccountPicker.jsx`: د admin له موجود account لېست څخه د Doctor ټاکنه.
- `src/components/DoctorForm.jsx`: د پروفایل ثبت/سمون او د رول مطابق fields.
- `src/contexts/AuthContext.jsx`: په ګډه user، Login، Logout او باطل session اداره کوي.
- `src/contexts/PreferencesContext.jsx`: ګډه بڼه، ژبه، ژباړه او د انتخابونو ساتل.
- `src/locales/translations.js`: د اوسني UI پښتو او دري ژباړې؛ English اصلي متن دی.
- `src/components/AppearanceControls.jsx`: د ژبې انتخاب او Light/Dark ګډې تڼۍ.
- `src/pages/LoginPage.jsx`: د ننوتلو فورم او validation.
- `src/pages/AccountPage.jsx`: له backend څخه د خپل حساب معلومات.
- `src/pages/DashboardPage.jsx`: د role summary، د نېټې filter او د خطا اداره.
- `src/pages/PatientsPage.jsx`: لټون، pagination او د ناروغانو لېست.
- `src/pages/PatientDetailsPage.jsx`: د یوه ناروغ معلومات.
- `src/pages/PatientFormPage.jsx`: د ثبت/سمون پاڼه او د API لیکل.
- `src/pages/DoctorsPage.jsx`: د ډاکټرانو directory، Search، filter او pagination.
- `src/pages/DoctorProfilePage.jsx`: د پروفایل کتنه، ثبت، سمون او د اوونیزو وختونو ښودل.
- `src/pages/DoctorAccountPage.jsx`: د Admin له خوا Doctor login حساب جوړول.
- `src/utils/roles.js`: د roleونو ګډ ښودنیز نومونه.
- `src/styles/index.css`: Tailwind import او د پروژې primary/secondary رنګونه.
- `vite.config.js`: د React او Tailwind Vite plugins.
- `package.json` او `package-lock.json`: dependencies، دقیق حل شوي versions او npm commands.

## چټکه ازموینه

د ۲۰۲۶-۱۲-۰۷ پایله: Build، د auth اړوندې ۳۹ backend ازموینې او ټولې ۱۸ browser
ازموینې بریالۍ شوې. Backend ازموینې جلا موقتي MongoDB کاروي؛ browser ازموینې
خیالي API ځوابونه کاروي. د Login/Signup موبایل او desktop بڼه هم وکتل شوه.
د کاروونکي database نه دی بدل شوی. د backend بشپړه suite بیا نه ده چلول شوې؛
بدلون یوازې د signin اختیاري role پرتله ده او ګډ permission middleware نه دی بدل شوی.

۱. په browser کې `/` خلاص کړئ؛ له Login پرته باید `/login` ته لاړ شي.
۲. تش فورم او ناسم email وازمویئ؛ validation باید ښکاره شي.
۳. د خپل موجود حساب ناسم password وکاروئ؛ خطا باید راشي.
۴. سم email/password او د حساب ثبت شوی role وکاروئ؛ Dashboard باید ښکاره شي.
   ناسم role باید د ننوتلو خطا ورکړي. My account کې د حساب معلومات وګورئ.
۵. Sign out وکړئ؛ بیا باید Login ووینئ. له Logout مخکې Refresh معتبر Login ساتي.

`npm run test:auth` د همدې برخې browser tests چلوي. دا په Windows کې نصب شوی
Microsoft Edge کاروي؛ له عادي database سره نه نښلي او د auth خیالي API ځوابونه کاروي.
پایلې او screenshots په OS temporary directory کې ساتل کېږي؛ نوی project فولډر نه جوړېږي.
د اصلي MongoDB سره بشپړ end-to-end جریان په پورته لاسي ګامونو جلا ازمویل کېږي.

`npm run test:dashboard` یوازې د Dashboard لس tests او `npm run test:ui` دواړه
suites چلوي. د دې پړاو ټول ۱۷ cases په یوه run کې بریالي شول: اووه د auth او
لس د Dashboard لپاره. Build بریالی شو او د desktop/mobile
screenshots بڼه وکتل شوه. دا browser tests خیالي API responses کاروي؛ د واقعي
database سره بشپړ end-to-end Dashboard نه دی ازمویل شوی. Backend کوډ نه دی بدل
شوی، نو د backend بشپړه suite بیا نه ده چلول شوې.

که Vite له مخکې په 5173 روان وي، په PowerShell کې هماغه سرور وکاروئ:

```powershell
$env:PLAYWRIGHT_BASE_URL = 'http://localhost:5173'
npm run test:auth
Remove-Item Env:PLAYWRIGHT_BASE_URL
```

د کوچنیو کارتونو او Signup پړاو: build او اووه browser tests بریالي شول.
د دواړو فورمونو desktop او mobile بڼه هم وکتل شوه. د Signup ازموینه خیالي
API ځوابونه کاروي؛ په اصلي database کې نوی حساب نه دی جوړ شوی.

د Login لومړنۍ برخې پایله: `npm run build` بریالی او شپږ browser tests بریالي شول.
د Vite proxy له لارې د اصلي auth routes د بې-token `401` او تش Login `400`
ځوابونه هم تایید شول؛ په دې کتنه کې `.env` او database نه دي کارول شوي.
د desktop او mobile screenshots بڼه هم وکتل شوه. د backend بشپړه suite بیا نه ده
چلول شوې؛ د backend application کوډ په دې پړاو کې نه دی بدل شوی.

Indigo `#4f46e5` د primary او Emerald `#10b981` د secondary رنګ دی.
Tailwind utilities لکه `bg-primary` او `text-secondary` همدا CSS theme variables کاروي.

رسمي اسناد: [Vite](https://vite.dev/guide/)، [Tailwind with Vite](https://tailwindcss.com/docs/installation/using-vite)،
[React Router](https://reactrouter.com/start/declarative/installation) او [React Hook Form](https://react-hook-form.com/get-started).
