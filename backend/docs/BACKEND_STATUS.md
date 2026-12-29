# د Backend اوسنی حالت

د ۲۰۲۶-۱۲-۲۹ DDInter مرجع: د اته رسمي عامو CSV فایلونو محدوده کاپي
د ۱٬۹۳۹ دواوو او ۱۶۰٬۲۳۵ بېلابېلو جوړو سره ورزیاته شوه. د مجاز رولونو
لپاره جلا لټون او د ۲–۵ دواوو مرجع‌یي کتنه شته؛ DB او پخواني لاسلیکونه نه
بدلېږي. ۱۱ نوې backend ازموینې، د موجودو prescription drafts ازموینې،
۲۲ اړوند browser ازموینې او frontend build بریالي شول. دا غیرتجارتي تعلیمي
مرجع ده؛ حساسیت، بشپړ طبي پوښښ او مسلکي تایید لا پاتې دي.
[د استعمال او محدودیتونو لارښود](DDINTER_REFERENCE_PS.md).

د ۲۰۲۶-۱۲-۲۶ د فایلونو تنظیم: ګډ منطق `services`، مرستندویه محاسبې `utils`، hosting
په `config`، عملیاتي وسیلې `scripts` او ازموینې `tests` ته انتقال شوې. API ادرسونه او
ډیټابېس جوړښت هماغه دي. د backend ټولې ۵۷۹ ازموینې بریالۍ شوې؛
[د frontend/backend د فولډرونو نقشه او تایید](PROJECT_STRUCTURE_PS.md) وګورئ.

د ۲۰۲۶-۱۲-۲۶ اوونیز بیک‌اپ: Google Apps Script قالب، admin-only شخصي setup ډاونلوډ،
محدود job token، رمز شوی export، ګډ lease او د Drive رسید ورزیات شول. د بیک‌اپ حالت
له snapshot/restore څخه ایستل کېږي. ۲۲ اړوند backend/سکرېپټ ازموینې بریالۍ دي.
د Google حساب یو ځل اجازه او لومړنی Drive رسید لا د کاروونکي کار دی؛ تر هغه اتومات اجرا فعاله نه ګڼو.
ګامونه او حدود په [WEEKLY_BACKUP_GOOGLE_DRIVE_PS.md](WEEKLY_BACKUP_GOOGLE_DRIVE_PS.md) کې دي.

د ۲۰۲۶-۱۲-۲۶ وروستی OTP ترتیب: Login → Forgot password اوس د لینک پر ځای
شپږ عددي کوډ غواړي. د کاروونکي په ښکاره انتخاب **ټول OTP د اډمین عمومي ایمیل
ته ځي**؛ اډمین هویت تاییدوي او د سم حساب کوډ ورکوي. My account هم همدا
اخیستونکی کاروي. اخیستونکی، ازمایښتي sender او پټه Resend کیلي محلي/Render
کې تنظیم شول. د ایمیل د اړیکې یوه حقیقي ازموینه provider په HTTP 200 ومنله؛
د Inbox رسېدل لا د کاروونکي تایید غواړي. هېڅ پاسورډ نه دی بدل شوی. پخواني لاندې لینک یادښتونه
تاریخي دي. [د تنظیم او ازموینې لارښود](PASSWORD_RECOVERY_PS.md).

د ۲۰۲۶-۱۲-۲۶ OTP اضافه: My account د خپل پاسورډ د بدلولو مخکې د ایمیل
شپږ عددي کوډ غواړي؛ پنځه دقیقې، پنځه هڅې، یوه دقیقه resend او یو ځل مصرف.
API بې معتبر کوډه بدلون ردوي؛ له بریا وروسته ټولې پخوانۍ ناستې باطلېږي.
د ایمیل حقیقي لېږل لا د Resend تنظیم غواړي. [لارښود](PASSWORD_RECOVERY_PS.md).

د ۲۰۲۶-۱۲-۲۶ اضافه: email password recovery کوډ او پاڼې چمتو دي؛ د کاروونکي
د ایمیل خدمت حساب/کیلي د نه موجودیت له امله حقیقي لېږل غیر فعال دي. دا محدودیت
په Login → Forgot password کې ښکاره دی. [لارښود](PASSWORD_RECOVERY_PS.md).

د ۲۰۲۶-۱۲-۲۶ اضافه: د کوچني ډیټابېس admin-only لاسي encrypted بیک‌اپ او
جلا نوي DB ته د محتوا د تایید سره restore وسیله جوړه شوه؛ پخوانۍ ناستې نه
نقلېږي. اتومات scheduler، cloud retention او د لوی DB recovery لا جلا کار دی.
تفصیل په [BACKUP_RECOVERY_PS.md](BACKUP_RECOVERY_PS.md) کې دی. لاندې د ۱۲-۰۲
milestone شمېرې او د frontend د نه جوړېدو یادښت تاریخي دي.

