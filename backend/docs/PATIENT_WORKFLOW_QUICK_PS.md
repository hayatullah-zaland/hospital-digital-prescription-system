# ۱. چمتووالی - یوازې د لومړي تمرین لپاره

د یوه ناروغ لنډ عملي جریان | ۲۰۲۶-۱۲-۲۱

دا څلور مخیز تمرین په ترتیب عملي کړه. ټول نومونه، دواوې، حساسیت او طبي متنونه خیالي دي؛ د حقیقي درملنې لپاره نه دي. هر ګام چې بریالی شو، وروسته بل ته لاړ شه. دا لارښود دی؛ ستا په اصلي ډیټابیس کې دا ګامونه نه دي اجرا شوي.

## ۱) سرورونه او مهم شرط

Backend او Frontend کې جلا npm run dev وچلوه او د Vite پته پرانیزه. MongoDB باید Replica Set وي او JWT_SECRET او ثابت PRESCRIPTION_SIGNING_KEY_V1 تنظیم وي. ستا د وروستۍ کتنې MongoDB Standalone و؛ تر سم تنظیم مخکې حساب نښلول، ذخیره او dispensing د 503 خطا ورکولای شي. یوازې Refresh دا شرط نه پوره کوي.

## ۲) Admin - د تمرین حسابونه

په موجود Admin حساب ننوځه. Users کې د Receptionist، Doctor، Hospital pharmacist او Patient څلور فعال حسابونه جوړ کړه. خیالي ایمیلونه: reception.demo@example.test، doctor.demo@example.test، pharmacy.demo@example.test او patient.demo@example.test. خپل ازمایښتي پاسورډونه وساته؛ دلته یې مه لیکه. که حسابونه موجود وي، بیا یې مه جوړوه.

## ۳) Admin - ډاکټر او کاري وخت

Doctors > Add doctor profile: د Doctor حساب وټاکه؛ Specialization = General Medicine، Department = Outpatient، Registration number = DEMO-DOC-01. Active profile وساته. Weekly availability کې د ملاقات د ورځې وخت، مثلاً 08:00 تر 18:00، خوندي کړه. تمه: فعال پروفایل او خالي ۳۰ دقیقې وختونه.

## ۴) Admin - خیالي دواوې او قاعده

Medicine catalog کې Ingredients: DEMO-ING-A، DEMO-ING-B او DEMO-ING-C جوړ کړه. Medicines کې DEMO-MED-A یوازې له A او DEMO-MED-B یوازې له B سره وتړه؛ نومونه Fictional Medicine A او Fictional Medicine B، form = tablet، strength = 10 demo units او 20 demo units. د ingredient Add عمل بشپړ کړه. Interaction rules کې د A/B جوړې لپاره No interaction in this fictional example ثبت کړه؛ دقیق outcome = no_demo_interaction.

## ۵) Admin - درملتون او اجازه

Pharmacies > Register pharmacy: Code = DEMO-PHARM-01، Name = Fictional Teaching Pharmacy، Type = hospital، پته = Fictional clinic street، شمېره = +93700222333. خوندي، Approve او active یې وساته. Pharmacy memberships کې pharmacy.demo@example.test ته Grant membership ورکړه. هر تایید ته واضح خیالي دلیل ولیکه.

## ۶) Pharmacist - لومړنۍ ذخیره

د Sidebar لاندې Sign out ووهه او Pharmacist ته ننوځه. Medicine inventory کې خپل درملتون پرانیزه. Receive stock batch: د A لپاره DEMO-LOT-A-01، مقدار 12؛ د B لپاره DEMO-LOT-B-01، مقدار 8. د ختمېدو نېټه راتلونکې وټاکه او دلیل ولیکه. تمه: A = 12 او B = 8. که دا ذخیره مخکې ثبت وي، بیا یې مه زیاتوه.

# ۲. ریسپشن او ډاکټر - ناروغ تر معاینې

هر ځل د رول د بدلولو لپاره د Sidebar لاندې Sign out وکاروه. د یوه browser عادي tabs یو Login شریکوي؛ حسابونه وار په وار وکاروه.

## ۷) Receptionist - ناروغ ثبت کړه

Patients > Register patient: Full name = Fictional Ahmad، Date of birth = 1998-05-10، Gender = male، Phone = +93700111222، Address = Fictional Kabul address. د خپلوان نوم = Fictional Brother، Relationship = Brother، Phone = +93711222333، Address = Fictional Kandahar address، اضافي معلومات = د روزنې خیالي اړیکه. Save patient ووهه. تمه: جزئیات او د خپلوان معلومات ښکاره شي؛ Patient ID وساته.

