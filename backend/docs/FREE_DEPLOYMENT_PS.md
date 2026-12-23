# په Render کې د ازمایښتي سیستم وړیا خپرول

دا لارښود د همدې repository لپاره دی. React او Express په یوه Render Web
Service کې چلېږي؛ MongoDB Atlas معلومات ساتي. نوی source فولډر ته اړتیا نشته.
دا د تعلیمي ازموینې خپرول دي؛ یوازې خیالي ناروغان او ازمایښتي معلومات وکاروئ.

## د ۲۰۲۶-۱۲-۲۳ بشپړه شوې خپرونه

- آنلاین سیستم: https://bost-lt3e.onrender.com
- چمتووالی: https://bost-lt3e.onrender.com/healthz
- Render Free Web Service او موجود Atlas Free/M0 cluster کارول شوي دي.
- د کاروونکي په غوښتنه د خدمت نوم `bost` دی. د موجود خدمت نوم بدلولو
  پخوانی لینک بدل نه کړ؛ نو په همدې نوم نوی Free خدمت خپور شو. Render ورته
  `bost-lt3e.onrender.com` پته وټاکله؛ عین `bost.onrender.com` پته نه ده ورکړل شوې.
  پخوانی https://hospital-rx-demo.onrender.com هم لا فعال دی. دواړه خدمتونه
  هماغه آنلاین DB کاروي؛ معلومات بیا نه دي کاپي شوي. په نوي لینک کې بیا Login وکړئ.
- د کاروونکي په څرګنده غوښتنه ټول اوسني محلي ازمایښتي معلومات جلا
  `hospital_rx_demo` ډیټابېس ته کاپي شول. د ۲۴ collections د اسنادو محتوا
  له سرچینې سره پرتله او تایید شوه؛ ټول ۲۹ ریکارډونه انتقال شول.

| برخه | انتقال شوي ریکارډونه |
| --- | --- |
| کاروونکي | ۶ |
| ناروغان | ۶ |
| ډاکټران | ۲ |
| ملاقاتونه | ۲ |
| نسخې | ۱ |
| درملتونونه | ۱ |
| پیغامونه | ۱۰ |
| د روغتون تنظیمات | ۱ |

حسابونه په خپلو اوسنیو ایمیلونو، پاسورډونو او ټاکل شوو رولونو ننوځي.
Password hashes، ObjectId اړیکې، انځورونه او د نسخې اصلي signing key ساتل
شوي دي. د دې خپرونې لپاره bootstrap فعال نه دی، ځکه موجود حسابونه انتقال شول.
د محلي `.env` اتصال نه دی بدل شوی. له انتقال وروسته محلي او آنلاین DB
جلا دي؛ په یوه کې نوی ثبت په خپله بل ته نه انتقالېږي.

اته آنلاین HTTP/API checks بریالي شول: حقیقي password Login، session
restoration، د Login وروسته Dashboard API، د patient لپاره د admin لارې
منع، Logout او د session رد، د React مستقیم لینک او JavaScript asset، د
انتقال شوي نوم/لوګو لوستل او د نامعلوم API لپاره JSON 404. د دې checks
موقتي خیالي حساب او session پاک شول. د ټولو روغتوني کاري جریانونو بشپړه
آنلاین ارزونه لا جلا عملي ازموینه غواړي.

لاندې ګامونه د راتلونکې نوې خپرونې یا بیا تنظیم لپاره ساتل شوي دي.

د `bost` خپرونې لپاره پنځه پټ/عمومي environment تنظیمات له پخواني خدمت سره
پرتله او برابر وو؛ Free پلان او د Atlas مجاز outbound IP ranges هم تایید شول.
د نوي لینک DB health، Login پاڼه، بې token د API منع، مستقیم SPA لینک او
JavaScript فایل، له پخواني خدمت سره برابر branding او د نامعلوم API JSON 404
بریالي وو. د نوم د دې بدلون لپاره نوی ازمایښتي حساب یا DB ریکارډ نه دی جوړ شوی؛
د غوښتنلیک کوډ نه دی بدل شوی او بشپړ test suite بیا نه دی چلول شوی.

## ۱. حسابونه او جلا ډیټابېس

1. په https://dashboard.render.com/register کې د GitHub له لارې حساب جوړ کړئ.
2. په خپل MongoDB Atlas حساب کې Free cluster وکاروئ؛ paid upgrade مه ټاکئ.
3. د ازموینې لپاره د `hospital_rx_demo` په نوم جلا ډیټابېس وکاروئ. موجود محلي
   معلومات په خپله نه انتقالېږي او پخواني ډیټابېس ته بدلون نه ورکوو.
4. په Atlas کې Database Access ته لاړ شئ؛ د دې ازمایښتي ډیټابېس لپاره DB user
   جوړ کړئ او یوازې د همدې ډیټابېس read/write اجازه ورکړئ.
