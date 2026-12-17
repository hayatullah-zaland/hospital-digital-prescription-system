# د معلوماتو ثبت او ازموینې بشپړ لارښود

Hospital Digital Prescription Management System

ژبه: پښتو | د لارښود نېټه: ۲۰۲۶-۱۲-۱۷

دا لارښود درته ښيي چې سیستم له پیله څنګه چالان کړې، حسابونه او معلومات څنګه ثبت کړې، او د ناروغ له ثبت څخه تر نسخې او درملو سپارلو پورې هر ګام څنګه وازمویې. د پاڼو او تڼیو انګلیسي نومونه هم لیکل شوي، څو په سیستم کې یې ژر پیدا کړې.

ټول نومونه، حسابونه، مواد، دواوې او طبي متنونه خیالي دي. د تعامل، حساسیت او لاسلیک برخې تعلیمي ازموینې دي؛ د حقیقي ناروغ د درملنې یا قانوني طبي تایید لپاره نه کارېږي. حتی د `clear` پایله یوازې د همدې محدودو خیالي معلوماتو نتیجه ده.

دا سند د موجود کوډ او API لارو له مخې برابر شوی. د سند جوړول ستا په اصلي database کې د دې ټولو ګامونو د اجرا معنا نه لري. د ازموینې پر مهال خپله پایله په وروستي چک لېست کې ولیکه.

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

# ۵. یوازې لومړی Admin په Postman جوړول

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

# ۶. نور حسابونه او عام تنظیمات

**رول: Admin**

۱. `Users` ته لاړ شه او `Create user account` ووهه.
۲. بشپړ نوم، ایمیل، پاسورډ او مطلوب رول ولیکه.
۳. لومړی Receptionist، بیا Doctor، Hospital pharmacist او Patient جوړ کړه.
۴. External pharmacist یوازې د بهرني درملتون د جلا ازموینې لپاره جوړ کړه.
۵. د هر حساب د بریا پیغام او په لېست کې موجودیت وګوره.

د Doctor حساب جوړول د هغه د مسلکي پروفایل بدیل نه دی. د Patient حساب جوړول هم د ناروغ د ثبت او تایید شوي لینک بدیل نه دی.

`Hospital settings` پرانیزه. د خیالي روغتون نوم `Fictional Teaching Hospital`، خیالي پته، شمېره او `clinic.demo@example.test` ولیکه. د بدلون دلیل هم ورکړه او خوندي یې کړه.

تمه: تازه معلومات او لوړ شوی version ښکاره شي. یو عادي حساب باید عام contact معلومات ولوستلای شي، خو د Admin د سمون فورمه ونه لري.

د حساب او ریکارډ معلوماتو له جوړېدو وروسته په My account کې خپل رول وګوره. د بل رول د ازموینې لپاره Sign out وکړه او د هماغه رول په حساب ننوځه؛ یوازې د Login د انتخاب بدلول صلاحیت نه زیاتوي.

# ۷. ناروغ ثبت او له login حساب سره نښلول

**د ثبت رول: Admin یا Receptionist؛ د لینک رول: یوازې Admin**

`Patients` او بیا `Register patient` پرانیزه. دا خیالي معلومات داخل کړه:

| ډګر | بېلګه |
| --- | --- |
| Full name | Fictional Ahmad |
| Date of birth | 1998-05-10 |
| Gender | male |
| Phone | +93 700 111 222 |
| Address | Fictional Kabul address |

خوندي یې کړه، جزئیات یې پرانیزه او Patient ID وساته. د نوم یا ټیلیفون له مخې یې ولټوه. تمه: یو ثبت شوی ناروغ ومومې، د جزئیاتو معلومات یې له فورم سره برابر وي، او د پاڼې لنډیز کارتونه حقیقي شمېرې وښيي.

اوس د Admin په حساب د همدې ناروغ د جزئیاتو د account link برخه پرانیزه. د `patient.demo@example.test` حساب وټاکه، د خیالي هویت د کتنې checkbox ووهه، دلیل ورکړه او `Link verified account` ووهه.

