# د معلوماتو بیک‌اپ او بېرته راګرځول

د ۲۰۲۶-۱۲-۲۶ تازه برخه: د Google Drive اوونیز مهالوېش هم جوړ شوی؛ د یو ځل شخصي نښلولو،
جلا server پاسورډ او محدودیتونو لپاره [دا لارښود](WEEKLY_BACKUP_GOOGLE_DRIVE_PS.md) وګورئ.
تر Google اجازې او لومړي رسید پورې یوازې کوډ/تنظیم چمتو دی؛ اتومات بیک‌اپ فعال شوی مه ګڼئ.

نېټه: ۲۰۲۶-۱۲-۲۶ — لومړی پړاو: لاسي، په پاسورډ ساتل شوی بیک‌اپ او جلا ډیټابېس ته ازمایښتي بېرته راګرځول.

## ۱. د اډمین له حسابه بیک‌اپ اخیستل

۱. خپل اډمین حساب ته ننوځئ او **Settings** خلاص کړئ.
۲. د پاڼې په پای کې **Database backup** ته لاړ شئ.
۳. په **Current account password** کې د خپل حساب اوسنی پاسورډ ولیکئ.
۴. په **New backup password** کې له ۱۶ تر ۱۲۸ تورو جلا، اوږد پاسورډ وټاکئ؛ په بل فیلډ کې یې تکرار کړئ.
۵. د بیک‌اپ دلیل ولیکئ او **Download encrypted backup** ووهئ.
۶. د براوزر Downloads وګورئ. فایل په `.hrxbackup` پای ته رسېږي. فایل په خوندي ځای کې وساتئ؛ یو جلا نقل له سرور څخه بهر هم وساتئ.
۷. پاسورډ له فایل څخه جلا خوندي وساتئ. دا پاسورډ په ډیټابېس کې نه ساتل کېږي او که هېر شي، د بیک‌اپ فایل نه شي پرانیستل کېدای.

**Last prepared backup** یوازې د سرور له خوا د فایل د چمتو کېدو وخت ښيي؛ دا نه ثابتوي چې براوزر فایل خوندي کړی یا بېرته راګرځول ازمویل شوي. د audit پېښه `database_backup_prepared` هم همدا مانا لري.

## ۲. په فایل کې څه شته؟

- د غوښتنلیک د عادي collections ریکارډونه، اړیکې، اصلي ID ګانې، نېټې او BSON ډولونه.
- د کاروونکو او ډاکټرانو په DB کې ساتل شوي انځورونه، د روغتون لوګو او تنظیمات.
- د حسابونو password hashes؛ اصلي پاسورډونه پکې نشته. دا فایل بیا هم حساس دی.
- د نسخو موجود لاسلیکونه او snapshots، تاریخچې، ذخیره، سپارل شوي درمل، پیغامونه او خبرتیاوې.
- د collections ملاتړ شوي تنظیمات او عادي indexes.

**په فایل کې نشته:** پخوانۍ `authsessions` ناستې، لنډمهالي `passwordrecoveries` د بېرته جوړولو کوډونه او `passwordchangeotps` کوډونه، د پخوانیو restore ازموینو `backuprestorejobs` نښې، د MongoDB سیسټمي collections، د سرور `.env`، API کیلي، JWT راز، د نسخې د لاسلیک کیلي، د Atlas حسابونه/اجازې او د سرور کوډ. اوسني انځورونه په DB کې دي؛ که په راتلونکي کې بهرنی فایل‌ذخیره وکارول شي، هغې ته جلا بیک‌اپ پکار دی.

**د نسخې د لاسلیک موجوده `PRESCRIPTION_SIGNING_KEY_V1` په جلا خوندي ځای کې وساتئ.** که نوی راز ورکړل شي، زاړه لاسلیکونه په هغه نه تاییدېږي. پټ رازونه په GitHub، پیغامونو او عامو اسنادو کې مه لیکئ.

## ۳. د فایل ازموینه، پرته له DB لیکلو

د سرور مسؤل دې په کمپیوټر کې Node.js او د backend موجود dependencies ولري. په PowerShell کې:

```powershell
Set-Location 'E:\Digital Prescription System\backend'
$backupSecret = Read-Host 'د بیک‌اپ پاسورډ' -AsSecureString
$env:BACKUP_PASSWORD = [System.Net.NetworkCredential]::new('', $backupSecret).Password
try {
  npm run backup:check -- 'C:\Users\YourName\Downloads\hospital-rx-file.hrxbackup'
} finally {
  Remove-Item Env:BACKUP_PASSWORD -ErrorAction SilentlyContinue
  $backupSecret.Dispose()
}
```

د فایل لاره د خپل فایل له اصلي لارې سره بدله کړئ. دا کمانډ د فایل رمز، جوړښت او شمېرې ګوري؛ DB ته نه ننوځي او هېڅ ریکارډ نه لیکي. د بریا په ځواب کې `status: valid`، نېټه او شمېرې راځي. د ناسم پاسورډ یا خراب شوي فایل په حالت کې عملیات بندېږي.

## ۴. نوي او جلا ډیټابېس ته بېرته راګرځول

دا ګام په روان ډیټابېس معلومات نه لیکي. لاندې بېلګه په کمپیوټر کې موجود MongoDB سرور کاروي او پخپله نوی نوم جوړوي:

```powershell
Set-Location 'E:\Digital Prescription System\backend'
$backupSecret = Read-Host 'د بیک‌اپ پاسورډ' -AsSecureString
$env:BACKUP_PASSWORD = [System.Net.NetworkCredential]::new('', $backupSecret).Password
$env:BACKUP_RESTORE_URI = 'mongodb://127.0.0.1:27017/'
try {
  npm run backup:restore -- 'C:\Users\YourName\Downloads\hospital-rx-file.hrxbackup'
} finally {
  Remove-Item Env:BACKUP_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:BACKUP_RESTORE_URI -ErrorAction SilentlyContinue
  $backupSecret.Dispose()
}
```

وسیله د `.env` یا `MONGO_URI` له مخې هدف نه ټاکي. یوازې څرګند `BACKUP_RESTORE_URI` کاروي او هر ځل نوی `hospital_rx_restore_...` ډیټابېس جوړوي؛ موجود DB نه پاکوي او نه یې بدلوي. د بل سرور لپاره مسؤل کس دې URI په خپل خوندي environment کې تنظیم کړي؛ که URI کې پاسورډ وي، په ښکاره command history یا اسنادو کې یې مه لیکئ.

تر لیکلو مخکې ټول archive ارزول کېږي. وروسته ریکارډونه، indexes او د ریکارډونو محتوا پرتله کېږي. د بریا ځواب `status: verified` او نوی `databaseName` لري. په هدف کې `backuprestorejobs` د همدې اجرا `verified` نښه ساتي. پخوانۍ ناستې نه نقلېږي.

که اجرا ناکامه شي، ممکن نیمګړی **جلا** DB پاتې شي. وسیله یې نوم ښيي او د امکان په صورت کې `failed` نښه ساتي. هغه DB مه کاروئ؛ بیا هڅه بل نوی نوم جوړوي. وسیله په اتومات ډول هېڅ DB نه حذفوي.

## ۵. تر حقیقي بېرته فعالولو مخکې عملي کتنه

۱. د جلا ډیټابېس `backuprestorejobs` حالت `verified` وګورئ.
۲. په جلا ازمایښتي سرور کې د همدې نسخې کوډ او خوندي تنظیمات وکاروئ؛ production تنظیمات مه اړوئ.
۳. که د اپلېکېشن کاري جریانونه ازمویئ، جلا DB هم replica set ته اړتیا لري. یوازې د restore لیکل په standalone MongoDB هم کېدای شي.
۴. د ازمایښتي سرور لپاره هماغه اصلي د نسخې signing key په خوندي ډول ورکړئ. AI او نور بهرني خدمتونه د DB برخه نه دي؛ اړتیا سره سم یې جلا تنظیم کړئ.
۵. په اډمین بیا Login وکړئ؛ د مریض، ډاکټر، عکس، نوبت، لاسلیک شوې نسخې تایید، درملو ذخیرې او تاریخچې څو بېلګې وګورئ.
۶. یوازې د مسؤل اډمین له ارزونې او ټاکلي درېدلو وخت وروسته د آنلاین سرور د `MONGO_URI` بدلولو پرېکړه وکړئ. دا وسیله د آنلاین سرور تنظیمات نه بدلوي. له بیک‌اپ وروسته نوي ثبت شوي معلومات په زاړه بیک‌اپ کې نشته؛ بې له پلان څخه بدلول یې له لاسه ورکولای شي.