5. د cluster د Connect → Drivers برخه کې connection string واخلئ. خپل DB
   user/password او `/hospital_rx_demo` پکې وټاکئ. که password ځانګړي توري
   لري، د URI لپاره یې percent-encode کړئ. `<password>` تش ځای مه پرېږدئ.
6. دا بشپړ connection string یوازې د Render د `MONGO_URI` په پټ تنظیم کې
   دننه کېږي؛ GitHub، عکس یا چټ ته یې مه لېږئ.

د دې پروژې transactions د replica set غوښتنه کوي. Atlas cluster وکاروئ؛
یوازې د محلي standalone MongoDB ادرس بدلول یې transactions نه فعالوي.

## ۲. د نسخو د لاسلیک کیلي

په خپل کمپیوټر کې په Terminal کې دا قومانده وچلوئ:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

دا د ۶۴ hexadecimal تورو نوې تصادفي کیلي جوړوي. ارزښت یې په Render کې د
`PRESCRIPTION_SIGNING_KEY_V1` لپاره دننه او شخصي خوندي وساتئ. په چټ یا Git
کې یې مه خپروئ. په هر deploy کې کیلي مه بدلوئ؛ پخوانۍ لاسلیک شوې نسخې
د تایید لپاره هماغه کیلي غواړي. د پخواني DB د انتقال په صورت کې د هغه DB
اصلي signing key هم ضرور ده؛ نوې کیلي پخواني لاسلیکونه نه تاییدوي.

## ۳. Render Blueprint

1. په Render Dashboard کې New → Blueprint وټاکئ.
2. دا repository ورسره ونښلوئ:
   `hayatullah-zaland/hospital-digital-prescription-system`.
3. Branch باید `main` او Blueprint Path باید `render.yaml` وي.
4. Blueprint یو Web Service جوړوي. د `plan: free` حالت تایید کړئ؛ paid
   خدمت یا جلا Render database ته اړتیا نشته.
5. لاندې ارزښتونه په Render کې دننه کړئ:

| نوم | څه پکې دننه شي |
| --- | --- |
| `MONGO_URI` | د Atlas بشپړ connection string، د جلا ازمایښتي DB سره |
| `PRESCRIPTION_SIGNING_KEY_V1` | د پورته قوماندې ۶۴ توري شخصي کیلي |
| `BOOTSTRAP_ADMIN_NAME` | د لومړي اډمین نوم، له ۲ تر ۱۰۰ تورو |
| `BOOTSTRAP_ADMIN_EMAIL` | د لومړي اډمین ایمیل |
| `BOOTSTRAP_ADMIN_PASSWORD` | نوی شخصي پاسورډ؛ لږ تر لږه ۱۲ توري، تر ۷۲ UTF-8 bytes |

`JWT_SECRET` په Render کې په خپله تصادفي جوړېږي. `NODE_ENV=production`
او `NODE_VERSION=24` په Blueprint کې ټاکل شوي. `PORT` خپله Render ورکوي.
پټ ارزښتونه په `render.yaml` کې نشته.

که د نوي حساب GitHub اجازه غواړي، یوازې دې repository ته اړینه اجازه ورکړئ.
د حساب جوړول، شخصي پاسورډ داخلول او د حساب شرایط منل د حساب خاوند کوي.

## ۴. Atlas ته د Render شبکې اجازه

1. د جوړ شوي Render خدمت په Dashboard کې Connect → Outbound ته لاړ شئ؛
   د دې خدمت Outbound IP ranges کاپي کړئ.
2. په Atlas کې Network Access → IP Access List ته لاړ شئ.
3. هماغه د Render ranges ورزیات کړئ او د ثبت بشپړېدو ته انتظار وکړئ.
4. بېرته Render ته لاړ شئ؛ که لومړنی deploy د connection له امله ناکام شوی
   وي، Manual Deploy → Deploy latest commit وټاکئ.

د خپل کمپیوټر د IP اجازه په خپله Render ته اجازه نه ورکوي. د ټولې انټرنېټ
شبکې پر ځای د Render اړوند ranges ثبت کړئ.

## ۵. Build او Start

Blueprint لاندې قوماندې لري؛ Root Directory تش پرېږدئ، یعنې repository root:

Build Command:

```sh
npm ci --prefix backend --omit=dev && npm ci --prefix frontend --include=dev && npm run build --prefix frontend
```

Start Command:

```sh
npm start --prefix backend
```

Health Check Path: `/healthz`

React build د `frontend/dist` دننه جوړېږي او Express یې په هماغه ادرس وړاندې
کوي. `/api` هماغه Backend ته ځي؛ جلا CORS یا Vite proxy ته اړتیا نه لري.
په آنلاین سیستم کې `npm run dev` نه کارېږي.

## ۶. لومړی اډمین او لومړی Login

