# Hospital Digital Prescription Management System — Backend

د ۲۰۲۶-۱۲-۲۶ د فایلونو تنظیم: HTTP handlers په `controller` کې پاتې دي؛ ګډ منطق
په `services`، کوچنۍ محاسبې په `utils`، hosting په `config`، عملیاتي وسیلې په `scripts`
او ټولې اتومات ازموینې په `tests` کې دي. `models`، `routes`، `middleware` او `docs`
هماغه پېژندل شوي ځایونه دي. npm کمانډونه د backend له اصلي فولډر څخه چلېږي.
[د پروژې د فولډرونو نقشه](docs/PROJECT_STRUCTURE_PS.md) وګورئ.

د ۲۰۲۶-۱۲-۲۲ بدلون: عامه حساب ثبت لرې شو. موجود اډمین په Users یا
`POST /api/auth/users` کې حسابونه جوړوي. عامه bootstrap لاره نه شته؛
د تش DB لومړی اډمین د باوري مسؤول کنټرول شوې تنظیمونه غواړي.

The complete project requirements are preserved in
[docs/PROJECT_REQUIREMENTS.txt](docs/PROJECT_REQUIREMENTS.txt).
Future development follows this specification and [AGENTS.md](AGENTS.md).

د Backend معماري، collections، API لارې، اجازې او مرحله‌وار پلان په
[docs/BACKEND_PLAN.md](docs/BACKEND_PLAN.md) کې دي. لومړی ټول Backend او
ازموینې بشپړوو، وروسته Frontend. د فایلونو اوسنی تنظیم د ۲۰۲۶-۱۲-۲۶ د نوې غوښتنې له مخې دی.

Patient registration, search, and record viewing are documented in
[PATIENT_API.md](docs/PATIENT_API.md), including role permissions and Postman examples.

Doctor prescription creation and viewing are documented in
[PRESCRIPTION_API.md](docs/PRESCRIPTION_API.md).

د فهرست له دواوو سره د نسخې Draft جوړول، سمون، revision او Postman ازموینه:
[docs/PRESCRIPTION_DRAFT_API.md](docs/PRESCRIPTION_DRAFT_API.md).

د ډاکټر profile، کاري وختونو او Postman بشپړ لارښود:
[docs/DOCTOR_API.md](docs/DOCTOR_API.md).

د ملاقاتونو ثبت، تش وختونه، حالت، reschedule او Postman ازموینه:
[docs/APPOINTMENT_API.md](docs/APPOINTMENT_API.md).

د login، session او logout ساده تشریح او Postman ازموینه:
[docs/AUTH_API.md](docs/AUTH_API.md).

د خپل ملاقات طبي ریکارډ، draft، finalize او د اصلاح تاریخچه:
[docs/MEDICAL_RECORD_API.md](docs/MEDICAL_RECORD_API.md).

د ناروغ حساسیتونه، د روانې معاینې اجازه، review او د بدلونونو تاریخچه:
[docs/PATIENT_ALLERGY_API.md](docs/PATIENT_ALLERGY_API.md).

د فعالو دواوو له اجزاوو سره د حساسیت simulated پرتله او Postman ازموینه:
[docs/ALLERGY_CHECK_API.md](docs/ALLERGY_CHECK_API.md).

د دواوو ترمنځ د تعامل خیالي قواعد، د روان ملاقات preview او Postman ازموینه:
[docs/INTERACTION_API.md](docs/INTERACTION_API.md).

د دواوو ازمایښتي فهرست، اجزا، اجازې او Postman ازموینه:
[docs/MEDICINE_API.md](docs/MEDICINE_API.md).

اوس authentication د **Bearer JWT او AuthSession** له لارې کار کوي.

```text
server.js → routes → middleware → controller → models
```

- `server.js`: Express او MongoDB اتصال.
- `models/User.js`: حساب، رول او bcrypt password hash.
- `models/AuthSession.js`: د هر login session، expiry او revokedAt.
- `middleware/authMiddleware.js`: JWT، فعال session او د کارن اجازه چک کوي.
- `controller/authController.js`: د اډمین createUser، signin، logout او خپل حساب.
- `models/Patient.js` او `controller/patientController.js`: د ناروغ ثبت، لټون، کتنه او سمون.
- `models/Prescription.js` او `controller/prescriptionController.js`: ساده نسخې جوړول او کتل.
- `controller/prescriptionDraftController.js` او `middleware/prescriptionDraftValidation.js`:
  د خپل روان ملاقات catalog Draft، medicine snapshots او revision خوندي سمون.
