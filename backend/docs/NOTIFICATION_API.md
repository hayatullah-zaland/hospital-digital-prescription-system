# د حساب دننه خبرتیاوې

نېټه: ۲۰۲۶-۱۱-۲۹

اډمین یوه عمومي اداري خبرتیا یوه موجود User حساب ته لېږي. هر کاروونکی
یوازې خپلې خبرتیاوې ګوري او لوستل شوې یې نښه کوي. دا in-app inbox دی؛
email، SMS، push او د ملاقات اتومات خبرتیاوې لا نه دي نښلول شوې.
په عمومي پیغام کې تشخیص، دوا، password یا نور شخصي طبي معلومات مه لیکئ.

## فایلونه او اړیکې

`notificationRoutes → protect/role → notificationValidation → notificationController → Notification/User`

- `models/Notification.js`: recipient، createdBy، requestId، type، title، message، createdAt او readAt.
- `middleware/notificationValidation.js`: IDs، متن، UUID، pagination او اضافي fields ګوري.
- `controller/notificationController.js`: send، خپل inbox/detail او atomic mark-read.
- `routes/notificationRoutes.js`: ټولې لارې token او no-store لري؛ یوازې POST اډمین ته دی.

recipient د **User._id** حساب ID دی، د Patient یا Doctor profile ID نه دی.
خپل patient حساب ته عمومي خبرتیا د verified clinical link غوښتنه نه کوي؛
دا کار طبي ریکارډونو ته لاسرسی نه ورکوي. د حساب رول یوازې د بل چا خبرتیا
لوستلو اجازه نه ورکوي؛ حتی لېږونکی admin یې د recipient په توګه نه شي لوستلای.

## ۱. اډمین خبرتیا لېږي

`npm run dev` وچلوئ؛ د اډمین token په **Authorization → Bearer Token** کې واچوئ.

```http
POST http://localhost:5000/api/notifications
Content-Type: application/json
```

**Body → raw → JSON**:

```json
{
  "recipientId": "RECIPIENT_USER_ID",
  "requestId": "c56a4180-65aa-42ec-a945-5fd21dec0538",
  "title": "Clinic announcement",
  "message": "Please check the staff notice board."
}
```

هرې نوې خبرتیا ته نوی **UUID v4** requestId ورکړئ. په Postman کې `{{$guid}}`
نوی UUID جوړولای شي. د retry ازموینې لپاره generated مقدار ثابت وساتئ؛
د هماغه پیغام بیا غوښتنه باید هماغه requestId ولري.

بریالی ځواب `201`، `replayed:false` او `notification` لري. recipient،
createdBy، type:announcement، createdAt او readAt:null سرور ټاکي.
داخلي requestId په ځواب کې نه راځي. `_id` د بل ګام لپاره وساتئ.

هماغه admin، requestId او normalized متن بیا ولېږي، `200` او `replayed:true`
راځي؛ نوې خبرتیا نه جوړېږي. په هماغه requestId بل متن یا recipient لېږل
`409` دی. د بل admin requestId جلا scope لري. دا قاعده په DB unique index
کې ده، نو دوه هممهاله requests هم یوازې یوه خبرتیا جوړوي.

## ۲. ترلاسه کوونکی خپل inbox لولي

اوس د **recipient حساب** token وکاروئ؛ GET ته Body مه لېږئ.

```http
GET http://localhost:5000/api/notifications
GET http://localhost:5000/api/notifications?read=false&page=1&limit=10
GET http://localhost:5000/api/notifications?read=true
GET http://localhost:5000/api/notifications/NOTIFICATION_ID
```

لېست `notifications`، `unreadCount` او `pagination` لري. `read=false` یوازې
نه لوستل شوې او `read=true` یوازې لوستل شوې خبرتیاوې راوړي. `unreadCount`
د همدې حساب ټول unread شمېر دی، د page یا read filter تابع نه دی.
Newest-first ترتیب د createdAt او `_id` له مخې دی. Default limit لس، max پنځوس دی.
GET خبرتیا لوستل شوې نه نښه کوي. د بل حساب ID حتی admin ته `404` دی.

## ۳. خبرتیا لوستل شوې نښه کول

```http
PATCH http://localhost:5000/api/notifications/NOTIFICATION_ID/read
```

Body مه لېږئ یا تش JSON `{}` ولېږئ. `200` او د خبرتیا `readAt` راځي.
`readAt` د سرور وخت دی. بیا هماغه PATCH، حتی هممهاله، د لومړي لوستلو
وخت نه بدلوي. د ډشبورډ `notifications.unread` او د inbox unreadCount کمېږي.
بل حساب دا خبرتیا بدلولای نه شي. Mark-unread، د متن سمون او DELETE لارې نشته.

## Validation او ناکامي

- title له trim وروسته ۲–۱۰۰ او message ۲–۵۰۰ توري؛ plain text، بې HTML/control characters.
- recipientId باید موجود User وي؛ valid خو ناموجود حساب `404` دی.
- requestId باید UUID v4 وي. client type، readAt، createdBy یا clinical references نه ټاکي.
- اضافي fields، ناسم IDs، read filter یا pagination `400` ورکوي.
- غیرadmin POST `403` دی؛ خپل inbox/read د شپږو رولونو لپاره شته.
- ورک، ناسم، expired او revoked token `401` ورکوي.
- DB failure generic `500` دی؛ داخلي error یا پیغام متن نه راګرځوي.
- Recipient یا message له جوړېدو وروسته نه بدلېږي؛ یوازې readAt مجاز API بدلوي.
- په همدې deployment کې admin د عمومي role انتخاب پخوانۍ اجازه لري؛ د privilege provisioning امنیتي تشه لا د خپل پړاو کار دی.

## د دواړو برخو ازموینې

```powershell
node --test controller/dashboardNotificationController.test.js
```

د ۲۰۲۶-۱۱-۲۹ پایله: **۲۷ بریالۍ، صفر ناکامې**. Role/ownership، کابل ورځ،
خالي counters، read filtering، pagination، concurrent send/read، retry conflict،
session expiry/logout، input جعل او DB failure پوښل شوي. Suite خپل موقتي
MongoDB او خیالي fixtures کاروي؛ `.env` او عادي DB نه لولي.
`mongod` باید په PATH کې وي یا `MONGOD_BINARY` ورته وټاکئ.
د پورته تاریخي پړاو نور suites بیا نه وو چلول شوي؛ د وروستۍ پایلې لپاره BACKEND_STATUS.md وګورئ.

## د ۲۰۲۶-۱۲-۰۲ اتومات prescription خبرتیاوې

د verified active patient link حساب ته send، accept/reject، cancellation او هر dispense یوه عمومي
`type:workflow` خبرتیا په هماغه transaction کې جوړوي. د clinical record نوم، diagnosis، medicine او patient نوم
په پیغام کې نشته؛ patient ته یوازې Portal ته د ننوتلو پیغام ورکوي. د Portal خپل authorization لا ضروري دی.
د تکراري send/dispense request خبرتیا نه تکرارېږي. که notification write ناکام شي، workflow هم rollback کېږي.
بې active patient link یا inactive patient حساب ته خبرتیا نه جوړېږي. پخوانی admin announcement API هماغسې دی.
د appointment اتومات events او email/SMS/push لا نه دي نښلول شوي.
