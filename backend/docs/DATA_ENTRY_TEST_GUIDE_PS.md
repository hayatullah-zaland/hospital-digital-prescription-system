# د معلوماتو ثبت او ازموینې بشپړ لارښود

Hospital Digital Prescription Management System

ژبه: پښتو | د لارښود نېټه: ۲۰۲۶-۱۲-۱۹

دا لارښود درته ښيي چې سیستم له پیله څنګه چالان کړې، حسابونه او معلومات څنګه ثبت کړې، او د ناروغ له ثبت څخه تر نسخې او درملو سپارلو پورې هر ګام څنګه وازمویې. د پاڼو او تڼیو انګلیسي نومونه هم لیکل شوي، څو په سیستم کې یې ژر پیدا کړې.

ټول نومونه، حسابونه، مواد، دواوې او طبي متنونه خیالي دي. د تعامل، حساسیت او لاسلیک برخې تعلیمي ازموینې دي؛ د حقیقي ناروغ د درملنې یا قانوني طبي تایید لپاره نه کارېږي. حتی د `clear` پایله یوازې د همدې محدودو خیالي معلوماتو نتیجه ده.

دا سند د موجود کوډ او API لارو له مخې برابر شوی. د سند جوړول ستا په اصلي database کې د دې ټولو ګامونو د اجرا معنا نه لري. د ازموینې پر مهال خپله پایله په وروستي چک لېست کې ولیکه.


دا تازه نسخه د خپل پروفایل او عکس ساتل، پاسورډ بدلول، د اډمین reset/delete، داخلي Messages، وروستی Sidebar او د هر رول جلا ازموینې هم لري. د سند اصلي موخه عملي entry او ستا د حقیقي پایلو ثبت دی.

# ۱. د کار نقشه او د لارښود کارول

اصلي جریان په دې ترتیب ترسره کړه:

۱. سرورونه چالان کړه او Admin ته ننوځه.
۲. نور حسابونه، ناروغ او د ډاکټر مسلکي پروفایل ثبت کړه.
۳. خیالي مواد، دواوې، د تعامل قاعده او درملتون چمتو کړه.
۴. Pharmacist ته غړیتوب ورکړه او ذخیره ثبت کړه.
۵. ملاقات ثبت، ناروغ حاضر او معاینه پیل کړه.
۶. حساسیت، طبي یادښت او نسخه ثبت کړه.
۷. نسخه وڅېړه، تعلیمي لاسلیک پرې وکړه او درملتون ته یې ولېږه.
۸. Pharmacist نسخه ومني، لومړی یوه برخه او بیا پاتې درمل وسپاري.
۹. Patient خپل معلومات وګوري؛ Admin راپورونه او تاریخچه وڅېړي.

هره برخه درې شیان لري: د کار رول، د داخلولو معلومات، او د بریا نښه. که یو ګام ناکام شو، بل ته مه ځه؛ د خطا لامل حل کړه.

د لومړۍ ازموینې لپاره ژبه English وساته، ځکه د تڼیو نومونه په همدې بڼه لیکل شوي. وروسته یې په پښتو او دري هم وازمویه. د PDF د اړخیزو نښو له لارې هم فصلونو ته تللای شې.

حسابونه په یوه browser کې وار په وار Sign out او Sign in کړه. که په جلا کړکیو کې هممهاله کار کوې، جلا browser profile یا private window وکاروه؛ عادي tabs د همدې سایټ localStorage شریکوي.

# ۲. سرورونه او لومړنی چمتووالی

د Backend لپاره یو Terminal پرانیزه:

```powershell
cd 'E:\Digital Prescription System\backend'
npm install
npm run dev
```

تمه: د MongoDB د نښلېدو او په `5000` پورټ د سرور پیغام ښکاره شي. په browser کې لاندې پته د سرور د چالانېدو ساده چک دی؛ دا د ټولو ماډلونو بشپړه ازموینه نه ده.

```text
http://localhost:5000/
```

د Frontend لپاره بل Terminal:

```powershell
cd 'E:\Digital Prescription System\frontend'
npm install
npm run dev
```

د Vite ښودل شوې پته پرانیزه؛ عموماً دا وي:

```text
http://localhost:5173
```

که dependencies مخکې نصب وي، هر ځل `npm install` ته اړتیا نشته. یوازې سرورونه چالان کړه. که Vite ووایي چې بل dev process روان دی، موجوده ښودل شوې پته وکاروه؛ د هماغې پروژې دوهم سرور بې ضرورته مه چلوه.

Frontend د `/api` غوښتنې Backend ته لېږي. که پاڼه خلاصېږي خو معلومات نه راځي، لومړی Backend Terminal وګوره. د اصلي معلوماتو پاکول د سرور د ستونزې حل نه دی.

# ۳. د بشپړ جریان تخنیکي شرطونه

په خپل موجود، له Git څخه پټ `backend/.env` کې لاندې نومونه تنظیمېږي. دا بېلګه ده؛ حقیقي ارزښتونه له خپل تنظیم څخه اخله:

```dotenv
MONGO_URI=YOUR_REPLICA_SET_CONNECTION_STRING
JWT_SECRET=YOUR_PRIVATE_AUTH_SECRET
PRESCRIPTION_SIGNING_KEY_V1=YOUR_PRIVATE_64_HEX_CHARACTERS
```

د signin لپاره MongoDB او `JWT_SECRET` پکار دي. د تعلیمي لاسلیک لپاره جلا او ثابت `PRESCRIPTION_SIGNING_KEY_V1` پکار دی. د signing key د جوړولو لپاره دا قومانده په خپل Terminal کې چلولای شې:

```powershell
node -p "require('crypto').randomBytes(32).toString('hex')"
```

جوړ شوی key یوازې په local `.env` کې وساته. هر ځل یې مه بدلوه؛ د پخوانیو لاسلیکونو تصدیق له همدې key سره تړاو لري. دا د JWT secret پر ځای مه کاروه. د تنظیم له بدلون وروسته Backend بیا چالان کړه.

Transmission، inventory لیکنې، dispensing او د Portal اړوندې لیکنې د MongoDB transaction ملاتړ غواړي. ستا MongoDB باید په رښتیا replica set وي، یا دې مناسب Atlas deployment وي. یوازې د connection string په پای کې د `replicaSet` لیکل standalone سرور نه بدلوي.

که transaction ته اړوند `503` راځي، د database deployment او signing key چمتووالی وګوره. په دې لارښود کې اصلي database نه ړنګېږي او نه په اتومات بدلېږي. د روزنې لپاره جلا database غوره کړه او اصلي رازونه PDF، screenshot یا GitHub ته مه نقلوه.

# ۴. د ازموینې حسابونه او د ID توپیر

لاندې ایمیلونه یوازې د همدې خیالي تمرین لپاره دي. د مثالونو پاسورډ `ExamplePassphrase123!` دی؛ دا ستا حقیقي پاسورډ نه دی او په عام استعمال کې یې مه کاروه.

| رول | خیالي ایمیل |
| --- | --- |
| hospital_admin | admin.demo@example.test |
| receptionist | reception.demo@example.test |
| doctor | doctor.demo@example.test |
| hospital_pharmacist | pharmacy.demo@example.test |
| external_pharmacist | external.demo@example.test |
| patient | patient.demo@example.test |

`User` د ننوتلو حساب دی. `Patient` د ناروغ د ثبت ریکارډ دی. `Doctor` مسلکي پروفایل دی. یو حساب جوړول په خپله د ناروغ ریکارډ یا د ډاکټر پروفایل نه جوړوي.

د ډاکټر لپاره `doctorUserId` د doctor حساب ID دی؛ د Doctor پروفایل `_id` ورسره مه ګډوه. د ملاقات `patientId` د Patient ریکارډ ID دی؛ د Patient د login حساب ID نه دی.

د نوي ریکارډ ID له API ځواب یا د جزئیاتو د پاڼې له پته وساته. نوم، ایمیل او ID یو شی نه دي. په Postman کې د مثال ځایناستي، لکه `PATIENT_ID`، د خپل ترلاسه کړي ID په ارزښت بدل کړه.

په یوه موجود ایمیل بیا signup کول عموماً `409` ورکوي. پخواني حساب ته Sign in وکړه، یا د نوې خیالي ازموینې لپاره ځانګړی ایمیل وکاروه؛ د ټولو users پاکول مه تکراروه.

# ۵. د IDs او پایلو د کار جلا پاڼه

هر ID له خپل نوي ځواب یا د جزئیاتو له URL څخه دلته ولیکه. د بل تمرین ID مه کاپي کوه. د API placeholder په خپل اړوند ID بدل کړه، نوم یا ایمیل پر ځای مه لېږه.

| د ریکارډ پېژندنه | ستا ID |
| --- | --- |
| د اصلي Admin User | __________________ |
| د Doctor User، نه Doctor profile | __________________ |
| د Patient login User | __________________ |
| د Patient طبي record | __________________ |
| Ingredient A، B او C، جلا جلا | __________________ |
| Medicine A او B، جلا جلا | __________________ |
| اصلي Hospital pharmacy | __________________ |
| Batch A او Batch B، جلا جلا | __________________ |
| Appointment | __________________ |
| Medical record | __________________ |
| Prescription | __________________ |
| د وروستي SafetyCheck ID | __________________ |
| Transmission | __________________ |

د current revision/version شمېر له هر بدلون وروسته تازه کړه. د پروفایل profileVersion، د نسخې revision، transmission version او د status authVersion یو له بل سره مه ګډوه.

Password، token او signing key په دې جدول کې مه لیکه. د Message ID د جلا پیغام د محرمیت د چک لپاره په خپل غیر عام یادښت کې وساته.

# ۶. یوازې لومړی Admin په Postman جوړول

که اصلي Admin دې مخکې جوړ کړی وي، دا برخه پرېږده او په هماغه حساب ننوځه. د هر تمرین لپاره نوی Admin ته اړتیا نشته.

په Postman کې Method، URL او Body داسې وټاکه:

```http
POST http://localhost:5000/api/auth/signup
```

Body کې `raw` او بیا `JSON` وټاکه. دې لومړۍ غوښتنې ته Bearer token نه پکارېږي.

```json
{
  "name": "Fictional Main Admin",
  "email": "admin.demo@example.test",
  "password": "ExamplePassphrase123!",
  "role": "hospital_admin"
}
```

تمه: `201`، د `Signup successful` پیغام، او په ځواب کې `user.id` او `role`. Signup حساب جوړوي؛ د token اخیستلو لپاره بیا signin پکار دی.

په Frontend کې Login پرانیزه، همدا ایمیل او پاسورډ ولیکه، د hospital administrator رول وټاکه او Sign in ووهه. Dashboard باید خلاص شي.

د signup په عادي Frontend فورم کې د رول انتخاب نشته او نوی عادي حساب Patient وي. د Login د رول انتخاب د حساب رول نه بدلوي؛ یوازې له ثبت شوي رول سره یې پرتله کوي. د اوسني Backend public signup د رول منل د پخواني تعلیمي جوړښت برخه ده؛ دا د خوندي عام production ثبت تګلاره مه ګڼئ.

