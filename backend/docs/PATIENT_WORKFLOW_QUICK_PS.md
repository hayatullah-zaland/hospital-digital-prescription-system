# ۱. چمتووالی او لومړني معلومات

د یوه ناروغ لنډ عملي جریان | ۲۰۲۶-۱۲-۲۱

ګامونه په ترتیب عملي کړه. ټول معلومات او درمل خیالي دي؛ د حقیقي درملنې لپاره نه دي. په بکسونو کې انګلیسي تڼۍ او بېلګې له کیڼ لوري لوستل کېږي. پښتو تشریح له ښي لوري ولوله.

## ۱) سرورونه او د ډیټابیس شرط

د پروژې دواړه برخې چالان کړه. ډیټابیس باید د معاملاتو ملاتړ ولري. د وروستۍ کتنې عادي ډیټابیس تر سم تنظیم مخکې د حساب نښلول او د درملتون لیکنې نه شي بشپړولای. د ننوتلو راز او ثابت لاسلیک کیلي هم پکار دي.

```text
Backend / Frontend: npm run dev
MongoDB: Replica Set | JWT_SECRET | PRESCRIPTION_SIGNING_KEY_V1
```

## ۲) اډمین: د حسابونو چمتو کول

د موجود اډمین له حسابه لاندې څلور فعال حسابونه جوړ کړه. که مخکې موجود وي، بیا یې مه جوړوه. خپل ازمایښتي پاسورډونه په شخصي ډول وساته.

```text
Users: receptionist         reception.demo@example.test
       doctor               doctor.demo@example.test
       hospital_pharmacist  pharmacy.demo@example.test
       patient              patient.demo@example.test
```

## ۳) اډمین: ډاکټر او کاري وخت

د ډاکټر حساب وټاکه، پروفایل یې فعال وساته او د ملاقات د ورځې کاري وخت ثبت کړه. تمه: فعال پروفایل او خالي دېرش دقیقې وختونه.

```text
Doctors > Add doctor profile > Save profile
Specialization: General Medicine | Department: Outpatient
Registration number: DEMO-DOC-01 | Weekly availability: 08:00-18:00
```

## ۴) اډمین: خیالي مواد، درمل او قاعده

درې مواد او دوه درمل جوړ کړه. لومړی درمل یوازې له لومړي، دوهم یوازې له دوهم مواد سره وتړه. د دواړو موادو د جوړې لپاره لاندې خیالي قاعده ثبت کړه. درېیم مواد د حساسیت د تمرین لپاره جلا دی.

```text
Ingredients: DEMO-ING-A | DEMO-ING-B | DEMO-ING-C
DEMO-MED-A: Fictional Medicine A | 10 demo units | tablet | Ingredient A
DEMO-MED-B: Fictional Medicine B | 20 demo units | tablet | Ingredient B
Interaction rules: A + B > No interaction in this fictional example
```

## ۵) اډمین: درملتون او غړیتوب

دا خیالي داخلي درملتون ثبت، تایید او فعال کړه. د درملتون کارکوونکي ته فعال غړیتوب ورکړه. هر تایید ته د روزنې واضح دلیل ولیکه.

```text
Pharmacies > Register pharmacy > Approve
DEMO-PHARM-01 | Fictional Teaching Pharmacy | hospital
Address: Fictional clinic street | Phone: +93700222333
Pharmacy memberships > Grant membership: pharmacy.demo@example.test
```

## ۶) د درملتون کارکوونکی: لومړنۍ ذخیره

د څنګ مېنو له لاندې د وتلو تڼۍ ووهه او د درملتون حساب ته ننوځه. خپل درملتون وټاکه، دوه زېرمې ثبت کړه؛ د ختمېدو نېټه راتلونکې او دلیل یې خیالي وي. پخوانۍ ثبت شوې ذخیره بیا مه زیاتوئ.

```text
Medicine inventory > Receive stock batch
Medicine A | DEMO-LOT-A-01 | Quantity: 12
Medicine B | DEMO-LOT-B-01 | Quantity: 8
```

# ۲. ریسپشن او ډاکټر: له ثبت تر معاینې

حسابونه وار په وار وکاروه. د یوه براوزر عادي ټبونه د ننوتلو حساب شریکوي؛ د رول بدلولو لپاره له څنګ مېنو ووځه او بیا ننوځه.

## ۷) ریسپشن: ناروغ او خپلوان ثبت کړه

د ناروغ فورمه په دې خیالي معلوماتو ډکه کړه. خوندي یې کړه، جزئیات وګوره او د ناروغ د ریکارډ پېژندشمېره وساته. د خپلوان اضافي معلوماتو کې د روزنې خیالي اړیکه ولیکه.