## ۶. تخنیکي بهیر او محدودیتونه

- `GET /api/settings/backups`: یوازې اډمین ته وروستی چمتو شوی وخت او ثابت حدود ورکوي.
- `POST /api/settings/backups`: یوازې اډمین، اوسنی پاسورډ، جلا `backupPassword` او له ۲ تر ۳۰۰ تورو `reason` غواړي؛ query او اضافي فیلډونه نه مني.
- د ریکارډونو لوستل په یوه read-only snapshot transaction کې کېږي. د replica set پرته د غیرمنظمې کاپۍ پر ځای خطا ورکوي. د schema/index د بدلون پر مهال بیک‌اپ مه اخلئ؛ د جوړښت بدلون د فایل چمتو کول بندوي.
- د BSON ډولونو لپاره canonical Extended JSON، د حجم لپاره gzip، او د رمز لپاره د Node معیاري `scrypt` او `AES-256-GCM` کارول کېږي. هر فایل جلا salt او nonce لري؛ پاسورډ یا د archive محتوا په audit کې نه ساتل کېږي.
- فایل تر چمتو کېدو وروسته او تر لېږلو مخکې audit غواړي. که audit ونه لیکل شي، فایل نه خپرېږي. ټول ځوابونه `Cache-Control: no-store` لري.
- په هر سرور بهیر کې یو بیک‌اپ په یوه وخت او د هر اډمین لپاره په ساعت کې تر پنځو POST هڅو پورې. دا د څو سرورونو ګډ distributed محدودوونکی نه دی.
- تر **۲۰ MiB غیرکمپرس شوي archive**، **۵۰ زره ریکارډونو** او **۱۰۰ عادي collections** پورې؛ دا د کوچنۍ تعلیمي پروژې لپاره دی. له حد څخه لوړه اندازه نیمګړی فایل نه ورکوي. Views، time-series او نور نه ملاتړ شوي collection تنظیمات د اصلي MongoDB وسیلو بیک‌اپ غواړي.
- ورځنی مهالوېش، د زړو فایلونو اتومات حذف، point-in-time recovery او پر روان DB د restore API پکې نشته. اوونیز Google Drive upload جلا Apps Script کاروي؛ پورته تازه لارښود تعقیب کړئ. وړیا سرور د تلپاتې محلي ذخیرې پر ځای Drive کاروي.
- د `valid` فایل یا `verified` تخنیکي restore مانا د کلینیکي اعتبار تایید نه دی؛ د درملو قواعد او لاسلیکونه لا د پروژې تعلیمي محدودیتونه لري.

د تخنیکي طرحې سرچینې: [د MongoDB canonical Extended JSON](https://www.mongodb.com/docs/drivers/node/current/data-formats/extended-json/) او [د snapshot transactions قواعد](https://www.mongodb.com/docs/manual/core/transactions/).

## ۷. د دې پړاو ازموینې

د ۲۰۲۶-۱۲-۲۶ محلي تایید: **۱۲ د بیک‌اپ/restore ازموینې، ۲۷ اړوند Settings/Audit backend ازموینې او ۲۹ بېلابېلې browser ازموینې** بریالۍ شوې؛ frontend production build هم بریالی دی. د وروستي بڼیز سمون وروسته د بیک‌اپ اووه browser ازموینې بیا بریالۍ شوې. د build پخوانی لوی bundle خبر لا شته.

د بیک‌اپ ازموینې خپل موقتي MongoDB replica set او خیالي ریکارډونه کاروي؛ د کاروونکي DB او `.env` نه لولي. د غلط پاسورډ، خراب فایل، محدودو اجازو، د ناستې لغوه کېدو، ناکام audit، د اندازې حد، هممهاله ثبتونو، BSON ډولونو، انځورونو، اصلي password hashes، موجود لاسلیک د تایید، unique index او د CLI جلا restore حالتونه وازمویل شول. د حقیقي آنلاین معلوماتو بیک‌اپ یا د production DB بدلول په دې ازموینو کې نه دي شوي.