# ۷. عمومي پاڼه، مېنو او د کار د رول پېژندنه

**رول: ټول ننوتلي حسابونه؛ موخه: د سیستم د کارولو لاره پېژندل.**

۱. په خپل ایمیل، پاسورډ او ثبت شوي رول Login وکړه. لومړی Dashboard خلاصېږي.
۲. په navbar کې خپل نوم، انځور، د ژبې انتخاب، Light/Dark او Sign out وګوره.
۳. د sidebar په سر کې ګرد عکس، نوم او د browser د اړیکې Online/Offline نښه ده. پر عکس کلیک بلې پاڼې ته نه ځي.
۴. د عکس لاندې `Search menu` کې `Patients` ولیکه. یوازې له نوم سره برابرې مجازې برخې باید پاتې شي. په پښتو کې `ناروغان` او په دري کې `مریضان` هم وازمویه.
۵. د پاکولو نښه یا Escape وکاروه؛ ټولې برخې باید بېرته راشي. دا د مېنو لټون دی، د ناروغ د ریکارډ لټون نه دی.
۶. د navbar د مېنو نښه ووهه؛ sidebar په کمپیوټر کې کوچنی کېږي. د Search نښه یې بېرته پرانیزي. په موبایل کې مېنو پرانیستل او تړل کېږي.
۷. یوه اوږده پاڼه ښکته پورته کړه. په کمپیوټر کې sidebar او navbar په ځای پاتې کېږي. د اوږدې مېنو وروستي لینکونه په wheel، touchpad یا keyboard موندل کېږي؛ ښکاره scrollbar پټ دی.

تمه: هر رول یوازې خپلې مجازې برخې وویني. Patient د Users، Messages او clinical لیکلو برخې نه لري. یوازې د ژبې یا د Login د رول انتخاب د حساب اصلي واک نه بدلوي.

دا چک د پاڼې د بڼې لپاره دی؛ د database د معلوماتو د سم ثبت ثبوت د هرې برخې له Save او بیا GET/refresh څخه ترلاسه کېږي.

# ۸. د Dashboard شمېرې، ګراف او کارتونه

**رول: هر ننوتلی حساب، د خپل موجود واک له مخې.**

۱. له Login وروسته Dashboard پرانیزه. له صفر څخه د تمرین په پیل کې شمېرې خالي یا کمې کېدای شي؛ خیالي ډک معلومات په زور نه ښودل کېږي.
۲. وروسته له ناروغ او ملاقات ثبتولو Dashboard بیا پرانیزه؛ د خپل واک اړوند شمېرې له لېستونو سره پرتله کړه.
۳. چارت ته د ورکړل شوې مودې او عنوان معنا ولوله. د ورځو شمېرې د ټول تاریخ له مجموعې سره مه ګډوه.
۴. د کرښې او ګرد چارت legend/حالتونه وګوره؛ صفر فعالیت باید غلطې پایلې یا جعلي لوی شمېرې نه جوړوي.
۵. د Patients، Appointments، Prescriptions او نورو لېستونو summary کارتونه هم وګوره. ځینې د ټول server result شمېر او ځینې یوازې د اوسني page حالتونه ښيي.
۶. Admin، Doctor او Patient Dashboard پرتله کړه. لږ یا بېلابېل counters د رول له امله عادي دي.

تمه: حقیقي ثبت شوې شمېرې، سم scope او له جوړ شوي خیالي تمرین سره برابر معلومات. د بشپړې روغتوني clinical خوندیتوب ادعا یوازې له chart یا counter څخه نه کېږي.

د sidebar په لټون کې Dashboard په English، پښتو او دري پیدا کړه. ژبه او light/dark باید رنګونه/متن بدل کړي، خو د navbar، sidebar، card او جدولونو ترتیب نه اړوي.

# ۹. د کاروونکو حسابونه یو په بل پسې جوړول

**رول: Admin**

۱. `Users` ته لاړ شه او `Create user account` ووهه.
۲. بشپړ نوم، ایمیل، پاسورډ او مطلوب رول ولیکه.
۳. لومړی Receptionist، بیا Doctor، Hospital pharmacist او Patient جوړ کړه.
۴. External pharmacist یوازې د بهرني درملتون د جلا ازموینې لپاره جوړ کړه.
۵. د هر حساب د بریا پیغام او په لېست کې موجودیت وګوره.

د Doctor حساب جوړول د هغه د مسلکي پروفایل بدیل نه دی. د Patient حساب جوړول هم د ناروغ د ثبت او تایید شوي لینک بدیل نه دی.

د جلا profile/password تمرین لپاره profile.demo@example.test او د حذف لپاره remove.demo@example.test هم په patient رول جوړ کړه. اصلي patient.demo@example.test له دې دواړو جلا دی.

# ۱۰. د روغتون عام تنظیمات ثبتول

**رول: Admin؛ لاره: Hospital settings.**

۱. `Hospital settings` پرانیزه او `Edit hospital contacts` فورمه پیدا کړه.
۲. لاندې خیالي معلومات ولیکه:

| ډګر | ارزښت |
| --- | --- |
| Hospital name | Fictional Teaching Hospital |
| Address | Fictional clinic street, Kabul |
| Phone number | +93700222333 |
| Email address | clinic.demo@example.test |
| Reason | د روزنیز روغتون د عامو اړیکو ثبت |

۳. `Save hospital settings` ووهه. تمه: بریا، لوړ شوی version او تازه contact معلومات.
۴. پاڼه refresh کړه؛ هماغه معلومات باید پاتې وي.
۵. په Patient یا بل عادي حساب همدا پاڼه پرانیزه. عام contact معلومات لوستل کېږي، خو د اډمین د سمون فورمه نه وي.

وخت `Asia/Kabul` ثابت دی. دا فورمه JWT secret، signing key، د ملاقات slot یا clinical policy نه بدلوي. د Patient شخصي معلومات دلته مه لیکه.

د زوړ version خطا کې Reload settings ووهه او تازه ارزښتونه وګوره. په دې پړاو کې د صفر نه پیلولو لپاره database پاکول اړین نه دي.

# ۱۱. خپل پروفایل، انځور او په database کې ساتل

**رول: هر ننوتلی کاروونکی؛ لاره: My account.**

۱. د مېنو `My account` وټاکه؛ `User profile` پاڼه خلاصېږي. په sidebar کې پر عکس کلیک د دې پاڼې بدیل نه دی.
۲. Name ته خپل خیالي نوم او Last name ته خیالي تخلص ولیکه. په اصلي تمرین کې د حساب ایمیل هماغسې وساته، څو وروسته loginونه ګډ نه شي.
۳. د Profile image له لارې یو خیالي PNG یا JPEG، تر ۵MB پورې، وټاکه. سیستم یې کوچنۍ مربع بڼه جوړوي او د ګرد چوکاټ دننه یې ښيي.
۴. دا اوس یوازې preview دی. د ناساتل شوي انځور پیغام باید ښکاره شي. یوازې د فایل ټاکل database ته Save نه دی.
۵. `Your current password` کې د همدې ننوتلي حساب اوسنی پاسورډ ولیکه؛ بیا `Save profile` ووهه.
۶. د `Profile saved successfully.` پیغام ته انتظار وکړه. د navbar او sidebar عکس او نوم وګوره.
۷. پاڼه refresh کړه. عکس، نوم، تخلص او ایمیل باید له database څخه بیا ښکاره شي. بیا Sign out/Sign in وکړه او هم یې وګوره.

تمه: د Save بریا، د preview پیغام ورکېدل، او له refresh وروسته هماغه انځور. که یوازې preview و او Save نه و شوی، د عکس ورکېدل د database د خرابېدو معنا نه لري.

د `Remove image` تڼۍ هم لومړی preview بدلوي؛ د لرې کولو د ساتلو لپاره اوسنی پاسورډ او Save بیا اړین دي. ناسم پاسورډ معلومات نه بدلوي او login نه ختموي.

د خپل حساب لنډ فورم تلیفون او پته نه ښيي. پخواني تماسونه نه پاکوي؛ اډمین یې په پراخ پروفایل کې اداره کوي. د User پروفایل د Patient طبي تماسونو جلا برخه ده.

# ۱۲. د اډمین له خوا د کاروونکي معلومات سمول

**رول: Admin؛ لاره: Users، بیا Edit profile.**

دا تمرین د اصلي Doctor یا Patient حساب پر ځای په جلا `profile.demo@example.test` حساب ترسره کړه. په Users کې یې په patient رول او د مثال په پاسورډ جوړ کړه؛ د دې حساب لپاره Patient طبي ریکارډ جوړول دلته ضروري نه دي.

۱. Users پرانیزه، حساب په همدې ښکاره پاڼه کې پیدا کړه او `Edit profile` ووهه.
۲. Name ته `Fictional Profile` او Last name ته `Demo` ولیکه.
۳. Phone ته `+93700111222` او Address ته `Fictional training address` ولیکه. ایمیل فعلاً بدل نه کړې.
۴. Reason ته `Fictional contact correction` ولیکه.
۵. `Your current password` کې د اډمین خپل پاسورډ ولیکه؛ د هدف کاروونکي پاسورډ نه غواړي.
۶. `Save profile` ووهه. تمه: بریا، تازه معلومات او نوی profileVersion.
۷. بېرته Users ته لاړ شه، بیا یې Edit profile پرانیزه او معلومات وګوره. په همدې هدف حساب Login هم وازمویه.

منفي چک: یوه فورمه په دوو tabs کې خلاصه کړه؛ په لومړۍ کې Save وکړه. په دوهمه کې زوړ Save باید conflict ورکړي. `Reload profile` ووهه او بیا پرېکړه وکړه.

د رول بدلول، د Patient لینک او د pharmacy غړیتوب د دې فورم کار نه دی. د هدف د ایمیل بدلون ټول پخواني sessions باطلوي؛ وروسته Login د نوي ایمیل له لارې کېږي. دا اضافي ازموینه یوازې په همدې جلا حساب وکړه.

# ۱۳. د خپل پاسورډ بدلولو جلا تمرین

**رول: هر کاروونکی؛ د تمرین حساب: profile.demo@example.test.**

په اصلي جریان کې د Doctor پاسورډ تر signing مخکې مه بدلوه. د دې جلا حساب ایمیل او اوسنی پاسورډ په خپل شخصي یادښت کې تعقیب کړه؛ په screenshots کې یې مه ښکاره کوه.