د ۲۰۲۶-۱۲-۲۲ وروستی بدلون: عامه حساب ثبت حذف شو؛ حسابونه یوازې اډمین په
POST /api/auth/users کې جوړوي. لاندې نېټه د پخواني milestone تاریخ دی.

نېټه: **۲۰۲۶-۱۲-۰۲**

ټول **۱۶ required modules اوس بنسټیز Backend APIs لري**. دا د خیالي معلوماتو لپاره د تعلیمي
API پړاو پایله ده؛ د حقیقي روغتون production یا validated clinical بشپړتیا نه ده.
Frontend نه دی جوړ شوی. نوي project فولډرونه او dependencies نه دي زیات شوي.

## جوړ شوي modules

| برخه | موجود کار | Postman لارښود |
| --- | --- | --- |
| ۱. Authentication / Users | Signin، یوازې admin account creation، JWT/session/logout، خپل sessions list/revoke، admin users list/active status او authVersion | [Auth](AUTH_API.md) |
| ۲. Hospital Dashboard | Admin/staff/doctor counts، verified patient او own pharmacy counts | [Dashboard](DASHBOARD_API.md) |
| ۳. Patients | ثبت/search/pagination/detail/PATCH، doctor demographic scope او admin account link | [Patients](PATIENT_API.md)، [Portal](PATIENT_PORTAL_API.md) |
| ۴. Doctors | linked profile، availability، active state او slots | [Doctors](DOCTOR_API.md) |
| ۵. Appointments | slot booking، check-in/start/complete، cancel/no-show/reschedule او history | [Appointments](APPOINTMENT_API.md) |
| ۶. Medical Records / History | خپل doctor draft/finalize/corrections او patient ته خپل finalized history | [Medical records](MEDICAL_RECORD_API.md) |
| ۷. Digital Prescriptions | catalog drafts، snapshots/revision، academic sign/verify، cancellation او linked correction drafts | [Draft](PRESCRIPTION_DRAFT_API.md)، [Signing](PRESCRIPTION_SIGNING_API.md)، [Corrections](TRANSMISSION_API.md) |
| ۸. Interaction Checking | ثابت simulated ingredient-pair rules، preview او محفوظ SafetyCheck | [Interactions](INTERACTION_API.md)، [Safety](PRESCRIPTION_SAFETY_API.md) |
| ۹. Allergy Checking | documented reports، manual mapping/review، simulated ingredient checking او patient self-report | [Allergies](PATIENT_ALLERGY_API.md)، [Checking](ALLERGY_CHECK_API.md) |
| ۱۰. Transmission | approved pharmacy، signed quantities، unique recipient، UUID retries او scoped inbox | [Transmission](TRANSMISSION_API.md)، [Pharmacy](PHARMACY_API.md) |
| ۱۱. Pharmacy Processing | recipient-only acknowledge/accept/reject، signature check، partial/full dispense او history | [Dispensing](INVENTORY_API.md)، [Memberships](PHARMACY_MEMBERSHIP_API.md) |
| ۱۲. Inventory | pharmacy batches/expiry، receipt/adjustment، bounded balances، movements او summary | [Inventory](INVENTORY_API.md) |
| ۱۳. Patient Portal | admin-verified link/revoke، خپل contact/appointments/finalized history/signed prescriptions/dispenses/allergies | [Portal](PATIENT_PORTAL_API.md) |
| ۱۴. Notifications | admin announcements، own inbox/read او generic prescription workflow messages | [Notifications](NOTIFICATION_API.md) |
| ۱۵. Reports / Analytics | bounded appointment/prescription/safety counts او current inventory JSON/CSV له audit سره | [Reports](REPORTS_API.md) |
| ۱۶. Audit / Settings | hospital contacts، version-safe settings، ګډ admin audit، transactional workflow audit او User history | [Audit/settings](ADMIN_SETTINGS_API.md) |

## مهمې ازمویل شوې قاعدې

