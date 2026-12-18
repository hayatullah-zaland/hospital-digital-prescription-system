# داخلي پیغامونه

نېټه: ۲۰۲۶-۱۲-۱۸

دا د کاروونکي په نوې غوښتنه جوړ شوی جلا module دی. موجود Notifications او
د هغوی API نه بدلوي. نوی فولډر یا dependency نه لري.

## اجازه او جوړښت

یوازې فعال `hospital_admin`, `receptionist`, `doctor`, `hospital_pharmacist`
حسابونه یې کاروي. Patient او external pharmacist لاسرسی نه لري. د بل staff
حساب ته پیغام لېږل کېږي؛ ځان ته لېږل نه منل کېږي. ترلاسه کوونکی باید د
لېږلو د ارزونې پر وخت فعال داخلي staff وي. د user ارزونه او message insert
ګډ transaction نه دي؛ د هممهاله حساب بندېدو پر وړاندې atomic تضمین نه لري.

`Message` د `sender`, `recipient`, `subject`, `body`, پټ `requestId`,
`createdAt`, `readAt` fields لري. پیغام سمون او ړنګول نه لري. یوازې ګډونوال
پیغام ګوري؛ اډمین هم د بل چا عمومي صندوق نه شي لیدلای. یوازې ترلاسه کوونکی
یې لوستل شوی نښه کوي. GET په اتومات ډول readAt نه بدلوي. لومړی readAt ساتل کېږي.
دواړه لوري د مقابل حساب یوازې نوم، ID او رول ویني.

دا عمومي اداري خبرې دي؛ طبي معلومات باید په مجازو clinical برخو کې وساتل شي.
پیغام د ناروغ ریکارډ، د نسخې انتقال یا care assignment اجازه نه ورکوي.
دا end-to-end encrypted chat نه دی. Attachments، threads، email/SMS، websocket،
typing، delivery receipts او د ټولو پیغامونو عمومي audit لا نه لري.
Reply نوی جلا پیغام دی؛ د اصلي پیغام متن په اتومات ډول نه نقلوي.

## API

ټولې لارې Bearer token او `Cache-Control: no-store` لري.

| Method | Route | کار |
| --- | --- | --- |
| GET | `/api/messages/recipients?search=Ahmad` | تر ۳۰ فعالو staff حسابونو؛ نوم په literal ډول لټوي؛ خپل حساب نه ښيي |
| POST | `/api/messages` | یو staff ته نوی پیغام |
| GET | `/api/messages?box=inbox&page=1&search=meeting&unread=false` | خپل inbox؛ box=sent خپل لېږل شوي؛ په پاڼه کې ۱۰؛ subject/body literal لټون |
| GET | `/api/messages/:id` | د ګډونوال د پیغام تفصیل |
| PATCH | `/api/messages/:id/read` | ترلاسه کوونکی یې په تش body یا `{}` لوستل شوی نښه کوي |

`unread=true` په ټاکل شوي صندوق کې نالوستل شوي محدودوي.
`unreadCount` تل د خپل ټول inbox شمېر دی؛ page/box/search یې نه محدودوي.
Recipient directory یوازې `_id,name,role` ورکوي؛ email/password/history نه ورکوي.
د directory لټون case-insensitive دی او د نوم له مخې مرتب کېږي.

POST body:

```json
{
  "recipientId": "REPLACE_WITH_STAFF_USER_ID",
  "subject": "Fictional staff meeting",
  "body": "Please attend the fictional staff meeting.",
  "requestId": "REPLACE_WITH_UUID_V4"
}
```

Subject: ۲–۱۰۰، body: ۲–۲۰۰۰ توري؛ plain text، څو کرښې منل کېږي؛
HTML او نامناسب control characters نه منل کېږي. Validator د backend او
React Hook Form/Zod د frontend فورمه ارزوي. نامعلوم fields رد کېږي.

بریا `201 {message,replayed:false}`، د هماغه sender/UUID او متن retry
`200 {message,replayed:true}`، بدل payload په هماغه UUID کې `409` ورکوي.
Recipient/self/input تېروتنې 400/404، بل کس پیغام 404، نامجاز رول 403 او
باطل session 401 دی. پیغام title/body د API له لارې نه ترجمه کېږي.

## د سکرین ازموینه

۱. Backend بیا چالان کړئ؛ frontend په عادي ډول `npm run dev` وچلوئ.
۲. دوه خیالي فعال staff حسابونه جوړ کړئ؛ یو په عادي، بل په private browser کې login کړئ.
۳. `Messages → New message` کې مقابل نوم ولټوئ، ترلاسه کوونکی، عنوان او متن ولیکئ.
۴. `Send message` کلیک کړئ؛ لېږونکی یې په `Sent messages` کې ګوري.
۵. ترلاسه کوونکی `Messages → Refresh inbox` کلیک کړي. navbar شمېر تر ۳۰ ثانیو،
   focus/online یا مخ بدلولو وروسته تازه کېږي؛ دا websocket نه دی.
۶. پیغام پرانیزئ، `Mark as read` کلیک کړئ؛ navbar شمېر سمدستي تازه کېږي.
۷. `Reply` کلیک کړئ؛ مقابل حساب او Re: عنوان ټاکل کېږي. متن ولیکئ او ولېږئ.
۸. Search، Unread only، pagination، light/dark او درې ژبې وازمویئ.
۹. د درېیم حساب په token د پیغام GET باید 404 وي؛ sender د read PATCH نه شي کولای.
۱۰. Patient/external pharmacist ته API باید 403 وي او menu نه ښکاري.

که د لېږلو ځواب د شبکې له امله نامعلوم شي، فورمه متن او UUID په حافظه کې قلفوي؛
`Retry same message` هماغه غوښتنه لېږي. Refresh/وتل دا حافظه پاکوي؛ له نوې
غوښتنې مخکې Sent صندوق وګورئ. Clinical data/token په نوې localStorage کې نه ساتل کېږي.

## Postman

لومړی signin وکړئ او token د Authorization → Bearer Token په برخه کې واچوئ.
GET recipients کې د staff `_id` واخلئ، بیا پورته POST ولېږئ. UUID یو ځل تولید
او هماغه literal value د retry لپاره وساتئ؛ `{{$guid}}` هر ځل نوی UUID جوړوي.
د ترلاسه کوونکي په token GET inbox او بیا PATCH read وازمویئ. Sender د GET
sent له لارې readAt کتلی شي.

## اړوند اتومات checks

```text
cd backend
node --test controller/messageController.test.js
cd ../frontend
npx playwright test messages.spec.js notification-bell.spec.js navbar-clock.spec.js
npm run build
```

Backend tests جلا موقتي MongoDB او خیالي معلومات کاروي. Browser tests mocked
API کاروي؛ د اصلي database د لاسي ازموینې ادعا نه ده.

وروستۍ پایله: ۵ backend checks او ۱۵ browser checks بریالي دي؛ production
build بریالی دی. د bundle د ۵۰۰kB پخوانی advisory warning لا شته.
د desktop dark او ۳۲۰px mobile screenshots بڼه هم کتل شوې ده.