## ۸) Admin - یوازې د Patient portal لاسرسی

د همدې ناروغ په جزئیاتو کې Patient portal access پرانیزه. patient.demo@example.test وټاکه، د هویت د کتنې checkbox تایید کړه، دلیل ولیکه او Link verified account ووهه. تمه: Linked account. دا د ناروغ د ثبت تایید نه دی؛ یوازې Login له همدې طبي ریکارډ سره نښلوي. د Login User ID او Patient ID جلا دي.

## ۹) Receptionist - ملاقات وټاکه

Appointments > Book appointment: همدا ناروغ او مخکې جوړ شوی ډاکټر وټاکه. د کابل د نن ورځې نږدې راتلونکی خالي slot واخله؛ مثلاً که اوس 10:08 وي، خالي 10:30. وخت باید په availability کې وي. تمه: scheduled. Appointment ID وساته؛ د معاینې د پیل لپاره باید ټاکلی وخت راورسېږي.

## ۱۰) Receptionist، بیا Doctor - حاضر او پیل

Receptionist د ملاقات په جزئیاتو کې Update appointment status > Checked in > Update status وکاروي. وروسته د همدې ملاقات Doctor ته ننوځه. کله چې ټاکلی وخت ورسېږي، In progress وټاکه. تمه: in_progress. تر حساسیت، نسخې او لاسلیک پورې ملاقات مه completed کوه.

## ۱۱) Doctor - خیالي حساسیت ثبت او تایید کړه

Patient allergies > Record allergy report: substance = Fictional Component C، kind = Allergy، source = Patient reported، reaction = د روزنې خیالي خارښت. Ingredient mapping کې هماغه Ingredient C په څرګند ډول وټاکه. Save؛ بیا د راپور د سمون په Clinical review کې Confirmed او د کتنې دلیل ورکړه. تمه: confirmed او C mapping. C د A او B له دواوو جلا دی؛ د حقیقي ناروغ حساسیت د تمرین د بریا لپاره مه بدلوه.

## ۱۲) Doctor - طبي یادښت بشپړ کړه

د ملاقات له جزئیاتو Create medical note پرانیزه. Symptoms = خیالي شکایت، Diagnosis = خیالي تشخیص، Observations = د روزنې مثال. اختیاري اندازې چې نه کاروې تشې پرېږده. Save؛ Draft وګوره او Finalize تایید کړه. تمه: finalized. ناروغ ته د Doctor تش Draft نه خپرېږي.

# ۳. ډاکټر او درملتون - نسخه تر منلو

دوه خیالي دواوې، د A/B قاعده او تایید شوی C حساسیت د دې تمرین یوځای چمتووالی دی. د حقیقي درملو په اړه طبي پرېکړه ترې مه اخله.

## ۱۳) Doctor - دوه کرښې نسخه

د روان ملاقات جزئیات > Create prescription draft. خیالي Diagnosis ولیکه. Fictional Medicine A وټاکه او Add medicine line ووهه؛ بیا B هم ورزیاته کړه. د هرې دوا Dosage، Frequency او Duration ته «د روزنې خیالي مثال» او Instructions ته «د حقیقي استعمال لپاره نه ده» ولیکه. Save prescription draft. تمه: draft، دوه دواوې او تازه revision. Prescription ID وساته.

## ۱۴) Doctor - Safety check

Run new simulated check ووهه. تمه: تازه بشپړ clear. warning یا unknown وي، لاسلیک مه تکراروه؛ A/B ingredients او د جوړې قاعده، د C تایید او mapping وګوره. بل فعال unmapped حساسیت هم unknown جوړولای شي. د نسخې له بدلون وروسته نوی check پکار دی. clear یوازې د همدې محدودو خیالي معلوماتو پایله ده، حقیقي طبي خوندیتوب نه تضمینوي.

## ۱۵) Doctor - تعلیمي لاسلیک

په signing فورمه کې د A ټول ورکول کېدونکی مقدار 10 او د B مقدار 6 ولیکه. دا د ذخیرې واحدونه دي؛ له دوز څخه په اتومات نه حسابېږي. د simulation checkbox تایید کړه، د همدې Doctor اوسنی پاسورډ ورکړه او Sign academic prescription ووهه. تمه: signed او د محتوا د integrity تصدیق. له لاسلیک وروسته عادي Edit نشته.

## ۱۶) Doctor - درملتون ته ولېږه