۱. اډمین Sign out کړه او په `profile.demo@example.test` حساب ننوځه.
۲. `My account` پرانیزه او `Change password` قطار کلیک کړه؛ فورمه باید اوس ښکاره شي.
۳. Your current password ته `ExamplePassphrase123!` ولیکه، که لا هم د همدې تمرین پخوانی پاسورډ وي.
۴. New password او Confirm new password دواړو ته `AnotherPassphrase456!` ولیکه.
۵. `Change password` ووهه. تمه: بریالی بدلون، د ټولو پخوانیو sessions ختمېدل او Login پاڼې ته ستنېدل.
۶. په نوي پاسورډ ننوځه. زوړ پاسورډ باید رد شي.
۷. که همدې حساب په بل browser کې هم login درلود، په هغه کې د راتلونکي protected request پر وخت پخوانی token باید رد شي.

منفي چک: د نوي پاسورډ دوه خانې بېلابېلې کړه؛ فورمه باید API ته تر لېږلو مخکې خطا وښيي. ناسم اوسنی پاسورډ بدلون نه کوي. نوی پاسورډ لږ تر لږه ۱۲ توري او تر ۷۲ UTF-8 بایټو پورې وي.

د فورم تړل د پاسورډ داخل شوي ارزښتونه پاکوي. دا د Login شوي کاروونکي د پاسورډ بدلون دی؛ د هېر شوي پاسورډ عام email recovery نشته.

# ۱۴. د اډمین له خوا د پاسورډ reset

**رول: Admin؛ هدف: یوازې د پروفایل جلا خیالي حساب.**

۱. د خپل اصلي اډمین په حساب Login وکړه.
۲. Users کې د `profile.demo@example.test` حساب Edit profile پرانیزه. که ایمیل دې بدل کړی وي، د هغه نوی ایمیل وکاروه.
۳. `Reset user password` برخه پیدا کړه.
۴. Your current password کې د اډمین خپل اوسنی پاسورډ ولیکه.
۵. New password او Confirm new password ته `ResetDemoPassphrase789!` ولیکه.
۶. Reason ته `Fictional verified password reset` ولیکه او `Reset user password` ووهه.
۷. تمه: د هدف کاروونکي پخواني sessions باطل شي، خو د اډمین اوسنی login پاتې وي.
۸. په جلا browser کې د هدف په نوي پاسورډ Login وکړه. مخکېنی `AnotherPassphrase456!` باید کار ونه کړي.

اډمین باید له reset مخکې د حساب مالک په جلا ډول وپېژني. سیستم په اتومات email نه استوي؛ د تمرین پاسورډ یوازې د خیالي حساب لپاره دی. د نورو حقیقي خلکو پاسورډونه مه وغواړه.

د اډمین د خپل پاسورډ لپاره هم `My account` وکاروه. دلته د خپل حساب د admin-reset غوښتنه نه منل کېږي. reset د حساب role، patient link یا pharmacy membership نه بدلوي.

# ۱۵. د حساب فعالول او غیرفعالول

**رول: Admin؛ هدف: جلا اضافي حساب.**

۱. Users کې یو اضافي `remove.demo@example.test` حساب په patient رول جوړ کړه.
۲. په بل browser کې په همدغه حساب Login وکړه؛ لومړی یې عادي لاسرسی تایید کړه.
۳. د اډمین په Users کې د همدې حساب `Change status` ووهه.
۴. دلیل، د اډمین اوسنی پاسورډ او د حالت د بدلون checkbox ورکړه؛ تایید یې کړه.
۵. تمه: حساب Inactive شي. په بل browser کې د protected request پر وخت پخوانی session رد شي، او نوی Login هم ونه منل شي.
۶. د اډمین له لارې یې بېرته Active کړه؛ نوی دلیل او تایید ورکړه.
۷. په هدف حساب تازه Login وکړه. پخوانی token باید په خپله ژوندی نه شي.

د اډمین حسابونه په دې فورمه نه غیرفعالېږي. دا د حساب لاسرسی دی؛ د Doctor د مسلکي پروفایل Active حالت او د درملتون membership جلا حالتونه دي.

دا تمرین تر حذف مخکې ترسره کړه. د اصلي Patient/Doctor حساب بندول د راتلونکو clinical ګامونو د ناکامېدو لامل کېږي؛ ځکه جلا حساب کاروو.

# ۱۶. د کاروونکي خوندي ړنګول

**رول: Admin؛ هدف: remove.demo@example.test.**

دا ګام یوازې د هغه اضافي حساب لپاره وکړه چې د تمرین په مهمو راتلونکو ګامونو کې ورته اړتیا نه لرې. د اصلي اډمین، Doctor او linked Patient حسابونه مه ټاکه.

۱. Users کې د هدف حساب Edit profile پرانیزه.
۲. لاندې `Delete user` برخې ته لاړ شه.
۳. Reason ته `Fictional duplicate training account` ولیکه.
۴. د اډمین خپل اوسنی پاسورډ ولیکه او `Confirm account deletion.` checkbox ووهه.
۵. `Delete user` کلیک کړه. تمه: Users لېست ته ستنېدل او د حذف بریا پیغام.
۶. Reload users وکړه؛ حساب باید له عادي لېست څخه لرې وي.
۷. په حذف شوي حساب Login وازمویه؛ باید رد شي. پخوانی token هم باید کار ونه کړي.

دا soft deletion دی: login بندېږي، عکس پاکېږي او حساب له عادي لېست څخه وځي. د نسخو، پیغامونو او audit پخوانۍ اړیکې ساتل کېږي. اصلي User ID او ایمیل نه خلاصېږي؛ په همدې ایمیل نوی signup ښايي duplicate ورکړي.

دا د اصلي معلوماتو فزیکي پاکول نه دي، او په دې UI کې Undo نه لري. اډمین حسابونه له حذف خوندي دي. تمه مه کوه چې Delete د ناروغ طبي تاریخ یا لاسلیک شوې نسخه هم له منځه یوسي.

# ۱۷. ناروغ ثبت او له login حساب سره نښلول

**د ثبت رول: Admin یا Receptionist؛ د لینک رول: یوازې Admin**

`Patients` او بیا `Register patient` پرانیزه. دا خیالي معلومات داخل کړه:

| ډګر | بېلګه |
| --- | --- |
| Full name | Fictional Ahmad |
| Date of birth | 1998-05-10 |
| Gender | male |
| Phone | +93 700 111 222 |
| Address | Fictional Kabul address |

خوندي یې کړه، جزئیات یې پرانیزه او Patient ID وساته. د نوم یا ټیلیفون له مخې یې ولټوه. په Edit کې یو خیالي contact سمون وکړه، Save patient ووهه او له refresh وروسته یې وګوره. تمه: یو ثبت شوی ناروغ ومومې، د جزئیاتو معلومات یې له فورم سره برابر وي، او د پاڼې لنډیز کارتونه حقیقي شمېرې وښيي.

اوس د Admin په حساب د همدې ناروغ د جزئیاتو د account link برخه پرانیزه. د `patient.demo@example.test` حساب وټاکه، د خیالي هویت د کتنې checkbox ووهه، دلیل ورکړه او `Link verified account` ووهه.

تمه: فعال linked account ښکاره شي. د ناروغ حساب ID او د ناروغ ریکارډ ID جلا وساته. یوازې یو شان نوم یا ایمیل په اتومات ډول Portal نه خلاصوي.

منفي ازموینه: د زېږېدو راتلونکې نېټه او ناسم ټیلیفون داخل کړه؛ فورم باید ناسم معلومات ونه مني. دا ناکامه ازموینه په یوه نوې تشه فورمه کې وکړه، نه د اصلي تمرین د معلوماتو په خرابولو.

# ۱۸. د ډاکټر پروفایل او کاري وختونه

**رول: Admin**

۱. `Doctors` ته لاړ شه او `Add doctor profile` ووهه.
۲. مخکې جوړ شوی Doctor حساب وټاکه.
۳. Specialization ته `General Medicine` او Department ته `Outpatient` ولیکه.
۴. Registration number ته ځانګړی `DEMO-DOC-01` ولیکه.
۵. `Active profile` فعال پرېږده او `Save profile` ووهه.

د پروفایل له خوندي کېدو وروسته د weekly availability برخه تنظیم کړه. هغه ورځ وټاکه چې ملاقات پرې جوړوې، او داسې کاري موده ورکړه چې مطلوب ملاقات پکې راشي؛ مثلاً د ټاکلې ورځې `08:00` تر `18:00` پورې.

د نن ورځې نوم سم وټاکه؛ د شنبې کاري وخت په پنجشنبه کې slot نه جوړوي. د یوې ورځې مودې باید سره ګډې نه وي او پای باید له پیل وروسته وي.

تمه: پروفایل active وي، کاري موده خوندي شي، او د ملاقات د ټاکلې ورځې لپاره خالي ۳۰ دقیقې وختونه راشي. د ډاکټر حساب ID وساته؛ د ملاقات API همدا ID غواړي.

که slots نه راځي، د پروفایل فعال حالت، ټاکلې ورځ، کاري موده، د اوسني وخت تېرېدل او مخکې نیول شوي وختونه وګوره. نااړوند Doctor ID یا خالي availability د سیستم خرابي نه ده.

# ۱۹. درې خیالي مواد او دوه دواوې ثبتول

**رول: Admin یا Hospital pharmacist**

`Medicine catalog` پرانیزه او لومړی `Ingredients` ته لاړ شه. درې جلا مواد ثبت کړه:

| Catalog code | Catalog name |
| --- | --- |
| DEMO-ING-A | Fictional Component A |
| DEMO-ING-B | Fictional Component B |
| DEMO-ING-C | Fictional Component C |

د A، B او C جلا IDs وساته. `Medicines` ته لاړ شه او دا دوه دواوې جوړې کړه:

| ډګر | لومړۍ دوا | دوهمه دوا |
| --- | --- | --- |
| Catalog code | DEMO-MED-A | DEMO-MED-B |
| Catalog name | Fictional Medicine A | Fictional Medicine B |
| Strength | 10 demo units | 20 demo units |
| Medicine form | tablet | tablet |
| Ingredient | یوازې A | یوازې B |
| Active medicine | فعال | فعال |

په دوا کې د material ټاکل او د هغې Add عمل دواړه بشپړ کړه؛ یوازې د لټون په خانه کې نوم لیکل ingredient نه ورزیاتوي. یادښت ته ولیکه چې دا خیالي تعلیمي دوا ده.

تمه: دواوې په active catalog کې ښکاره شي او هره یوه له سم ingredient سره تړلې وي. Code ځانګړی او ثابت دی؛ د ingredient نوم هم له جوړېدو وروسته عادي سمون نه لري. دلته هېڅ حقیقي دوز یا د واحدونو اتومات بدلون نه محاسبه کېږي.

# ۲۰. د تعامل د خیالي قاعدې جوړول

**رول: د Interaction rules په فورمه کې مجاز Admin یا Hospital pharmacist**

۱. `Interaction rules` پرانیزه او `Register interaction rule` ووهه.
۲. خیالي Ingredient A او Ingredient B وټاکه.
۳. د همدې محدودې خیالي بېلګې لپاره `No interaction in this fictional example` وټاکه.
۴. فورمه خوندي کړه او د قاعدې جزئیات وګوره.

