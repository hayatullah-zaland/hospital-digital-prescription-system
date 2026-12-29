# د Backend معماري او مرحله‌وار پلان

د ۲۰۲۶-۱۲-۲۹ د راپورونو پراختیا: شپږ راپورونه، د ناروغانو د ثبت ټولیزې
شمېرې، د خپل مجاز درملتون د سپارلو عملیات/واحدونه، status او stock فلټرونه،
د تېرې برابرې مودې پرتله، د کټلاګ نوم لرونکې موجودي او audit شوی print
ورزیات شول. Frontend د شپږو ډولونو انتخاب، responsive چارټونه، د جدول
لټون/ترتیب، CSV او د براوزر له لارې چاپ/PDF لري. د ناروغ طبي متن نه خپروي.
قرارداد او محدودیتونه په [REPORTS_API.md](REPORTS_API.md) کې دي.

د ۲۰۲۶-۱۲-۲۹ DDInter اضافه: د غیرتجارتي تعلیمي مراجعې لپاره د رسمي public
CSV فایلونو جلا snapshot، authenticated لټون او د ۲–۵ دواوو د جوړو کتنه
جوړه شوه. بې‌پایلې جوړې unknown پاتې کېږي؛ حساسیت او clinical signing نه
تاییدوي. [د استعمال او محدودیتونو لارښود](DDINTER_REFERENCE_PS.md).

د ۲۰۲۶-۱۲-۲۹ د معتبرې طبي سرچینې کار: اوسني تداخل/حساسیت قواعد لا simulated
دي. د provider لاسرسی او مسلکي ارزونه نه دي تایید شوي؛
[د نښلولو تګلاره او د منلو شرطونه](CLINICAL_SAFETY_INTEGRATION_PS.md) چمتو شول.
دا د حقیقي طبي API د نښلولو یا تایید د بشپړېدو اعلان نه دی.

نېټه: ۲۰۲۶-۱۱-۰۲

اوسنی وضعیت: ۲۰۲۶-۱۲-۰۲؛ [BACKEND_STATUS.md](BACKEND_STATUS.md) د API milestone، ازموینو او
معلومو محدودیتونو وروستی لنډ راپور دی. د سند په پای کې نېټه‌لرونکي پخواني یادښتونه تاریخي پایلې دي.

دا د `PROJECT_REQUIREMENTS.txt` پر بنسټ طرحه ده. «موجود» اوسنی کوډ ښيي؛
«پلان» هغه کار دی چې لا نه دی جوړ شوی. د endpoint طرحه د هغه implementation
نه دی. لومړی ټول Backend او ازموینې بشپړوو، وروسته Frontend ته ځو.
د ۲۰۲۶-۱۲-۲۶ نوې غوښتنه: فایلونه د کار له مخې په فولډرونو کې منظم شوي؛ دا د پخواني
«نوي فولډرونه مه جوړوه» شرط بدلوي. د اصلي غوښتنو متن هماغسې ساتو.

## ۱. اوسنی حالت

د ۲۰۲۶-۱۲-۲۶ د فایلونو تنظیم: frontend کوډ په `src` کې، ژباړې په `src/locales`،
سبکونه په `src/styles` او ازموینې په `tests/e2e` او `tests/unit` کې دي. په backend کې
HTTP controller، routes، middleware او models خپل ځایونه لري؛ ګډ منطق `services`،
مرستندویه محاسبې `utils`، hosting تنظیم `config`، عملیاتي وسیلې `scripts` او ازموینې `tests` ته لاړې.
د معلوماتو جوړښت، API ادرسونه او اجازې نه دي بدل شوي. [د فولډرونو نقشه](PROJECT_STRUCTURE_PS.md) وګورئ.

د ۲۰۲۶-۱۲-۲۶ اوونیز بیک‌اپ: موجوده encrypted snapshot بیا کارول کېږي؛ Google Apps Script
هره شنبه د کابل ۲–۳ بجې په شخصي Drive کې فایل ساتي. اډمین اوسنی پاسورډ تایید او private setup
اخلي؛ درې محدود token-only POST لارې connect/run/receipt د job لپاره دي. لومړی Google اجازه
او Drive رسید لا اړین دي. `AutomaticBackup` یوازې د مهالویش حالت ساتي او له restore څخه ایستل کېږي.
۲۲ اړوند ازموینې بریالۍ دي؛ [د نښلولو لارښود](WEEKLY_BACKUP_GOOGLE_DRIVE_PS.md) تعقیب کړئ.

د ۲۰۲۶-۱۲-۲۶ وروستی recovery ترتیب: Forgot password د عامو POST
`/api/auth/forgot-password` او `/api/auth/reset-password` له لارې د حساب ایمیل،
شپږ عددي OTP او نوي پاسورډ بهیر کاروي؛ پخوانی token-only reset بند شو.
د کاروونکي په ښکاره غوښتنه د **ټولو حسابونو کوډونه** د سرور له
`PASSWORD_RESET_ADMIN_EMAIL` څخه ټاکل شوي اډمین ایمیل ته ځي. ایمیل د غوښتونکي
حساب او د غوښتنې ډول لري؛ اډمین باید هویت تایید کړي. کوډ پنځه دقیقې/پنځه
هڅې لري؛ د اډمین اخیستونکي بدلون پخواني کوډونه باطلوي. اخیستونکی او د
Resend ازمایښتي sender او پټه کیلي محلي/Render کې تنظیم شول. د حقیقي اړیکې
ایمیل provider په HTTP 200 ومنله؛ د Inbox رسېدل جلا تایید غواړي. د ازموینې
پر مهال هېڅ پاسورډ نه دی بدل شوی. کیلي په source code او Git کې نشته.
د لاندې پخوانیو لینک یادښتونو پر ځای [اوسنی لارښود](PASSWORD_RECOVERY_PS.md) وکاروئ.

د ۲۰۲۶-۱۲-۲۶ OTP اضافه: د خپل پاسورډ بدلولو لپاره authenticated POST
`/api/auth/me/password/otp` او په PATCH کې لازمي `challenge`/`otp` ورزیات شول.
شپږ عددي bcrypt-hashed کوډ پنځه دقیقې/پنځه هڅې او یوه دقیقه resend وقفه لري؛
هماغه حساب، session او نسخه تاییدوي. کوډ، password او audit په transaction کې
مصرفېږي؛ OTP collection بیک‌اپ ته نه ځي. د بل حساب admin reset او د هېر شوي
پاسورډ ایمیل لینک موجودې لارې پاتې دي. حقیقي ایمیل لا د خدمت تنظیم ته منتظر دی.

د ۲۰۲۶-۱۲-۲۶ د پاسورډ recovery: عام recovery-status، forgot-password او
reset-password لارې، لنډمهالی hashed token model او درې‌ژبنۍ پاڼې اضافه شوې.
Resend HTTPS API ته چمتو دی؛ کاروونکی د ایمیل خدمت حساب نه لري، نو حقیقي
لېږل تر کیلي/تایید شوي لېږونکي پورې غیر فعال دي. پاسورډ، د لینک مصرف او audit
په یوه transaction کې خوندي کېږي؛ authVersion زاړه sessions باطلوي. Recovery
tokens په بیک‌اپ کې نه شاملېږي. تنظیم او محدودیتونه په
[PASSWORD_RECOVERY_PS.md](PASSWORD_RECOVERY_PS.md) کې دي.

د ۲۰۲۶-۱۲-۲۶ بیک‌اپ: په موجود Settings کې admin-only GET/POST `/api/settings/backups`
او د اوسني پاسورډ له تایید وروسته د جلا پاسورډ په وسیله ساتل شوی فایل اضافه شو.
د کوچني DB ریکارډونه له یوه snapshot څخه اخلي؛ تر لېږلو مخکې audit ثبتوي.
د سرور `.env` او پخوانۍ ناستې نه نقلېږي. د backend په root کې `scripts/restoreBackup.js`
فایل offline ارزوي یا یوازې نوي جلا DB ته یې راګرځوي، محتوا او indexes ساتي؛
روان DB نه پاکوي او آنلاین URI نه بدلوي. دا لاسي بیک‌اپ دی، اتومات مهالویش او
د لوی DB/native cloud recovery بدیل نه دی. ګامونه او حدود په
[BACKUP_RECOVERY_PS.md](BACKUP_RECOVERY_PS.md) کې دي.

د ۲۰۲۶-۱۲-۲۴ نوی چټ خدمت: کاروونکي د بل AI API غوښتنه وکړه. موجود Groq
ملاتړ د `GROQ_MODEL=openai/gpt-oss-120b` لپاره کاروو؛ د غوښتنلیک بیا لیکلو
ته اړتیا نشته. د موجود controller دوه حقیقي پښتو/دري غوښتنو HTTP 200 او
completed ځوابونه ورکړل. د ځواب د ورځې ۱۰۰ غوښتنو او د دقیقې ۸۰۰۰ tokens
حدونه د Free Plan له رسمي جدول سره برابر دي. کیلي په ignored محلي فایل
او د Render environment کې ساتل کېږي؛ اصلي ارزښت نه commit کېږي. د نورو
حسابونو، DB او پخوانیو کیلیو بدلون نشته. فعال انتخاب Groq دی؛ لاندې
OpenRouter یادښتونه پخوانی حالت ښيي. محدودې ازموینې د ټولو پوښتنو کیفیت
او تلپاتې شته‌والی نه تضمینوي. جزییات په CHATBOT_SETUP.md کې دي.

د ۲۰۲۶-۱۲-۲۴ د وړیا چټ بوختیا: د حقیقي OpenRouter خطا سرچینه د Particle AI
`upstream_provider_shared_pool` وه؛ د حساب کریډیټ نه و تایید شوی علت.
بیکینډ اوس دا حالت له نورو limits جلا `provider_busy` ښيي، د Retry-After
مطابق لږ تر لږه ۱۵ ثانیې د همدې ماډل لپاره په بهیر کې ګډه وقفه ساتي.
Frontend درې‌ژبنی سم پیغام او countdown لري؛ تکراري AI هڅه بندېږي، محلي
مرسته فعاله وي. دا بدلون د بهرني وړیا ظرفیت زیاتوالی یا حتمي رغېدل نه دي.
۱۲ Backend او درې اړوند browser tests او frontend build بریالي شول.

د ۲۰۲۶-۱۲-۲۴ وروستی وړیا چټ‌بوټ: کاروونکي OpenRouter کیلي په ignored
محلي فایل کې کېښوده او Render ته په خوندي ډول انتقال شوه. فعال خدمت
`openrouter` او ثابت وړیا ماډل `particle-ai/particle-1:free` دی؛ همدا د
بیکینډ نوی default دی. د عادي چټ لپاره reasoning بند دی، ځکه د تصادفي
ماډل په ازموینه کې ټول output budget پرې مصرفېده او ښکاره ځواب نه و.
د موجود controller دوه حقیقي پښتو/دري ځوابونه completed او cost 0 وو.
لس focused Backend tests بریالي دي. د وړیا خدمت حدونه او شته‌والی لا پلي دي؛
دا د ټولو پوښتنو د کیفیت ضمانت نه دی. جزییات په CHATBOT_SETUP.md کې دي.

د ۲۰۲۶-۱۲-۲۴ پخوانی چټ‌بوټ تنظیم: کاروونکي وروسته OpenAI وټاکه او نوې
کیلي یې په ignored محلي `.env` کې کېښوده. د هغه په اجازه کیلي Render ته
انتقال او `openai` / `gpt-5.4-mini` په دواړو ځایونو کې وټاکل شول. د حقیقي
controller غوښتنې پایله 429 `credit_balance_exhausted` / `insufficient_quota`
وه؛ نو حقیقي ځواب د حساب کریډیټ ته منتظر دی. د خدمت ملاتړ بشپړ چمتو دی،
خو تولید شوي ځوابونه بریالي مه ګڼئ. د غوښتنلیک کوډ نه دی بدل شوی؛ د
تنظیم او حساب د ستونزې معلومات په CHATBOT_SETUP.md کې دي.