تمه: فعال linked account ښکاره شي. د ناروغ حساب ID او د ناروغ ریکارډ ID جلا وساته. یوازې یو شان نوم یا ایمیل په اتومات ډول Portal نه خلاصوي.

منفي ازموینه: د زېږېدو راتلونکې نېټه او ناسم ټیلیفون داخل کړه؛ فورم باید ناسم معلومات ونه مني. دا ناکامه ازموینه په یوه نوې تشه فورمه کې وکړه، نه د اصلي تمرین د معلوماتو په خرابولو.

# ۸. د ډاکټر پروفایل او کاري وختونه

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

# ۹. درې خیالي مواد او دوه دواوې ثبتول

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

# ۱۰. د تعامل د خیالي قاعدې جوړول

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

# ۱۱. درملتون ثبت، تایید او غړیتوب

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

# ۱۲. د درملو لومړنۍ ذخیره ثبتول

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

# ۱۳. د ناروغ ملاقات ثبتول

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

# ۱۴. ناروغ حاضرول او معاینه پیلول

**لومړی رول: Admin یا Receptionist**

د ملاقات جزئیات پرانیزه. د `Update appointment status` په فورمه کې `Checked in` وټاکه، `Update status` ووهه او د تایید کړکۍ ومنه.

تمه: حالت له `scheduled` څخه `checked_in` ته واوړي. حاضرول د معاینې پیل نه دی؛ دا دوه جلا ګامونه دي.

**دوهم رول: د همدې ملاقات Doctor**

Sign out وکړه، د `doctor.demo@example.test` په حساب ننوځه او خپل ملاقات پرانیزه. کله چې د پیل وخت ورسېږي، `In progress` وټاکه او حالت تازه کړه.

تمه: حالت `in_progress` شي او د `Patient allergies`، طبي یادښت او `Create prescription draft` اړوند لارې د موجودو اجازو له مخې ښکاره شي.

که د پیل وخت نه وي رسېدلی، د پیل تڼۍ باید بنده وي. دا سمه پایله ده. بل Doctor هم د دې ملاقات لیکوال نه دی او باید ورته clinical اجازه ورنه کړل شي.

په اصلي ترتیب کې ملاقات تر حساسیتونو، یادښت، safety check او signing مخکې مه بشپړوه. د روان ملاقات اجازه د دې لیکنو او کتنو مهم شرط دی.

# ۱۵. د حساسیت خیالي راپور او تایید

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

# ۱۶. طبي یادښت او د ناروغ تاریخچه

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

# ۱۷. د نسخې Draft جوړول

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

# ۱۸. د Safety check پایله سم لوستل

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

# ۱۹. د نسخې تعلیمي لاسلیک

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

# ۲۰. نسخه درملتون ته لېږل

**رول: د signed نسخې لیکونکی Doctor**

۱. د نسخې په verified signature برخه کې `Choose destination pharmacy` ووهه.
۲. Fictional Teaching Pharmacy وټاکه.
۳. `Confirm prescription transmission` ووهه او تایید ومنه.
۴. د transmission جزئیات وګوره او Transmission ID وساته.

تمه: نوی delivery د `Queued for pharmacy` یا `queued` حالت ولري، او destination هماغه approved/active درملتون وي.

د لېږلو لپاره signed dispensePlan پکار دی؛ د پخوانۍ لاسلیک شوې نسخې خالي مقدارونه وروسته په پټه نه ډکېږي. هره نسخه یوازې یو destination لري. د دوهم درملتون لېږل او transfer د همدې جریان عادي تکرار نه دی.

که له کلیک وروسته شبکه پرې شي، نتیجه نامعلومه وګڼه. لومړی transmission لېست یا جزئیات ولوله. که UI د هماغې غوښتنې retry وړاندې کوي، هماغه ساتل شوی requestId او body وکاروه؛ په نوي requestId یې ړوند مه تکراروه.