په API کې د دې outcome دقیق ارزښت داسې دی:

```json
{
  "ingredientIds": ["INGREDIENT_A_ID", "INGREDIENT_B_ID"],
  "outcome": "no_demo_interaction"
}
```

تمه: د A او B د جوړې څرګنده خیالي قاعده موجوده وي. یوازې د قاعدې نشتوالی د تعامل نشتوالی نه ثابتوي؛ بې قاعدې جوړه `unknown` پاتې کېږي.

د همدې جوړې لپاره وروسته د warning دوهمه متضاده قاعده مه جوړوه. د warning ازموینې لپاره جلا خیالي مواد او جلا pair وکاروه. ثابتې قواعد په خپله clinical سرچینه نه دي او د حقیقي دواوو لپاره باید اټکل نه شي.

دا تمرین په قصدي ډول دوه بېلابېل ingredients لري. یوازې یوه دوا له یوه ingredient سره د اوسني evaluator لپاره distinct pair نه جوړوي او د signing د بشپړ `clear` شرط نه پوره کوي.

# ۲۱. درملتون ثبت، تایید او غړیتوب

**رول: Admin**

`Pharmacies` ته لاړ شه او `Register pharmacy` ووهه:

| ډګر | خیالي ارزښت |
| --- | --- |
| Code | DEMO-PHARM-01 |
| Name | Fictional Teaching Pharmacy |
| Type | hospital |
| Address | Fictional clinic street |
| Phone | +93 700 222 333 |
| Email | pharmacy.contact@example.test |
| Reason | د خیالي روزنیز درملتون ثبت |

له جوړېدو وروسته جزئیات پرانیزه، د approve عمل لپاره دلیل ورکړه او تایید یې کړه. یوازې ثبت شوی pending درملتون د نسخې د ترلاسه کولو لپاره بسنه نه کوي؛ approved او active حالت غواړي.

د `Pharmacy memberships` په برخه کې `Grant membership` ووهه. د `pharmacy.demo@example.test` حساب وټاکه، دلیل ولیکه او غړیتوب تایید کړه.

تمه: membership فعال وي. اوس د همدې Hospital pharmacist په حساب ننوځه؛ خپل approved درملتون باید وویني. یوازې pharmacist رول، له غړیتوب پرته، د هر درملتون اجازه نه ورکوي.

د External pharmacist جلا ازموینې لپاره د `external` ډول جلا خیالي درملتون جوړ، approve او له `external_pharmacist` حساب سره یې ونښلوه. Hospital او External ډولونه یو له بل سره مه ګډوه.

# ۲۲. د درملو لومړنۍ ذخیره ثبتول

**رول: Admin یا د همدې درملتون مجاز Pharmacist**

`Medicine inventory` پرانیزه، خپل درملتون وټاکه او `Open pharmacy inventory` ووهه. د `Receive stock batch` له لارې دوه batches ثبت کړه:

| ډګر | Batch A | Batch B |
| --- | --- | --- |
| Medicine | Fictional Medicine A | Fictional Medicine B |
| Batch number | DEMO-LOT-A-01 | DEMO-LOT-B-01 |
| Quantity | 12 | 8 |
| Expiry | د راتلونکي معتبر وخت ټاکنه | د راتلونکي معتبر وخت ټاکنه |
| Reason | د خیالي لومړنۍ ذخیرې ثبت | د خیالي لومړنۍ ذخیرې ثبت |

د ختمېدو نېټه او ساعت له اوسني وخت وروسته وټاکه؛ د پخواني مثال نېټه ړنده مه کاپي کوه. UI د کابل وخت UTC ته اړوي. د ۱۲ مقدار معنا ۱۲ stock واحده ده، نه ۱۲ بستې او نه د دوز له متن څخه محاسبه شوی مقدار.

تمه: د A موجودي ۱۲ او د B موجودي ۸ وي. که درملتون نورې دواوې نه لري، ټول units یې ۲۰ او batches یې ۲ وي. د هر batch ID وساته او د Stock movements لومړنۍ رسیدونه وګوره.

External pharmacist د محدود catalog لاسرسي له امله د Admin ورکړی Medicine ID کاروي. د ID ورکول ورته په خپله عمومي catalog اجازه نه زیاتوي.

د نامعلومې شبکې پایلې پر مهال لومړی موجود inventory او movements وګوره؛ هماغه رسید په نوي request سره بې له کتنې مه تکراروه.

# ۲۳. د ناروغ ملاقات ثبتول

**رول: Admin یا Receptionist**

۱. `Appointments` او بیا `Book appointment` پرانیزه.
۲. Fictional Ahmad د Patient ریکارډ له لټون څخه وټاکه.
۳. د مخکې جوړ شوي Doctor پروفایل حساب وټاکه.
۴. د کابل نن یا راتلونکې معتبره نېټه وټاکه.
۵. د خالي وختونو له لېست څخه راتلونکی وخت وټاکه او ثبت یې کړه.

هر ملاقات ۳۰ دقیقې دی. د پیل دقیقه باید `00` یا `30` وي، د ډاکټر په availability کې وي او د ثبت پر مهال راتلونکی وخت وي. د ډاکټر او ناروغ فعال ملاقاتونه باید سره ونه ټکرېږي.

د ټول جریان د نن ورځې ازموینې لپاره، نور چمتووالی لومړی بشپړ کړه او بیا د نن ورځې نږدې راتلونکی slot واخله. د بېلګې په ډول که اوس `10:08` وي او slot خالي وي، `10:30` ټاکلای شې. د هغې تر رسېدو پورې انتظار پکار دی.

تمه: ملاقات د `scheduled` حالت ولري؛ جزئیاتو کې ناروغ، ډاکټر او د کابل وخت سم وي. Appointment ID وساته. په لېست کې یې د نېټې او حالت له فلټرونو پیدا کړه.

که ټاکلی ساعت د ثبت تر وخته تېر شو، تازه slots واخله. د کمپیوټر ساعت یا د database ریکارډ په لاس مه بدلوه، څو ازموینه په زور مخکې لاړه نه شي.

# ۲۴. ناروغ حاضرول او معاینه پیلول

**لومړی رول: Admin یا Receptionist**

د ملاقات جزئیات پرانیزه. د `Update appointment status` په فورمه کې `Checked in` وټاکه، `Update status` ووهه او د تایید کړکۍ ومنه.

تمه: حالت له `scheduled` څخه `checked_in` ته واوړي. حاضرول د معاینې پیل نه دی؛ دا دوه جلا ګامونه دي.

**دوهم رول: د همدې ملاقات Doctor**

Sign out وکړه، د `doctor.demo@example.test` په حساب ننوځه او خپل ملاقات پرانیزه. کله چې د پیل وخت ورسېږي، `In progress` وټاکه او حالت تازه کړه.

تمه: حالت `in_progress` شي او د `Patient allergies`، طبي یادښت او `Create prescription draft` اړوند لارې د موجودو اجازو له مخې ښکاره شي.

که د پیل وخت نه وي رسېدلی، د پیل تڼۍ باید بنده وي. دا سمه پایله ده. بل Doctor هم د دې ملاقات لیکوال نه دی او باید ورته clinical اجازه ورنه کړل شي.

په اصلي ترتیب کې ملاقات تر حساسیتونو، یادښت، safety check او signing مخکې مه بشپړوه. د روان ملاقات اجازه د دې لیکنو او کتنو مهم شرط دی.

# ۲۵. د حساسیت خیالي راپور او تایید

**رول: د همدې روان ملاقات Doctor**

د ملاقات له جزئیاتو `Patient allergies` پرانیزه او `Record allergy report` ووهه:

| ډګر | د اصلي بریالي تمرین ارزښت |
| --- | --- |
| Reported substance | Fictional Component C |
| Report kind | Allergy |
| Report source | Patient reported |
| Reported reaction | د روزنې لپاره خیالي خارښت |
| Optional ingredient mapping | خیالي Ingredient C وټاکه |

دا C باید له A او B دواوو څخه جلا وي. د تمرین ناروغ هم خیالي دی؛ د حقیقي ناروغ لپاره د بریالۍ ازموینې په موخه حساسیت مه جوړوه او مه بدلوه.

لومړی راپور خوندي کړه؛ نوی راپور `unconfirmed` وي. جزئیات او د سمون فورمه پرانیزه، `Clinical review` کې `Confirmed` وټاکه، د کتنې دلیل ولیکه او بیا خوندي کړه.

تمه: تایید شوی راپور او د C درست mapping ښکاره شي. یوازې د substance په نوم کې C لیکل mapping نه دی؛ د ingredient ټاکنه جلا ضروري ده.

په دې تمرین کې C له دواوو سره نه برابرېږي. د حساسیتونو تش لېست یا unmapped راپور د `clear` بدیل نه دی. هره ماناداره کتنه یا بدلون د record version او history له مخې خوندي کېږي.

# ۲۶. طبي یادښت او د ناروغ تاریخچه

**رول: د همدې ملاقات Doctor**

د ملاقات په جزئیاتو کې `Create medical note` ووهه. د مخکېنیو یادښتونو د کتلو لپاره همدلته `View visit notes` شته. د نوې یادښت فورمه د ټاکلي ملاقات له لارې وکاروه، څو patient او appointment سم سره ونښلي.

| ډګر | یوازې د روزنې لپاره متن |
| --- | --- |
| Symptoms | د روزنې لپاره خیالي شکایت |
| Diagnosis | د روزنې لپاره خیالي تشخیص |
| Observations | د حقیقي معاینې معلومات نه دي |
| Temperature C | 37 |
| Weight kg | 70 |

هغه اختیاري اندازه چې نه یې کاروې تشه پرېږده؛ غلطه شمېره مه ورکوئ. فورمه خوندي کړه او د یادښت Draft حالت وګوره.

په Draft کې یو ساده سمون وکړه، خوندي یې کړه او بیا د `Finalize` عمل په څرګند تایید ترسره کړه. تمه: یادښت `finalized` شي. Patient portal ته د مسودې پر ځای finalized معلومات رسېږي.

Finalized یادښت په پټه مه بدلوه؛ د دلیل لرونکې correction لاره وکاروه. بل Doctor عمومي clinical یادښتونو ته په خپله د دې پروژې د واک برخه نه لري. د Admin رول هم د doctor د clinical لیکنو پر ځای د کار اجازه نه ده.

# ۲۷. د نسخې Draft جوړول

**رول: د همدې روان، وخت ته رسېدلي ملاقات Doctor**

بېرته د ملاقات جزئیاتو ته لاړ شه او `Create prescription draft` ووهه. Diagnosis ته خیالي تشخیص ولیکه.

Fictional Medicine A وټاکه، `Add medicine line` ووهه او د هغې ډګرونه ډک کړه. بیا Medicine B هم په همدې ډول ورزیاته کړه:

| ډګر | د هرې دوا د تمرین متن |
| --- | --- |
| Dosage | خیالي دوز، د روزنې بېلګه |
| Frequency | خیالي تکرار، د روزنې بېلګه |
| Duration | خیالي موده، د روزنې بېلګه |
| Instructions | د حقیقي درملنې لپاره نه ده |

`Save prescription draft` ووهه. تمه: د نسخې جزئیات خلاص شي، دوه medicine lines موجودې وي، format یې `catalog_v1` او حالت یې `draft` وي. Prescription ID او revision وساته.

په فورمه کې د دوا ټاکل، خو د Add نه وهل، کرښه نه جوړوي. تکراري دوا، تش دوز یا نامعتبر ID باید ونه منل شي.

د Draft د سمون پر مهال تازه revision کارېږي. د دوا ingredients یا version چې بدل شي، د نسخې د دواوو بشپړ لېست په څرګند ډول بیا تازه کول پکارېږي؛ یوازې د notes بدلول پخواني snapshots نه تازه کوي.

# ۲۸. د Safety check پایله سم لوستل

د نسخې په جزئیاتو کې `Run new simulated check` ووهه. هر check د هماغې نسخې او revision یوه نوې ساتل شوې پایله جوړوي.

| پایله | معنا او راتلونکی کار |
| --- | --- |
| clear | محدود خیالي معلومات بشپړ دي او خبرداری نه لري؛ تعلیمي signing ته یې نور شرطونه وګوره |
| warning | د حساسیت یا خیالي تعامل څرګند خبرداری شته؛ signing بند دی |
| unknown | معلومات یا pair coverage نیمګړي دي؛ signing بند دی |
| stale | د پخوانۍ کتنې inputs یا revision بدل شوي؛ تازه کتنه پکار ده |

د اصلي تمرین د `clear` لپاره دا څلور شیان وګوره: دوا A له ingredient A سره، دوا B له ingredient B سره، د A/B څرګنده `no_demo_interaction` قاعده، او د خیالي حساسیت C درست mapping چې له دواوو سره نه برابرېږي.

که بله فعاله unmapped allergy هم لرې، هماغه هم پایله نیمګړې کولای شي. تش لېست، یوه بې pair دوا، یا بې قاعدې ingredients `unknown` ورکوي. د خطا د حل لپاره خبرتیا په زور مه پټوه.

تمه: بشپړ `clear` check او تازه/current evidence موجود وي. د SafetyCheck ID وساته. د Draft له هر بدلون وروسته نوی check وکړه؛ زوړ check د نوې محتوا ثبوت نه دی.

# ۲۹. د نسخې تعلیمي لاسلیک

**رول: لیکونکی Doctor؛ شرط: تازه بشپړ clear check**

د signing فورمه کې د هرې دوا ټول ورکول کېدونکي stock units داسې ولیکه:

| د نسخې کرښه | د تایید مقدار |
| --- | --- |
| Fictional Medicine A | 10 |
| Fictional Medicine B | 6 |

دا مقدارونه د ذخیرې واحدونه دي. له dosage، frequency یا duration څخه په اتومات ډول نه محاسبه کېږي. د دواوو اصلي ترتیب او IDs باید د نسخې له کرښو سره برابر وي.

د تعلیمي simulation د منلو checkbox ووهه، د همدې Doctor اوسنی پاسورډ ورکړه او `Sign academic prescription` ووهه.

تمه: نسخه `signed` شي، د ساتل شوې محتوا integrity تصدیق ښکاره شي، او تایید شوي مقدارونه ۱۰ او ۶ وي. پاسورډ د ناکامې یا بریالۍ هڅې وروسته له فورم څخه پاکېږي.

ناسم پاسورډ، unknown/warning، زوړ check او غلط revision باید لاسلیک ونه مني. د clinical استعمال لپاره د پخوانۍ کتنې `usableForSigning: false` د دې تعلیمي منظوري له مانا سره مه ګډوه.

له signing وروسته متن او مقدارونه عادي Edit نه لري. که محتوا بدلېدل غواړي، د دلیل لرونکي cancel/correction رسمي جریان ته لاړ شه. Integrity valid کېدل د حقیقي طبي خوندیتوب یا د نسخې د نه لغوه کېدو معنا نه لري.

# ۳۰. نسخه درملتون ته لېږل

**رول: د signed نسخې لیکونکی Doctor**

۱. د نسخې په verified signature برخه کې `Choose destination pharmacy` ووهه.
۲. Fictional Teaching Pharmacy وټاکه.
۳. `Confirm prescription transmission` ووهه او تایید ومنه.
۴. د transmission جزئیات وګوره او Transmission ID وساته.

تمه: نوی delivery د `Queued for pharmacy` یا `queued` حالت ولري، او destination هماغه approved/active درملتون وي.

د لېږلو لپاره signed dispensePlan پکار دی؛ د پخوانۍ لاسلیک شوې نسخې خالي مقدارونه وروسته په پټه نه ډکېږي. هره نسخه یوازې یو destination لري. د دوهم درملتون لېږل او transfer د همدې جریان عادي تکرار نه دی.

که له کلیک وروسته شبکه پرې شي، نتیجه نامعلومه وګڼه. لومړی transmission لېست یا جزئیات ولوله. که UI د هماغې غوښتنې retry وړاندې کوي، هماغه ساتل شوی requestId او body وکاروه؛ په نوي requestId یې ړوند مه تکراروه.

د `requestId` موخه دا ده چې د یوې غوښتنې تکرار stock یا delivery دوه ځله جوړ نه کړي. UI یې په حافظه کې اداره کوي؛ Postman کې د هماغې هڅې UUID او body په خپله یو شان ساته.

# ۳۱. Pharmacist نسخه ترلاسه او ومني

**رول: د هماغه درملتون فعال Hospital pharmacist**

د Doctor حساب Sign out کړه او `pharmacy.demo@example.test` ته ننوځه. `Prescription transmissions` پرانیزه او هماغه delivery پیدا کړه.

لومړی د processing فورم کې د ترلاسه کولو عمل وکاروه. `Processing reason` ته خیالي دلیل ولیکه، `Confirm pharmacy action` ووهه او تایید ومنه.

تمه: حالت `received` یا `Received by pharmacy` شي.

بیا د منلو عمل وټاکه، دلیل ورکړه او همدا تایید تکرار کړه. تمه: حالت `accepted` یا `Accepted by pharmacy` شي. د هر بریالي عمل وروسته تازه version وکاروه؛ UI دا له وروستي ځواب څخه اخلي.

بل pharmacist چې د دې درملتون غړیتوب نه لري باید delivery ته اجازه ونه لري. Admin د history کتنه کولای شي، خو د recipient pharmacist پر ځای dispensing نه شي کولای.

د Reject ازموینه په جلا delivery وکړه. د اصلي بریالي تمرین delivery مه reject کوه؛ rejected نسخه په همدې لاره accepted ته نه ګرځي او بل درملتون ته یې اتومات بیا لېږل نشته.

# ۳۲. لومړی جزوي، بیا بشپړ درمل سپارل

**رول: د منل شوې نسخې recipient Pharmacist**

لومړی `Allocate dispensing batches` ووهه. د Medicine A اړوند `DEMO-LOT-A-01` batch ورزیات کړه. مقدار ۴ او د سپارلو خیالي دلیل ورکړه. `Confirm dispensing` ووهه او تایید یې کړه.

تمه: delivery `partially_dispensed` شي. له A څخه ۴ واحده سپارل شوي او ۶ پاتې وي. د B ټول ۶ لا پاتې وي. د A stock له ۱۲ څخه ۸ ته راکښته شي؛ د B stock ۸ پاتې وي.

بیا allocation پرانیزه. د A هماغه batch ته مقدار ۶ او د B batch ته مقدار ۶ ورکړه. دواړه کرښې په یوه تایید شوي عمل وسپاره.

| د کتنې ځای | له لومړي عمل وروسته | له دوهم عمل وروسته |
| --- | --- | --- |
| A پاتې stock | 8 | 2 |
| B پاتې stock | 8 | 2 |
| د نسخې A پاتې مقدار | 6 | 0 |
| د نسخې B پاتې مقدار | 6 | 0 |
| Delivery حالت | partially_dispensed | dispensed |

تمه: دوه dispensing records، اړوند stock movements او بشپړ delivery ښکاره شي. ټول مقدار له لاسلیک شوي plan سره برابر وي.

د بل درملتون، غلطې دوا، ختم شوي batch، ناکافي stock او له پاتې مقدار څخه زیات سپارل باید رد شي. د یوه نامعلوم retry وروسته stock دوه ځله کمول سمه پایله نه ده. بشپړ delivery بیا عادي dispensing نه مني.

# ۳۳. ملاقات بشپړول او Patient portal کتل

**د ملاقات پای رول: د همدې ملاقات Doctor**

د Pharmacist له کار وروسته د Doctor حساب ته ننوځه، خپل ملاقات پرانیزه، خپل یادښت او د حساسیتونو کتنه بیا وګوره، بیا یې `completed` کړه. په عادي کار کې د ملاقات وخت او د درملتون وخت جلا کېدای شي؛ مهمه دا ده چې اړین draft/check/sign ګامونه د خپل مجاز روان ملاقات پر مهال ترسره شي.

**د شخصي معلوماتو رول: linked Patient**

Sign out وکړه او `patient.demo@example.test` ته ننوځه. `Patient portal` پرانیزه او دا برخې وګوره:

۱. خپل نوم، د زېږېدو نېټه او contact معلومات.
۲. خپل ملاقاتونه او د بشپړ شوي ملاقات حالت.
۳. finalized طبي تاریخچه؛ د Doctor Draft یادښت باید نه خپرېږي.
۴. signed نسخه، د signature د تصدیق حالت او ورکړل شوي درمل.
۵. د حساسیت خپل راپورونه او د درملو سپارلو history.

د contact فورم له لارې خیالي phone یا address بدل کړه. د Portal ځان-راپور حساسیت باید `unconfirmed` وي؛ Patient په خپله ingredient mapping یا clinician تایید نه ورکوي.

که Admin حساب لا له Patient سره نه وي نښلولی، باید د هویت د لینک لارښوونه ښکاره شي، نه د بل چا طبي معلومات. Patient د بل Patient ID په query کې په لیکلو خپل واک نه پراخوي.

# ۳۴. د ناروغ د Portal تماس او ځان-راپور حساسیت

**رول: linked Patient؛ وخت: د اصلي بریالي clinical جریان له ثبت وروسته.**