1. د Render د Live حالت ته انتظار وکړئ او ورکړل شوی HTTPS لینک پرانیزئ.
2. په Login کې خپل پورته ایمیل او پاسورډ ولیکئ.
3. Account role کې `Hospital administrator` وټاکئ او Sign in وکړئ.
4. اډمین یوازې د سرور د startup پر مهال او یوازې هغه وخت جوړېږي چې په
   `users` کې هیڅ حساب نه وي. عامه Signup بېرته نه ده پرانیستل شوې.
5. د بیا deploy پر مهال موجود حسابونه، پاسورډونه او رولونه نه بدلېږي.
6. له بریالي لومړي Login وروسته په Render Environment کې درې
   `BOOTSTRAP_ADMIN_*` ارزښتونه لرې او Save, rebuild, and deploy وکړئ.
   په DB کې جوړ شوی اډمین پاتې کېږي. `MONGO_URI`، `JWT_SECRET` او signing
   key مه لرې کوئ. وروسته نور کاروونکي د Users له برخې جوړېږي.

که موجود ازمایښتي DB حسابونه ولري، bootstrap نوی اډمین نه جوړوي او نه د
موجود حساب پاسورډ بدلوي؛ د هماغه DB د موجود اډمین معلومات وکاروئ.

## ۷. آنلاین ازموینه

په دې ترتیب ازموینه وکړئ:

1. Login، Dashboard او د پاڼې Refresh؛ باید ناسته او پاڼه پاتې شي.
2. My account کې نوم/انځور بدل کړئ؛ بیا Refresh وکړئ.
3. د Users له لارې خیالي receptionist، doctor او pharmacist جوړ کړئ.
4. خیالي ناروغ، د ډاکټر پروفایل، کاري وخت او ملاقات ثبت کړئ.
5. د ډاکټر له حسابه ملاقات پیل، طبي ریکارډ او د کتلاګ نسخه جوړه کړئ.
6. د ازمایښتي safety check، academic signing او pharmacy transmission
   جریان وازمایئ؛ بیا inventory او dispensing وګورئ.
7. د دوو جلا حسابونو ترمنځ Messages او خبرتیاوې وګورئ.
8. Logout او بیا Login وکړئ؛ مستقیم `/patients` لینک او Refresh هم وازمایئ.
9. Render کې بیا Deploy وکړئ؛ ثبت شوي معلومات باید په Atlas کې پاتې وي.

د تداخل او حساسیت اوسني قواعد simulated دي؛ د حقیقي درملنې معیار نه دي.

## ۸. وړیا خدمت او عامې ستونزې

- Free خدمت له ۱۵ دقیقو بې‌فعالیتۍ وروسته ویده کېږي. لومړی د سیستم اصلي
  لینک پرانیزئ او د سرور چالانېدو ته شاوخوا یوه دقیقه انتظار وکړئ؛ بیا Login وکړئ.
- Free خدمت Shell او one-off job نه لري؛ ځکه لومړنی اډمین د کنټرول شوي
  startup له لارې جوړېږي.
- معلومات په Atlas کې ساتل کېږي. د Render په محلي فایلونو تکیه مه کوئ.
  د پروفایل اوسني کوچني انځورونه له مخکې په MongoDB کې ساتل کېږي.
- `Server startup failed`: `MONGO_URI`، Atlas DB user/password، Network
  Access، `JWT_SECRET` او د bootstrap درې ارزښتونه وګورئ.
- `Invalid email, password or role`: ایمیل، پاسورډ او ټاکل شوی رول وګورئ.
- `429`: د یوه IP له مخې په ۱۵ دقیقو کې تر ۲۰ Login هڅو محدودیت دی.
- `/healthz` که `503` ورکړي، DB connection چمتو نه دی. `200` یوازې د
  application/DB چمتووالی ښيي؛ د ټولو modules بشپړه ازموینه نه ده.
- وړیا hosting د AI خدمت وړیا اعتبار نه درکوي. Chatbot محلي لارښود ساتي؛
  د بهرني AI لپاره جلا فعال خدمت او د هغه خپل limits/لګښتونه پلي کېږي.
- د وړیا حساب bandwidth/build limits هم شته. د Free پلان او usage حالت وګورئ؛
  د دې لارښود لپاره paid upgrade ته اړتیا نشته.

## ۹. محلي اړوند ازموینې

لومړی په `frontend` کې `npm run build`، بیا په `backend` کې
`node --test deployment.test.js` وچلوئ. دا جلا موقتي MongoDB کاروي؛ `.env`
او ستاسې اصلي DB نه لولي. Production route، assets، health، اډمین جوړول،
Login، د موجود حساب ساتنه او د Login محدودیت ازمويي.

## رسمي سرچینې

- [Render Node/Express](https://render.com/docs/deploy-node-express-app)
- [Render Blueprint](https://render.com/docs/blueprint-spec)
- [Render Free limits](https://render.com/docs/free)
- [Render Outbound IP addresses](https://render.com/docs/outbound-ip-addresses)
- [Atlas IP Access List](https://www.mongodb.com/docs/atlas/security/add-ip-address-to-list/)