د `requestId` موخه دا ده چې د یوې غوښتنې تکرار stock یا delivery دوه ځله جوړ نه کړي. UI یې په حافظه کې اداره کوي؛ Postman کې د هماغې هڅې UUID او body په خپله یو شان ساته.

# ۲۱. Pharmacist نسخه ترلاسه او ومني

**رول: د هماغه درملتون فعال Hospital pharmacist**

د Doctor حساب Sign out کړه او `pharmacy.demo@example.test` ته ننوځه. `Prescription transmissions` پرانیزه او هماغه delivery پیدا کړه.

لومړی د processing فورم کې د ترلاسه کولو عمل وکاروه. `Processing reason` ته خیالي دلیل ولیکه، `Confirm pharmacy action` ووهه او تایید ومنه.

تمه: حالت `received` یا `Received by pharmacy` شي.

بیا د منلو عمل وټاکه، دلیل ورکړه او همدا تایید تکرار کړه. تمه: حالت `accepted` یا `Accepted by pharmacy` شي. د هر بریالي عمل وروسته تازه version وکاروه؛ UI دا له وروستي ځواب څخه اخلي.

بل pharmacist چې د دې درملتون غړیتوب نه لري باید delivery ته اجازه ونه لري. Admin د history کتنه کولای شي، خو د recipient pharmacist پر ځای dispensing نه شي کولای.

د Reject ازموینه په جلا delivery وکړه. د اصلي بریالي تمرین delivery مه reject کوه؛ rejected نسخه په همدې لاره accepted ته نه ګرځي او بل درملتون ته یې اتومات بیا لېږل نشته.

# ۲۲. لومړی جزوي، بیا بشپړ درمل سپارل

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

# ۲۳. ملاقات بشپړول او Patient portal کتل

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

# ۲۴. Cancel، correction او نورې جلا ازموینې

دا ازموینې د اصلي بشپړ سپارل شوي delivery پر ځای په جلا خیالي نسخه او مناسب ملاقات ترسره کړه.

**له سپارلو مخکې Cancel:** لیکونکی Doctor د signed نسخې cancellation برخه پرانیزي، دلیل ورکړي او تایید وکړي. تمه: د لغوه کېدو جلا record او cancelled delivery؛ پخوانی signed متن او signature نه بدلېږي. Pharmacist بیا dispensing نه شي کولای.

**له سپارلو مخکې Correction:** لیکونکی Doctor د هماغه Patient خپل وخت ته رسېدلی `in_progress` ملاقات وټاکي او د اصلاح دلیل ورکړي. تمه: پخوانۍ نسخه لغوه شي، نوې تړلې Draft د مستقل ID سره جوړه شي. نوې Draft سمول، نوی check، نوی dispensePlan او بیا signing غواړي.

**له سپارلو وروسته:** Cancel او دا correction باید رد شي. حقیقي clinical returns او له dispensing وروسته د درملو د بېرته راګرځولو workflow په دې نسخه کې مه فرض کوه.

**طبي یادښت:** finalized یادښت ته correction د جلا، دلیل لرونکي ثبت له لارې کېږي؛ پخوانۍ محتوا په پټه نه پاکېږي.

**ملاقات:** Receptionist د راتلونکي scheduled ملاقات reschedule په دلیل ازمویلای شي. No-show یوازې د ملاقات له پای وروسته شته. پخواني وختونه او دلایل باید په history کې پاتې وي.

# ۲۵. Notifications، Navbar او Dashboard

**اعلان:** Admin د `Notifications` له `Send announcement` څخه د یوه خیالي User حساب لپاره سرلیک او ساده پیغام ولیکي. تر تایید وروسته د هماغه ترلاسه کوونکي حساب ته ننوځه. تمه: اعلان یوازې د هغه په inbox کې ښکاره شي.

یوازې د خبرتیا پرانیستل یې لوستل شوې نه نښه کوي. `Mark as read` ووهه. تمه: read وخت ثبت شي او د navbar نالوستل شوی شمېر تازه شي.

