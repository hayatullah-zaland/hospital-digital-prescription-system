# په Google Drive کې اوونیز اتومات بیک‌اپ

نېټه: ۲۰۲۶-۱۲-۲۶

دا برخه د کوچني تعلیمي ډیټابېس رمز شوی بیک‌اپ هره شنبه د کابل له ۲ تر ۳ بجو ساتي.
Google Apps Script د مهالوېش کار پرمخ وړي؛ ستا کمپیوټر او براوزر بندېدای شي.
له Google اجازې او لومړني رسید مخکې یې فعال شوی مه ګڼئ.

## ۱. د اډمین یو ځل تنظیم

۱. په اډمین حساب کې Settings او بیا **Weekly Google Drive backup** خلاص کړئ.
۲. خپل اوسنی پاسورډ ورکړئ او **Download Google Drive setup** ووهئ.
۳. ډاونلوډ شوی `hospital-rx-weekly-backup.gs` په عادي متن لوستونکي کې خلاص او ټول متن کاپي کړئ.
۴. [Google Apps Script](https://script.google.com/home/start) د خپل Google حساب له لارې خلاص کړئ؛ **New project** ووهئ.
۵. د `Code.gs` پخوانی تش مثال لرې او کاپي شوی متن پکې کېږدئ؛ پروژه خوندي کړئ.
۶. د اجرا له نوملړ څخه `installWeeklyHospitalBackup` وټاکئ او **Run** ووهئ.
۷. د Google د اجازې پاڼه پخپله ولولئ او د خپل شخصي سکرېپټ غوښتل شوی لاسرسی تایید کړئ.
   دا سکرېپټ Drive ته د فایل ساتلو، خپل مهالوېش جوړولو او د روغتون سرور ته د غوښتنې لپاره اجازه غواړي.
   که Google ستاسو د حساب د پالیسۍ له امله اجازه نه ورکوي، تنظیم مه بشپړ شوی ګڼئ.
۸. سکرېپټ په خپل Drive کې **Hospital Rx Weekly Backups** شخصي فولډر جوړوي؛ لومړی بیک‌اپ سمدستي اخلي.
۹. په Drive کې `.hrxbackup` فایل وګورئ. په Settings کې **Refresh backup status** ووهئ؛
   **Last saved to Google Drive** او راتلونکې اوونۍ وګورئ. د لومړي فایل له خوندي کېدو مخکې دا وخت تش وي.

که د مسؤل له خوا درکړل شوی شخصي تنظیم فایل مخکې لرئ، له درېیم ګام څخه پیل وکړئ.
فولډر له مخکې جوړول یا عامول اړتیا نه لري. فولډر، فایلونه او Apps Script پروژه شخصي وساتئ.
تنظیم شوی فایل محدود پټ token لري؛ Git، عام Drive او چټ ته یې مه پورته کوئ.
د Git عامه `scripts/weeklyBackupGoogleDrive.gs` یوازې قالب دی؛ شخصي ډاونلوډ شوې نسخه وکاروئ.

## ۲. له نښلېدو وروسته

- هره شنبه Google د کابل د شپې له ۲ تر ۳ بجو سکرېپټ چلوي؛ دقیقه دقیقه وخت نه تضمینېږي.
- رمز شوی فایل په شخصي Drive فولډر کې خوندي کېږي؛ په سرور کې یوازې د بهیر حالت او رسید پاتې کېږي.
- **Connected** د نښلېدو خبر دی؛ **Last saved** د سکرېپټ له خوا د خوندي کېدو راپور دی.
  سرور پخپله ستا Drive نه لولي او د دې رسید له مخې راتلونکی وخت ټاکي.
- Google Apps Script → **Triggers** کې یو اوونیز `runWeeklyHospitalBackup` مهالوېش وي.
- **Executions** کې هرې اجرا ته وګورئ. که اړتیا وي، `runWeeklyHospitalBackup` په لاس بیا وچلوئ.
  په روانه اوونۍ کې له بریالي رسید وروسته نوی تکراري فایل نه جوړوي.
- که فایل خوندي وي خو رسید ناکام وي، بل ځل هماغه رسید بیا لېږي؛ عموماً دوهم فایل نه جوړوي.
  د Drive د فایل او Script Properties ترمنځ په ډېر نادره پرې کېدو کې تکراري فایل ممکن دی.
- زاړه فایلونه په اتومات ډول نه حذفېږي؛ د Drive خالي ځای په خپله وګورئ.

## ۳. پاسورډ او بېرته راګرځول

د اوونیز بیک‌اپ جلا پاسورډ د سرور په `WEEKLY_BACKUP_PASSWORD` کې دی؛ په Google سکرېپټ،
Drive فایل یا audit کې نه ساتل کېږي. د سرور مسؤل دې یې له رمز شوي فایل څخه جلا په خپل خوندي
پاسورډ ساتونکي کې هم وساتي؛ د Render حساب یا `.env` باید د دې پاسورډ یوازینی ځای نه وي.
که پاسورډ ورک شي، فایل نه شي لوستل کېدای. که پاسورډ بدل کړئ، پخواني فایلونه خپل پخوانی پاسورډ غواړي.

له Drive څخه فایل خپل کمپیوټر ته ډاونلوډ کړئ او د موجود
[بیک‌اپ او بېرته راګرځولو لارښود](BACKUP_RECOVERY_PS.md) د `restoreBackup.js --check`
او جلا DB ته د `--restore` ګامونه تعقیب کړئ. روان آنلاین DB مه ورباندې اړوئ.
د نسخو اصلي signing key او نور server secrets جلا خوندي نقل ته اړتیا لري؛ د DB بیک‌اپ کې نشته.

## ۴. د سرور مسؤل لپاره

- `WEEKLY_BACKUP_TOKEN`: د ۳۲ تصادفي بایټونو ۶۴ توري hex؛ یوازې د encrypted-export دندې اجازه.
- `WEEKLY_BACKUP_PASSWORD`: جلا قوي ۱۶–۱۲۸ توري د بیک‌اپ پاسورډ.
- `WEEKLY_BACKUP_APP_URL`: د اپلېکېشن HTTPS اصلي ادرس، بې له path/query.
- `POST /api/settings/backups/drive-setup`: اډمین، اوسنی پاسورډ او audit؛ په ساعت کې پنځه هڅې.
- `POST /api/settings/backups/automatic/connect`: یوازې ځانګړی Bearer token، د Google سکرېپټ نښلول.
- `POST /api/settings/backups/automatic/run`: هماغه token؛ محدود رمز شوی snapshot، پنځه دقیقې ګډ lease.
- `POST /api/settings/backups/automatic/receipt`: د اوسني runId او Drive fileId رسید؛ تکرار یې وخت نه بدلوي.
- `GET /api/settings/backups`: یوازې اډمین ته حالت ورکوي؛ هېڅ پټ ارزښت نه ښکاره کوي.

که تنظیم فایل افشا شي، token بدل، نوی فایل ډاونلوډ او Apps Script کې یې ځایناستی کړئ.
د بندولو لپاره Google کې یوازې د همدې سکرېپټ trigger حذف او سرور کې token لرې کړئ.
دا کار زاړه فایلونه نه حذفوي. Apps Script د شخصي Google حساب په واک چلېږي؛ که حساب/اجازه/trigger بند شي، دنده درېږي.

## ۵. حدود او کتنه

هماغه ۲۰ MiB غیرکمپرس archive، ۵۰ زره ریکارډونه او ۱۰۰ collections حدونه عملي دي.
زړې ناستې، OTP، recovery کوډونه او د scheduler حالت له بیک‌اپ څخه ایستل کېږي.
دا د لوی روغتون native backup، point-in-time recovery یا د بشپړ disaster recovery پلان بدیل نه دی.
د Google وختي حد، Drive ظرفیت، د Render ویښېدل او د انټرنېټ/خدمت پرې کېدل اجرا ځنډولای یا ناکامولای شي.
د سرور 5xx/شبکې خطا تر درې ځلو بیا هڅول کېږي؛ نورې خطاوې انساني کتنه غواړي.
Settings د وروستي ثبت شوي راتلونکي وخت له ۲۴ ساعتونو تېرېدو وروسته د کتنې پیغام ښيي؛
دا بهرنی monitoring یا ایمیل خبرتیا نه ده. که لومړی بیک‌اپ ناکام شي، وروستی خوندي شوی وخت تش پاتې کېږي.

د محلي تایید لپاره ۲۲ backend/سکرېپټ او ۱۰ browser ازموینې د خیالي معلوماتو په وسیله بریالۍ شوې؛
frontend production build هم بریالی دی، د لوی bundle پخوانی خبر لا شته. درې ژبې، QHD او موبایل بڼه وکتل شوه.
د Google حقیقي اجازه او د لومړي Drive فایل کتنه د حساب د خاوند وروستی ګام دی.

سرچینې: [د Google نصبېدونکي مهالوېشونه](https://developers.google.com/apps-script/guides/triggers/installable)،
[ClockTriggerBuilder](https://developers.google.com/apps-script/reference/script/clock-trigger-builder)،
[د Apps Script حدود](https://developers.google.com/apps-script/guides/services/quotas)،
[د Render وړیا خدمت حدود](https://render.com/docs/free).