د ۲۰۲۶-۱۲-۲۴ چټ‌بوټ: د کاروونکي د محدود وړیا استعمال انتخاب لپاره
OpenRouter Responses API ورزیات شو. `OPENROUTER_API_KEY` او اختیاري
`OPENROUTER_MODEL` کاروي؛ لومړنی ماډل `openrouter/free` دی. Backend یوازې
د ټاکل شوي خدمت کیلي خپل رسمي ادرس ته لېږي. Frontend د خدمت د کیلي لینک
او د OpenRouter له لارې وروستي چمتو کوونکي ته د لېږلو درې‌ژبنی خبر ورکوي.
په آنلاین کتنه کې هېڅ AI کیلي نه وه؛ فعال حقیقي ځواب او د ژبو کیفیت د نوې
شخصي کیلي له تنظیم وروسته جلا ازموینه غواړي. لس Backend او لس browser focused
ازموینې او frontend build بریالي دي؛ حقیقي خدمت نه دی ازمویل شوی. لارښود په CHATBOT_SETUP.md کې دی.

د ۲۰۲۶-۱۲-۲۳ وړیا ازمایښتي deployment لپاره root `render.yaml` چمتو دی.
Production کې Express د React build او API ګډ ادرس، SPA fallback، د DB
چمتووالي `/healthz` او محدود Login هڅې لري. اختیاري startup bootstrap یوازې
تش users لېست ته لومړی اډمین جوړوي؛ موجود حساب نه بدلوي او عامه Signup نشته.
ازمایښتي cloud خدمت اوس په https://bost-lt3e.onrender.com کې د `bost` په نوم Live دی.
Render لینک ته `lt3e` ورزیات کړی. پخوانی خدمت هم فعال دی؛ دواړه هماغه آنلاین
DB کاروي. د نوم د بدلون لپاره معلومات بیا نه دي کاپي شوي.
د کاروونکي په غوښتنه ۲۴ collections او ۲۹ محلي ازمایښتي ریکارډونه Atlas ته
کاپي او محتوا یې پرتله شوه. د اصلي signing key او د حسابونو password hashes
ساتل شوي. اته آنلاین HTTP/API checks بریالي شول؛ د ټولو کاري جریانونو بشپړه
آنلاین ارزونه جلا ده. محلي او آنلاین DB جلا دي او اتومات sync نه لري. ګامونه په
[FREE_DEPLOYMENT_PS.md](FREE_DEPLOYMENT_PS.md) کې دي.

د ۲۰۲۶-۱۲-۲۳ اصلي Settings: admin-only کم سټاک او د ختمېدو مخکیني حدونه
د version/history سره خوندي کېږي. Inventory د سرور له مخې د هرې مجازې جوپې
نښې او کارېدلي حدونه ورکوي. Frontend د روغتون تنظیمات، شخصي رنګ/ژبه او امنیتي
لینکونه ښيي. شخصي بڼه د براوزر لپاره ده؛ عمومي حدونه په DB کې دي.

د ۲۰۲۶-۱۲-۲۳ وروستی سمون: د فورمو لنډ input/select فیلډونه مناسب اعظمي
عرض لري؛ پراخې فورمې د خپل عرض له مخې په دوو یا دریو کالمونو تنظیمېږي.
اوږده تشریحات جلا پراخ ځای لري. دا د frontend بڼه ده؛ API نه دی بدل شوی.

د ۲۰۲۶-۱۲-۲۳ وروستۍ د بڼې غوښتنه: د frontend فورمې اوس د منځپانګې
ټول موجود عرض کاروي. د پاڼو او ګډ چوکاټ تنګ حدونه د فورمو لپاره لرې شول؛
د معلوماتو کالمونه د فورمې له حقیقي عرض سره برابرېږي. API نه دی بدل شوی.

د ۲۰۲۶-۱۲-۲۳ د فورمو بڼه: د ثبت، سمون او اړوندو عملیاتي فورمو ګډ
frontend سټایل، د برخو نښې، روښانه فیلډونه او منظمې تڼۍ اضافه شوې.
پښتو/دري/انګلیسي، Light/Dark او LTR ترتیب ساتل شوي. د backend API،
validation، اجازو او ثبت د تایید په جریان کې بدلون نه شته.

د ۲۰۲۶-۱۲-۲۳ د ثبت اسانتیا: د ناروغ په څېر نور عمومي ثبتونه هم له بریا وروسته
تازه لېست، د ریکارډ مستقیم لینک او د روانې پاڼې د قطار رنګ لري. «خوندي کړه او
بل ثبت کړه» یوازې له تایید شوي ثبت وروسته تشه فورمه پرانیزي؛ ناکامۍ معلومات
ساتي. د طبي یادښت او نسخې د بلې مسودې لپاره لومړی راتلونکی مناسب ملاقات
ټاکل کېږي. د سټاک نامعلومه معامله هماغه requestId سره بیا هڅه کېږي؛ نوی
batch نوی پېژند اخلي. دا frontend اسانتیا ده؛ API، اجازې او د لاسلیک، سټاک
یا سپارلو قواعد نه دي بدل شوي. جزییات د frontend په README کې دي.

د ۲۰۲۶-۱۲-۲۲ د متن بڼه: پښتو او دري یو ګډ محلي Bahij Zar فونټ کاروي.
انګلیسي، پښتو او دري یو ډول CSS font-size/line-height scale لري. د Bahij
دواړو وزنونو ته ګډ size-adjust لوستل اسانه کوي؛ د ژبې له مخې root اندازه،
zoom یا ترتیب نه بدلېږي. دا یوازې frontend بڼه ده؛ API نه دی بدل شوی.

د ۲۰۲۶-۱۲-۲۲ وروستۍ پرېکړه: عامه Signup له کوډ او UI څخه لرې شو.
SignupPage، route، لینکونه او ځانګړې ژباړې نه شته؛ پخوانی عام POST 404 دی.
د حساب جوړول یوازې د اډمین POST /api/auth/users او Users/Doctor account
فورمونو له لارې دي. createUser د هماغې خوندي لارې controller دی. موجود
حسابونه او patient registration نه دي حذف شوي. دا پرېکړه لاندې پخواني
Signup یادښتونه بدلوي؛ د نوي DB لومړی اډمین باوري لومړنۍ تنظیمونه غواړي.

د Login د وروستۍ بڼې غوښتنه: یوازې منځ ته برابر لوګو او د ننوتلو لارښوونه
ښکاري؛ د روغتون نوم، فرعي نوم او Welcome back لرې شول. د سکرین لوستونکي
لپاره پټ Sign in سرلیک ساتل شوی. Navbar بشپړ نوم/لوګو لري.

د ۲۰۲۶-۱۲-۲۲ د روغتون پېژندنه: موجود HospitalSettings ته اختیاري `logo`
ورزیات شو. یوازې اډمین نوم/لوګو د version او دلیل په ورکولو سموي؛ د نورو
رولونو PATCH په سرور کې بند دی. نوی عام GET /api/settings/branding یوازې
نوم او لوګو ورکوي، څو Login هم هماغه DB معلومات وښيي. ګډ React Brand یې
په Login او Navbar کې ښيي؛ ټاکل مخکتنه او Save خپرول دي. د لوګو
بدلون د هماغه atomic settings/history برخه دی؛ audit یوازې د انځور نښه ساتي.
نوی فولډر او dependency نه دي زیات شوي. قرارداد په ADMIN_SETTINGS_API.md کې دی.

د ۲۰۲۶-۱۲-۲۲ وروستۍ غوښتنه: چټ‌بوټ اوس یو ګډ مرستندوی دی. د AI او
System guide جلا حالتونه او تڼۍ لرې شول. د فعال خدمت په موجودیت کې لیکلې
عمومي او د پروژې پوښتنې AI ته ځي؛ د خدمت په خطا کې اړونده محلي مرسته
په خپله هماغه خبرو کې ښکاري. راتلونکې پوښتنه بیا AI هڅه کوي. د پاڼې
چمتو ګامونه محلي پاتې دي. د حقیقي عمومي ځوابونو لپاره فعال خدمت اړین دی؛
د ماډل، خدمت، کیلي او API قرارداد نه دي بدل شوي.

د ۲۰۲۶-۱۲-۲۲ د Messages بدلون: د هر کس جلا خبرې، cursor لرونکې مخینه،
مستقیم ځواب، د خپل ترلاسه شوي پیغام تر حد پورې read، د پروفایل خوندي عکس/نوم/رول
او هر پنځه ثانیې اتومات polling اضافه شول. خبرتیا لس ثانیې ښکاري؛ زاړه
پیغامونه په مخینه کې پاتې دي. قرارداد په [MESSAGES_API.md](MESSAGES_API.md) کې دی.
په همدې برخه کې People directory له مجاز avatar، نوم/تخلص لټون، role چاڼ او
pagination سره اضافه شو؛ د نالوستل شوو خبرو server filter، په یوه کلیک چټ،
د پاڼې په حافظه کې draft، د keyboard لېږل او د کابل ورځې بېلوونکي هم شته.
د وروستۍ غوښتنې له مخې toast یوازې ترلاسه کوونکی ویني. د بیا ننوتلو پر مهال
د پاتې نالوستل شوو شمېر او وروستی پیغام خبرتیا جوړوي؛ لېږونکی د بریا toast نه ویني.
خبرتیا کوچنۍ، د سکرین د پاس په منځ کې او د WhatsApp په څېر شنه نښه لري.
د وروستۍ غوښتنې له مخې غږ او mute لرې شول؛ backend API نه دی بدل شوی.

د ۲۰۲۶-۱۲-۲۲ غوښتنه: ناسته د ۳۰ دقیقو بې‌فعالیتۍ له مخې ختمېږي. نوی
`POST /api/auth/activity` فعاله ناسته او JWT تازه کوي؛ عادي API لوستل او polling
وخت نه اوږدوي. Frontend خبرداری، د ټبونو همغږي او د Refresh پر مهال پاتې وخت
ساتي. قرارداد او محدودیتونه په [AUTH_API.md](AUTH_API.md) کې دي.

د ۲۰۲۶-۱۲-۲۱ د ډاکټرانو تازه کول: اختیاري مسلکي `Doctor.photo` د پروفایل
له جوړولو/سمون سره ثبتېږي او په مجاز لېست/تفصیلاتو کې ښکاري. اډمین او خپل
ډاکټر یې بدلولای شي؛ PNG/JPEG ته محدود دی. قرارداد په [DOCTOR_API.md](DOCTOR_API.md) کې دی.

د ۲۰۲۶-۱۲-۲۱ غوښتنه: د یوه خپلوان نوم، د خپلولۍ ډول، شمېره، پته او
اضافي معلومات د Patient په جلا اختیاري فیلډونو کې ثبت او سمېږي.
د پخواني `relatives` متن او موجودو اجازو ملاتړ ساتل شوی دی؛ جزییات په
[PATIENT_API.md](PATIENT_API.md) کې دي.

د ۲۰۲۶-۱۲-۲۰ غوښتنه: د Patient اختیاري `relatives` متن (تر ۳۰۰ تورو)
ثبت، کتنه او سمون لري؛ د ناروغ موجودې role/relationship اجازې پرې پلي کېږي.
په frontend کې د ثبت/سمون فورم او تفصیلاتو ته هم اضافه شو.

د ۲۰۲۶-۱۲-۱۹ غوښتنه: خپل profile/password، د اډمین profile edit/password reset
او traceable soft deletion اضافه شول. موجود User ته lastName/phone/address،
محدود پټ avatar، profileVersion او deletedAt fields ورزیات شول؛ پخوانی role
قرارداد نه دی بدل شوی. بشپړ API او محدودیتونه په [USER_PROFILE_API.md](USER_PROFILE_API.md) کې دي.