د navbar زنګ د ټولو ننوتلو رولونو لپاره شته. شمېر عموماً هرې ۳۰ ثانیې، بېرته کړکۍ ته په راتلو او د شبکې په بېرته وصل کېدو تازه کېږي. `99+` یوازې لنډه ښودنه ده. دا د browser بهر email، SMS یا push نه دی.

په navbar کې نېټه او ساعت څنګ په څنګ د کابل وخت ښيي. ساعت هره ثانیه تازه کېږي، او د کمپیوټر د ساعت په سموالي تکیه کوي. د ژبې له بدلون سره باید ځایونه بدل نه شي.

Dashboard د رول له مخې شمېرې او مجاز چارتونه ښيي. د لېستونو کوچني کارتونه دوه کچې جلا کوي: د سرور د پایلو ټول شمېر، او د همدې ښکاره پاڼې حالتونه. د ۱۰ ریکارډونو د پاڼې شمېر د ټول database شمېر مه ګڼئ.

Light/Dark بدل کړه، English، پښتو او دري وازمویه، sidebar کوچنی کړه او په موبایل کې هم وګوره. Refresh باید فعال session وساتي؛ له session د ختمېدو یا logout وروسته بیا login پکار دی.

# ۲۶. راپورونه، Audit، Users او Sessions

**Reports:** په مجاز حساب `Reports` پرانیزه. Report type او د کابل from/to نېټې وټاکه، `Generate report` ووهه او جدول/چارت وګوره. دواړه سرحدي ورځې شاملې دي؛ اعظمي موده ۹۰ ورځې ده. د Inventory راپور د pharmacy اوسنی snapshot دی او د تاریخي stock balance راپور مه ترې جوړوه.

د `Download CSV` له لارې فایل واخله. فلټرونه چې بدل کړې، تر نوي Generate مخکې CSV باید فعال نه وي. د نسخو راپور د academic signed records او legacy ریکارډونو clinical اعتبار نه ثابتوي؛ Safety راپور د کتنو هڅې شمېري، نه unique نسخې.

**Audit:** Admin د `Audit history` نېټې او action فلټر کړي. د تنظیماتو، راپورونو، pharmacy او د نسخې workflow ثبت شوې پېښې وګوري. دا د ټولو پخوانیو کارونو او ناکامو loginونو بشپړ امنیتي audit نه دی.

**Users:** په یوه اضافي خیالي حساب د active حالت بدلون وازمویه. دلیل، د Admin اوسنی پاسورډ او تایید ورکړه. غیرفعال حساب باید په پخواني token لاسرسی ونه لري. بیا فعالول پخوانی token نه راژوندی کوي؛ نوی signin غواړي. اصلي Admin مه بندوه.

**My sessions:** د خپل حساب فعال loginونه وګوره، یو بل session revoke کړه او بیا اوسنی session Sign out کړه. تمه: هره وسیله خپل session ولري؛ د یوه بندول نور ټول loginونه په خپله نه بندوي. Password recovery یا د عمومي رول د بدلون فورمه مه فرض کوه.

# ۲۷. په Postman کې signin او د ځوابونو لوستل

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

# ۲۸. د Postman د اصلي جریان لنډې لارې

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

# ۲۹. د نسخې او درملتون مهمې API غوښتنې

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

# ۳۰. د Postman لېږل، منل او dispensing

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

# ۳۱. عامې خطاګانې او سم حل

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

# ۳۲. وروستی چک لېست او د پایلو ثبت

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
| Notifications، ساعت، ژبې او Refresh سم دي | __________________ |
| Reports، CSV، Audit او Sign out سم دي | __________________ |

# ۳۳. منفي ازموینې او د بریا وروستی معیار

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

# ۳۴. اختیاري اتومات ازموینې او سرچینې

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

د Frontend د اوسنیو پاڼو تشریح په `frontend/README.md` کې ده. زاړه status اسناد تاریخي حالت ښيي؛ د اوسني کوډ او تازه پاڼو له حالت سره یې یو ځای ولوله. بشپړه تعلیمي ازموینه د حقیقي روغتون د production او clinical تایید بدیل نه ده.
