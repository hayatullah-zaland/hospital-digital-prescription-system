# د پروژې د فولډرونو ساده لارښود

نېټه: ۲۰۲۶-۱۲-۲۶

د کاروونکي په نوې غوښتنه فایلونه د کار له مخې منظم شول. پخوانی د نویو فولډرونو بندیز بدل شو.
د اپلېکېشن منطق، API ادرسونه، ډیټابېس، ژبې او ظاهري بڼه د دې تنظیم له امله نه بدلېږي.

## Frontend

```text
frontend/
  src/
    App.jsx           د پاڼو لارې
    main.jsx          د React پیل
    components/       ګډې فورمې، کارتونه، جدولونه او navbar
    contexts/         حساب، ژبه، بڼه او د روغتون نښه
    pages/            د سیستم بشپړې پاڼې
    api/              http.js؛ د API اړیکه
    utils/            د معلوماتو بڼه، ثابت نومونه او مرستندویه دندې
    locales/          انګلیسي، پښتو او دري ژباړې
    styles/           عمومي CSS او د نسخې چاپ بڼه
    assets/fonts/     Bahij Zar فونټونه او د سرچینې یادښت
  public/             ثابت favicon.svg
  tests/
    e2e/              Playwright ازموینې او browserTest.js
    unit/             د Node کوچنۍ ازموینې
  index.html          د براوزر د پیل فایل
  package.json        npm کمانډونه او dependencies
  vite.config.js      Vite او د API proxy تنظیم
  playwright*.js      د براوزر ازموینو تنظیم
  README.md           د frontend لارښود
```

`npm run dev` او `npm run build` لا هم د frontend له اصلي فولډر څخه چلېږي.
په `src/pages` کې د پاڼې فایل، په `src/components` کې یې تکرارېدونکې فورمه پیدا کولای شې.
په `src/api/http.js` کې ګډ Axios شته؛ پاڼې د هماغه له لارې مستقیم GET/POST/PATCH غوښتنې کوي.
`utils` کې طبي ارزښتونه نه ژباړل کېږي؛ د interface ژباړې په `locales` کې دي.
د `dist` او `node_modules` فولډرونه د build/npm تولید دي؛ source code پکې مه لیکئ.
د براوزر په ازموینو کې جعلي API فلټر یوازې د سرور اصلي `/api/` ادرسونه نیسي؛
پراخ `**/api/**` مه کاروئ، ځکه د `/src/api/http.js` سرچینه هم نیسي.

## Backend

```text
backend/
  server.js           DB سره نښلول او سرور پیل
  app.js              Express middleware او API routes
  models/             د MongoDB ریکارډونو جوړښت
  routes/             د API ادرسونه او مجاز رولونه
  controller/         HTTP غوښتنه، اجازه او ځواب
  middleware/         validation، authentication او د ریکارډ لاسرسی
  services/           ګډ کاري منطق، ایمیل، بیک‌اپ او لاسلیک
  utils/              د وخت او dashboard ساده محاسبې
  config/             د frontend production hosting تنظیم
  scripts/            restoreBackup.js او د Google Drive بیک‌اپ قالب
  tests/              د API، بیک‌اپ، خپرولو او سکرېپټ ازموینې
  docs/               اړتیاوې، پلان، API لارښودونه او د کارونې ګامونه
  package.json        npm کمانډونه او dependencies
  .env                شخصي تنظیمات؛ Git ته نه ځي
```

`npm start` او `npm run dev` د backend له اصلي فولډر څخه هماغسې چلېږي.
`npm test` د backend ازموینې چلوي؛ د یوې برخې لپاره `node --test tests/FILE.test.js` وکاروئ.
د لږې حافظې پر کمپیوټر بشپړې ازموینې په `node --test --test-concurrency=1` په نوبت چلولای شئ.
د بیک‌اپ کمانډونه هماغه `npm run backup:check -- "file.hrxbackup"` او
`npm run backup:restore -- "file.hrxbackup"` دي؛ اوس فایل په `scripts` کې دی.
د بېرته راګرځولو لپاره جلا پاسورډ/هدف DB لا هم ضروري دي؛ [لارښود](BACKUP_RECOVERY_PS.md) تعقیب کړئ.

`tests/browserTestServer.js` یوازې د browser حقیقي ازموینو لپاره خپل موقتي DB جوړوي؛
عادي production server دا فایل نه import کوي. حقیقي آنلاین ازموینې په اوتومات ډول نه چلېږي.
د Google په حساب کې مخکې نصب شوی سکرېپټ نه بدلېږي؛ API ادرسونه او پټ تنظیمات هماغه دي.

## د فایل موندلو بېلګې

| کار | فایل |
| --- | --- |
| د مریض پاڼه | `frontend/src/pages/PatientsPage.jsx` |
| د مریض فورمه | `frontend/src/components/PatientForm.jsx` |
| ژباړې | `frontend/src/locales/translations.js` |
| د API اړیکه | `frontend/src/api/http.js` |
| د مریض API | `backend/controller/patientController.js` |
| د معلوماتو جوړښت | `backend/models/Patient.js` |
| د بیک‌اپ منطق | `backend/services/databaseBackup.js` |
| د بیک‌اپ راګرځول | `backend/scripts/restoreBackup.js` |
| د Google بیک‌اپ قالب | `backend/scripts/weeklyBackupGoogleDrive.gs` |
| د بیک‌اپ ازموینه | `backend/tests/databaseBackup.test.js` |

Git لا هم د ټول workspace په root کې دی؛ frontend او backend دواړه هماغه repository ته ځي.
د source فایلونو له انتقال وروسته import، CSS font URL، HTML entry، test config، د server فایل URL
او عملیاتي کمانډونه ورسره نوي شوي دي.

## د تنظیم تایید

۲۳۳ فایلونه انتقال شول؛ ۱۲۰۵ import او فایل لارې وکتل شوې او ورکه لاره ونه موندل شوه.
۵۷۹ backend، ۷ frontend unit، ۴۹ ټاکلې mock/browser او ۱۱ حقیقي محلي browser→API→DB
ازموینې بریالۍ شوې. په حقیقي کتنه کې بشپړ تعلیمي نسخې/درملتون بهیر او د حساسیت/تعامل
خبرداری هم شامل وو. د زړو ازموینو د موبایل منیو، Audit عنوان او له ثبت وروسته لېست ته
د تګ تمې د اوسني interface له مخې برابرې شوې؛ د اپلېکېشن منطق نه دی بدل شوی.
frontend production build بریالی دی؛ د لوی bundle پخوانی خبر لا شته.
دا ټاکلې frontend کتنې دي؛ د ۵۶۳ ټولو mock/browser ازموینو بشپړ تکرار نه دی شوی.