د ۲۰۲۶-۱۲-۱۸ نوې غوښتنه: جلا داخلي staff Messages API او frontend جوړ شول.
د sender/recipient محرمیت، inbox/sent، recipient directory، literal search،
pagination، idempotent send او recipient-only read لري. قرارداد او محدودیتونه
په [MESSAGES_API.md](MESSAGES_API.md) کې دي. دا د Notifications بدیل نه دی.

| برخه | موجود | پاتې کار |
| --- | --- | --- |
| Authentication | Signin، bcrypt، JWT/session، logout، own session list/revoke، active User او authVersion invalidation | Refresh token او عمومي login/failure audit |
| Users | یوازې admin account creation/list، version-safe active status له password تایید او atomic audit سره؛ pharmacy membership | د لومړي اډمین کنټرول شوې تنظیمونه او عمومي password-recovery workflow |
| Patients | ثبت، لېست، لټون، کتنه، PATCH او admin-verified patient login link/revoke | CareAssignment لا د کاروونکي په غوښتنه ځنډېدلی دی |
| Prescriptions | legacy، catalog Draft/PATCH، ثابت simulated SafetyCheck، academic sign/verify، transmission، pre-dispense cancellation او linked correction drafts له audit سره | معتبر clinical provider/signing او له dispensing وروسته clinical returns/correction لا نه شته |
| Doctor Management | linked profile، لېست/search/pagination، partial update، weekly availability، فعال حالت او appointment slots | د User حساب عمومي امنیت او audit لا جلا پاتې کار دی |
| Appointments | د ۳۰ دقیقو slots، staff booking، scoped لېست، check-in، doctor start/complete، cancellation/no-show او reschedule history | CareAssignment، patient self-booking، عمومي audit او notifications |
| Medical Records | د خپل ملاقات draft، scoped لېست، سمون، finalize او linked correction history | د نورو clinicians مجاز history، verified patient link او admin clinical audit |
| Patient Allergies | د خپل روان ملاقات له لارې ثبت، کتنه، review، manual Ingredient mapping، سمون او embedded history | معتبر clinical allergy checking/mapping/source، portal او عمومي audit |
| Allergy Checking | د روان ملاقات لپاره simulated exact ingredient ID preview، warning/unknown/محدود clear، versions او coverage | معتبر clinical knowledge، cross-reaction، معتبر clinical prescription check او عمومي audit |
| Drug Interaction Checking | ثابت simulated ingredient-pair قواعد، مجاز ثبت/کتنه او د روان ملاقات read-only preview | معتبر provider، clinical evidence، rule correction/version management، معتبر clinical prescription check او audit |
| Medicine Catalog | simulated Ingredient او Medicine، ثبت/کتنه، search/filter/pagination، فعال حالت، allergy ته اختیاري reference او version لرونکی سمون | معتبر knowledge provider، Rx mapping، له نسخې سره ثابت safety check او عمومي audit |
| Hospital Dashboard | د role له مخې summary، د کابل ورځې appointment counters او خپل unread notifications | patient/pharmacy relationship dashboards، charts او trends لا پاتې دي |
| Notifications | د admin اداري announcement، recipient-only inbox/detail، pagination/read filter، atomic mark-read او send retry protection | د ملاقات/نسخې اتومات events، clinical references، email/SMS/push پاتې دي |
| Reports and Analytics | د ملاقاتونو، نسخو او historical simulated checks bounded JSON/CSV، ورځ/حالت او report access audit | pharmacy/inventory metrics، patient reports او نور پرمختللي تحلیلونه پاتې دي |
| Audit Logs and Settings | public contacts، version-safe PATCH/history او د report/settings/academic-signature/pharmacy ګډ admin audit list | د ټولو پخوانیو modules عمومي/security audit، settings policies او archival پاتې دي |
| Pharmacy registry / transmission / processing | registry، memberships، signed quantity plan، send/receipt/accept/reject، traceable cancellation او transaction-safe partial/full dispensing | transfer، returns او له dispensing وروسته clinical correction جلا پاتې کار دی |
| Medicine Inventory | د خپلو pharmacy batches، expiry، bounded balances، receipt/adjustment، immutable movements او scoped summary | procurement، package conversion او پرمختللي stock alerts نه دي په دې پړاو کې |
| Patient Portal | verified link، خپل contacts/appointments/finalized history/signed prescriptions/dispenses/allergies او unconfirmed self-report | self-booking او نور اختیاري portal workflows لا نشته |

فرض: لومړۍ نسخه د یوه روغتون ده او څو داخلي/تایید شوي بهرني درملتونونه
لري. بشپړ multi-hospital tenancy اوس په ساحه کې نشته. Timestamps په UTC
ساتو؛ د روغتون د ښودلو وخت `Asia/Kabul` دی. د ډیمو معلومات خیالي دي.

د وروستۍ غوښتنې له مخې عامه ثبت بند دی. موجود اډمین د شپږو رولونو
حسابونه د خوندي Users لارې جوړوي. د Login رول انتخاب صلاحیت نه زیاتوي.

د ۲۰۲۶-۱۱-۰۵ د کاروونکي د پرېکړې له مخې CareAssignment فعلاً ځنډېدلی دی.
Medical Records یوازې د هماغه ډاکټر له پیل شوي یا بشپړ ملاقات سره نښلي؛
ډاکټر خپل یادښتونه ګوري او بدلوي. د بل clinician ګډ history او د اډمین
clinical کتنه تر خپلو relationship/audit قواعدو پورې لا پلان دي.

د ۲۰۲۶-۱۱-۲۲ allergy برخه د فعال doctor له خپل `in_progress` ملاقات څخه
اجازه اخلي؛ startAt باید رسېدلی وي. دا doctor د ناروغ پخواني allergy راپورونه
هم کتلی او په دلیل سمولای شي. Completed ملاقات دا اجازه نه ورکوي. دا ځانګړې
قاعده اوس د interaction preview لپاره هم بیا کارول کېږي؛ Medical Records ته ګډ لاسرسی نه زیاتوي.

## ۲. معماري او موجود فولډرونه

```mermaid
flowchart LR
    Client[Postman / وروسته React] --> Server[server.js]
    Server --> App[app.js: Express app]
    App --> Routes[routes]
    Routes --> Auth[middleware: authentication او authorization]
    Auth --> Validation[middleware: input validation او د لیکلو اجازه]
    Validation --> Controllers[controller: business rules او نور validation]
    Controllers --> Models[models: Mongoose]
    Models --> DB[(MongoDB)]
    Controllers --> Knowledge[د دواوو ټاکل شوې معلوماتي سرچینه]
```

| موجود ځای | مسؤولیت | د راتلونکو فایلونو بېلګې |
| --- | --- | --- |
| `server.js` | env، Express، MongoDB، middleware او route mounting | همدا فایل غځوو |
| `models/` | schemas، reference او indexونه | `Doctor.js`، `Appointment.js`، `AuditLog.js` |
| `controller/` | `validator`، business rules، integration او HTTP ځوابونه | `doctorController.js`، `appointmentController.js`، `medicationSafety.js` |
| `routes/` | REST لارې او role middleware | `doctorRoutes.js`، `appointmentRoutes.js` |
| `middleware/` | JWT/session، input validation، relationship checks او errors | `authMiddleware.js`، `doctorValidation.js`، `appointmentValidation.js`؛ وروسته `careAccess.js` او `errorHandler.js` |
| `docs/` | غوښتنې، طرحه او module لارښودونه | همدا سند او د راتلونکو برخو اسناد |
| د Backend root | npm تنظیمات، `.env` او موجود عمومي اسناد | `package.json`، `README.md` او موجود API لارښودونه |

نوي `services`، `config`، `validators`، `scripts` او `tests` فولډرونه نه
جوړوو. شریک منطق په موجود `controller` کې د وړو فنکشنونو/فایلونو په بڼه
ساتو. راتلونکي `*.test.js` فایلونه د اړوند کوډ تر څنګ ځای پر ځای کوو.
د Frontend عملي فولډرونه اوس نه جوړوو؛ د Backend له بشپړېدو وروسته یې
جوړښت د کاروونکي د هماغه پړاو له لارښوونې سره ټاکل کېږي.

## ۳. د MongoDB Collections

`User`، `AuthSession`، `Patient`، `Prescription`، `Doctor`، `Appointment`، `MedicalRecord`، `PatientAllergy`، `Ingredient`، `Medicine`، `KnowledgeRule`، `SafetyCheck`، `Notification`، `AuditLog`، `HospitalSettings` او `Pharmacy` اوس موجود models دي. د هغوی
لاندې نوي fields او نور models لا پلان دي.

| Model / Collection | مهم fields او اړیکې | قاعده |
| --- | --- | --- |
| `User` / users | name، email، password hash، role، isActive، authVersion او embedded history | unique email؛ atomic status/audit؛ پخواني sessions د version له مخې باطلېږي |
| `AuthSession` / authsessions | user، authVersion، expiresAt، revokedAt او timestamps | expiry/revoke/version په هر protected request کې چک کېږي؛ خام token نه ساتي |
| `Doctor` / doctors | user، specialization، department، registrationNumber، availability، isActive | له doctor `User` سره یو-پر-یو اړیکه |
| `Patient` / patients | موجود demographics او createdBy | د حساب اړیکه په جلا PatientAccountLink کې ده |
| `PatientAccountLink` / patientaccountlinks | patient/user، active، linkedBy/At، revokedBy/At، version | admin verification، هر patient یو record او هر user یو فعال patient؛ atomic audit |
| `CareAssignment` / careassignments | patient، doctor، grantedBy، startsAt، expiresAt، revokedAt، reason | د درملنې فعال او وخت‌محدود صلاحیت |
| `Appointment` / appointments | patient، doctor، startAt، endAt، status، createdBy، isBooked، history | د حالت/وخت/actor تاریخ؛ reschedule په هماغه سند کې atomic save |
| `MedicalRecord` / medicalrecords | patient، doctor، appointment، symptoms، diagnosis، observations، vitals، status، finalizedAt/By، correctionOf/Reason | خپل draft سمېږي؛ finalized د linked نوې draft او جلا تایید له لارې اصلاح کېږي |
| `PatientAllergy` / patientallergies | موجود patient، substance، اختیاري ingredient/ingredientSnapshot، kind، reaction، source، verificationStatus، recordedBy/updatedBy، reviewedAt/By، version او history | نوی راپور unconfirmed؛ manual mapping/review/سمون reason او version غواړي؛ snapshot/actor/visit خوندي دي |
| `Ingredient` / ingredients | موجود ثابت code/name، mode، source، sourceVersion، notice او createdBy | uppercase code unique؛ یوازې simulated ثبت/کتنه، PATCH/DELETE نه لري |
| `Medicine` / medicines | موجود code، name، strength، form، ingredients، notes، isActive، mode، source، sourceVersion، notice، createdBy/updatedBy او version | ثابت unique code؛ optimistic concurrency؛ prescription snapshots او inventory reference یې کاروي |
| `KnowledgeRule` / knowledgerules | موجود ثابت kind، دوه ingredient IDs، unique pairKey، outcome، mode/source/sourceVersion/notice او createdBy؛ وروسته providerRuleId، severity او evidence | اوس یوازې simulated warning/no_demo_interaction؛ PATCH/DELETE نه لري؛ معتبر provider او rule correction لا پلان دي |
| `SafetyCheck` / safetychecks | prescription، revision، contentHash، inputHash، inputSnapshot، algorithmVersion، findings، coverage، mode؛ simulated برخه موجوده ده | د یوې مشخصې محتوا check؛ بدلون یې زړوي |
| `Prescription` / prescriptions | patient/doctor، diagnosis/medicines، catalog_v1، draft/signed، appointment، revision، snapshots او academic signature/dispensePlan/HMAC/audit | PATCH یوازې draft؛ cancellation/correction جلا recordونه دي، signed محتوا نه بدلېږي |
| `PrescriptionCancellation` / prescriptioncancellations | prescription unique، cancelledBy، reason، requestId، createdAt | مخکې له dispensing لغوه کول؛ اصلي signed ریکارډ ساتي |
| `PrescriptionCorrection` / prescriptioncorrections | original/replacement unique، doctor، appointment، reason، requestId، createdAt | linked replacement draft، نوی safety/sign؛ هر original یوه مستقیمه اصلاح |
| `Pharmacy` / pharmacies | code/type، contacts، approvalStatus/isActive، version، simulated mode/notice، actor، embedded memberships او history | admin save atomic؛ workflow __v lock له concurrent revoke/suspend سره serialize کېږي |
| `Pharmacy.memberships` / embedded | موجود user/role، isActive، grantedBy/At، revokedBy/At؛ تر ۵۰ distinct حسابونو | د جلا membership collection پر ځای په pharmacy کې دي؛ admin grant/revoke؛ د API له لارې یو user/pharmacy یو record، regrant هماغه ID ساتي |
| `PrescriptionTransmission` / prescriptiontransmissions | prescription unique، pharmacy، doctor، patient، requestId، status، lines.quantity/dispensed، version | یوه نسخه یو recipient؛ signed plan او bounded partial/full dispense؛ retry خوندي |
| `DispenseRecord` / dispenserecords | transmission، pharmacist، pharmacy، batch lines، quantities، reason | append-only ثبوت؛ partial dispensing هم ساتي |
| `InventoryBatch` / inventorybatches | pharmacy، medicine، batchNumber، expiresAt، quantity، version، receivedBy، mode | بشپړ stock units، balance۰–۱۰۰۰۰۰۰؛ immutable identity/expiry؛ expired dispense بند |
| `InventoryMovement` / inventorymovements | batch، pharmacy/medicine، delta، balance، kind، dispense، actor، requestId/hash، reason | receipt/adjustment/dispense append-only تاریخ؛ stock سره transaction |
| `Notification` / notifications | recipient، createdBy، requestId، announcement/workflow، title/message، createdAt/readAt | recipient-only؛ admin announcements او بې طبی متن prescription events؛ unique sender/requestId |
| `AuditLog` / auditlogs | actor، action، targetType/Id، outcome، at، report metadata او member subjects | نوی workflow audit له mutation سره transaction؛ settings/signature/pharmacy/user history هم ګډ admin list لري؛ عمومي failure audit لا پلان دی |
| `HospitalSettings` / hospitalsettings | موجود singleton hospitalName/address/phone/email، ثابت Asia/Kabul، version، updatedBy او embedded audit history | public-safe GET ټولو loginونو ته؛ admin PATCH؛ version/changes/history یو atomic update؛ clinical/slot policies لا پلان دي |

