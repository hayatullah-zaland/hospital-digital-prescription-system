// دا لارښود یوازې د سیستم د کارولو ځوابونه لري؛ شخصي ریکارډونه نه لولي.
const staff = ['hospital_admin', 'receptionist', 'doctor'];
const pharmacy = ['hospital_admin', 'doctor', 'hospital_pharmacist', 'external_pharmacist'];

export const guideTopics = [
  { id: 'workflow', title: 'Patient workflow', keywords: ['workflow', 'system work', 'what is this system', 'how does the system work', 'how does this system work', 'process', 'جریان', 'پروسه', 'سیستم', 'سیستم چگونه', 'روند'],
    answer: 'Reception registers a patient and books a visit. The assigned doctor starts the visit, reviews allergies, finalizes a note, checks and signs an academic prescription, then sends it to an approved pharmacy. The recipient pharmacist receives, accepts and dispenses it. A verified patient account can view its own records.' },
  { id: 'patients', title: 'Patients', roles: ['hospital_admin', 'receptionist'], path: '/patients', keywords: ['patient registration', 'register patient', 'register a patient', 'add patient', 'patient', 'patients', 'relative', 'relatives', 'ناروغ', 'ناروغ ثبت', 'ناروغان', 'ناروغانو', 'مریض ثبت', 'رجیستر', 'خپلوان', 'ثبت بیمار', 'بیمار', 'مریض', 'بستگان', 'ثبت مریض'],
    answer: 'Open Patients, choose Register patient, enter the name, date of birth, phone and optional address, then save. The relative name, relationship, phone, address and notes are optional. Reception can save immediately; administrator verification is only needed to link a patient login to its medical record.' },
  { id: 'doctors', title: 'Doctors', roles: staff, path: '/doctors', keywords: ['doctor profile', 'doctors', 'availability', 'slots', 'ډاکټر', 'کاري وخت', 'داکتر', 'اوقات کاری'],
    answer: 'An administrator creates the doctor profile using an existing doctor login, specialization, department and registration number. Keep the profile active and save weekly availability for the intended weekday. The doctor login ID and professional profile ID are different. Only available future slots can be booked.' },
  { id: 'appointments', title: 'Appointments', roles: staff, path: '/appointments', keywords: ['appointment', 'appointments', 'book visit', 'check in', 'checked in', 'in progress', 'ملاقات', 'نوبت', 'حاضر', 'وقت ملاقات'],
    answer: 'Reception or an administrator books a future 30-minute slot for a patient and doctor, then checks the patient in. Only the assigned doctor can start the visit when its time arrives. Finish the needed notes, checks and signing before completing the visit. Check availability and overlapping bookings if no slot appears.' },
  { id: 'records', title: 'Medical records', roles: ['doctor'], path: '/medical-records', keywords: ['medical record', 'medical records', 'history', 'note', 'finalize', 'طبي یادښت', 'تاریخچه', 'یادداشت', 'سوابق'],
    answer: 'From your assigned appointment, choose Create medical note. Enter symptoms, diagnosis, observations and any relevant optional measurements. Save the draft, review it and explicitly finalize it. Finalized notes use a traceable correction process; a patient does not receive unfinished draft notes.' },
  { id: 'prescriptions', title: 'Prescriptions', roles: ['hospital_admin', 'doctor'], path: '/prescriptions', keywords: ['prescription', 'prescriptions', 'draft', 'sign', 'signature', 'نسخه', 'لاسلیک', 'امضا'],
    answer: 'The assigned doctor creates a prescription draft during the reached, in-progress visit. Select each catalog medicine, add its line and enter dosage, frequency, duration and instructions. Run a fresh complete clear simulated check. Enter dispensing quantities, confirm the academic mode and use the doctor password to sign. Signed content cannot be edited normally.' },
  { id: 'safety', title: 'Allergies and safety checks', roles: ['hospital_admin', 'doctor'], path: '/prescriptions', keywords: ['allergy', 'allergies', 'safety', 'interaction', 'warning', 'unknown', 'stale', 'clear', 'حساسیت', 'تعامل', 'خوندیتوب', 'خبرداری', 'ناپېژندل', 'تداخل'],
    answer: 'The doctor records and reviews allergies from their own in-progress visit and explicitly maps the ingredient. A simulated check needs mapped medicines, allergy information and covered ingredient pairs. Warning, unknown or stale evidence blocks signing; correct the underlying information and run a new check. The current academic checks are not validated clinical advice.' },
  { id: 'catalog', title: 'Medicine catalog', roles: ['hospital_admin', 'hospital_pharmacist', 'doctor'], path: '/medicines', keywords: ['catalog', 'ingredient', 'medicine catalog', 'دوا ثبت', 'مواد', 'کتلاګ', 'فهرست دارو', 'ترکیب'],
    answer: 'Authorized catalog staff register ingredients before medicines. Give a medicine a unique code, name, strength and form, explicitly add the matching ingredients and keep it active. Interaction rules describe ingredient pairs separately. Use fictional training data for the academic checks; missing rules do not prove that medicines are safe together.' },
  { id: 'pharmacies', title: 'Pharmacies', roles: pharmacy, path: '/pharmacies', keywords: ['pharmacy', 'pharmacies', 'membership', 'approve', 'درملتون', 'غړیتوب', 'داروخانه', 'عضویت'],
    answer: 'An administrator registers a hospital or external pharmacy, approves it and grants the matching pharmacist an active membership. A pharmacist role alone does not grant access to every pharmacy. The pharmacy must remain approved and active, and the account role must match its membership and pharmacy type.' },
  { id: 'inventory', title: 'Medicine inventory', roles: ['hospital_admin', 'hospital_pharmacist', 'external_pharmacist'], path: '/inventory', keywords: ['inventory', 'pharmacy inventory', 'stock', 'batch', 'expiry', 'ذخیره', 'موجودي', 'زېرم', 'موجودی', 'انقضا'],
    answer: 'Choose your authorized pharmacy in Medicine inventory. Receive a stock batch using the correct medicine, batch number, quantity, future expiry and reason. Review stock movements before repeating an uncertain request. Dispensing reduces stock; expired batches, insufficient stock and quantities beyond the prescription remainder are rejected.' },
  { id: 'dispensing', title: 'Prescription transmissions', roles: pharmacy, path: '/transmissions', keywords: ['transmission', 'transmit', 'send prescription', 'dispense', 'dispensing', 'accept', 'received', 'درمل سپار', 'دوا ورک', 'نسخه لېږ', 'نسخه لیږ', 'تحویل', 'ارسال نسخه', 'پذیرش'],
    answer: 'The signing doctor chooses an approved destination pharmacy and confirms transmission. The recipient pharmacist first records receipt, then acceptance with a reason. Allocate matching valid stock batches and confirm dispensing. Partial dispensing leaves the remaining quantities available; full dispensing finishes the delivery. An administrator cannot dispense in place of the recipient pharmacist.' },
  { id: 'portal', title: 'Patient portal', keywords: ['patient portal', 'my prescriptions', 'my appointments', 'portal', 'verify', 'verified', 'link account', 'account link', 'زما نسخې', 'زما ملاقاتونه', 'تایید', 'تصدیق', 'نښلول', 'پورټل', 'تایید هویت', 'اتصال حساب'],
    answer: 'A patient login and a patient medical record are separate. An administrator verifies identity directly, selects the correct patient login in the patient details page, confirms verification and gives a reason to link it. The linked patient can then view their own appointments, finalized notes, signed prescriptions, allergies and dispensing history. Registration itself does not need this verification.' },
  { id: 'account', title: 'My account', path: '/account', keywords: ['account', 'profile', 'photo', 'image', 'password', 'refresh logout', 'پروفایل', 'عکس', 'پاسورډ', 'رمز', 'حساب من'],
    answer: 'Open My account to change your name, last name, email or photo. Enter your current password and choose Save profile; a photo preview alone is not saved. Expand Change password to enter the current and new passwords. Email or password changes require signing in again. Sign out is at the bottom of the sidebar.' },
  { id: 'users', title: 'Users', roles: ['hospital_admin'], path: '/users', keywords: ['users', 'staff account', 'delete user', 'reset user password', 'reset password', 'deactivate', 'کاروونکي', 'کارکوونکي', 'کاربر', 'کاربران', 'حذف حساب'],
    answer: 'Administrators manage login accounts in Users. Create the correct role, edit account details, change active status, reset a password or perform an allowed soft deletion with the requested password confirmation and reason. Soft deletion preserves history. Avoid changing the accounts used in your current workflow just to test account administration.' },
  { id: 'messages', title: 'Messages', roles: ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist'], path: '/messages', keywords: ['message', 'messages', 'inbox', 'reply', 'پیغام', 'پیغامونه', 'پیام', 'پیامها'],
    answer: 'Open Messages and choose New message to see People. Search by name or role if needed, choose an active colleague and type your message. Enter sends and Shift+Enter starts a new line. Each person has a separate history and unread count. Silent recipient-only toasts appear for ten seconds and remind users of unread messages when they return. Patients and external pharmacists cannot use staff chat.' },
  { id: 'notifications', title: 'Notifications', path: '/notifications', keywords: ['notification', 'notifications', 'bell', 'unread', 'خبرتیا', 'اعلان', 'اطلاعیه'],
    answer: 'Use the navbar bell or Notifications to open your own inbox. Open an item and mark it as read to update the unread count. Administrators can send administrative announcements. Notifications and internal Messages are separate features; the bell does not provide access to another account inbox.' },
  { id: 'reports', title: 'Reports', roles: ['hospital_admin', 'receptionist', 'doctor', 'hospital_pharmacist', 'external_pharmacist'], path: '/reports', keywords: ['report', 'reports', 'csv', 'export', 'راپور', 'راپورونه', 'گزارش', 'صادر'],
    answer: 'Open Reports, choose an available report type and date range, then load the results. Export CSV when offered. Available reports and totals depend on your role and relationships. Historical simulated safety counts are not evidence that current prescriptions are clinically safe.' },
  { id: 'settings', title: 'Hospital settings', path: '/settings', keywords: ['setting', 'settings', 'hospital contact', 'تنظیم', 'روغتون', 'تنظیمات'],
    answer: 'Hospital settings shows the hospital name, logo, public contacts and Kabul timezone. Only an administrator can change the name and logo using the latest version and a reason. Choose a PNG or JPEG logo, edit the name and save hospital settings. The navbar shows the name and logo; login shows only the logo and sign-in instructions. Selecting a logo alone is a preview. Other accounts can only view these settings. Theme and language use the navbar controls.' },
  { id: 'audit', title: 'Audit history', roles: ['hospital_admin'], path: '/audit-logs', keywords: ['audit', 'logs', 'بدلونونه', 'ثبت وقایع', 'لاگ'],
    answer: 'Administrators can review the available audit events with date, actor and action filters. These records help trace supported account, report, settings and workflow changes. The current audit list does not claim to record every possible action in the system.' },
  { id: 'sessions', title: 'My sessions', path: '/sessions', keywords: ['session', 'sessions', 'logout', 'sign out', 'ناستې', 'وتل', 'خروج', 'نشست'],
    answer: 'My sessions lists your own login sessions. Working keeps your session active; after 30 minutes without interaction you are signed out, with a warning beforehand. Background requests do not extend it. Revoke an unwanted session using its confirmation action. Revoking your current session returns you to login. To leave normally, use Sign out at the bottom of the sidebar; on mobile, first open the navigation menu.' },
  { id: 'appearance', title: 'Language and appearance', keywords: ['language', 'theme', 'dark', 'light', 'ژبه', 'تیاره', 'روښانه', 'زبان', 'تاریک', 'روشن'],
    answer: 'Use the navbar language selector for English, Pashto or Dari and the sun or moon button for light or dark mode. These preferences persist in this browser. Language changes translate labels without moving the sidebar or reversing the page layout. Pashto and Dari use the same bundled Bahij Zar font; all three languages share the same text-size scale.' },
  { id: 'errors', title: 'Help with an error', keywords: ['error', '503', '403', '409', '401', 'replica', 'standalone', 'failed', 'not working', 'خطا', 'ستونزه', 'کار نه کوي', 'مشکل'],
    answer: 'For 401, sign in again. For 403, check the account role and its patient or pharmacy relationship. For 409, reload and review the latest state before retrying. Transaction workflows require a real MongoDB replica set, and academic signing requires the configured signing key. If an outcome is uncertain, read the current record or stock before repeating a change.' },
];