```text
Patients > Register patient > Save patient
Full name: Fictional Ahmad | Date of birth: 1998-05-10 | Gender: male
Phone: +93700111222 | Address: Fictional Kabul address
Relative full name: Fictional Brother | Relationship to patient: Brother
Relative phone number: +93711222333 | Relative address: Fictional Kandahar
```

## ۸) اډمین: د ناروغ شخصي حساب ونښلوه

د همدې ناروغ په جزئیاتو کې لاندې حساب وټاکه، د هویت کتنه تایید او دلیل ولیکه. تمه: فعاله اړیکه. دا د ثبت تایید نه دی؛ یوازې د ناروغ ننوتلو ته اجازه ورکوي. د ننوتلو حساب او طبي ریکارډ جلا پېژندشمېرې لري.

```text
Patient portal access > patient.demo@example.test > Link verified account
Expected: Linked account
```

## ۹) ریسپشن: ملاقات وټاکه

همدا ناروغ او چمتو شوی ډاکټر وټاکه. د نن ورځې نږدې راتلونکی خالي وخت واخله چې د ډاکټر په کاري وخت کې وي. د ملاقات پېژندشمېره وساته او ټاکلي وخت ته انتظار وباسه.

```text
Appointments > Book appointment | Expected: scheduled
Example: current time 10:08 > choose an available 10:30 slot
```

## ۱۰) ریسپشن او بیا ډاکټر: حاضرول او پیل

ریسپشن ناروغ حاضر کړي. بیا د همدې ملاقات ډاکټر ته ننوځه او کله چې ټاکلی وخت ورسېږي، معاینه پیل کړه. تر نسخې او لاسلیک مخکې ملاقات مه بشپړوه.

```text
Receptionist: Update appointment status > Checked in > Update status
Doctor: In progress > Update status | Expected: in_progress
```

## ۱۱) ډاکټر: خیالي حساسیت تایید کړه

د درېیم موادو خیالي راپور ثبت کړه؛ غبرګون ته خیالي خارښت ولیکه. مواد په څرګند ډول وټاکه، یوازې نوم لیکل بسنه نه کوي. وروسته راپور د دلیل په ورکولو تایید کړه. د حقیقي ناروغ حساسیت د تمرین لپاره مه بدلوه.

```text
Patient allergies > Record allergy report
Substance: Fictional Component C | Mapping: Ingredient C
Kind: Allergy | Source: Patient reported | Clinical review: Confirmed
```

## ۱۲) ډاکټر: طبي یادښت بشپړ کړه

له ملاقات څخه نوی طبي یادښت پرانیزه. شکایت، تشخیص او مشاهدې خیالي ولیکه؛ نه کارېدونکې اختیاري اندازې تشې پرېږده. یادښت وساته او بیا یې بشپړول تایید کړه. تشه مسوده ناروغ ته نه خپرېږي.

```text
Create medical note > Save > Finalize | Expected: finalized
```

# ۳. ډاکټر او درملتون: نسخه تر منلو

په دې تمرین کې دوه درمل، د دواړو موادو د تعامل قاعده او د درېیم موادو تایید شوی حساسیت یوځای کارېږي. ټولې پایلې یوازې تعلیمي دي.

## ۱۳) ډاکټر: د دوو درملو نسخه جوړه کړه

د روان ملاقات څخه نسخه پرانیزه. دواړه درمل په جلا کرښو ورزیات کړه. تشخیص، دوز، تکرار او موده خیالي ولیکه؛ لارښوونو ته ولیکه چې د حقیقي استعمال لپاره نه ده. د نسخې پېژندشمېره وساته.

```text
Create prescription draft > Add medicine line > Save prescription draft
Medicines: Fictional Medicine A + Fictional Medicine B | Expected: draft
Fields: Diagnosis | Dosage | Frequency | Duration | Instructions
```

## ۱۴) ډاکټر: د خوندیتوب تعلیمي کتنه

نوې کتنه وچلوه. تمه: تازه، بشپړه او بې خبرداري خیالي پایله. که معلومات نامعلوم یا خبرداری وي، د موادو تړاو، قاعده او حساسیت وګوره؛ لاسلیک په زور مه تکراروه. له هر سمون وروسته نوې کتنه پکار ده.

```text
Run new simulated check | Required: clear and current
Blocked: warning | unknown | stale
```

## ۱۵) ډاکټر: تعلیمي لاسلیک

د لومړي درمل ټول سپارل کېدونکي واحدونه لس او د دوهم شپږ ولیکه. دا د ذخیرې مقدار دی، له دوز څخه نه حسابېږي. د تعلیمي حالت منل تایید کړه او خپل اوسنی پاسورډ ورکړه. له لاسلیک وروسته عادي سمون نشته.

```text
Dispense plan: Medicine A = 10 | Medicine B = 6
Sign academic prescription | Expected: signed; integrity valid
```