- `models/Doctor.js` او `controller/doctorController.js`: د doctor حساب مسلکي profile، availability او فعال حالت.
- `middleware/doctorValidation.js`: د ډاکټر د معلوماتو validation په `validator` کوي؛
  د کوډ د لوستلو ساده پښتو لارښود په [DOCTOR_API.md](docs/DOCTOR_API.md) کې دی.
- `models/Appointment.js`، `controller/appointmentController.js` او
  `controller/appointmentScheduleController.js`: ملاقاتونه، کاري وختونه او تاریخچه.
- `middleware/appointmentValidation.js`: د ملاقات input validation.
- `models/MedicalRecord.js` او `controller/medicalRecordController.js`: د خپل
  ملاقات طبي یادښتونه، draft/finalize او linked corrections.
- `middleware/medicalRecordValidation.js` او `medicalRecordAccess.js`: input،
  فعال doctor profile او د لیکلو اجازه؛ د نورو ډاکټرانو ګډ history لا پاتې دی.
- `models/PatientAllergy.js` او `controller/patientAllergyController.js`: حساسیتونه،
  review، version، تاریخچه او اختیاري Ingredient mapping؛ د خپل روان ملاقات doctor یې اداره کوي.
- `middleware/patientAllergyAccess.js` او `patientAllergyValidation.js`: اجازه او input.
- `controller/allergyCheckController.js`: د خپل روان ملاقات لپاره simulated
  allergy preview؛ exact IDs، warning/unknown/محدود clear او coverage.
- `models/Ingredient.js`، `models/Medicine.js` او `controller/medicineController.js`:
  د دواوو simulated فهرست، ثابت اجزا، لټون او version لرونکی سمون.
- `middleware/medicineValidation.js`: د دواوو/اجزاوو input او query validation.
- `models/KnowledgeRule.js` او `controller/interactionController.js`: د اجزاوو
  ثابت خیالي قواعد او د خپل روان ملاقات simulated interaction preview.
- `middleware/interactionValidation.js`: د قواعدو input او query validation.
- `middleware/jsonErrorHandler.js`: ناسم JSON ته ساده JSON ځواب.

د اوسني login logout او session revocation جوړ دي. Refresh-token flow،
د User عمومي فعال حالت، audit logging، clinical safety checks، signing او
pharmacy processing لا د پورته پلان برخه دي.

د backend دننه `npm run dev` وچلوئ او په موجود اډمین ننوځئ. د نوو حسابونو لپاره د هغه token سره `POST /api/auth/users` وکاروئ. [د حساب لارښود](docs/AUTH_API.md).

د auth/session، Doctor، ملاقاتونو، Medical Records او allergies دایمي اتومات ازموینې په `npm test` چلېږي. `mongod`
باید په PATH کې وي، یا یې بشپړ path په `MONGOD_BINARY` کې وټاکئ. Test خپل
جلا موقتي DB کاروي. جزئیات په [Doctor API لارښود](docs/DOCTOR_API.md) او
[د ملاقاتونو لارښود](docs/APPOINTMENT_API.md) کې دي.
د auth ازموینې او تازه token اخیستل په [AUTH_API.md](docs/AUTH_API.md) کې دي.
د طبي ریکارډ ازموینه په [MEDICAL_RECORD_API.md](docs/MEDICAL_RECORD_API.md) کې ده.
د حساسیتونو ازموینه په [PATIENT_ALLERGY_API.md](docs/PATIENT_ALLERGY_API.md) کې ده.

د دواوو فهرست focused ازموینه `node --test tests/medicineController.test.js`
ده؛ د ۲۰۲۶-۱۱-۲۳ ټولې ۲۷ ازموینې بریالۍ شوې. د دې بدلون لپاره پخواني
suites بیا نه دي چلول شوي. د هرې برخې اړوند tests چلوو؛ بشپړ `npm test`
د پراخ اغېز لرونکو بدلونونو او مهمو پړاوونو لپاره دی.
د ۲۰۲۶-۱۱-۲۴ mapping بدلون لپاره د allergies او catalog دواړو focused suites
ټولې ۷۸ ازموینې بریالۍ شوې؛ نور suites بیا نه دي چلول شوي.
دا catalog خیالي دی او د واقعي درملنې لپاره مناسب نه دی. حساسیت له Ingredient
سره په لاس نښلېږي؛ د prescription بشپړ lifecycle، معتبر clinical checking او inventory لا پاتې دي.