۱. د `patient.demo@example.test` حساب Login کړه او Patient portal پرانیزه.
۲. د خپل contact سمون فورمه کې یوازې یوه خیالي phone یا address بدله کړه، دلیل/تایید چې فورمه یې غواړي ورکړه، او خوندي یې کړه.
۳. Refresh وکړه؛ د Patient تماس باید نوی وي. دا د User د login ایمیل او پروفایل بدلون نه دی.
۴. د allergies برخې ته لاړ شه او د ځان-راپور فورمه خلاصه کړه.
۵. Substance ته `Fictional self-reported substance`، reaction ته `Fictional reaction for training` ولیکه او د فورم اړین ډول وټاکه.
۶. فورمه خوندي کړه. تمه: نوی راپور unconfirmed وي؛ د Patient په واک کې clinical confirmation یا ingredient mapping نه وي.
۷. د نورو برخو کتنه وکړه: خپل appointments، finalized history، signed prescriptions او dispenses.

که linked account نه وي، د identity link لارښوونه ښکاري. د Patient حساب ته د بل مریض ID ورکول د هغه اجازه نه زیاتوي.

ځان-راپور وروسته ثبتوو، ځکه unmapped نوی راپور د اصلي تمرین safety check unknown کولای شي. که بیا نوې نسخه ازمویې، Doctor یې باید د خپل مجاز روان ملاقات له لارې وارزوي. completed ملاقات په خپله د دې لیکلو اجازه نه ورکوي.

# ۳۵. Cancel، correction او نورې جلا ازموینې

دا ازموینې د اصلي بشپړ سپارل شوي delivery پر ځای په جلا خیالي نسخه او مناسب ملاقات ترسره کړه.

**له سپارلو مخکې Cancel:** لیکونکی Doctor د signed نسخې cancellation برخه پرانیزي، دلیل ورکړي او تایید وکړي. تمه: د لغوه کېدو جلا record او cancelled delivery؛ پخوانی signed متن او signature نه بدلېږي. Pharmacist بیا dispensing نه شي کولای.

**له سپارلو مخکې Correction:** لیکونکی Doctor د هماغه Patient خپل وخت ته رسېدلی `in_progress` ملاقات وټاکي او د اصلاح دلیل ورکړي. تمه: پخوانۍ نسخه لغوه شي، نوې تړلې Draft د مستقل ID سره جوړه شي. نوې Draft سمول، نوی check، نوی dispensePlan او بیا signing غواړي.

**له سپارلو وروسته:** Cancel او دا correction باید رد شي. حقیقي clinical returns او له dispensing وروسته د درملو د بېرته راګرځولو workflow په دې نسخه کې مه فرض کوه.

**طبي یادښت:** finalized یادښت ته correction د جلا، دلیل لرونکي ثبت له لارې کېږي؛ پخوانۍ محتوا په پټه نه پاکېږي.

**ملاقات:** Receptionist د راتلونکي scheduled ملاقات reschedule په دلیل ازمویلای شي. No-show یوازې د ملاقات له پای وروسته شته. پخواني وختونه او دلایل باید په history کې پاتې وي.

# ۳۶. د درملتون جلا کنټرولونه او د ذخیرې سمون

**رول: Admin او د خپل درملتون Pharmacist؛ وخت: د اصلي A/B پایلې له ثبت وروسته.**

۱. د اصلي ذخیرې وروستۍ پایله لومړی ثبت کړه: A=2 او B=2. اضافي receipts یا adjustments وروسته شمېرې بدلوي.
۲. د تمرین لپاره جلا خیالي pharmacy او جلا batch وکاروه، څو اصلي روغتوني شمېرې ګډې نه شي.
۳. په هغې کې Medicine A ته ۵ stock units Receive کړه. د batch جزئیات او movements وګوره.
۴. د stock د adjustment په فورمه کې د موجود batch سمون وټاکه، بدلون `-1` او روښانه خیالي دلیل ورکړه؛ د فورم تایید بشپړ کړه.
۵. تمه: د همدې batch balance له ۵ څخه ۴ شي او جلا adjustment movement ثبت شي. دا د نسخې dispensing record نه دی.
۶. له موجود stock څخه لوی منفي adjustment باید رد شي؛ balance باید منفي نه شي.

د بهرني درملتون لپاره Admin د external ډول جلا pharmacy ثبت او approve کړي؛ external pharmacist ته د هماغه ډول membership ورکړي. External حساب د عمومي medicine catalog ټولې لارې نه لري؛ اړتیا وړ medicine ID له Admin څخه اخلي.

د membership revoke یا pharmacy suspend چک یوازې له اصلي workflow وروسته وکړه. تمه: موجود token هم د راتلونکي pharmacy عمل لپاره اجازه له لاسه ورکړي. بېرته approve/grant د دلیل او تازه version له لارې ترسره کېږي.

د بلې pharmacy delivery ته لاسرسی نه ورکول کېږي. که external dispensing ازمویې، په جلا ملاقات/جلا signed نسخه بشپړ جریان تکرار کړه؛ یوه مخکې لېږل شوې نسخه دوهم destination ته نه ځي.

# ۳۷. Notifications ثبت، ترلاسه کول او لوستل

**لومړی رول: Admin؛ ترلاسه کوونکی: Receptionist.**

۱. Notifications پرانیزه او `Send announcement` ووهه.
۲. د ترلاسه کوونکي له account لټون څخه `reception.demo@example.test` وټاکه.
۳. Announcement title ته `Fictional staff notice` او message ته `Please review the fictional training schedule.` ولیکه.
۴. `Send announcement` ووهه او د تایید پوښتنه ومنه.
۵. د ترلاسه کوونکي په حساب Login کړه. Notifications کې باید همدا اعلان ووینې او د navbar badge تازه شي.
۶. اعلان پرانیزه. یوازې پرانیستل یې read نه کوي؛ `Mark as read` ووهه.
۷. تمه: read وخت ثبت او نالوستل شوی شمېر کم شي. بیا کلیک د لومړي read وخت بدلولو لپاره نه دی.

Unread/Read filter، Refresh inbox او pagination وازمویه. لېږونکی د بل حساب inbox د همدې اعلان له لارې نه شي پرانیستلای.

د navbar شمېر هرې ۳۰ ثانیې، focus/online او اړوند لوستلو وروسته تازه کېږي. دا د browser بهر email، SMS یا push نه دی. 99+ د ښودلو لنډه بڼه ده، نه حقیقي اعظمي شمېر.

په اعلان کې پاسورډ، حقیقي تشخیص، د ناروغ شخصي معلومات او طبي متن مه نقلوه. د نسخې workflow عمومي notification کېدای شي ښکاره شي؛ دا خپله د نسخې د کتلو اجازه نه ورکوي.

# ۳۸. داخلي Messages لېږل او Sent کتل

**رولونه: Admin، Receptionist، Doctor او Hospital pharmacist.**

۱. په Doctor یا Admin حساب Messages پرانیزه او `New message` ووهه.
۲. `Find staff by name` کې د Receptionist خیالي نوم ولیکه.
۳. په Recipient کې هماغه staff حساب په څرګند ډول وټاکه؛ یوازې د نوم لیکل انتخاب نه دی.
۴. Subject ته `Fictional training meeting` ولیکه.
۵. Message text ته `Please attend the fictional staff meeting. This contains no patient information.` ولیکه.
۶. `Send message` ووهه. تمه: نوی message تفصیل او هماغه ترلاسه کوونکی.
۷. Back to messages او بیا `Sent messages` وټاکه؛ پیغام باید په لېږل شوو کې موجود وي.

Subject ۲–۱۰۰ او متن ۲–۲۰۰۰ توري دي؛ plain text وکاروه. ځان ته لېږل نه منل کېږي. غیر فعال staff یا Patient د داخلي recipient directory برخه نه دي.

که د لېږلو نتیجه د شبکې له امله نامعلومه وي، `Retry same message` هماغه payload او UUID ساتي. فورمه تر روښانه پایلې خلاصه وساته. Refresh دا موقتي retry حافظه پاکوي؛ له نوي لېږلو مخکې Sent وګوره.

Patient او external pharmacist د Messages برخه نه لري. اډمین د نورو خلکو د پیغامونو عمومي صندوق نه شي کتلی. دا د عمومي staff خبرو برخه ده؛ medical access یا pharmacy authorization نه ورکوي.

# ۳۹. پیغام لوستل، ځواب او د محرمیت چک

**رول: د مخکیني پیغام Receptionist ترلاسه کوونکی.**

۱. په خپل Receptionist حساب Messages پرانیزه او `Refresh inbox` ووهه.
۲. د `Fictional training meeting` پیغام پیدا او پرانیزه. نوم، عنوان، متن او د کابل وخت وګوره.
۳. `Mark as read` کلیک کړه. تمه: read وخت او د navbar کم شوی unread شمېر.
۴. `Reply` ووهه. Recipient باید پخوانی sender او عنوان باید له `Re:` سره وي.
۵. متن ته `Fictional meeting confirmed.` ولیکه او Send message ووهه.
۶. په پخواني sender حساب خپل Inbox وګوره؛ ځواب باید جلا نوی پیغام وي.
۷. Search messages کې د عنوان یوه برخه ولټوه، Unread only فلټر کړه او بیا یې پاک کړه.

په درېیم خیالي staff حساب د هماغه message ID د تفصیل API وازمویه؛ 404 سمه پایله ده. sender د recipient پر ځای readAt نه شي بدلولای. یوازې recipient د خپل ترلاسه شوي پیغام Mark as read لري.

Reply د thread یا group chat معنا نه لري. Attachments، typing، د نورو حسابونو presence او د پیغام edit/delete په دې پړاو کې نشته. د sidebar Online نښه د خپل browser اړیکه ده، د بل staff د حاضرۍ ثبوت نه دی.

# ۴۰. راپور جوړول، چارت او CSV اخیستل

**رول: د راپور له ډول سره سم مجاز Admin، Receptionist، Doctor یا Pharmacist.**

۱. د اصلي معلوماتو له ثبت وروسته Reports پرانیزه.
۲. Report type کې لومړی appointments وټاکه. د کابل له هغې ورځې څخه تر هغې ورځې نېټې وټاکه چې ملاقات دې پکې جوړ کړی؛ from او to ترتیب سم وساته.
۳. `Generate report` ووهه. تمه: د خپل واک شمېرې، جدول/چارت او applied dates.
۴. د تمرین scheduled/completed حالتونه له Appointments لېست سره پرتله کړه.
۵. `Download CSV` ووهه، فایل پرانیزه او هماغه scope/نېټې وګوره.
۶. نېټې بدلې کړه. تر نوي Generate مخکې CSV باید فعال نه وي. نوی Generate وکړه او بیا export واخله.
۷. په مجاز حساب prescriptions او safety-checks راپورونه هم همداسې وازمویه.
۸. Pharmacist د خپل درملتون inventory راپور وګوري؛ دا د اوسني stock snapshot دی، نه د هرې پخوانۍ ورځې balance.

موده تر ۹۰ شاملو ورځو پورې ده. د نسخې د جوړېدو، ملاقات د پیل او SafetyCheck د وخت filters سره توپیر لري؛ د یو ډول نېټه د بل ډول نېټه مه ګڼئ.

Safety راپور د کتنې هڅې شمېري، نه unique نسخې. Doctor خپل records او Pharmacist خپل مجاز pharmacy scope ویني. د Admin راپور د هرې clinical اجازې بدیل نه دی.

