# Hospital Digital Prescription Management System

د پوهنتون MERN پروژه؛ طبي demo معلومات simulated او د حقیقي درملنې لپاره نامناسب دي.

```text
Digital Prescription System/
  backend/
    controller/  HTTP handlers
    models/      MongoDB schemas
    routes/      API routes
    middleware/  Validation and access
    services/    Shared workflows, email and backup
    utils/       Time and chart calculations
    config/      Production hosting
    scripts/     Backup operator tools
    tests/       Backend automated checks
    docs/        Requirements and guides
  frontend/
    src/         React application code
    public/      Static favicon
    tests/       Browser and unit checks
```

دواړه برخې په هماغه GitHub repository کې دي. د ۲۰۲۶-۱۲-۰۳ frontend setup پخوانۍ
backend تاریخچه ساتلې او د backend فایلونه یې د repository دننه په backend/ prefix کې ثبت کړي دي.
د ۲۰۲۶-۱۲-۲۶ نوې غوښتنې له مخې دننه فایلونه د کار په فولډرونو کې منظم شول؛
دا د پخواني درې-folder/no-new-folder شرط ځای نیسي. npm کمانډونه لا هم له
`backend` او `frontend` څخه چلېږي. [د فولډرونو بشپړه نقشه](backend/docs/PROJECT_STRUCTURE_PS.md) وګورئ.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

[د frontend ساده لارښود](frontend/README.md)، build: `npm run build`.
کوچني Login/Signup فورمونه، د role له مخې Dashboard، ګډ Header، راټولېدونکی
Sidebar، My account او د ناروغانو ثبت، لټون، کتنه او سمون شته. د معلوماتو لپاره backend هم چالان کړئ.
د ډاکټرانو لېست، پروفایل، د Admin له خوا د Doctor حساب جوړول او د پروفایل سمون هم شته.
اډمین او خپل ډاکټر د اوونیزو کاري وختونو د زیاتولو، سمون او پاکولو فورمه هم لري.
د ملاقاتونو ثبت، خالي وختونه، فلټرونه، حالت بدلول، د وخت انتقال او تاریخچه هم شته.
ډاکټر د خپلو ملاقاتونو طبي یادښتونه ثبت، سم او وروستي کوي؛ تړلې اصلاح او خپله لیکلې د ناروغ تاریخچه هم ګوري.
د روان ملاقات ډاکټر د ناروغ حساسیتونه ثبت، ارزوي او له دلیل سره سموي؛ پخوانۍ تاریخچه او اختیاري ازمایښتي ingredient mapping هم ګوري.
د دواوو او اجزاوو ازمایښتي فهرست، لټون، فلټرونه، ثبت، جزئیات او د دوا version لرونکی سمون هم شته؛ ډاکټر یې یوازې فعالې دواوې لولي.
د خپل روان ملاقات ډاکټر له Catalog څخه structured prescription Draft جوړوي او د revision په وسیله یې سموي؛ د نسخو لېست، د ناروغ فلټر او د پخوانیو ریکارډونو کتنه هم شته.
د خپل Draft لپاره د حساسیت او تعامل خوندي شوې ازمایښتي ارزونه، جلا خبرداري، coverage او د زړو پایلو پېژندنه هم شته؛ دا د واقعي طبي خوندیتوب تایید نه دی.
د بشپړې clear ارزونې وروسته د څرګندې موافقې او پاسورډ په تایید تعلیمي لاسلیک، ثابت مقدارونه او د سرور د لاسلیک د بشپړتیا تصدیق هم شته؛ دا قانوني clinical لاسلیک نه دی.
د خپل signed نسخې په دلیل لغوه کول او د روان ملاقات له لارې تړلې اصلاحي Draft جوړول هم شته؛ اصلي محتوا ساتل کېږي او له دوا ورکولو وروسته سرور دا عملیات ردوي.
د دوو خیالي اجزاوو د تعامل ثابت قواعد، د جز له مخې فلټر، ثبت او جزئیات هم شته؛ Doctor یې یوازې لولي او قواعد د واقعي طبي خوندیتوب ثبوت نه دي.
د درملتونونو لټون، ثبت، د اړیکو سمون، تایید/ځنډول او د مناسب درمل جوړوونکي غړیتوب ورکول/لغوه کول هم شته؛ اداري بدلونونه دلیل او ګډ version کاروي.
د خپل ډاکټر له خوا یوه تایید شوي فعال درملتون ته د لاسلیک شوې نسخې لېږل، هماغه requestId سره بیا هڅه، scoped لېست، فلټرونه او د ثابت signed snapshot کتنه هم شته.
اړوند Pharmacist نسخه ترلاسه، مني یا ردوي او له مناسب موجود batch څخه جزوي/بشپړه دوا ورکوي؛ مقدارونه، version، خوندي replay او د دوا ورکولو ثابت تاریخچه شته.
د Inventory مخ هم د مجاز Admin/Pharmacists لپاره د batch ثبت، دقیق expiry، version لرونکی stock adjustment، summary او immutable movement history لري؛ د نامعلومې پایلې retry هماغه UUID/body ساتي.
Navbar، د Light/Dark بڼې ساتل او English، پښتو، دري ژبې شته؛ د ژبې په بدلېدو ترتیب ثابت پاتې کېږي.

## Backend

په جلا terminal کې:

```powershell
cd backend
npm install
npm start
```

[د backend setup](backend/README.md) او [اوسنی API حالت او محدودیتونه](backend/docs/BACKEND_STATUS.md).
رازونه په خپل ignored backend/.env کې تنظیم کړئ؛ frontend ته server secrets مه لېږئ.
د transaction لرونکو backend عملیاتو لپاره MongoDB replica set ضرور دی.

د تازه clone په وخت backend فایلونه د repository د root پر ځای په backend/ کې دي؛
npm commands له اړوند فولډر څخه وچلوئ. Git commands د workspace له root څخه چلېږي.