اوس د `POST /api/patients/:patientId/allergies/check` preview شته. د همدې ورځې
وروستی focused run ۹۹ بریالۍ ازموینې لري: ۷۲ allergies/mapping/preview او ۲۷ catalog.
`clear` یوازې په محدودې simulated ID پرتله کې match نه موندل دي؛ د دوا د
واقعي خوندي والي یا د نسخې د sign کولو اجازه نه ده. معتبر provider او له
prescription revision سره simulated ساتل شوې کتنه اوس شته؛ معتبر provider لا پاتې دی.

د ۲۰۲۶-۱۱-۲۶ simulated Drug Interaction برخه هم شته: `/api/interaction-rules`
د ثابتو خیالي قواعدو ثبت/کتنه کوي؛ `/api/patients/:patientId/interactions/check`
د خپل روان ملاقات doctor ته warning/unknown/محدود clear ورکوي. بې‌قاعدې جوړه
unknown ده؛ no_demo_interaction یوازې د خیالي مثال څرګند منفي قاعده ده.
دا معتبر clinical checking نه دی. همدغه دوه focused suites ټولې ۱۲۰ ازموینې
بریالۍ تېرې کړې: ۹۳ allergy/mapping/previews/interaction او ۲۷ catalog؛
۲۱ نوې interaction cases شاملې دي. د نورو modules suites بیا نه دي چلول شوي.

اوس `POST /api/prescriptions/drafts` او `PATCH /api/prescriptions/:id` د
فعال doctor خپل روان ملاقات لپاره catalog_v1 Draft جوړوي او سموي. snapshots،
revision conflict، legacy compatibility او simulated SafetyCheck شته؛ signing
لا پاتې دي. د دې بدلون Draft/Doctor/catalog focused run ټولې ۱۰۹ ازموینې
بریالۍ تېرې کړې: ۲۹ نوي Draft، ۵۳ Doctor او ۲۷ catalog؛ نور suites بیا نه دي چلول شوي.

| Method | API | اجازه |
| --- | --- | --- |
| POST | /api/auth/signin | ننوتل؛ اختیاري role باید د حساب له رول سره برابر وي |
| POST | /api/auth/logout | د اوسني token session بندول |
| GET | /api/auth/me | JWT غواړي |
| POST | /api/auth/users | یوازې hospital_admin |

په Postman کې **Body → raw → JSON** وټاکئ. د ثبت غوښتنه name، email او password غواړي؛ login یوازې email او password غواړي. پاسورډ لږ تر لږه ۱۲ توري او تر ۷۲ UTF-8 bytes پورې وي.

```json
{
  "name": "Fictional Patient",
  "email": "patient@example.test",
  "password": "ExamplePassphrase123!"
}
```

د signin په ځواب کې `token` راځي. د `/api/auth/me`، `/api/auth/users` او نورو protected غوښتنو لپاره **Authorization → Bearer Token** وټاکئ او هماغه token پکې واچوئ:

```http
Authorization: Bearer YOUR_TOKEN
```

موجود JWT او session نږدې یو ساعت اعتبار لري. Logout هماغه session بندوي؛
له هغه token سره راتلونکې protected غوښتنې `401` ورکوي. د حساب نور loginونه
فعال پاتې کېږي. Refresh-token flow لا نه دی جوړ شوی.

له پخوانۍ نسخې tokenونه session ID نه لري؛ د خپل موجود حساب په وسیله بیا
signin وکړئ. د پخوانیو کاروونکو یا نورو DB معلوماتو پاکولو ته اړتیا نشته.

یوازې مدیر د /api/auth/users له لارې name، email، password او role لېږي. رولونه hospital_admin، receptionist، doctor، hospital_pharmacist، external_pharmacist او patient دي. که role ونه لېږل شي، patient ټاکل کېږي.