Choose destination pharmacy > Fictional Teaching Pharmacy > Confirm prescription transmission؛ تایید ومنه. تمه: Queued for pharmacy یا queued. Transmission ID وساته. دا درملتون باید approved او active وي. که شبکه پرې شي، د نوې نسخې یا نوې غوښتنې تر جوړولو مخکې موجود delivery وګوره.

## ۱۷) Pharmacist - ترلاسه کول

د همدې درملتون Hospital pharmacist ته ننوځه. Prescription transmissions کې delivery پرانیزه. د processing په فورمه کې د ترلاسه کولو عمل وټاکه، Processing reason ولیکه او Confirm pharmacy action تایید کړه. تمه: Received by pharmacy یا received. که delivery نه ښکاري، خپل فعال membership او ټاکل شوی درملتون وګوره.

## ۱۸) Pharmacist - د نسخې منل

د همدې delivery په فورمه کې د منلو عمل وټاکه، دلیل ولیکه او Confirm pharmacy action بیا تایید کړه. تمه: Accepted by pharmacy یا accepted. اوس د batch ټاکلو او دوا سپارلو ته لاړ شه. د اصلي تمرین نسخه Reject مه کوه؛ د ردولو تمرین جلا delivery غواړي.

# ۴. درمل سپارل، د ناروغ کتنه او وروستی چک

دا مقدارونه یوازې د همدې تمرین لپاره دي: لومړنی stock A = 12 او B = 8؛ د signed نسخې ټول plan A = 10 او B = 6.

## ۱۹) Pharmacist - لومړی جزوي سپارل

Allocate dispensing batches: د A لپاره DEMO-LOT-A-01 batch وټاکه، مقدار 4 او دلیل ولیکه. Confirm dispensing تایید کړه. تمه: partially_dispensed؛ د A stock = 8، د B stock = 8. د نسخې پاتې مقدار A = 6 او B = 6 دی.

## ۲۰) Pharmacist - پاتې درمل بشپړ کړه

بیا allocation پرانیزه. د A له هماغه batch څخه 6 او د B له DEMO-LOT-B-01 څخه 6 وټاکه؛ دواړه په یوه عمل تایید کړه. تمه: dispensed؛ د نسخې دواړه پاتې مقدارونه صفر، د ذخیرې A = 2 او B = 2. Dispense records او Stock movements وګوره. بشپړه شوې نسخه بیا مه سپاره.

## ۲۱) Doctor - ملاقات وتړه

د همدې Doctor حساب ته بېرته ننوځه. د ملاقات یادښت finalized او نسخه signed وګوره، بیا حالت Completed ته واړوه. تمه: completed. د تمرین دا ترتیب تعقیب کړه؛ په عادي کار کې د معاینې او د درملتون وختونه جلا کېدای شي.

## ۲۲) Patient - خپل معلومات وګوره

patient.demo@example.test ته ننوځه. Patient portal کې خپل ملاقات، finalized طبي تاریخچه، signed نسخه، حساسیت او Dispense history وګوره. باید یوازې د همدې linked ناروغ معلومات وي. که د Admin فعال account link نه وي، Portal نه خلاصېږي؛ د ناروغ ثبت بیا مه تکراروه.

## ۲۳) Admin - راپور او تاریخچه

Reports کې د تمرین موده او Appointments/Prescriptions راپور واخله؛ اړتیا وي CSV هم ښکته کړه. Audit logs کې patient_linked او د نسخې/درملتون اړوند موجود events وګوره. د Dashboard شمېرې له خپل مجاز scope سره پرتله کړه؛ د هرې برخې ټول شمېر د یوه ناروغ معنا نه لري.

## ۲۴) وروستۍ پایله په خپله نښه کړه

[ ] ناروغ او خپلوان خوندي دي. [ ] ملاقات completed دی. [ ] یادښت finalized دی. [ ] نسخه signed ده. [ ] delivery dispensed دی. [ ] stock A = 2 او B = 2 دی. [ ] Patient خپل معلومات ویني. که کوم چک ناسم وي، د هماغه ګام جزئیات ولوله؛ ټول معلومات مه پاکوه.

## که خطا راغله

503: Replica Set یا signing key چمتووالی وګوره. 403: سم رول او خپل patient/pharmacy ارتباط وګوره. 409: Reload کړه او وروستی حالت ولوله. د ملاقات پیل بند وي: ټاکلي وخت ته انتظار وباسه. پایله نامعلومه وي: لومړی ریکارډ، delivery او stock وګوره؛ په ړندو تکراري کلیکونو کار مه کوه. پاسورډ، token او key په راپور کې مه خپروه.