## ۱۶) ډاکټر: نسخه درملتون ته ولېږه

هماغه تایید شوی فعال درملتون وټاکه او لېږل تایید کړه. د لېږد پېژندشمېره وساته. که شبکه پرې شي، د بیا لېږلو مخکې موجوده پایله وګوره.

```text
Choose destination pharmacy > Fictional Teaching Pharmacy
Confirm prescription transmission | Expected: queued
```

## ۱۷) د درملتون کارکوونکی: ترلاسه کول

د همدې درملتون حساب ته ننوځه، نسخه پیدا کړه او د ترلاسه کولو عمل له دلیل سره تایید کړه. که نسخه نه ښکاري، خپل فعال غړیتوب او ټاکل شوی درملتون وګوره.

```text
Prescription transmissions > Processing reason > Confirm pharmacy action
Expected: received / Received by pharmacy
```

## ۱۸) د درملتون کارکوونکی: نسخه ومنه

اوس د منلو عمل وټاکه، دلیل ورکړه او تایید یې کړه. تمه: منل شوې نسخه. د اصلي تمرین نسخه مه ردوئ؛ د ردولو ازموینه جلا نسخه غواړي.

```text
Accept > Processing reason > Confirm pharmacy action
Expected: accepted / Accepted by pharmacy
```

# ۴. درمل سپارل او وروستۍ کتنه

مقدارونه د همدې خیالي تمرین له معلوماتو سره پرتله کړه. بشپړه شوې نسخه بیا مه سپاره او اصلي معلومات د ناکامې ازموینې لپاره مه پاکوه.

## ۱۹) د درملتون کارکوونکی: لومړی جزوي سپارل

د لومړي درمل له ثبت شوې زېرمې څلور واحده وټاکه، دلیل ولیکه او سپارل تایید کړه. تمه: نسخه په جزوي ډول سپارل شوې وي. د دواړو درملو پاتې مقدارونه لاندې وګوره.

```text
Allocate dispensing batches > DEMO-LOT-A-01: 4 > Confirm dispensing
Status: partially_dispensed | Stock: A = 8, B = 8
Prescription remaining: A = 6, B = 6
```

## ۲۰) د درملتون کارکوونکی: پاتې مقدار بشپړ کړه

له دواړو زېرمو پاتې شپږ شپږ واحده په یوه عمل وسپاره. تمه: نسخه بشپړه سپارل شوې، پاتې غوښتنه صفر او د هر درمل موجودي دوه واحده وي. د سپارلو تاریخچه او د ذخیرې حرکتونه وګوره.

```text
DEMO-LOT-A-01: 6 | DEMO-LOT-B-01: 6 > Confirm dispensing
Status: dispensed | Stock: A = 2, B = 2 | Remaining: A = 0, B = 0
```

## ۲۱) ډاکټر: ملاقات وتړه

د همدې ډاکټر حساب ته بېرته ننوځه. یادښت او لاسلیک شوې نسخه وګوره، بیا ملاقات بشپړ کړه. دا د تمرین ترتیب دی؛ په عادي کار کې د معاینې او د درملتون وخت جلا کېدای شي.

```text
Appointments > Update appointment status > Completed
```

## ۲۲) ناروغ: خپل معلومات وګوره

د لاندې ناروغ حساب ته ننوځه. خپل ملاقات، بشپړه طبي تاریخچه، لاسلیک شوې نسخه، حساسیت او د درملو د ترلاسه کولو تاریخچه وګوره. له اډمین سره فعاله اړیکه نه وي، شخصي معلومات نه خلاصېږي.

```text
patient.demo@example.test > Patient portal
Appointments | Medical history | Prescriptions | Allergies | Dispense history
```

## ۲۳) اډمین: راپور او تاریخچه

د تمرین د مودې راپور واخله او د حساب نښلولو، نسخې او درملتون موجودې پېښې وګوره. د عمومي پاڼې شمېرې د خپل حساب له اجازو سره پرتله کړه؛ ټول شمېر د یوه ناروغ معنا نه لري.

```text
Reports > Appointments / Prescriptions > CSV
Audit logs | Dashboard
```

## ۲۴) وروستی چک او د خطا حل

ناروغ او خپلوان خوندي، ملاقات بشپړ، یادښت بشپړ، نسخه لاسلیک او درمل سپارل شوي وي. ناروغ خپل معلومات وویني. د یوه ګام خطا وي، هماغه ګام وګوره. د نامعلومې پایلې پر مهال لومړی موجود حالت ولوله؛ ړوند تکرار مه کوه.

```text
Final stock: A = 2, B = 2
503: Check Replica Set / signing key | 403: Check role and access
409: Reload current state | Early appointment: wait for its start time
```
