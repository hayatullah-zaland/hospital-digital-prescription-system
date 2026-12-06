# د Frontend پیل

React، JavaScript، Vite او Tailwind CSS. د کاروونکي د ۲۰۲۶-۱۲-۰۳ غوښتنې له مخې
Tailwind د پخوانۍ plain CSS پرېکړې پر ځای وکارول شو. DaisyUI نه کاروو.
د ۲۰۲۶-۱۲-۰۵ غوښتنې له مخې یوازې درې source فولډرونه کاروو:
`components`، `contexts` او `pages`. نور source یا nested فولډرونه نه جوړوو.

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

- Email/password فورم، React Hook Form او Zod validation.
- د password ښکاره کول او پټول، loading او د خطا پیغامونه.
- Login: `POST /api/auth/signin`؛ role له backend راځي، په Login کې نه ټاکل کېږي.
- د حساب خوندي پاڼه: `GET /api/auth/me` نوم، email او role ښيي.
- Logout: `POST /api/auth/logout` اوسنی server session بندوي.
- `401` ختم یا باطل session پاکوي او Login ته مو بیايي.
- د حساب د لوستلو او Logout د شبکې خطا بیا هڅه کېدای شي.
- Signup: `POST /api/auth/signup` نوم، email، password او ټاکلی role لېږي؛
  بریالی ثبت Login ته لینک ښيي او په خپله Login نه کوي. د role انتخاب د موجود
  backend پخوانۍ پرېکړه تعقیبوي؛ default یې patient دی.

Token یوازې په JavaScript حافظه کې دی؛ localStorage/sessionStorage ته نه ځي.
له refresh یا د tab له بندېدو وروسته بیا Login پکار دی؛ پخوانی server session
تر خپل expiry پورې پاتې کېدای شي. د Login token عمر په backend کې یو ساعت دی.
که Logout ناکام شي، خطا ښودل کېږي او بیا هڅه کولای شئ؛ بریالی Logout یې session بندوي.
د frontend route ساتنه د server د permission بدیل نه ده؛ backend اصلي اجازه چک کوي.

اوس Dashboard، password recovery، patient management او dark mode نه دي جوړ شوي.
دا یوازې د authentication لومړۍ برخه ده. د production لپاره frontend hosting باید
SPA fallback او د `/api` reverse proxy هم تنظیم کړي؛ د Vite proxy یوازې development دی.

```powershell
npm run build
npm run preview
```

Build د Vite له لارې dist جوړوي. node_modules، dist او پټ env فایلونه Git کې نه ساتو.
Node.js باید د package.json د engines شرط پوره کړي؛ دا نصب په Node 24 کې ازمویل شوی.

## فایلونه

- `index.html`: د browser لومړنی HTML او root.
- `main.jsx`: React پیلوي او CSS رااخلي.
- `App.jsx`: د Login او حساب routes.
- `http.js`: ګډ Axios client، `/api` او ۱۵ ثانیې timeout.
- `components/Brand.jsx`: د پروژې نوم او نښه.
- `components/AuthCard.jsx`: د Login او Signup ګډ کوچنی کارت.
- `components/Header.jsx`: سرلیک، Logout او د هغې خطا.
- `components/AppLayout.jsx`: د خوندي پاڼو ګډ Header او راټولېدونکی Sidebar؛
  په موبایل کې menu یې خلاصوي او د My account له ټاکلو وروسته بندېږي.
- `roles.js`: د حساب د roleونو ګډ ښودنیز نومونه.
- `components/ProtectedRoute.jsx`: مېلمه کاروونکی Login ته لېږي.
- `contexts/AuthContext.jsx`: په ګډه user، Login، Logout او باطل session اداره کوي.
- `pages/LoginPage.jsx`: د ننوتلو فورم او validation.
- `pages/SignupPage.jsx`: د حساب ثبت، validation، د تکراري email خطا او بریالی پیغام.
- `pages/AccountPage.jsx`: له backend څخه د خپل حساب معلومات.
- `index.css`: Tailwind import او د پروژې primary/secondary رنګونه.
- `vite.config.js`: د React او Tailwind Vite plugins.
- `package.json` او `package-lock.json`: dependencies، دقیق حل شوي versions او npm commands.

## چټکه ازموینه

۱. په browser کې `/` خلاص کړئ؛ له Login پرته باید `/login` ته لاړ شي.
۲. تش فورم او ناسم email وازمویئ؛ validation باید ښکاره شي.
۳. د خپل موجود حساب ناسم password وکاروئ؛ خطا باید راشي.
۴. سم email/password وکاروئ؛ د حساب معلومات او حقیقي role باید ښکاره شي.
۵. Sign out وکړئ؛ بیا باید Login ووینئ. Refresh هم بیا Login غواړي.

`npm run test:auth` د همدې برخې browser tests چلوي. دا په Windows کې نصب شوی
Microsoft Edge کاروي؛ له عادي database سره نه نښلي او د auth خیالي API ځوابونه کاروي.
پایلې او screenshots په OS temporary directory کې ساتل کېږي؛ نوی project فولډر نه جوړېږي.
د اصلي MongoDB سره بشپړ end-to-end جریان په پورته لاسي ګامونو جلا ازمویل کېږي.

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