Dashboard او Reports له مجازو collections څخه aggregation کوي؛ د هر counter
لپاره نوې collection ته اړتیا نشته.

```mermaid
erDiagram
    USER ||--o| DOCTOR : profile
    USER o|--o| PATIENT : verified_account_link
    PATIENT ||--o{ CARE_ASSIGNMENT : has
    USER ||--o{ CARE_ASSIGNMENT : treating_doctor
    PATIENT ||--o{ APPOINTMENT : books
    USER ||--o{ APPOINTMENT : doctor
    APPOINTMENT o|--o{ MEDICAL_RECORD : visit_notes
    APPOINTMENT o|--o{ PRESCRIPTION : catalog_drafts
    PATIENT ||--o{ PATIENT_ALLERGY : documents
    PATIENT ||--o{ PRESCRIPTION : receives
    USER ||--o{ PRESCRIPTION : writes
    PRESCRIPTION ||--o{ SAFETY_CHECK : checks
    MEDICINE }o--o{ INGREDIENT : contains
    INGREDIENT o|--o{ PATIENT_ALLERGY : manual_mapping
    INGREDIENT ||--o{ KNOWLEDGE_RULE : referenced_by
    PRESCRIPTION ||--o{ PRESCRIPTION_TRANSMISSION : sends
    PHARMACY ||--o{ PRESCRIPTION_TRANSMISSION : receives
    USER ||--o{ PHARMACY_MEMBERSHIP : holds
    PHARMACY ||--o{ PHARMACY_MEMBERSHIP : authorizes
    PRESCRIPTION_TRANSMISSION ||--o{ DISPENSE_RECORD : processes
    PHARMACY ||--o{ INVENTORY_BATCH : owns
    MEDICINE ||--o{ INVENTORY_BATCH : stocked_as
    INVENTORY_BATCH ||--o{ INVENTORY_MOVEMENT : records
```

په ER کې `PHARMACY_MEMBERSHIP` د اړیکې منطقي نوم دی؛ اوسنی implementation
یې د `Pharmacy.memberships` embedded array دی، جلا collection نه ده.

د IDs او indexes پرېکړې:

- `patientId` د `Patient._id` معنا لري، نه د login `User._id`.
- `Prescription.doctor` د doctor حساب `User._id` دی؛ دا موجوده اړیکه ساتو.
  `Doctor.user` هماغه حساب ته reference دی. په APIs کې `doctorUserId` همدا معنا لري.
- `Doctor.user` unique؛ د `Patient.user` غیرخالي لینک هم unique وي.
- Membership اوس embedded دی: د pharmacy ګډ optimistic save او د user ID
  موجودیت کتنه duplicate غړی بندوي؛ memberships.user multikey index لري.
  د راتلونکي clinical revision لپاره `(rootPrescription, revision)` unique وي.
- patient/date، doctor/date او pharmacy/date د تاریخ indexونه وي.
- د transmission او dispense idempotency key په خپل operation scope کې unique وي.
- لومړۍ نسخه ثابت ۳۰ دقیقې appointment slots لري؛ شروع یې `:00` یا `:30` ده.
  `(doctor, startAt)` او `(patient, startAt)` د `isBooked: true` لپاره unique
  partial indexes دي. له slot بهر وخت او overlap نه منل کېږي. د اندازې
  settings لا نشته؛ راتلونکی policy بدلون د موجودو bookings ارزونه غواړي.
- Reference یوازې foreign-key تضمین نه دی؛ controller باید د هدف موجودیت،
  role، فعال حالت او اجازه هم چک کړي.

## ۴. Role او relationship permissions

د حساس request ترتیب: JWT/session، فعال حساب، role، patient/pharmacy اړیکه،
validation، عملیات او audit. Role د ټولو ریکارډونو عمومي اجازه نه ده.

| Role | مجاز کارونه | حدود |
| --- | --- | --- |
| `hospital_admin` | users، doctor profiles، pharmacy approval، settings، reports او audit | د خپل روغتون اداري scope؛ clinical read د ثبت شوي audit مقصد له مخې؛ نسخه نه لیکي |
| `receptionist` | demographics، ملاقاتونه او patient موندل | اداري معلومات؛ clinical notes، signing او safety override نه کوي |
| `doctor` | خپل profile، ملاقاتونه، medical records، allergy review او prescriptions | خپل medical/prescription ریکارډونه؛ ګډ allergies یوازې د خپل روان ملاقات پر مهال؛ نور ګډ history د راتلونکي CareAssignment له مخې |
| `hospital_pharmacist` | دریافت شوې نسخې، inventory او dispensing | یوازې د خپل approved pharmacy membership scope |
| `external_pharmacist` | د تایید شوي بهرني pharmacy نسخې او dispensing | یوازې هماغه recipient pharmacy؛ د روغتون عمومي patient لېست نه ویني |
| `patient` | خپل portal، ملاقاتونه، signed نسخې او self-reports پلان دي؛ خپل account announcements اوس لولي | clinical معلومات verified `Patient.user` لینک غواړي؛ عمومي notifications د User recipient له مخې دي |

اوس doctor په prescription GET کې یوازې خپل لیکلي ریکارډونه ویني. د بل
doctor تاریخ ته د درملنې پر بنسټ لاسرسی راتلونکی کار دی. Patient portal
هم لا نشته، ځکه د login او Patient تایید شوی لینک نه دی جوړ شوی.

CareAssignment admin/receptionist د تایید شوي booking یا درملنې لپاره
ورکوي؛ doctor خپل ځان هر ناروغ ته نه شي assign کولای. شروع، پای او revoke
چک کېږي. د pharmacy approval/membership لغوه کېدل په راتلونکي request کې
اغېز لري، حتی که پخوانی JWT معتبر وي.

موجود allergy module کې active profile او خپل رسېدلی `in_progress` ملاقات
په هر request کې بیا چک کېږي. د بل doctor پخوانی allergy ریکارډ د همدې
روانې درملنې په اړیکه کې کتل/سمېدلای شي. Client patient/actor/history نه ټاکي.

موجود Medicine Catalog د patient معلومات نه لري. hospital_admin او
hospital_pharmacist یې اداره کوي؛ doctor اجزا او یوازې فعالې دواوې لولي.
receptionist، patient او external_pharmacist منع دي. دا رول اجازه د pharmacy
نسخو، stock یا patient ریکارډونو ته لاسرسی نه ورکوي.

## ۵. مهم business workflows

### Sessions او ملاقاتونه

موجود Bearer JWT اوس د `sid` په وسیله له AuthSession سره نښلي. هر signin
جلا session لري؛ `protect` signature، expiry، د session مالکیت او revokedAt
چک کوي. Logout یوازې اوسنی session بندوي، نور loginونه فعال پاتې کېږي.
پخواني بې-session tokenونه تازه signin غواړي؛ موجود DB ریکارډونه نه ړنګېږي.
دا لومړۍ برخه په `AUTH_API.md` کې مستنده ده.

Refresh token hash/rotation، د sessions لېست، د بل خپل session revoke او
د User عمومي فعال حالت لا پلان دي. د راتلونکي browser لپاره
HttpOnly/Secure/SameSite refresh cookie د CSRF او CORS له واضح تګلارې سره
ډیزاین کېږي. د User غیرفعال حالت عمومي تطبیق لا نه دی جوړ شوی.

Appointment: `scheduled → checked_in → in_progress → completed`.
`cancelled` او `no_show` پای حالتونه دي؛ actor/reason ثبتېږي.
Receptionist check-in کوي؛ doctor visit پیل/ختموي؛ patient یوازې د خپل
مجاز booking بدلون غواړي. په اوسنۍ staff نسخه کې reschedule هماغه سند
بدلوي او هر پخوانی وخت په history کې ساتي. نوی سند نه جوړېږي؛ وخت او
تاریخچه په یوه atomic save کې دي. Patient booking او CareAssignment لا پاتې دي.

### Prescription lifecycle

د ۲۰۲۶-۱۱-۲۶ catalog Draft بنسټ اوس موجود دی. فعال doctor خپل رسېدلی
in_progress ملاقات ټاکي؛ سرور patient/doctor/appointment اخلي او د فعالو
simulated دواوو/اجزاوو snapshots ساتي. `POST /prescriptions/drafts` جوړول
او `PATCH /prescriptions/{id}` د خپل Draft سمون دی؛ پخوانی free-text POST
هم پاتې دی. نوې نسخې format: catalog_v1، status: draft او revision: 1 لري.
GET د موجود doctor/admin scope له مخې دواړه بڼې ښيي. پخواني records په خپله
Draft/signed نه ګرځي او د نوي PATCH اجازه نه لري.

PATCH تازه numeric revision او هماغه روان ملاقات غواړي. د متن جزوي سمون
نور fields ساتي؛ د medicines لېست لېږل ټول لېست او snapshots له current
catalog څخه تازه کوي. notes-only سمون پخوانی medicine snapshot ساتي، حتی
که catalog بدل/غیرفعال شي؛ دا د safety freshness تایید نه دی. بریالی save
revision زیاتوي، optimisticConcurrency د هممهاله edits conflict بندوي.
د Draft revision د سمون شمېر دی، د هر پخواني متن جلا کاپي نه ساتي. Academic
signing ثابت snapshot او embedded audit لري؛ عمومي clinical audit او بشپړ
signed lifecycle پاتې دي. ContentHash او simulated SafetyCheck اوس شته. د API قرارداد
او ۲۹ دایمي tests تشریح په `PRESCRIPTION_DRAFT_API.md` کې ده.