د report Generate/export ثبت شوې پېښه Audit ته ځي. CSV تازه server لوستل دي؛ که بل څوک معلومات بدل کړي، ښايي د پخواني ښودل شوي snapshot له شمېر سره لږ توپیر ولري.

# ۴۱. Audit history او د ثبت شوو بدلونونو کتنه

**رول: یوازې Admin؛ لاره: Audit history.**

۱. له settings، profile، password، pharmacy یا prescription د ثبت وروسته Audit history پرانیزه.
۲. د کابل from/to نېټې داسې وټاکه چې د کار وخت پکې شامل وي.
۳. Event action خالي پرېږده، `Apply filters` ووهه او لومړی عمومي ثبت شوې پېښې وګوره.
۴. د خپل پروفایل سمون لپاره `User profile updated` وټاکه او بیا فلټر کړه.
۵. د reset او حذف لپاره `User password reset` او `User deleted` جلا وګوره.
۶. Actor user account ID، target record، وخت، دلیل او version سره پرتله کړه.
۷. د settings او راپورونو پېښې هم ولټوه. `Refresh history` وروستي معلومات راولي.

تمه: یوازې د مجازو ثبت شوو اعمالو شواهد وي. پاسورډ، hash او عکس باید په audit متن کې نه ښکاري. د پروفایل نوی audit د ټولو شخصي fields پخوانی او نوی متن نه نقلوي.

دا read-only تاریخچه ده؛ دلته پېښه نه حذفېږي او clinical متن نه سمېږي. د ټولو پخوانیو کارونو، login ناکامیو او security پېښو بشپړ audit مه ترې فرض کوه.

منفي چک: په Patient یا Receptionist حساب Audit پاڼه/API پرانیزه. Access denied یا 403 سمه پایله ده.

# ۴۲. خپل Sessions او Sign out ازمویل

**رول: هر ننوتلی کاروونکی؛ لاره: My sessions.**

۱. په یوه خیالي حساب په عادي browser او جلا private browser کې Login وکړه.
۲. My sessions پرانیزه؛ current session او بل فعال session وګوره.
۳. یوازې هغه بل session revoke کړه چې د تمرین لپاره دې جوړ کړی دی. د فورم تایید بشپړ کړه.
۴. په مقابل browser کې بل protected request وکړه. تمه: revoke شوی session رد شي.
۵. ستا اوسنی session باید تر خپل expiry یا logout پورې پاتې وي؛ د یوه session revoke ټول حساب نه بندوي.
۶. اوسنی `Sign out` ووهه. Login پاڼه باید راشي، او په Back تڼۍ خوندي معلومات بېرته نه پرانیستل کېږي.

Refresh د فعال token په موجودوالي کې account له server څخه تاییدوي؛ role او عکس یوازې له محلي حافظې نه اټکل کېږي. عکس په localStorage کې نه ساتل کېږي.

عادي browser tabs د سایټ localStorage شریکوي. د هممهاله جلا رولونو د ازموینې لپاره جلا browser profile یا private window وکاروه، نه دوه عادي tabs.

د پاسورډ یا ایمیل بدلون ټول پخواني sessions باطلوي. د session د ختمېدو وروسته رامنځته شوی 401 د بیا Login غوښتنه ده، نه د database د پاکولو غوښتنه.

# ۴۳. د پاڼې اختیاري چاپ او PDF اخیستل

**رول: هغه حساب چې د نسخې د لیدلو اجازه لري.**

۱. د بشپړ اصلي جریان signed نسخه په مجاز Doctor/Admin یا linked Patient ځای کې پرانیزه.
۲. د ناروغ نوم، د Doctor هویت، د دواوو دوه کرښې، تایید شوي مقدارونه او academic notice له خپل یادښت سره پرتله کړه.
۳. په اوسني frontend کې ځانګړې Print prescription تڼۍ نشته. د browser مېنو Print یا Ctrl+P د لیدل کېدونکې پاڼې د چاپ لپاره کارولای شې.
۴. که د browser Save as PDF انتخاب کاروې، فایل په خپل کمپیوټر کې وساته؛ دا د نسخې د محتوا نوې منظوري نه جوړوي.
۵. د چاپ لید په واسطه د cancelled یا corrected نسخې پخوانۍ محتوا له وروستي حالت سره مه ګډوه؛ اوسنی cancellation/transmission حالت په سیستم کې وګوره.

تمه: د موجودې مجازې پاڼې browser print preview، نه د سیستم ځانګړې clinical چاپي نسخه. د desktop جلا scroll له امله ښايي یوازې د لیدل کېدونکې برخې بڼه راشي؛ preview حتماً وګوره. چاپ نه لاسلیک جوړوي، نه stock کموي او نه transmission کوي.

دا د browser اختیاري کار دی، د بشپړ شوي ځانګړي prescription print/export module ادعا نه ده. پټ ریکارډ ته اجازه نه زیاتوي. پاسورډونه تش پرېږده؛ پټ token او پاسورډ باید په چاپ کې نه وي.

# ۴۴. په Postman کې signin او د ځوابونو لوستل

که له Frontend پرته API چک کوې، لومړی د مطلوب رول signin وکړه:

```http
POST http://localhost:5000/api/auth/signin
```

```json
{
  "email": "doctor.demo@example.test",
  "password": "ExamplePassphrase123!",
  "role": "doctor"
}
```

تمه: `200` او `token`. په راتلونکو protected غوښتنو کې `Authorization > Bearer Token` وټاکه او همدا token واچوه. د بل رول د عمل لپاره د هغه خپل token واخله.

```http
GET http://localhost:5000/api/auth/me
```

تمه: هماغه User او ثبت شوی رول. GET ته Body مه لېږه. د POST/PATCH لپاره `Body > raw > JSON` وکاروه. د عدد او boolean ډولونه سم وساته: `version: 0` عدد دی، `identityVerified: true` boolean دی؛ متنونه نه دي.

له هر بریالي POST/PATCH وروسته د ځواب نوی `_id`، `revision` یا `version` واخله. د مثال version تل ۰ یا ۱ نه وي؛ د خپل وروستي GET یا ځواب ارزښت وکاروه.

UI د خوندي کېدو او تایید شمېرې اداره کوي. په Postman کې یې ته په خپله ساتې. د خطا یوازې message مه ګوره؛ HTTP status، response body او د هماغه رول اجازه یو ځای وګوره.

# ۴۵. د Postman د اصلي جریان لنډې لارې

په دې پاڼه کې ټولې لارې له لاندې base سره نښلي:

```text
http://localhost:5000/api
```

| Method او لاره | مجاز رول او موخه |
| --- | --- |
| POST /auth/users | Admin؛ User حساب جوړول |
| POST /patients | Admin/Receptionist؛ ناروغ ثبتول |
| POST /patients/PATIENT_ID/account-link | Admin؛ User او Patient د تایید له لارې نښلول |
| POST /doctors | Admin؛ له User سره Doctor پروفایل |
| PATCH /doctors/DOCTOR_USER_ID/availability | مجاز Admin یا خپل Doctor؛ کاري وختونه |
| POST /ingredients او POST /medicines | مجاز catalog لیکونکی؛ مواد او دواوې |
| POST /interaction-rules | مجاز rule لیکونکی؛ خیالي pair قاعده |
| POST /pharmacies | Admin؛ درملتون ثبتول |
| POST /pharmacies/PHARMACY_ID/approve | Admin؛ درملتون تاییدول |
| POST /pharmacies/PHARMACY_ID/memberships | Admin؛ Pharmacist ته غړیتوب |
| POST /pharmacies/PHARMACY_ID/inventory/batches | Admin/خپل Pharmacist؛ ذخیره |
| POST /appointments | Admin/Receptionist؛ ملاقات |
| PATCH /appointments/APPOINTMENT_ID/status | د هر حالت خپل مجاز رول |
| POST /patients/PATIENT_ID/allergies | د روان ملاقات خپل Doctor؛ حساسیت |
| POST /medical-records | خپل Doctor؛ طبي یادښت |

د هرې لارې ټول اجباري fields د دې لارښود وروستیو سرچینو کې د هماغې برخې په API سند کې شته. دا جدول د Body بدیل نه دی.

# ۴۶. د نسخې او درملتون مهمې API غوښتنې

د Draft جوړولو لاره `POST /prescriptions/drafts` ده. Body کې `appointmentId`، `diagnosis` او د `medicines` کرښې وي. هره کرښه `medicineId`، `dosage`، `frequency` او `duration` غواړي؛ اختیاري instructions او notes هم شته.

د safety check غوښتنه:

```http
POST /prescriptions/PRESCRIPTION_ID/check-safety
```

```json
{ "revision": 1 }
```

د تعلیمي signing Body، د دوو دواوو د همدې تمرین لپاره:

```json
{
  "revision": 1,
  "safetyCheckId": "SAFETY_CHECK_ID",
  "password": "ExamplePassphrase123!",
  "mode": "simulated",
  "acknowledgeSimulation": true,
  "dispensePlan": [
    { "medicineId": "MEDICINE_A_ID", "quantity": 10 },
    { "medicineId": "MEDICINE_B_ID", "quantity": 6 }
  ]
}
```

دا Body `POST /prescriptions/PRESCRIPTION_ID/sign` ته لېږل کېږي. د example revision، IDs او پاسورډ پر ځای د خپل خیالي Doctor او ریکارډ تازه ارزښتونه وکاروه. د تایید لپاره `GET /prescriptions/PRESCRIPTION_ID/signature` ولوله.

# ۴۷. د Postman لېږل، منل او dispensing

د Doctor په token لېږل:

```http
POST /prescriptions/PRESCRIPTION_ID/transmissions
```

```json
{ "pharmacyId": "PHARMACY_ID", "requestId": "{{$guid}}" }
```

`{{$guid}}` نوی UUID جوړوي. د نامعلومې پایلې د خوندي retry لپاره د لومړۍ لېږل شوې غوښتنې حقیقي UUID وساته او هماغه literal ارزښت بیا وکاروه؛ dynamic variable په هر Send نوی UUID جوړوي.

د Pharmacist په token لومړی لاندې `acknowledge`، بیا `accept` ولېږه. هر ځل تازه transmission version وکاروه:

```http
POST /prescription-transmissions/TRANSMISSION_ID/acknowledge
POST /prescription-transmissions/TRANSMISSION_ID/accept
```

```json
{ "version": 0, "reason": "Fictional pharmacy review" }
```

لومړی جزوي سپارل، په `POST /prescription-transmissions/TRANSMISSION_ID/dispense`:

```json
{
  "version": 2,
  "requestId": "YOUR_SAVED_UUID_V4",
  "reason": "Fictional partial dispensing",
  "lines": [{ "batchId": "BATCH_A_ID", "quantity": 4 }]
}
```