function normalize(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u0670]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function canOpenGuideTopic(topic, role) {
  return !topic.roles || topic.roles.includes(role);
}

export function findPageGuide(pathname, role) {
  if (pathname === '/') return guideTopics.find(topic => topic.id === 'workflow');
  if (pathname === '/portal' || pathname.startsWith('/portal/')) return guideTopics.find(topic => topic.id === 'portal');
  for (const topic of guideTopics) {
    if (topic.path && canOpenGuideTopic(topic, role) && (pathname === topic.path || pathname.startsWith(topic.path + '/'))) return topic;
  }
  return null;
}

export function findGuideReply(question, role) {
  const text = normalize(question);
  if (['hello', 'hi', 'سلام', 'ستړی مه شې'].includes(text)) return { kind: 'welcome' };
  let matched = null;
  let best = 0;
  // بشپړ لغتونه ګورو، څو د سلام لنډ لفظ له بلې کلمې سره ګډ نه شي.
  for (const topic of guideTopics) {
    let score = 0;
    for (const keyword of [topic.title, ...topic.keywords]) {
      const term = normalize(keyword);
      if ((' ' + text + ' ').includes(' ' + term + ' ')) score += term.split(' ').length ** 2;
    }
    if (score > best) { best = score; matched = topic; }
  }
  if (!matched) return { kind: 'unknown' };
  if (!canOpenGuideTopic(matched, role)) return { kind: 'restricted', topicId: matched.id };
  return { kind: 'topic', topicId: matched.id };
}