لاندې بشپړ clinical lifecycle طرحه ده؛ اوس Draft، simulated SafetyCheck او
جلا academic-only signing شته. د ډیمو sign د clinical signed حالت بدیل نه دی:

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> checked: د همدې revision safety check
    checked --> draft: د محتوا یا allergy بدلون
    checked --> signed: مجاز doctor تایید او signature
    signed --> cancelled: reason او audit
    signed --> superseded: اصلاح شوې نوې signed revision
```

- یوازې مجاز لیکونکی draft بدلوي؛ revision/contentHash او اړوند check تازه کېږي.
- Sign د هماغه contentHash، تازه allergies او ټاکلې source evidence غواړي.
  Client د `safe`، `signed`، signer او approval حالت نه ټاکي.
- Signed snapshot د patient، doctor، medicine/ingredient، diagnosis، instructions،
  safety evidence او وخت معلومات ساتي؛ د catalog وروسته بدلون یې نه بدلوي.
- Canonical content د تنظیم شوي signing mechanism له لارې verify کېږي.
  الگوریتم، keys او re-authentication به په signing پړاو کې مشخص/وازمویل شي؛
  عادي login د حقوقي تصدیق ادعا نه ده.
- Signed clinical fields PATCH نه مني. Correction نوې linked draft/revision
  ده چې جلا check/sign غواړي. Cancellation او superseding دلیل، actor، وخت
  او audit لري؛ محتوا نه حذفوي او recipient pharmacy ته حالت ښکاره کوي.
- پخوانۍ free-text نسخې په پټه signed نه ګڼل کېږي. د migration پر وخت
  legacy unsigned ریکارډونه دي؛ catalog mapping او تازه check غواړي.

### Interaction او allergy checks

د ۲۰۲۶-۱۱-۲۳ Medicine Catalog لومړۍ برخه جوړه ده. Ingredient ثابت هویت
لري او Medicine موجودو، بېلابېلو Ingredient IDs ته reference لري.
دوا د تازه version په وسیله سمېږي او غیرفعاله کېدای شي. دواړه collections
`mode: simulated`، `source: academic_demo_manual`، `sourceVersion: 1` او
د واقعي درملنې لپاره د نه مناسب والي notice ساتي؛ sourceVersion د ازمایښتي
بڼې نسخه ده، clinical provider release نه دی. بریالي ځوابونه، حتی تش لېست،
`catalog` metadata لري. دا د manual academic catalog بنسټ دی؛ strength
ښودنیز متن دی، د dose د محاسبې معلومات نه دي. تفصیل په `MEDICINE_API.md` کې دی.
له پخوانیو نسخو سره mapping، بشپړ catalog audit او clinical knowledge
integration لا پلان دي؛ عمومي AuditLog یې د تکمیل شرط پاتې دی.

د ۲۰۲۶-۱۱-۲۴ allergy manual mapping اوس د موجود POST/PATCH له لارې
اختیاري `ingredientId` مني. `ingredient` د Ingredient ID او
`ingredientSnapshot` د code/name/mode/source/sourceVersion/notice د هماغه
وخت کاپي ساتي؛ history دواړه لري. یوازې موجود academic simulated catalog
جزء منل کېږي. Client metadata نه ټاکي. `null` اړیکه لرې کوي؛ omission یې
ساتي، خو د substance د بدلولو پر مهال omission پخوانی mapping پاکوي.
نوی نوم څرګند انتخاب غواړي. پخواني records په خپله نه map کېږي؛ read یې
په DB کې نه بدلوي. دا د doctor manual انتخاب دی، معتبر اتومات clinical
matching یا safety نتیجه نه ده.

د Allergy Checking لومړۍ simulated preview برخه اوس شته. موجود doctor/visit
اجازه بیا کاروي. `POST /patients/{id}/allergies/check` له ۱ تر ۲۰ distinct
medicine IDs مني؛ server فعاله دوا، اجزا او د URL patient غیر-refuted راپورونه
لولي. Confirmed او unconfirmed دواړه پرتله کېږي. د موجود current demo source
او سالم mapping snapshot exact ID match `warning` ورکوي؛ بې‌mapping، ورک/د
نااشنا سرچینې جزء، د sourceVersion نه برابري یا تش غیر-refuted history `unknown`
دي. Match له نیمګړتیا سره warning او incomplete coverage ساتي. یوازې بشپړه
محدوده simulated پرتله بې match `clear` ده؛ clinical safety نه تاییدوي.
تر ۲۰۰ زیات راپورونه coverage نیمګړی کوي؛ د عادي لېست pagination نه کاروي.
Read-only نتیجه source labels، د دوا/allergy versions، actor/visit/time او
findings لري؛ نوې collection نه جوړوي، نتیجه نه ساتي او prescription نه بدلوي.
دا څو سندونه atomic snapshot یا د signing معتبر SafetyCheck نه دي؛ د ثابتې
prescription revision simulated check اوس شته؛ clinical source او audit لا پلان دي؛ interaction demo لاندې تشریح شوی دی.
د Postman قرارداد په `ALLERGY_CHECK_API.md` کې دی.

د ۲۰۲۶-۱۱-۲۶ Drug Interaction لومړۍ تعلیمي برخه هم جوړه ده. اډمین او
hospital_pharmacist د دوو موجودو current demo Ingredient IDs لپاره ثابت
KnowledgeRule ثبتوي؛ doctor یې لولي. سرچپه ترتیب duplicate دی؛ unique
pairKey هممهاله conflicting ثبت بندوي. Client طبي severity/evidence یا source
نه ټاکي. د rule correction، import/source version مدیریت او audit لا نه شته.
د `POST /patients/{id}/interactions/check` د allergy موجوده doctor/visit
اجازه بیا کاروي؛ ۱–۲۰ فعالې دواوې، تر ۴۰ distinct اجزاوو او تر ۷۸۰ جوړو
پورې read-only کتنه کوي. د مرکبې دوا داخلي جوړې هم پکې شاملې دي.
هره جوړه سالمه څرګنده قاعده غواړي؛ missing/stale/unsupported rule یا جزء
unknown ورکوي. warning له نیمګړي coverage سره هم ښکاري. یوازې د ټولو جوړو
no_demo_interaction څرګندې خیالي قواعد او بشپړ معلومات محدود clear ورکوي.
د یوې distinct جزء غوښتنه unknown ده؛ د نوم، dose یا تکراري دوا check نشته.
نتیجه knowledge metadata، actor/visit/time، medicine versions، rulesUsed او
coverage لري؛ نه ساتل کېږي او د نسخې signing ته اجازه نه ورکوي. څو reads
atomic snapshot نه دي. معتبر provider لا پاتې دی؛ revision-bound simulated SafetyCheck اوس شته.
قرارداد او Postman مثالونه په `INTERACTION_API.md` کې دي.

د Patient Allergies ثبت/review له پورته preview څخه جلا قرارداد لري.
Create تل unconfirmed دی. PATCH reason او تازه version غواړي، confirmed یا
refuted ارزونه له reviewer/time سره ساتي. د clinical محتوا یا ingredient بدلون پخوانۍ
ارزونه unconfirmed کوي، مګر که doctor په څرګنده نوې ارزونه هم ولېږي.
هر snapshot، actor او appointment په هماغه سند کې پاتې کېږي. Refuted ریکارډ
نه حذفېږي او په default لېست کې ښکاري. تفصیل په `PATIENT_ALLERGY_API.md` کې دی.

Knowledge provider لا نه دی ټاکل شوی. د implementation پر وخت یې رسمي
اسناد، د استعمال حق، ingredient coverage، update version او clinical
validation څېړو. د API موجودیت په یوازې ځان clinical اعتبار نه ثابتوي.

Matching د ingredient IDs پر بنسټ کېږي؛ free-text نوم د معتبر mapping
بدیل نه دی. Unmapped medicine، نامکمل allergy mapping، outdated source او
provider failure د `unknown` یا `not_checked` پایله ورکوي، نه د «خطر نشته».
د راتلونکي معتبر SafetyCheck پلان کې پایلې `clear`، `warning`، `blocked`،
`unknown` یا `not_checked` دي؛ severity، source/version، coverage او evidence
ورسره ساتل کېږي. اوسني simulated previews طبي severity/evidence نه تولیدوي.

له معتبرې source policy پرته safety override نه تعریفوو. مجاز override
د doctor reason/time/audit غواړي. Stale check سره نسخه نه sign کېږي.
Synthetic fixtures باید په API، DB او راتلونکي UI کې `mode: simulated` او
`unsuitable for actual patient care` وښيي. Simulated نتیجه validated نه ده؛
demo transmission یوازې خیالي pharmacy حسابونو ته دی.

### Transmission، dispensing او inventory

Doctor یوازې signed، نه لغوه شوې revision ټاکلي approved/active pharmacy
ته لېږي. Transmission recipient، signature verification، idempotency او
status history لري. حالتونه: `queued → received → accepted` یا `rejected`؛
بیا `partially_dispensed → dispensed`. یوازې recipient membership دا پروسس کوي.

Dispensing نسخه‌يي مقدار، مخکې ورکړل شوی مقدار، batch expiry او stock چک
کوي. Partial dispensing پاتې مقدار ساتي. د stock کمول، DispenseRecord،
InventoryMovement او audit یو atomic عملیات دي. Retry stock بیا نه کموي.
د څو سندونو transactions پړاوونه د MongoDB replica-set چاپېریال او ازموینه
غواړي؛ د standalone عادي څو لیکنو لپاره د atomic transaction ادعا نه کوو.

## ۶. REST API نقشه

Base: `/api`. لاندې `{id}` د حقیقي ID ځای دی. Role د پورته relationship
قواعدو سره یوځای چک کېږي. د هر جدول «موجود» یا «پلان» نښه یې حالت څرګندوي.

### موجود routes

| Method | Endpoint | اوسنی لاسرسی |
| --- | --- | --- |
| POST | `/auth/signin` | عام |
| POST | `/auth/logout` | هر ننوتلی حساب؛ یوازې د اوسني token session |
| GET | `/auth/me` | ننوتلی حساب |
| GET | `/auth/admin` | hospital_admin permission check |
| POST | `/auth/users` | hospital_admin |
| POST | `/patients` | hospital_admin، receptionist |
| GET | `/patients` | hospital_admin، receptionist، doctor |
| GET | `/patients/{id}` | hospital_admin، receptionist، doctor |
| PATCH | `/patients/{id}` | hospital_admin، receptionist |
| POST | `/prescriptions` | doctor؛ موجود legacy free-text flow |
| POST | `/prescriptions/drafts` | فعال doctor؛ خپل روان ملاقات او فعال simulated catalog |
| PATCH | `/prescriptions/{id}` | فعال لیکونکی؛ catalog_v1 Draft، هماغه روان ملاقات او تازه revision |
| GET | `/prescriptions` | hospital_admin یا doctor؛ doctor خپل ریکارډونه |
| GET | `/prescriptions/{id}` | hospital_admin یا لیکونکی doctor |
| POST | `/doctors` | hospital_admin؛ موجود doctor حساب ته profile |
| GET | `/doctors` | admin ټول؛ receptionist/doctor فعال directory |
| GET | `/doctors/{doctorUserId}` | admin/خپل doctor بشپړ؛ نورو staff ته active directory fields |
| PATCH | `/doctors/{doctorUserId}` | admin؛ doctor خپل specialization/availability |
| PATCH | `/doctors/{doctorUserId}/availability` | admin یا خپل doctor |
| GET | `/doctors/{doctorUserId}/slots` | admin/receptionist/doctor؛ د نېټې تش وختونه |
| POST | `/appointments` | admin/receptionist |
| GET | `/appointments` | admin/receptionist؛ doctor خپل ملاقاتونه |
| GET | `/appointments/{id}` | admin/receptionist یا هماغه doctor |
| PATCH | `/appointments/{id}/status` | staff check-in/cancel/no-show؛ هماغه doctor start/complete |
| POST | `/appointments/{id}/reschedule` | admin/receptionist؛ scheduled ملاقات او تاریخچه |
| POST | `/medical-records` | فعال doctor؛ خپل in_progress/completed ملاقات |
| GET | `/medical-records` | doctor؛ یوازې خپل یادښتونه او filters |
| GET | `/medical-records/{id}` | یوازې لیکونکی doctor |
| PATCH | `/medical-records/{id}` | فعال لیکونکی؛ یوازې draft |
| POST | `/medical-records/{id}/finalize` | فعال لیکونکی؛ وروستی تایید او actor/time |
| POST | `/medical-records/{id}/corrections` | فعال لیکونکی؛ finalized ته نوې linked draft او reason |
| POST | `/patients/{id}/allergies` | فعال doctor؛ خپل in_progress ملاقات، نوی unconfirmed راپور او اختیاري ingredientId |
| GET | `/patients/{id}/allergies` | فعال doctor؛ د خپل روان ملاقات ناروغ، filters/pagination |
| GET | `/patients/{id}/allergies/{allergyId}` | هماغه relationship؛ بشپړ allergy او history |
| PATCH | `/patients/{id}/allergies/{allergyId}` | هماغه relationship؛ manual mapping/clear، review یا سمون، تازه version، reason او trace |
| POST | `/patients/{id}/allergies/check` | هماغه doctor/visit؛ simulated read-only allergy preview، medicineIds، bounded coverage |
| POST | `/patients/{id}/interactions/check` | هماغه doctor/visit؛ simulated ingredient-pair preview، medicineIds او coverage |
| POST | `/interaction-rules` | admin/hospital_pharmacist؛ د دوو اجزاوو ثابت خیالي قاعده |
| GET | `/interaction-rules` | مدیران/doctor؛ pagination او ingredientId filter |
| GET | `/interaction-rules/{id}` | مدیران/doctor؛ د موجود current demo rule کتنه |

موجود لېستونه pagination لري؛ patient لټون `search` او prescription filter
`patientId` دی. د اوسني `/auth/users` قرارداد ساتو؛ نوې `/users` لارې مدیریت دی.

### Users، patient booking او care assignments — پلان

| Method | Endpoint | موخه / لاسرسی |
| --- | --- | --- |
| POST | `/auth/refresh` | معتبرې session ته token rotation |
| GET | `/auth/sessions` | خپل sessions |
| POST | `/auth/sessions/{id}/revoke` | خپل ټاکلی session revoke |
| GET | `/users` | admin staff لېست |
| PATCH | `/users/{id}` | admin مجاز profile fields |
| PATCH | `/users/{id}/status` | admin activate/deactivate؛ reason/audit |
| PATCH | `/users/{id}/role` | admin مجاز role change؛ reason/audit |
| POST | `/appointments` | د موجود staff endpoint غځول: patient خپل verified ریکارډ |
| GET | `/appointments` | د موجود endpoint غځول: patient خپل scope |
| GET | `/appointments/{id}` | د موجود endpoint غځول: اړوند verified patient |
| POST | `/patients/{id}/care-assignments` | admin/receptionist د تایید شوې درملنې لپاره |
| GET | `/patients/{id}/care-assignments` | مجاز staff |
| POST | `/patients/{id}/care-assignments/{assignmentId}/revoke` | مجاز scheduler؛ audit reason |

### Medicine Catalog — موجوده لومړۍ برخه

| Method | Endpoint | موخه / لاسرسی |
| --- | --- | --- |
| POST | `/ingredients` | admin/hospital pharmacist خیالي جزء ثبتوي؛ code/name ثابت دي |
| GET | `/ingredients` | مدیران/doctor؛ search او pagination |
| GET | `/ingredients/{id}` | مدیران/doctor |
| POST | `/medicines` | admin/hospital pharmacist؛ موجود distinct ingredient IDs |
| GET | `/medicines` | مدیران ټول؛ doctor فعال؛ search/form/ingredient/isActive filters |
| GET | `/medicines/{id}` | مدیران ټول؛ doctor فعاله دوا |
| PATCH | `/medicines/{id}` | مدیران؛ تازه version، ثابت code او server provenance |

### Clinical history، knowledge integration او prescriptions — موجودې برخې او پلان

| Method | Endpoint | موخه / لاسرسی |
| --- | --- | --- |
| GET | `/patients/{id}/history` | treating doctor؛ admin د مجاز audit مقصد لپاره |
| GET | `/medical-records/{id}` | د موجود endpoint راتلونکی غځول: د بل مجاز clinician/admin audit او verified patient scope |
| GET | `/patients/{id}/allergies` | د موجود endpoint راتلونکی غځول: verified patient او CareAssignment scope |
| GET | `/medication-knowledge/status` | admin/doctor د mode/version/availability لپاره |
| POST | `/medication-knowledge/import` | admin؛ ټاکل شوې مجازه source/schema |
| POST | `/prescriptions/{id}/check-safety` | موجود simulated check؛ لیکونکی فعال doctor، اصلي روان ملاقات، numeric revision |
| GET | `/prescriptions/{id}/safety-checks/latest` | موجود؛ هماغه doctor/ملاقات، وروستۍ پایله او freshness |
| GET | `/prescriptions/{id}/safety-checks/{checkId}` | موجود؛ هماغه doctor/ملاقات، د خپلې نسخې مشخصه کتنه |
| POST | `/prescriptions/{id}/sign` | موجود academic-only؛ لیکونکی فعال doctor، password/consent، خپل روان ملاقات او تازه بشپړ clear simulated evidence |
| GET | `/prescriptions/{id}/signature` | موجود؛ خپل doctor/admin، HMAC integrity او notice؛ clinical authorization تل false |
| POST | `/prescriptions/{id}/corrections` | مجاز doctor؛ linked draft |
| POST | `/prescriptions/{id}/cancel` | مجاز treating/لیکونکی doctor؛ reason/audit |
| GET | `/prescriptions/{id}/revisions` | د هماغې نسخې د لوستلو مجاز کاروونکی |

### Pharmacy، transmission او inventory — پلان

| Method | Endpoint | موخه / لاسرسی |
| --- | --- | --- |
| POST | `/pharmacies` | موجود؛ admin، دواړه ډولونه لومړی pending/inactive، atomic create audit |
| GET | `/pharmacies` | موجود؛ admin ټول؛ doctor approved/active؛ pharmacist خپل مناسب type active membership؛ bounded search/filter/pagination |
| GET | `/pharmacies/{id}` | موجود؛ هماغه directory scope، audit یا membership roster نه خپروي |
| PATCH | `/pharmacies/{id}` | موجود؛ admin contacts، تازه version او reason؛ code/type ثابت |
| POST | `/pharmacies/{id}/approve` | موجود؛ admin، pending/suspended بیا approve، atomic history |
| POST | `/pharmacies/{id}/suspend` | موجود؛ admin، approved غیرفعالوي، version/reason/history |
| GET | `/pharmacies/{id}/memberships` | موجود؛ admin bounded roster، active filter او pagination؛ pharmacy version ورسره دی |
| POST | `/pharmacies/{id}/memberships` | موجود؛ admin، approved/active pharmacy، مناسب user role، version/reason؛ grant/regrant atomic audit |
| POST | `/pharmacies/{id}/memberships/{membershipId}/revoke` | موجود؛ admin، version/reason، suspended pharmacy کې هم لغوه کېدای شي؛ audit/history نه حذفېږي |
| POST | `/prescriptions/{id}/transmissions` | مجاز doctor ټاکلي pharmacy ته لېږي |
| GET | `/prescription-transmissions` | doctor خپل؛ pharmacist د خپل pharmacy |
| GET | `/prescription-transmissions/{id}` | sender، recipient غړی یا مجاز admin |
| POST | `/prescription-transmissions/{id}/acknowledge` | recipient pharmacy |
| POST | `/prescription-transmissions/{id}/accept` | recipient؛ signature/status چک |
| POST | `/prescription-transmissions/{id}/reject` | recipient؛ reason |
| POST | `/prescription-transmissions/{id}/dispense` | recipient pharmacist؛ idempotency/transaction |
| GET | `/prescription-transmissions/{id}/dispenses` | sender/recipient؛ patient خپل portal کې |
| GET | `/pharmacies/{id}/inventory` | هماغه pharmacy غړی یا مجاز admin |
| POST | `/pharmacies/{id}/inventory/batches` | pharmacy مجاز stock manager |
| POST | `/inventory-batches/{id}/adjustments` | مجاز manager؛ delta/reason/audit |
| GET | `/pharmacies/{id}/inventory/movements` | هماغه pharmacy یا admin |

### Portal، dashboard، notifications، reports او settings — موجودې برخې او پلان

| Method | Endpoint | موخه / لاسرسی |
| --- | --- | --- |
| POST | `/patients/{id}/account-link` | admin/receptionist تر هویت تایید وروسته |
| GET | `/me/patient` | patient خپل verified ریکارډ |
| PATCH | `/me/patient/contact` | patient خپل محدود contact fields |
| GET | `/me/appointments` | patient خپل ملاقاتونه |
| GET | `/me/history` | patient خپل portal ته مجاز finalized معلومات |
| GET | `/me/prescriptions` | patient خپلې signed نسخې او cancellations |
| POST | `/me/allergy-reports` | patient self-report؛ confirmed نه دی |
| POST | `/notifications` | موجود؛ یوازې admin، عمومي اداري announcement او UUID v4 requestId |
| GET | `/notifications` | موجود؛ د ننوتلي recipient خپل inbox، page/limit/read filter او unreadCount |
| GET | `/notifications/{id}` | موجود؛ یوازې recipient، د نورو لپاره 404 |
| PATCH | `/notifications/{id}/read` | موجود؛ یوازې recipient، لومړی readAt په atomic update ساتي |
| GET | `/dashboard/summary` | موجود؛ admin/receptionist اداري، doctor خپل، patient/pharmacist یوازې account؛ date د کابل ورځ ده |
| GET | `/reports/appointments` | موجود؛ admin/receptionist ټول، doctor خپل؛ bounded Kabul from/to او json/csv |
| GET | `/reports/prescriptions` | موجود؛ admin ټول، doctor خپل؛ legacy/draft/academic-signed counts، json/csv notice؛ pharmacy metrics لا پلان دي |
| GET | `/reports/inventory` | admin یا هماغه pharmacy |
| GET | `/reports/safety-checks` | موجود؛ admin ټول، doctor خپل historical simulated attempts؛ current/validated safety نه ثابتوي |
| GET | `/audit-logs` | موجود؛ admin، report events، settings.history او academic signature.audit ګډ لېست؛ date/actor/action filters او pagination |
| GET | `/settings/hospital` | موجود؛ ټولو login roles ته public contacts، ثابت timezone/version؛ history نه ښيي |
| PATCH | `/settings/hospital` | موجود؛ یوازې admin، numeric version، actual change او reason؛ atomic settings/history |
| PATCH | `/me/preferences` | خپل theme/notification preferences، د frontend پړاو اړتیا |

Report export هم د اصلي report اجازې تابع دی، bounded وي او audit لري.
Export د response له لارې ورکول کېږي؛ نوی filesystem فولډر نه جوړوو.

## ۷. ګډ API اصول

- JSON status: `201` create، `200` read/update، `400` validation، `401` auth،
  `403` role، `404` په مجاز scope کې نشته، `409` conflict، `503` لازمه سرچینه نشته.
- Scoped queries د ID د اټکل له لارې د نااړوندو معلوماتو د ښکاره کېدو مخه نیسي.
- Lists: default page size 10، max 50، bounded search/filter او pagination.
- موجود `{patient}` او `{prescription}` ځوابونه ساتو؛ lists جمع نوم او
  `pagination` لري. Errors لږ تر لږه `{message}` لري.
- Allowlist؛ client د author، signer، owner، approval، audit actor یا safety
  result واک نه لري. Business rules په server کې بیا چک کېږي.
- حساس ځوابونه `Cache-Control: no-store` لري. Logs کې secrets او بشپړ medical
  body نه خپروو. مهم mutations له audit ثبوت پرته بریالي نه ګڼل کېږي.
- Status/revision په atomic update کې بیا چک کېږي؛ concurrent conflict `409` دی.
- Clinical records د عادي DELETE له لارې نه ورکېږي؛ deactivate، cancel او
  corrective entry له actor/reason/time سره کاروو.

## ۸. مرحله‌وار Roadmap

هر پړاو Backend دی. پای کې Postman مثالونه، اړین اتومات checks او د بشپړ/پاتې
کار لنډ پښتو بیان ورکول کېږي. ټول ۱۶ required modules په لاندې پړاوونو کې دي.

| پړاو | کار | د منلو معیار |
| --- | --- | --- |
| ۰ | همدا architecture، collections، permissions، API او roadmap | موجود او پلان جلا؛ د ټولو modules پوښښ |
| ۱ — API بنسټ جوړ | Doctor profile، login/logout، own session list/revoke او admin user active status شته | authVersion/expiry/revoke او atomic user audit؛ refresh او privilege provisioning لا پاتې دي |
| ۲ — یوه برخه جوړه | Appointments، slots، check-in، cancel/no-show او reschedule history شته؛ CareAssignment او patient booking پاتې دي | duplicate/concurrent booking/reschedule `409` او doctor scope ازمویل شوي؛ phase لا بشپړ نه دی |
| ۳ — API بنسټ جوړ | خپل Medical Records، allergy review/mapping او verified patient Portal history شته | خپل doctor scope، active patient link، stale versions او revoke؛ CareAssignment ځنډېدلی دی |
| ۴ — یوه برخه جوړه | simulated Medicine Catalog او ingredients شته؛ معتبر knowledge source integration پاتې دی | source/version/محدودیت مستند؛ clinical coverage او provider لا نه شته |
| ۵ — یوه برخه جوړه | simulated Allergy او Drug Interaction previews او ثابت demo rules شته؛ معتبر provider پاتې دی؛ simulated prescription safety check هم شته | warning/محدود clear/unknown، permissions، نیمګړی mapping، uncovered pairs، stale-source او DB failure ازمویل شوي؛ معتبر provider لا نه شته |
| ۶ — تعلیمي API جوړ | Draft/PATCH، simulated check، academic sign/verify، cancellation او linked correction drafts شته | signed متن ساتل کېږي؛ replacement نوی check/sign غواړي؛ clinical signing لا نه شته |
| ۷ — تعلیمي API جوړ | registry، memberships، signed transmission، receipt/accept/reject | recipient scope، signature، unique destination، idempotency او transactional audit |
| ۸ — تعلیمي API جوړ | batches، receipt/adjustment، movements او partial/full dispensing | nonnegative stock، expiry، signed quantities، retry او rollback پر replica set ازمویل شوي |
| ۹ — بنسټیز APIs جوړ | Portal، scoped dashboards، prescription notifications، announcements، JSON/CSV reports او audit/settings | verified links/memberships، privacy، transaction notification، audited exports؛ نور channels او عمومي failure audit پاتې دي |
| ۱۰ — milestone ارزونه | بشپړ suite، Postman اسناد او BACKEND_STATUS.md | ۱۶ modules بنسټیز APIs؛ clinical/provider او نور معلوم حدود د production بشپړتیا نه ګڼل کېږي |

د `Doctor Management` لومړۍ برخه په موجود `models/Doctor.js`،
`controller/doctorController.js` او `routes/doctorRoutes.js` کې جوړه ده.
Profile له موجود doctor حساب سره نښلي. د کاري وختونو معنا او د هر رول
fields په `DOCTOR_API.md` کې مستند دي. غیرفعال profile نوې نسخه بندوي؛
بې-profile پخواني doctor حسابونه خپل پخوانی flow لري، تر explicit migration
پورې. Appointment slots او staff workflow اوس جوړ دي؛
`APPOINTMENT_API.md` یې قرارداد تشریح کوي. CareAssignment او verified patient
booking لا نه شته. د خپل login session/logout بنسټ اوس شته؛ refresh،
د User عمومي امنیت او audit پاتې دي؛
بشپړ security pass په پای کې هم کېږي. عامه حساب ثبت اوس حذف دی؛
پاتې security او clinical محدودیتونه لا production-ready بشپړتیا نه ثابتوي.

د Medical Records لومړۍ برخه په `MEDICAL_RECORD_API.md` کې مستنده ده.
CareAssignment د کاروونکي په غوښتنه فعلاً ځنډېدلی دی. د خپل ملاقات اړیکه
یوازې د هماغه doctor خپل یادښت ته اجازه ورکوي. د نورو ډاکټرانو تاریخ،
د اډمین audited clinical لاسرسی او patient portal لا نه دي پرانیستل شوي.
هر ملاقات یو اصلي ریکارډ لري؛ هر finalized ریکارډ یوه مستقیمه correction
لرلای شي. د اصلاح لړۍ پخواني finalized ریکارډونه او تاییدونه ساتي.

د Patient Allergies لومړۍ برخه په `PATIENT_ALLERGY_API.md` کې ده. نوی راپور
unconfirmed دی؛ clinical review اتومات نه دی. د نوم/نوع duplicate index او
version خوندي history ساتي. Ingredient catalog او اختیاري manual allergy
mapping، simulated allergy preview او جلا Drug Interaction demo اوس شته؛
معتبر knowledge integration او له نسخې سره ثابت safety check پاتې دي.

د Medicine Catalog لومړۍ برخه په `MEDICINE_API.md` کې مستنده ده. ۷ endpoints،
محدود roles، duplicate code conflict او version خوندي medicine update لري.
دا simulated manual catalog دی؛ د دوا خوندي والي، معتبرې سرچینې، prescription
mapping، inventory یا بشپړ AuditLog د بشپړېدو معنا نه لري.

## ۹. ازموینې، migration او د Backend بشپړتیا

موجود Postman لارښودونه `docs/PATIENT_API.md`، `docs/PRESCRIPTION_API.md` او
`docs/DOCTOR_API.md`، `docs/APPOINTMENT_API.md`، `docs/AUTH_API.md` او
`docs/MEDICAL_RECORD_API.md`، `docs/PATIENT_ALLERGY_API.md`، `docs/MEDICINE_API.md`
او `docs/ALLERGY_CHECK_API.md`، `docs/INTERACTION_API.md` او `docs/PRESCRIPTION_DRAFT_API.md` دي. Auth/session، Doctor، appointment، Medical Records، allergies، interactions، catalog او Draft suites په
`tests/authController.test.js`، `tests/doctorController.test.js` او
`tests/appointmentController.test.js`، `tests/medicalRecordController.test.js`، `tests/patientAllergyController.test.js`، `tests/medicineController.test.js` او `tests/prescriptionDraftController.test.js` کې ساتل شوې او د `npm test` له لارې
چلېږي. هر suite خپل موقتي MongoDB کاروي؛ `mongod` یا `MONGOD_BINARY` ورته پکار دی.
د patient/prescription پخواني پراخ checks موقتي وو؛ د نورو modules دایمي
coverage لا پاتې دی. نوي test فایلونه په همدې موجودو code فولډرونو کې راځي.

هر ځل د بدلې شوې برخې focused tests او د اړتیا پر مهال اغېزمنې برخې چلوو.
بشپړ suite د ګډ auth/middleware پراخو بدلونونو او مهمو milestones لپاره دی؛
د اسنادو بدلون بریالۍ ازموینې بیا چلولو ته اړتیا نه لري. د ۲۰۲۶-۱۱-۲۳ catalog
focused suite کې ۲۷ tests تېر شول؛ دا د ټولو پخوانیو suites د بیا چلولو ادعا نه ده.
د ۲۰۲۶-۱۱-۲۴ mapping بدلون لپاره allergies او catalog suites یوځای وچلېدل:
۵۱ allergy او ۲۷ catalog، ټول ۷۸ بریالي، صفر ناکام. د نورو modules suites
په دې پړاو کې بیا نه دي چلول شوي.
د همدې ورځې وروستي allergy preview پړاو focused run ۹۹ بریالي tests لري:
۷۲ allergies/mapping/preview او ۲۷ catalog. ۲۱ نوې preview cases شته او د
پخوانیو session/visit/role checks له لارې نوی endpoint هم ازمویل شوی دی.

د ۲۰۲۶-۱۱-۲۶ interaction بدلون لپاره همدغه دوه focused suites وچلېدل:
۹۳ allergy/mapping/preview/interaction او ۲۷ catalog؛ ټول ۱۲۰ بریالي، صفر
ناکام. ۲۱ نوي interaction cases دي؛ موجود session/role/visit checks نوی
endpoint هم پوښي. نورو suites ته بیا اړتیا نه وه او نه دي چلول شوي.

د همدې ورځې د catalog Draft بدلون لپاره Draft/Doctor/catalog focused suites
وچلېدل: ۲۹ نوي Draft، ۵۳ Doctor او ۲۷ catalog، ټول ۱۰۹ بریالي، صفر ناکام.
د legacy create/read compatibility، permissions، snapshots او optimistic
concurrency checks پکې شته؛ د نورو modules suites بیا نه دي چلول شوي.

ازموینې مشخصه جلا test DB او خیالي fixtures کاروي؛ عادي DB نه پاکوي.
د هر پړاو checks باید دا ولري:

- Role او د بل patient/doctor/pharmacy access-denial.
- Missing/expired/revoked sessions او inactive accounts.
- Invalid inputs، IDs، pagination او state transitions.
- Concurrent booking، revision conflict او idempotency.
- Interaction/allergy، unmapped medicine، stale source او provider failure.
- Signed content، correction/cancellation trace او signature verification.
- Partial dispensing، expired batches، insufficient stock او retry.
- د history، report، dashboard، notification او export د scopes برابري.

Migration کې explicit defaults او د unique index تر جوړولو مخکې duplicate
ارزونه کوو. Patient links، doctor profiles او catalog mapping د نوم له مخې
په اتومات ډول نه اټکل کېږي. موجود records په پټه نه ړنګوو یا signed کوو.
د اړینو DB بدلونونو مخکې backup او د اغېز واضح راپور چمتو کېږي؛ migration
کارونه په موجودو فایلونو/فولډرونو کې وي، نه په نوي scripts فولډر کې.

د Backend د بشپړېدو checklist:

- [x] ټول ۱۶ required modules بنسټیز مجاز Backend endpoints لري؛ محدودیتونه په BACKEND_STATUS.md کې دي.
- [x] پنځه اصلي موخې په simulated خیالي معلوماتو د Backend API له لارې ښودل کېږي؛ clinical اعتبار نه ادعا کېږي.
- [x] د اوسني login session، expiry او logout جوړ او ازمویل شوي.
- [ ] Refresh/session مدیریت، inactive accounts او privilege provisioning بشپړ دي.
- [ ] Patient/doctor/pharmacy scopes، audit او signed immutability ازمویل شوي.
- [ ] Knowledge source، د استعمال حق، coverage او simulation محدودیت مستند دي.
- [x] Transaction، concurrency او idempotency په جلا replica-set test DB کې تېر دي؛ deployment DB جلا setup غواړي.
- [x] Permanent automated checks، API اسناد او Postman جریانونه شته؛ وروستۍ پایله ۴۶۴ بریالۍ ده.
- [x] Portal، dashboard، reports او notifications بنسټیز Backend APIs شته؛ اختیاري توسعې مستندې دي.
- [ ] وروسته، د کاروونکي د ټاکلي جوړښت له مخې Frontend پیلېږي.

### د ۲۰۲۶-۱۱-۲۸ SafetyCheck برخه

د catalog Draft لپاره `SafetyCheck` collection اوس شته: revision، contentHash، inputHash، ثابت محتوا/input snapshots، algorithm/source version، actor/time او د دواړو محاسبو پایلې ساتي. پخوانۍ previews هماغه ګډ evaluator کاروي او لا read-only دي. POST یوازې تازه revision مني؛ snapshot refresh د doctor څرګند PATCH غواړي. GET current/incomplete/stale د اوس لوستل شوو معلوماتو له مخې ښيي، پخوانی record نه بدلوي. له ۲۰۰ پورته allergy coverage incomplete ده. څو reads atomic transaction نه دي؛ signing ته اجازه نه ورکوي. معتبر clinical source، signed immutable revisions، correction/cancellation او عمومي audit پاتې دي. قرارداد او محدودیتونه په `PRESCRIPTION_SAFETY_API.md` کې دي.

د Draft/SafetyCheck، allergy/interaction او catalog درې focused suites ټولې ۱۶۷ ازموینې بریالۍ تېرې کړې: ۴۷، ۹۳ او ۲۷؛ ۱۸ نوې SafetyCheck cases. نور suites بیا نه دي چلول شوي.

### د ۲۰۲۶-۱۱-۲۹ Dashboard او Notifications

د دوو modules لومړي Backend APIs جوړ شول. Dashboard یوازې مجاز counters ښيي؛ د کابل date filter یوازې appointments محدودوي، نور totals د ټولو وختونو دي. Doctor یوازې خپل ریکارډونه شمېري؛ admin/receptionist د موجودو اداري اجازو شمېرې ویني. Patient او pharmacists تر verified link/membership پورې clinical/pharmacy counters نه ترلاسه کوي؛ خپل unread announcements ویني. Counters څو queries دي، atomic snapshot نه دي.

Notification نوی collection دی: admin عمومي اداري پیغام یوه User حساب ته لېږي، recipient خپل inbox/detail لولي او readAt نښه کوي. د sender/requestId unique index تکراري send بندوي؛ لومړی readAt د concurrent retry پر مهال ساتل کېږي. اعلانونه د طبي معلوماتو بدیل نه دي؛ اتومات appointment/prescription events او email/SMS/push لا پاتې دي. بشپړ قراردادونه په `DASHBOARD_API.md` او `NOTIFICATION_API.md` کې دي.

Focused suite `node --test tests/dashboardNotificationController.test.js`: ۲۷ بریالۍ، صفر ناکامې، جلا موقتي DB. پخواني controllers/auth نه دي بدل شوي او نور suites بیا نه دي چلول شوي. اوس د ۱۶ required modules له ډلې ۱۰ بنسټیز Backend APIs لري؛ شپږ modules لا نه دي پیل شوي، او په پخوانیو برخو کې signing، clinical provider، اړیکې او نور مستند gaps پاتې دي. Frontend لا نه دی پیل شوی.

### د ۲۰۲۶-۱۱-۳۰ Reports او Audit/Settings

نن دوه نور modules بنسټیز Backend APIs لري. Reports د appointments/startAt، prescriptions/createdAt او یوازې simulated SafetyCheck/checkedAt شمېرې د کابل په ۱–۹۰ ورځو کې راټولوي. Default موده ۳۰ ورځې ده. Admin مجاز عمومي counts، receptionist یوازې appointments او doctor خپل records ویني. JSON او bounded CSV یو شان scope لري؛ هر چمتو شوی response د report_viewed/report_exported event لري. Audit ناکامي راپور نه ورکوي. Historical safety attempts د current clinical safety یا unique prescriptions معنا نه لري. Inventory/pharmacy reports لا نه شته.

HospitalSettings singleton عام hospital contacts او ثابت timezone ساتي. GET نه لیکي؛ لومړی PATCH default version 0 په version 1 بدلوي. Settings update او embedded before/after audit د هماغه سند یو atomic عملیات دی. Concurrent insert/edit یوازې یو winner لري. ګډ GET /audit-logs د AuditLog report events او settings.history د date/actor/action له filters سره یوځای paginate کوي. عمومي auth/clinical/security audit، archival او د نورو policy settings کارونه پاتې دي؛ اوسنی audit د هغو د بشپړېدو ادعا نه کوي. لارښودونه `REPORTS_API.md` او `ADMIN_SETTINGS_API.md` دي.

Focused suite `node --test tests/reportsAdminController.test.js`: ۳۴ بریالۍ، صفر ناکامې، جلا موقتي DB؛ syntax checks هم تېر دي. نور suites بیا نه دي چلول شوي، ځکه shared auth او پخواني controllers/models نه دي بدل شوي. د ۱۶ required modules له ډلې ۱۲ اوس بنسټیز APIs لري؛ څلور (transmission، pharmacy processing، inventory، patient portal) لا نه دي پیل شوي. Signing، clinical knowledge، verified links او نور مستند gaps لا پاتې دي؛ Frontend نه دی پیل شوی.

### د ۲۰۲۶-۱۱-۳۰ تعلیمي Signing بنسټ

د Prescription موجود module غځول شوی؛ د بشپړ شوي required modules شمېر نه زیاتوي. POST /prescriptions/{id}/sign یوازې mode:simulated او acknowledgeSimulation:true مني. لیکونکی فعال doctor خپل password بیا تاییدوي؛ د خپل اصلي رسېدلي in_progress ملاقات هماغه catalog Draft، تازه revision، بشپړ clear simulated check او اوس لوستل شوي input hashes غواړي. Warning/unknown/incomplete او stale evidence نه override کېږي. د معتبر clinical source نشتوالی نه پټوي؛ usableForClinicalCare تل false دی.

د سرور جلا PRESCRIPTION_SIGNING_KEY_V1 د ordered JSON payload HMAC-SHA256 نښه جوړوي. Payload د Draft content، patient/doctor identity، safety evidence، signer/time او simulation notice ثابت snapshots لري. دا personal certificate، public-key signature یا قانوني clinical identity نه ده. Key له JWT جلا، ۳۲ random bytes/۶۴ hex chars دی؛ د دې کمپیوټر ignored local env کې یو ځل تنظیم شو، secret نه دی خپور شوی یا commit شوی؛ fallback یا startup-generated key نشته. نوي clone ته خپل env تنظیم پکار دی. V1 key باید د verification لپاره وساتل شي؛ rotation/keyring لا نه شته.

Prescription status:signed، signature او embedded signature.audit په یوه atomic CAS update کې لیکل کېږي؛ draft/revision/__v شرط او __v increment د concurrent sign/edit او مخکې لوستل شوي Draft save مخه نیسي. Content revision نه زیاتوي. PATCH، بیا sign او نوی check-safety وروسته 409 دي؛ DELETE نشته. GET signature خپل doctor/admin ته د content/HMAC integrity پایله ورکوي، حتی له completed visit یا inactive profile وروسته؛ د اوسني clinical safety تایید نه کوي. د report/settings له audit سره ګډ admin list او signed report count/CSV notice هم تازه شوي. د پاسورډ پنځه ناکامې هڅې په ۱۵ دقیقو کې، په یوه process کې per-account محدودې دي.

څو source/relationship reads ګډ transaction نه دي؛ یوازې د Prescription لیکنه atomic ده. له وروستي read وروسته allergy/catalog/visit بدلون ممکن دی؛ دا د واقعي clinical approval concurrency ضمانت نه دی. Clinical provider/signing، correction/cancellation، signed history، key rotation، distributed limiter، عمومي security audit او approved pharmacy transmission لا پاتې دي. څلور اصلي modules لا نه دي پیل شوي او frontend لا نه دی پیل شوی. بشپړ قرارداد او Postman ترتیب په PRESCRIPTION_SIGNING_API.md کې دی.

ازموینه: `node --test tests/prescriptionDraftController.test.js tests/reportsAdminController.test.js`؛ ۷۱ Draft/Safety/Signing او ۳۴ Report/Audit/Settings، ټولې **۱۰۵ بریالۍ، صفر ناکامې**. د signing ۲۴ نوې cases ownership/roles/session، explicit consent، password/limiter، stale content/catalog/allergy/rule، keys، integrity tampering، signed immutability، concurrent sign/edit، atomic failure او audit/report integration پوښي. ټولې خپل موقتي MongoDB او خیالي fixtures کاروي، .env/عادي DB نه لولي. Syntax checks هم تېر دي؛ shared auth او د safety evaluator منطق نه دي بدل شوي، نور suites نه دي بیا چلول شوي.

### د ۲۰۲۶-۱۲-۰۱ Pharmacy بنسټ او غړیتوب

نن دوه جلا برخې جوړې شوې: د خیالي hospital/external درملتونونو ثبت، contact سمون او approve/suspend؛ بیا د admin له خوا pharmacist grant/revoke/regrant او محدود roster. ډاکټر approved/active directory ویني؛ pharmacist یوازې خپل مناسب role/type او active membership لرونکی approved/active درملتون ویني. لغوه غړیتوب او suspension په موجود token هم راتلونکی لاسرسی بندوي.

Pharmacy contacts، approval، embedded memberships، ګډ version او history د هماغه سند په atomic optimistic save کې بدلېږي. هممهاله بدلون stale request ته 409 ورکوي. تر ۵۰ distinct غړو حد، د revoked غړي تاریخچه او بیا grant کې هماغه ID ساتل کېږي. User role جلا لوستل کېږي؛ د څو سندونو transaction ادعا نه کوي.

Focused ازموینې: ۴۳ Pharmacy/Membership او ۳۴ Report/Audit/Settings، ټولې **۷۷ بریالۍ، صفر ناکامې**؛ syntax checks هم تېر دي. ټولې ازموینې جلا موقتي DB او خیالي معلومات کاروي. shared auth او signing نه دي بدل شوي؛ نور suites بیا نه دي چلول شوي. Postman ترتیب په PHARMACY_API.md او PHARMACY_MEMBERSHIP_API.md کې دی.

دا د transmission لپاره مخکینی بنسټ دی؛ actual send/receipt، pharmacy processing، inventory او patient portal APIs لا نشته. د ۱۶ required modules له ډلې هماغه ۱۲ بنسټیز APIs لري؛ clinical provider، signing او نور مستند gaps هم پاتې دي. Frontend لا نه دی پیل شوی.

### د ۲۰۲۶-۱۲-۲۲ د موجود چټ‌بوټ اسانتیاوې

دا پورته پړاوونه تاریخي یادښتونه دي. د موجود React frontend چټ‌بوټ اوس د AI او محلي لارښود څرګند انتخاب، د مجازې اوسنۍ پاڼې محلي ګامونه، د ځواب کاپي، د براوزر انتظار درول، بیا هڅه او د ناکامۍ پر مهال محلي لارښود لري. په لوی سکرین کې پراخېږي؛ لوړوالی یې د پاڼې دننه ثابت دی. پښتو، دري، انګلیسي او روښانه/تیاره بڼه ساتي. د Messages او د ۳۰ دقیقو بې‌فعالیتۍ معلومات په محلي لارښود او د AI عام معلوماتو کې تازه شول. معلومات په CHATBOT_SETUP.md کې تشریح شوي دي.

د خدمت قرارداد، ماډل او کیلي نه دي بدل شوي. د اوسنۍ پاڼې مرسته URL، ID یا ریکارډونه نه لېږي؛ د شخصي معلوماتو نوی DB لاسرسی نه دی زیات شوی. خبرې په حافظه کې دي؛ د پاڼې په تازه کولو یا وتلو پاکېږي. Stop د بهرني خدمت د اجرا/لګښت د درېدو ضمانت نه کوي. حقیقي AI لاسرسی د معتبر شخصي خدمت له حساب سره جلا ازموینه غواړي.

Focused کتنه: ۱۴ د لارښود/API ازموینې، ۹ د چټ‌بوټ browser ازموینې او frontend build بریالي دي. د کیلي خطا، محلي fallback، stop/retry، ناوخته ځواب، clipboard اجازه/رد، د رول اجازې، موبایل، درې ژبې، تیاره بڼه او پراخېدل وکتل شول. د API ځوابونه مصنوعي وو؛ بشپړ suite بیا نه دی چلول شوی. Build د موجود لوی bundle خبرتیا لري.