د حسابونو عامه فورم د وروستۍ غوښتنې له مخې حذف شو.
Login فورم email، password او role لېږي؛ ناسم یا نابرابر رول session نه جوړوي.
نامعتبر role ته 400 او د حساب له رول سره نابرابر انتخاب ته د credentials عمومي 401 ورکول کېږي.
رول په Login کې نه بدلېږي. زاړه Postman clients چې role نه لېږي لا کار کوي.
د staff او patient حسابونه یوازې د admin د `POST /api/auth/users` له لارې جوړېږي.

JWT_SECRET شخصي وساتئ. موجودې protected غوښتنې token په Authorization header کې غواړي. د راتلونکي browser د CORS، cookies او session تګلاره په Backend پلان کې ده. د authentication کوډ لپاره لومړی `routes/authRoutes.js`، بیا `middleware/authMiddleware.js` او `controller/authController.js` ولولئ.

د ۲۰۲۶-۱۱-۲۸ برخه: `POST /api/prescriptions/:id/check-safety` پایلې له revision، contentHash او inputHash سره ساتي. د `/safety-checks/latest` او `/safety-checks/:checkId` له لارې خپل doctor پایله او freshness لولي. زړې/نیمګړې پایلې د sign اجازه نه ورکوي. [د Postman بشپړ لارښود](docs/PRESCRIPTION_SAFETY_API.md). درې focused suites: ۱۶۷ بریالۍ، صفر ناکامې؛ ۱۸ نوې SafetyCheck cases.

د ۲۰۲۶-۱۱-۲۹ دوه برخې: [Dashboard API](docs/DASHBOARD_API.md) د role/ownership له مخې شمېرې ښيي؛ [Notifications API](docs/NOTIFICATION_API.md) د admin عمومي announcements، خپل inbox او mark-read برابروي. `GET /api/dashboard/summary`، `POST/GET /api/notifications`، `GET /api/notifications/:id` او `PATCH /api/notifications/:id/read` موجود دي. Patient/pharmacy clinical counters تر verified اړیکو پورې نه شته؛ clinical event notifications او email/SMS/push راتلونکي کارونه دي. Focused test: `node --test tests/dashboardNotificationController.test.js`، ۲۷ بریالۍ، صفر ناکامې.

د ۲۰۲۶-۱۱-۳۰ دوه برخې: [Reports API](docs/REPORTS_API.md) د ملاقاتونو، نسخو او simulated safety attempts د ۱–۹۰ کابل ورځو JSON/CSV شمېرې ورکوي؛ [Audit او Hospital Settings](docs/ADMIN_SETTINGS_API.md) عام contact معلومات، admin version-safe PATCH او report/settings audit list برابروي. `GET /api/reports/:type`، `GET/PATCH /api/settings/hospital` او `GET /api/audit-logs` موجود دي. د پخوانیو modules عمومي audit، clinical/policy settings او pharmacy reports لا پاتې دي. Focused suite `node --test tests/reportsAdminController.test.js`: ۳۴ بریالۍ، صفر ناکامې.

د همدې ورځې بل پړاو: [تعلیمي Prescription Signing](docs/PRESCRIPTION_SIGNING_API.md) د خپل فعال doctor له password confirmation، څرګند simulation consent او تازه بشپړ clear demo check سره `POST /api/prescriptions/:id/sign` برابروي. `GET /api/prescriptions/:id/signature` د HMAC-SHA256 integrity تصدیق کوي. Content snapshots، status او embedded audit یو atomic update دی؛ signed record عادي PATCH نه مني. له کارولو مخکې خپل جلا `PRESCRIPTION_SIGNING_KEY_V1` تنظیم کړئ؛ key GitHub ته نه ځي. دا یوازې simulated server attestation ده، د واقعي درملنې منظوري یا د ډاکټر شخصي certificate نه ده. Clinical signing، correction/cancellation او transmission پاتې دي. Draft/Safety/Signing او report/audit دوه focused suites: ۱۰۵ بریالۍ، صفر ناکامې؛ نور suites نه دي بیا چلول شوي.