د بشپړولو په نوې غوښتنه کې تازه version، نوی خوندي UUID او د A لپاره ۶ او د B لپاره ۶ واحده ولېږه. History د `/prescription-transmissions/TRANSMISSION_ID/dispenses` په GET وګوره.

# ۴۸. د پروفایل او Messages جلا Postman ازموینې

دا APIs هماغه د خپل رول Bearer token غواړي. GET ته body نه پکارېږي.

| Method او Route | کار |
| --- | --- |
| GET /auth/me/profile | خپل معلومات او profileVersion |
| PATCH /auth/me/profile | خپل editable profile او password تایید |
| PATCH /auth/me/password | خپل نوی password |
| GET /auth/users/USER_ID/profile | د اډمین د هدف کتنه |
| PATCH /auth/users/USER_ID/password | د بل حساب reset، د اډمین password او reason |
| DELETE /auth/users/USER_ID | د جلا حساب soft deletion |
| GET /messages/recipients?search=Fictional | د داخلي staff لږ معلومات |
| POST /messages | نوی پیغام |
| GET /messages?box=inbox | خپل inbox |
| GET /messages/MESSAGE_ID | یوازې د ګډونوال تفصیل |
| PATCH /messages/MESSAGE_ID/read | د ترلاسه کوونکي mark-read، body {} |

د پیغام لنډ Body:

```json
{
  "recipientId": "STAFF_USER_ID",
  "subject": "Fictional meeting",
  "body": "Please review the fictional schedule.",
  "requestId": "YOUR_SAVED_UUID_V4"
}
```

د پروفایل د دقیق Body لپاره `USER_PROFILE_API.md` ولوله؛ name، lastName، email، phone، address، avatar، password او version غواړي. د انځور پاکولو avatar ارزښت تش string دی؛ په ناپوهۍ یې تش مه لېږه. د admin عمل reason هم غواړي.

د پاسورډ ناسم تایید 403 دی او session نه ختموي. رښتینی 401 بیا signin غواړي. د پیغام درېیم حساب 404 اخلي؛ دا د محرمیت سمه پایله ده.

# ۴۹. عامې خطاګانې او سم حل

| نښه یا HTTP | څه وګورې؟ |
| --- | --- |
| 400 | ډګرونه، ID، عدد/boolean، نېټه او د Body اضافي fields |
| 401 | token، د session ختمېدل، پاسورډ او د Login د رول سمون |
| 403 | ثبت شوی رول، فعال Doctor، خپل روان ملاقات او د عمل اجازه |
| 404 | د ID سموالی او د ریکارډ اړیکه؛ ښايي ریکارډ بل حساب پورې تړلی وي |
| 409 | duplicate، زوړ version/revision، نیول شوی slot یا ناسم state transition |
| 429 | د approval د پاسورډ د هڅو محدودیت؛ بېځایه تکرار بند کړه |
| 503 | د signing key یا transaction/replica-set چمتووالی |
| تش pharmacist لېست | approve، active membership او د hospital/external ډول سمون |
| unknown SafetyCheck | unmapped/تش allergies، ورکه pair قاعده یا ناقص inputs |
| signing تڼۍ نشته | Draft، خپل Doctor، روان رسېدلی ملاقات، تازه clear check |

په timeout یا network failure کې ممکن لیکنه server ته رسېدلې وي. لومړی GET، history او stock وګوره؛ د هرې خطا حل په بیا ثبتولو کې مه لټوه.

د `You do not have permission to access this route` معنا دا نه ده چې database خراب دی. د `/auth/me` رول، د ملاقات doctorUserId او د pharmacy غړیتوب وګوره. د اجازې د خطا لپاره د ټولو users پاکول یا په Body کې د `role` زیاتول حل نه دی.

# ۵۰. وروستی چک لېست او د پایلو ثبت

هر مورد ته بریالی، ناکام یا لا نه ازمویل شوی ولیکه. ناکام مورد ته د خطا پیغام او هغه رول هم ولیکه چې کار دې پرې کړی و.

| ازموینه | ستا پایله |
| --- | --- |
| Backend او Frontend دواړه چلېږي | __________________ |
| Admin او نور اړین حسابونه جوړ دي | __________________ |
| ناروغ ثبت او له سم User سره linked دی | __________________ |
| Doctor فعال پروفایل او د ټاکلې ورځې slots لري | __________________ |
| A، B، C او دواوې سمې ثبت دي | __________________ |
| د A/B خیالي قاعده شته | __________________ |
| Pharmacy approved او Pharmacist غړی دی | __________________ |
| د A stock 12 او د B stock 8 ثبت شول | __________________ |
| ملاقات scheduled، checked_in او in_progress شو | __________________ |
| حساسیت C mapped او reviewed دی | __________________ |
| طبي یادښت finalized شو | __________________ |
| دوه کرښې لرونکې Draft او تازه clear check جوړ شول | __________________ |
| Signed مقدارونه A=10 او B=6 دي | __________________ |
| Delivery queued، received او accepted شو | __________________ |
| جزوي او بشپړ dispensing وروسته A=2 او B=2 دي | __________________ |
| Patient یوازې خپل مجاز معلومات ویني | __________________ |
| Profile عکس له Save او refresh وروسته پاتې دی | __________________ |
| د خپل پاسورډ بدلون او د اډمین reset وازمویل شول | __________________ |
| جلا حساب status او soft deletion وازمویل شول | __________________ |
| Messages لېږل، لوستل، reply او محرمیت سم دي | __________________ |
| Notifications، ساعت، ژبې او Refresh سم دي | __________________ |
| Reports، CSV، Audit او Sign out سم دي | __________________ |

# ۵۱. منفي ازموینې او د بریا وروستی معیار

منفي ازموینه هغه وخت بریالۍ ده چې سیستم ناسم کار رد کړي، نه دا چې هره غوښتنه `200` ورکړي.

۱. غلط پاسورډ او د Login غلط رول وازمویه؛ ننوتل باید رد شي.
۲. Patient د Admin د Users/Audit لارې ته یوسه؛ اجازه باید ونه لري.
۳. د بل Doctor ملاقات یا د بلې Pharmacy delivery وازمویه؛ لاسرسی باید محدود وي.
۴. په جلا خیالي تمرین کې unmapped allergy یا ورکه pair قاعده پرېږده؛ unknown باید signing بند کړي.
۵. په جلا خیالي pair کې warning ثبت کړه؛ warning باید د بشپړې coverage په شتون کې هم signing بند کړي.
۶. له plan څخه زیات dispensing، غلط batch او expired batch وازمویه؛ stock باید بدل نه شي.
۷. زوړ version بیا ولېږه؛ conflict باید پخوانی ریکارډ په پټه overwrite نه کړي.
۸. Logout وروسته هماغه token وکاروه؛ protected API باید یې ونه مني.

اصلي تمرین هغه وخت بشپړ دی چې د ناروغ، Doctor، نسخې، delivery، stock او Patient portal اړیکې ټولې سمې وي. یوازې د فورم بریالی پیغام د ټول جریان ثبوت نه دی.

د ازموینې شواهدو لپاره یوازې خیالي screenshots، ID، وخت، رول، HTTP status او تمه شوې/حقیقي پایله وساته. passwords، tokens او حقیقي طبي معلومات په راپور کې مه ښکاره کوه.

# ۵۲. د ازموینې د ثبوت پاڼه او وروستی تصمیم

د هرې برخې له ترسره کولو وروسته دا بڼه په خپل شخصي یادښت کې ډکه کړه:

| د ثبت ټکی | ته یې ډکوې |
| --- | --- |
| د برخې نوم او د PDF ګام | __________________ |
| د ازموینې نېټه او د کابل وخت | __________________ |
| کارول شوی رول | __________________ |
| خیالي ریکارډ ID | __________________ |
| تمه شوې پایله | __________________ |
| حقیقي پایله او HTTP که API وي | __________________ |
| بریالی، ناکام یا لا نه ازمویل شوی | __________________ |
| د خطا لنډ متن او د حل ګام | __________________ |

د سیستم بشپړه ازموینه یوازې هغه وخت تایید کړه چې core ناروغ-ملاقات-نسخه-pharmacy-stock-portal جریان، نوي profile/messages او د واک منفي چکونه ټول په خپل ثبت کې لرې.

د دې PDF جوړېدل ستا په اصلي database کې د ټولو ګامونو د اجرا ادعا نه ده. دا د موجودو پاڼو او API کوډ له مخې د لاسي ازموینې عملي ترتیب دی. خپل حقیقي شواهد او پاتې ستونزې ته په خپله ثبتوه.

د فایلونو د ساتلو لپاره یوازې خیالي معلومات وکاروه. د حقیقي ناروغ معلومات، password، token او signing key PDF یا GitHub ته مه نقلوه.

# ۵۳. اختیاري اتومات ازموینې او سرچینې

دا لارښود په اصل کې د لاسي data entry او کتنې لپاره دی. د کوچني بدلون پر مهال یوازې اړوند اتومات ازموینې چلوه؛ هر ځل د ټولو فایلونو بشپړه suite ضروري نه ده.

د Frontend په فولډر کې بېلګې:

```powershell
npm run build
npm run test:patients
npm run test:appointments
npm run test:workflow
```

که اوسنی dev server پر `5173` روان وي، عادي mocked browser tests ته یې پته ورکولای شې:

```powershell
$env:PLAYWRIGHT_BASE_URL='http://localhost:5173'
npm run test:patients
```

`test:workflow` جلا live test server او موقتي database کاروي. د Vite د بل process د lock په صورت کې د خپل dev سرور اوسنی کار خوندي ودروه او وروسته جلا workflow وچلوه. د اصلي database پاکولو یا production ته د دې قومانده لېږلو اړتیا نشته.

د دقیقو API fields لپاره د پروژې دا موجود اسناد ولوله: `AUTH_API.md`، `DOCTOR_API.md`، `APPOINTMENT_API.md`، `MEDICAL_RECORD_API.md`، `MEDICINE_API.md`، `PATIENT_ALLERGY_API.md`، `INTERACTION_API.md`، `PRESCRIPTION_DRAFT_API.md`، `PRESCRIPTION_SAFETY_API.md`، `PRESCRIPTION_SIGNING_API.md`، `PHARMACY_API.md`، `PHARMACY_MEMBERSHIP_API.md`، `INVENTORY_API.md`، `TRANSMISSION_API.md`، `PATIENT_PORTAL_API.md`، `NOTIFICATION_API.md`، `REPORTS_API.md` او `ADMIN_SETTINGS_API.md`.

د نوو برخو دقیق fields په USER_PROFILE_API.md او MESSAGES_API.md کې هم شته.

د Frontend د اوسنیو پاڼو تشریح په `frontend/README.md` کې ده. زاړه status اسناد تاریخي حالت ښيي؛ د اوسني کوډ او تازه پاڼو له حالت سره یې یو ځای ولوله. بشپړه تعلیمي ازموینه د حقیقي روغتون د production او clinical تایید بدیل نه ده.