- خپل role او patient/pharmacy relationship د سرور له خوا چک کېږي؛ patient د بل ناروغ ID نه شي ټاکلای.
- Account disable موجود tokens بندوي؛ reactivation پخواني tokens نه راژوندي کوي. Own-session revoke د بل حساب session نه مني.
- Pharmacy revoke/suspend د راتلونکي recipient request لاسرسی بندوي. Doctor یوازې د خپلو visits یا authored prescriptions ناروغان لولي.
- Signed محتوا نه سمېږي او نه حذفېږي. مخکې له dispensing cancellation او linked correction جلا actor/reason/time ساتي؛ replacement نوی check/sign غواړي.
- Doctor-approved stock quantities د HMAC payload برخه دي. Over-dispense، expired/wrong-pharmacy batch او ناکافي stock رد کېږي.
- Stock، movement، dispense، delivery، audit او اړوند notification د یوې برخې په ناکامۍ ټول rollback کېږي.
- Duplicate request بیا stock یا notification نه جوړوي؛ concurrent dispense/cancel یوازې یوه معتبره پایله مني.
- Portal draft طبي یادښتونه یا unsigned prescriptions نه خپروي. Patient allergy self-report تل unconfirmed او بې اتومات ingredient mapping دی.

## وروستۍ ازموینه

```powershell
node --test --test-reporter=tap --test-concurrency=2
```

**۴۶۴ ازموینې بریالۍ، صفر ناکامې، صفر skipped**. بشپړ suite د وروستي signing/correction،
shared auth، Portal، stock او integrations له بدلونونو وروسته وچلېد. Syntax او staged whitespace checks هم تېر شول.
په لومړي ګډ run کې یو پخوانی test inventory راپور ناموجود ګاڼه؛ اوس unknown-report جلا ازمویل کېږي او inventory د pharmacyId غوښتنه ازمویل کېږي.

ازموینې خیالي معلومات، جلا موقتي MongoDB او د transaction لپاره جلا single-node replica set کاروي.
د کاروونکي عادي database او `.env` نه پاکوي او نه بدلوي. دا د automated API ازموینه ده؛
د کاروونکي په عادي DB کې د Postman جریانونو د اجرا ادعا نه کوي.

## د محلي چلولو شرطونه

1. موجود dependencies د `npm install` له لارې نصب کړئ؛ `npm start` سرور په port۵۰۰۰ چلوي.
   Server د model indexes له چمتو کېدو وروسته requests مني؛ د index جوړولو ناکامي startup بندوي.
2. خپل ignored `.env` کې MONGO_URI او JWT_SECRET تنظیم کړئ؛ رازونه GitHub ته مه لېږئ.
3. د academic sign/verify لپاره ثابت، جلا `PRESCRIPTION_SIGNING_KEY_V1` د signing لارښود له مخې پکار دی.
4. **Transmission، dispensing، inventory او Portal mutations د MongoDB replica set transactions غواړي**.
   Standalone MongoDB ته `503` ورکول کېږي. یوه replica-set-capable MONGO_URI وکاروئ؛
   د connection string پر standalone سرور یوازې replicaSet لیکل دا سرور replica set نه ګرځوي.
   دا کار د کاروونکي عادي DB په اتومات نه migrate کوي. د موجود DB deployment بدلولو مخکې backup او جلا ارزونه پکار ده.
5. Postman کې د هر role خپل token وکاروئ؛ په ترتیب simulated catalog → visit → draft → safety → sign
   له dispensePlan سره → approved pharmacy/membership → send/receive/accept → stock/dispense → linked patient Portal وازمویئ.

## معلوم پاتې کارونه

- **Clinical اعتبار:** معتبر medication provider، clinical evidence/coverage، قانوني یا شخصي digital signature او clinical returns لا نشته؛ ټول drug safety/signing simulated او د حقیقي درملنې لپاره نامناسب دي.
- **د حساب جوړول:** عام ثبت لرې شوی؛ یوازې موجود اډمین حسابونه جوړوي. نوی DB کنټرول شوې لومړنۍ admin تنظیمونه غواړي. نور امنیتي او clinical محدودیتونه لا پر خپل ځای دي.
- **Audit / deployment:** عمومي login/failure او د ټولو legacy mutations یو موټی security audit، archival، distributed rate limiting، deployment hardening، backup/restore او حقیقي load ارزونه لا بشپړه نه ده.
- **پخوانۍ ځنډېدلې پرېکړه:** CareAssignment نه دی جوړ شوی. Cross-doctor clinical sharing، patient self-booking، prescription transfer او له dispensing وروسته correction/return اوس مجاز APIs نه لري.
- **نورې توسعې:** refresh/password recovery، email/SMS/push، appointment events، charts/trends، procurement/package conversion او اضافي policy settings لا نه دي جوړ شوي.

د نوي required module د جوړولو تشه نه ده پاتې؛ پورته محدودیتونه او توسعې د بشپړ production سیستم جلا کارونه دي.
د دې API milestone پر بنسټ Frontend پلان کېدای شي، خو clinical/security پاتې کارونه باید بشپړ شوي ونه ګڼل شي.