د ۲۰۲۶-۱۲-۰۱ لومړۍ برخه: [Pharmacy registry](docs/PHARMACY_API.md) د خیالي hospital/external درملتونونو admin ثبت، contacts PATCH، approve/suspend او doctor ته approved/active directory برابروي. بدلون، version او audit په یوه سند کې atomic ساتل کېږي. `POST/GET /api/pharmacies`، `GET/PATCH /api/pharmacies/:id` او `POST /api/pharmacies/:id/approve` او `/suspend` موجود دي. Membership او transmission ورپسې مرحلې دي. Pharmacy او report/audit focused suites: ۵۴ بریالۍ، صفر ناکامې.

د همدې ورځې دویمه برخه: [Pharmacy memberships](docs/PHARMACY_MEMBERSHIP_API.md) د admin grant/revoke/regrant او محدود roster APIs لري. `GET/POST /api/pharmacies/:id/memberships` او `POST /api/pharmacies/:id/memberships/:membershipId/revoke` موجود دي. Pharmacist directory یوازې خپل approved/active pharmacy او مناسب hospital/external role مني؛ لغوه غړیتوب یا pharmacy suspension په موجود token هم راتلونکی لاسرسی بندوي. Membership، version او audit په هماغه Pharmacy سند کې یو atomic save دی. د دې پړاو focused پایله: ۴۳ Pharmacy/Membership او ۳۴ report/audit، ټولې ۷۷ بریالۍ، صفر ناکامې.

بل پړاو: [Transmission](docs/TRANSMISSION_API.md) اوس signed dispensing quantities، یو recipient، retry protection، acknowledge/accept/reject او traceable cancellation لري. دا mutations د MongoDB replica set transactions غواړي؛ عادي DB په اتومات replica set نه ګرځوي. ټول clinical مثالونه simulated دي.

[Inventory او dispensing](docs/INVENTORY_API.md) د ۲۰۲۶-۱۲-۰۲ برخه: batches/expiry، receipt/adjustment، movements، stock summary او partial/full dispensing اوس شته. Quantity، transmission، dispense، movement او audit په transaction کې یوځای دي؛ تکراري retry بیا stock نه کموي. یوازې خپل pharmacy scope منل کېږي؛ ختمه شوې دوا او د نسخې له مقدار زیات ورکول بند دي.

[Patient Portal](docs/PATIENT_PORTAL_API.md): admin د څرګند هویت تایید وروسته account link/revoke کوي؛ patient یوازې خپل finalized history، signed prescriptions/cancellations، appointments، dispenses او allergies ویني. محدود contacts او unconfirmed allergy self-report لیکلی شي. ID د فعال server-side link څخه راځي؛ بې link یا لغوه حساب ته لاسرسی بند دی.

د patient/pharmacist Dashboard اوس خپل رابطه‌لرونکي counts لري؛ audited inventory JSON/CSV report او د verified patient لپاره له طبي متن پرته prescription notifications هم نښلول شوي دي. د حساب active status او own-session management قرارداد په [AUTH_API.md](docs/AUTH_API.md) کې دی.

**وروستی حالت، ۲۰۲۶-۱۲-۰۲:** د ټولو ۱۶ required modules بنسټیز Backend APIs شته؛ بشپړ suite **۴۶۴ بریالی، صفر ناکام** دی. Signed اصلاح اصلي نسخه ساتي او linked replacement draft بیا نوی safety/sign غواړي. [د Backend بشپړ حالت، setup او معلوم محدودیتونه](docs/BACKEND_STATUS.md) وګورئ؛ clinical provider او production امنیت بشپړ شوي مه ګڼئ.

## وړیا ازمایښتي آنلاین خپرول

React او Backend په یوه Render Free Web Service کې د repository د root
`render.yaml` له لارې خپرېږي. د Atlas اتصال، لومړي اډمین، پټو تنظیماتو او
ازموینې ګامونه په [پښتو لارښود](docs/FREE_DEPLOYMENT_PS.md) کې دي.

د ۲۰۲۶-۱۲-۲۳ ازمایښتي خپرونه: https://bost-lt3e.onrender.com اوس د `bost` په نوم
Live دی. Render لینک ته `lt3e` ورزیات کړی؛ پخوانی خدمت هم لا فعال دی او دواړه
هماغه آنلاین DB کاروي. د کاروونکي په غوښتنه ۲۴ collections او ۲۹ ازمایښتي ریکارډونه Atlas ته
انتقال او تایید شول. اته آنلاین HTTP/API checks بریالي دي. محلي او آنلاین
ډیټابېسونه جلا دي؛ اتومات sync نه لري.