const answers = {
  ps: {
    workflow: 'ریسپشن ناروغ ثبتوي او ملاقات ورته ټاکي. ټاکل شوی ډاکټر معاینه پیلوي، حساسیتونه ګوري، طبي یادښت بشپړوي، د نسخې تعلیمي کتنه او لاسلیک کوي او تایید شوي درملتون ته یې لېږي. د هماغه درملتون کارکوونکی نسخه ترلاسه کوي، مني او درمل سپاري. تایید شوی د ناروغ حساب یوازې خپل معلومات ویني.',
    patients: 'ناروغان پرانیزه، د ناروغ ثبت وټاکه، نوم، د زېږېدو نېټه، ټیلیفون او اختیاري پته ولیکه او خوندي یې کړه. د خپلوان نوم، خپلولي، شمېره، پته او اضافي معلومات اختیاري دي. ریسپشن ناروغ سمدستي خوندي کولای شي؛ د اډمین د هویت تایید یوازې د ناروغ له طبي ریکارډ سره د ننوتلو حساب نښلولو ته پکار دی.',
    doctors: 'اډمین د مخکې جوړ شوي ډاکټر حساب له لارې مسلکي پروفایل جوړوي او تخصص، څانګه او د ثبت شمېره ورکوي. پروفایل فعال او د ټاکلې اوونیزې ورځې کاري وختونه خوندي کړه. د ډاکټر حساب او مسلکي پروفایل جلا پېژندشمېرې لري. یوازې راتلونکی خالي وخت د ملاقات لپاره ټاکل کېږي.',
    appointments: 'ریسپشن یا اډمین ناروغ او ډاکټر ته راتلونکی دېرش دقیقې ملاقات ټاکي او وروسته ناروغ حاضر کوي. یوازې ټاکل شوی ډاکټر د وخت په رسېدو معاینه پیلولای شي. د ملاقات له بشپړولو مخکې اړین یادښتونه، کتنه او لاسلیک ترسره کړه. خالي وخت نه وي، کاري وختونه او نیول شوي ملاقاتونه وګوره.',
    records: 'له خپل ټاکل شوي ملاقات څخه نوی طبي یادښت پرانیزه. شکایت، تشخیص، مشاهدې او اړینې اختیاري اندازې ولیکه. مسوده خوندي، بیا وکتل شي او په څرګند تایید بشپړه شي. د بشپړ یادښت اصلاح د دلیل لرونکې لارې له مخې کېږي؛ نیمګړې مسوده ناروغ ته نه خپرېږي.',
    prescriptions: 'ټاکل شوی ډاکټر د وخت ته رسېدلي روان ملاقات پر مهال د نسخې مسوده جوړوي. هر ثبت شوی درمل وټاکه، کرښه یې زیاته او دوز، تکرار، موده او لارښوونې ولیکه. نوې بشپړه او بې خبرداري تعلیمي کتنه وچلوه. د سپارلو مقدارونه، د تعلیمي حالت تایید او د ډاکټر پاسورډ د لاسلیک لپاره پکار دي. لاسلیک شوې نسخه عادي سمون نه لري.',
    safety: 'ډاکټر د خپل روان ملاقات له لارې حساسیت ثبت او بیا یې تاییدوي او له دقیق موادو سره یې نښلوي. تعلیمي کتنه د درملو سم تړاو، د حساسیت معلومات او د موادو د جوړو قواعد غواړي. خبرداری، نامعلومه یا زړه پایله لاسلیک بندوي؛ اصلي معلومات سم او نوې کتنه وکړه. اوسنۍ تعلیمي کتنې د حقیقي طبي مشورې تایید شوې سرچینه نه ده.',
    catalog: 'د درملو د کتلاګ مجاز کارکوونکي لومړی مواد او بیا درمل ثبتوي. درمل ته ځانګړی کوډ، نوم، قوت او بڼه ورکړه، سم مواد ورزیات او فعال یې وساته. د تعامل قواعد د موادو جوړې جلا تشریح کوي. د تعلیمي کتنې لپاره خیالي معلومات کارېږي؛ د قاعدې نشتوالی د دواوو یوځای خوندیتوب نه ثابتوي.',
    pharmacies: 'اډمین داخلي یا بهرنی درملتون ثبت او تاییدوي او مناسب درملتون کارکوونکي ته فعال غړیتوب ورکوي. یوازې د درملتون رول هر درملتون ته اجازه نه ورکوي. درملتون باید فعال او تایید شوی پاتې شي او د حساب رول یې له غړیتوب او ډول سره برابر وي.',
    inventory: 'د درملو په ذخیره کې خپل مجاز درملتون وټاکه. د سم درمل، د زېرمې شمېرې، مقدار، راتلونکي ختمېدو وخت او دلیل له لارې نوی رسید ثبت کړه. د نامعلومې پایلې له تکرار مخکې د ذخیرې حرکتونه وګوره. د درملو سپارل موجودي کموي؛ ختمه زېرمه، ناکافي موجودي او له نسخې زیات مقدار نه منل کېږي.',
    dispensing: 'لاسلیک کوونکی ډاکټر تایید شوی درملتون ټاکي او لېږل تاییدوي. د ترلاسه کوونکي درملتون کارکوونکی لومړی ترلاسه کول او بیا منل له دلیل سره ثبتوي. سمې معتبرې زېرمې وټاکه او سپارل تایید کړه. جزوي سپارل پاتې مقدار پرېږدي؛ بشپړ سپارل لېږد پای ته رسوي. اډمین د ترلاسه کوونکي کارکوونکي پر ځای درمل نه شي سپارلای.',
    portal: 'د ناروغ د ننوتلو حساب او طبي ریکارډ جلا دي. اډمین هویت په مستقیم ډول ګوري، د ناروغ په جزئیاتو کې سم حساب ټاکي، د کتنې نښه او دلیل ورکوي او حساب نښلوي. وروسته ناروغ خپل ملاقاتونه، بشپړ یادښتونه، لاسلیک شوې نسخې، حساسیتونه او د درملو تاریخچه ویني. عادي ثبت دې تایید ته اړتیا نه لري.',
    account: 'زما حساب کې نوم، تخلص، ایمیل او عکس بدلولای شې. اوسنی پاسورډ ولیکه او د پروفایل ساتلو تڼۍ ووهه؛ یوازې د عکس مخکتنه نه ساتل کېږي. د پاسورډ د بدلولو برخه پرانیزه او اوسنی او نوی پاسورډ ورکړه. د ایمیل یا پاسورډ له بدلون وروسته بیا ننوتل پکار دي. د وتلو تڼۍ د څنګ مېنو لاندې ده.',
    users: 'اډمین د کاروونکو په برخه کې د ننوتلو حسابونه اداره کوي. سم رول جوړ کړه، معلومات سم کړه، فعال حالت بدل کړه، پاسورډ بیا وټاکه یا د غوښتل شوي پاسورډ تایید او دلیل په ورکولو مجاز نرم ړنګول ترسره کړه. نرم ړنګول تاریخچه ساتي. د ازموینې لپاره د روان تمرین اصلي حسابونه مه خرابوه.',
    messages: 'پیغامونه پرانیزه او نوی پیغام وټاکه، څو کارکوونکي ووینې. که اړتیا وي، نوم یا رول ولټوه؛ فعال همکار وټاکه او متن ولیکه. Enter یې لېږي او Shift+Enter نوې کرښه جوړوي. هر کس جلا مخینه او نالوستی شمېر لري. چوپه لس ثانیه‌ییزه خبرتیا یوازې ترلاسه کوونکي ته ښکاري او په بیا ننوتلو کې نالوستل شوي ور یادوي. ناروغان او بهرني درملتون کارکوونکي داخلي چټ ته اجازه نه لري.',
    notifications: 'د پاسنۍ مېنو زنګ یا خبرتیاوې د خپل صندوق د پرانیستلو لپاره وکاروه. خبرتیا پرانیزه او لوستل شوې یې کړه، څو نالوستی شمېر تازه شي. اډمین اداري اعلانونه لېږلای شي. خبرتیاوې او داخلي پیغامونه جلا برخې دي؛ زنګ د بل حساب صندوق ته اجازه نه ورکوي.',
    reports: 'راپورونه پرانیزه، موجود ډول او د نېټو موده وټاکه او پایله ترلاسه کړه. که د فایل اخیستلو تڼۍ موجوده وي، وکاروه. راپورونه او شمېرې د حساب له رول او اړیکو سره سم توپیر لري. د پخوانیو تعلیمي کتنو شمېرې د اوسنۍ نسخې د حقیقي طبي خوندیتوب ثبوت نه دي.',
    settings: 'د روغتون تنظیمات نوم، لوګو، عامې اړیکې او د کابل وخت ښيي. یوازې اډمین د تازه بدلون شمېرې او دلیل په ورکولو نوم او لوګو بدلولای شي. PNG یا JPEG لوګو وټاکئ، نوم ولیکئ او تنظیمات خوندي کړئ. پاسنۍ مېنو نوم او لوګو ښيي؛ د ننوتلو پاڼه یوازې لوګو او د ننوتلو لارښوونه ښيي. یوازې د لوګو ټاکل مخکتنه ده. نور حسابونه یې یوازې کتلی شي. رنګ او ژبه د پاسنۍ مېنو له جلا تڼیو بدلېږي.',
    audit: 'اډمین موجودې ثبت شوې پېښې د نېټې، ترسره کوونکي او عمل له فلټرونو سره ګوري. دا تاریخچه د ملاتړ شوو حسابونو، راپورونو، تنظیماتو او کاري بدلونونو په پلټلو کې مرسته کوي. اوسنۍ تاریخچه د سیستم د هر ممکن عمل د ثبت ادعا نه کوي.',
    sessions: 'زما ناستې یوازې ستا د حساب ننوتنې ښيي. کار کول ناسته فعاله ساتي؛ له دېرشو دقیقو بې‌فعالیتۍ وروسته له حسابه وځې او مخکې خبرداری درکول کېږي. شالید غوښتنې وخت نه اوږدوي. ناغوښتل شوې ناسته د تایید له لارې لغوه کړه. د روانې ناستې لغوه کول د ننوتلو پاڼې ته ستنوي. د عادي وتلو لپاره د څنګ مېنو لاندې تڼۍ وکاروه؛ په موبایل کې لومړی مېنو پرانیزه.',
    appearance: 'د پاسنۍ مېنو د ژبې له ټاکنې انګلیسي، پښتو یا دري او د لمر یا سپوږمۍ له تڼۍ روښانه یا تیاره حالت غوره کړه. دا انتخابونه په همدې براوزر کې ساتل کېږي. ژبه متنونه ژباړي، د څنګ مېنو او پاڼې ځایونه نه اړوي. پښتو او دري یو ګډ بهیج زر فونټ کاروي او درې واړه ژبې د متن یو شان اندازې لري.',
    errors: 'د ۴۰۱ خطا لپاره بیا ننوځه. د ۴۰۳ لپاره د حساب رول او له ناروغ یا درملتون سره اړیکه وګوره. د ۴۰۹ لپاره تازه حالت ولوله او بیا هڅه وکړه. د معاملاتو برخې د ډیټابیس د ریپلیکا سیټ ملاتړ او تعلیمي لاسلیک خپله تنظیم شوې کیلي غواړي. پایله نامعلومه وي، د تکرار مخکې موجود ریکارډ یا ذخیره وګوره.',
  },
  fa: {
    workflow: 'پذیرش بیمار را ثبت و وقت ملاقات تعیین می‌کند. داکتر تعیین‌شده معاینه را شروع، حساسیت‌ها را بررسی، یادداشت را نهایی و نسخه آموزشی را بررسی و امضا می‌کند و به داروخانه تاییدشده می‌فرستد. کارمند همان داروخانه نسخه را دریافت، قبول و دوا را تحویل می‌دهد. حساب تاییدشده بیمار فقط سوابق خودش را می‌بیند.',
    patients: 'بیماران را باز کنید، ثبت بیمار را انتخاب و نام، تاریخ تولد، تلفن و آدرس اختیاری را نوشته ذخیره کنید. نام، نسبت، تلفن، آدرس و توضیحات خویشاوند اختیاری است. پذیرش می‌تواند فوراً ذخیره کند؛ تایید هویت مدیر فقط برای اتصال حساب ورود بیمار به سابقه طبی او لازم است.',
    doctors: 'مدیر با حساب موجود داکتر، تخصص، بخش و شماره ثبت، پروفایل حرفه‌ای ایجاد می‌کند. پروفایل را فعال و ساعات کاری روز موردنظر را ذخیره کنید. شناسه حساب ورود با شناسه پروفایل داکتر فرق دارد. فقط زمان‌های خالی آینده قابل رزرو است.',
    appointments: 'پذیرش یا مدیر برای بیمار و داکتر یک وقت سی‌دقیقه‌ای آینده رزرو و سپس حضور بیمار را ثبت می‌کند. فقط داکتر تعیین‌شده در زمان مقرر معاینه را شروع می‌کند. یادداشت‌ها، بررسی و امضا را پیش از تکمیل ملاقات انجام دهید. اگر وقتی نیست، ساعات کاری و رزروهای قبلی را بررسی کنید.',
    records: 'از ملاقات تعیین‌شده خود یادداشت طبی ایجاد کنید. شکایت، تشخیص، مشاهدات و اندازه‌گیری‌های اختیاری لازم را بنویسید. پیش‌نویس را ذخیره، بررسی و به‌صورت صریح نهایی کنید. اصلاح یادداشت نهایی مسیر ثبت‌شده با دلیل دارد؛ پیش‌نویس ناتمام به بیمار منتشر نمی‌شود.',
    prescriptions: 'داکتر تعیین‌شده در ملاقات جاری که زمانش رسیده پیش‌نویس نسخه می‌سازد. هر دوای فهرست را انتخاب، سطرش را اضافه و مقدار، تکرار، مدت و دستور را وارد کنید. بررسی شبیه‌سازی‌شده تازه، کامل و بدون هشدار اجرا کنید. برای امضا مقدار تحویل، تایید حالت آموزشی و رمز داکتر لازم است. نسخه امضاشده ویرایش عادی ندارد.',
    safety: 'داکتر از ملاقات جاری خود حساسیت را ثبت و بررسی و به ترکیب دقیق متصل می‌کند. بررسی آموزشی به دوای متصل، معلومات حساسیت و پوشش قواعد جفت ترکیبات نیاز دارد. هشدار، نتیجه نامعلوم یا قدیمی امضا را مسدود می‌کند؛ معلومات اصلی را اصلاح و بررسی تازه اجرا کنید. بررسی‌های آموزشی فعلی مشوره طبی تاییدشده نیست.',
    catalog: 'کارمندان مجاز فهرست دوا ابتدا ترکیبات و سپس دواها را ثبت می‌کنند. برای دوا کد یکتا، نام، قوت و شکل بدهید، ترکیبات درست را اضافه و آن را فعال نگه دارید. قواعد تداخل، جفت ترکیبات را جدا تعریف می‌کنند. برای تمرین آموزشی معلومات خیالی استفاده کنید؛ نبود قاعده ایمنی مصرف مشترک را ثابت نمی‌کند.',
    pharmacies: 'مدیر داروخانه داخلی یا خارجی را ثبت و تایید و به کارمند مناسب عضویت فعال می‌دهد. نقش داروخانه به‌تنهایی اجازه تمام داروخانه‌ها نیست. داروخانه باید فعال و تاییدشده بماند و نقش حساب با عضویت و نوع داروخانه مطابقت کند.',
    inventory: 'در موجودی دوا داروخانه مجاز خود را انتخاب کنید. با دوای درست، شماره بچ، مقدار، انقضای آینده و دلیل، رسید موجودی ثبت کنید. پیش از تکرار درخواست نامطمئن گردش موجودی را ببینید. تحویل دوا موجودی را کم می‌کند؛ بچ منقضی، موجودی ناکافی و مقدار بیشتر از باقی نسخه رد می‌شود.',
    dispensing: 'داکتر امضاکننده داروخانه تاییدشده مقصد را انتخاب و ارسال را تایید می‌کند. کارمند داروخانه گیرنده ابتدا دریافت و سپس پذیرش را با دلیل ثبت می‌کند. بچ‌های درست و معتبر را انتخاب و تحویل را تایید کنید. تحویل جزئی مقدار باقی می‌گذارد؛ تحویل کامل ارسال را تمام می‌کند. مدیر جای کارمند گیرنده دوا تحویل نمی‌دهد.',
    portal: 'حساب ورود بیمار از سابقه طبی جدا است. مدیر هویت را مستقیم بررسی، در جزئیات بیمار حساب درست را انتخاب و با علامت تایید و دلیل متصل می‌کند. سپس بیمار ملاقات‌ها، یادداشت‌های نهایی، نسخه‌های امضاشده، حساسیت‌ها و سوابق تحویل خودش را می‌بیند. ثبت عادی به این تایید نیاز ندارد.',
    account: 'در حساب من نام، تخلص، ایمیل و عکس را تغییر دهید. رمز فعلی را وارد و ذخیره پروفایل را انتخاب کنید؛ پیش‌نمایش عکس به‌تنهایی ذخیره نمی‌شود. بخش تغییر رمز را باز و رمز فعلی و جدید را وارد کنید. پس از تغییر ایمیل یا رمز دوباره وارد شوید. دکمه خروج پایین منوی کناری است.',
    users: 'مدیر در کاربران حساب‌های ورود را مدیریت می‌کند. نقش درست بسازید، مشخصات و وضعیت فعال را تغییر دهید، رمز را بازنشانی یا با تایید رمز و دلیل، حذف نرم مجاز انجام دهید. حذف نرم تاریخچه را نگه می‌دارد. برای آزمایش، حساب‌های اصلی گردش کار فعلی را تغییر ندهید.',
    messages: 'پیام‌ها را باز و پیام جدید را انتخاب کنید تا کارمندان را ببینید. در صورت نیاز نام یا نقش را جستجو کنید؛ همکار فعال را انتخاب و متن بنویسید. Enter می‌فرستد و Shift+Enter سطر جدید می‌سازد. هر شخص پیشینه جدا و شمار ناخوانده دارد. اعلان بی‌صدای ده ثانیه‌ای تنها به گیرنده نشان داده می‌شود و هنگام ورود دوباره پیام‌های ناخوانده را یادآوری می‌کند. بیماران و کارمندان داروخانه خارجی اجازه چت داخلی ندارند.',
    notifications: 'از زنگ نوار بالا یا اطلاعیه‌ها صندوق خود را باز کنید. مورد را باز و خوانده‌شده علامت بزنید تا شمار نخوانده تازه شود. مدیر می‌تواند اعلان اداری بفرستد. اطلاعیه و پیام داخلی دو قابلیت جدا است؛ زنگ دسترسی صندوق حساب دیگری نمی‌دهد.',
    reports: 'گزارش‌ها را باز و نوع موجود و محدوده تاریخ را انتخاب و نتیجه را بارگیری کنید. در صورت موجود بودن فایل خروجی بگیرید. گزارش‌ها و شمارها به نقش و روابط حساب شما وابسته است. شمار بررسی‌های آموزشی قدیمی ثبوت ایمنی طبی نسخه فعلی نیست.',
    settings: 'تنظیمات شفاخانه نام، نشان، تماس‌های عمومی و زمان کابل را نشان می‌دهد. تنها مدیر با نسخه تازه و دلیل می‌تواند نام و نشان را تغییر دهد. نشان PNG یا JPEG را انتخاب، نام را ویرایش و تنظیمات را ذخیره کنید. نوار بالا نام و نشان را نمایش می‌دهد؛ صفحه ورود تنها نشان و راهنمای ورود را نشان می‌دهد. انتخاب تصویر به تنهایی پیش‌نمایش است. حساب‌های دیگر فقط می‌توانند این معلومات را ببینند. رنگ و زبان از نوار بالا تغییر می‌کند.',
    audit: 'مدیر رویدادهای موجود را با فیلتر تاریخ، اجراکننده و عمل بررسی می‌کند. این سوابق به پیگیری تغییرات پشتیبانی‌شده حساب‌ها، گزارش‌ها، تنظیمات و گردش کار کمک می‌کند. فهرست فعلی ادعای ثبت تمام کارهای ممکن سیستم را ندارد.',
    sessions: 'نشست‌های من فقط ورودهای حساب خودتان را نشان می‌دهد. کار کردن نشست را فعال نگه می‌دارد؛ پس از سی دقیقه بی‌فعالیتی از حساب خارج می‌شوید و پیش از آن هشدار می‌گیرید. درخواست‌های پس‌زمینه زمان را تمدید نمی‌کند. نشست ناخواسته را با تایید لغو کنید. لغو نشست فعلی شما را به صفحه ورود می‌برد. برای خروج عادی دکمه پایین منوی کناری را استفاده کنید؛ در موبایل ابتدا منو را باز کنید.',
    appearance: 'از انتخاب زبان نوار بالا انگلیسی، پشتو یا دری و با دکمه آفتاب یا ماه حالت روشن یا تاریک را انتخاب کنید. ترجیحات در همین مرورگر می‌ماند. زبان فقط متن را ترجمه و جای منو یا ترتیب صفحه را عوض نمی‌کند. پشتو و دری از یک قلم بهیج زر استفاده می‌کنند و اندازه‌های متن در هر سه زبان یکسان است.',
    errors: 'برای خطای ۴۰۱ دوباره وارد شوید. برای ۴۰۳ نقش و رابطه حساب با بیمار یا داروخانه را بررسی کنید. برای ۴۰۹ وضعیت تازه را بارگیری و سپس تکرار کنید. بخش‌های تراکنشی به ریپلیکا ست واقعی و امضای آموزشی به کلید تنظیم‌شده نیاز دارد. اگر نتیجه نامطمئن است، پیش از تکرار سابقه یا موجودی را بخوانید.',
  },
};

// اوږد متن یو ځل لیکو او د سیستم ګډ ژباړونکي ته یې ورکوو.
export const guideTranslations = { ps: {}, fa: {} };
for (const topic of guideTopics) {
  guideTranslations.ps[topic.answer] = answers.ps[topic.id];
  guideTranslations.fa[topic.answer] = answers.fa[topic.id];
}
