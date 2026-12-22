# داخلي خبرې او پیغامونه

وروستی بدلون: ۲۰۲۶-۱۲-۲۲

## بڼه او کار

Messages اوس د هر مقابل کاروونکي جلا خبرې ښيي. د کس عکس، بشپړ نوم، رول،
وروستی پیغام، وخت او د نالوستل شوو شمېر په چپ لېست کې دي. د یوه کس په ټاکلو
یوازې د هماغه دوو حسابونو پیغامونه او د مستقیم ځواب ځای ښکاري. خپل پیغامونه
ښي لوري، ترلاسه شوي چپ لوري ته دي؛ ژبه د عناصرو ځای نه بدلوي.
په موبایل کې لېست او خبره جلا ښکاري؛ د بېرته تګ تڼۍ لېست پرانیزي.

د New message تڼۍ اوس People پرانیزي: فعال مجاز همکاران له عکس، نوم او رول
سره له پیل څخه ښکاري. د کس په کلیک چټ سملاسي پرانیستل کېږي؛ پخوانی پیغام او
عنوان شرط نه دي. د نوم/تخلص لټون اختیاري او ژوندی دی، رول چاڼ او pagination
هم شته. هر ځل تر ۲۰ عکسونو ښکته کولو سره ټول لېست په پاڼو کې کتل کېږي.
Chats کې Unread only د سرور له مخې یوازې خپلې نالوستل شوې خبرې چاڼوي.

Enter پیغام لېږي؛ Shift+Enter نوې کرښه لیکي. د IME د لیکلو Enter پیغام نه
لېږي. یو توری او emoji هم منل کېږي؛ تش متن نه منل کېږي. د کابل له نېټې سره
سم Today/Yesterday او نورې ورځې جلا کېږي. د متن اوږدوالی ښکاري او د پخوانیو
پیغامونو د لوستلو پر مهال Jump to latest تڼۍ وروستي پیغام ته تګ اسانه کوي.

د کسانو او Chats/People ترمنځ په تګ کې نالېږل شوی متن یوازې د همدې Messages
پاڼې په حافظه کې پاتې کېږي. د نامعلوم لېږلو payload/UUID هم ساتل کېږي، څو
بېرته چټ ته په راتلو هماغه غوښتنه retry شي. بریالی لېږل draft پاکوي؛ refresh،
logout یا بلې اصلي پاڼې ته تګ دا حافظه پاکوي. Draft په database/localStorage
کې نه ساتل کېږي او د بل حساب له draft سره نه ګډېږي.

له بریالي لېږلو وروسته پیغام د لېږونکي په مخینه کې ښکاري؛ د لېږلو بریا toast
نه ښکاري. یوازې ترلاسه کوونکی د نوي پیغام
toast د لېږونکي له عکس، نوم، رول، لنډ متن او د خبرو د پرانیستلو لینک سره ویني.
هر toast لس ثانیې وروسته پټېږي یا په X بندېږي. پیغام په database کې پاتې کېږي.
هممهاله خبرتیاوې په نوبت ښکاري؛ په حافظه کې تر ۳۰ وروستیو پورې ساتل کېږي.
که حساب نوی پروفایل عکس نه لري، د نوم لومړی توری ښکاري.

Navbar هر ۵ ثانیې `/updates` لولي. پرانیستې خبره هر ۵ او لېست هر ۱۵ ثانیې
تازه کېږي؛ نوې خبرتیا او لېږل/لوستل لېست ژر هم تازه کوي. پټ ټب polling نه کوي.
دا WebSocket یا د بند browser push خبرتیا نه ده؛ ننوتلی فعال session، شبکه او
پرانیستی سیستم غواړي. د حساب د بیا پرانیستلو، Login یا Refresh پر مهال، که
نالوستل شوی پیغام وي، د وروستي نالوستل شوي پیغام خبرتیا ښکاري. که څو وي،
یوه ګډه خبرتیا د ټولو نالوستل شوو شمېر او وروستی متن ښيي؛ لینک ټولې خبرې
پرانیزي. لوستل شوي او خپل لېږل شوي پیغامونه د دې خبرتیا برخه نه دي.
د toast ښکاره کېدل یا بندول readAt نه بدلوي؛ تر لوستلو مخکې په بیا ننوتلو کې
بیا هم خبرتیا ښکاري. په همدې پرانیستې ناسته کې هر poll یې بیا نه تکراروي.
خپل نوی رسېدلی پیغام ښايي تر راتلونکي poll پورې ۵ ثانیې وځنډېږي؛ لوی burst
په لس-لس پیغامونو کې په راتلونکو pollونو لوستل کېږي.

## اجازه او معلومات

یوازې فعال `hospital_admin`, `receptionist`, `doctor`, `hospital_pharmacist`
حسابونه دا برخه کاروي. Patient او external pharmacist اجازه نه لري.
اډمین هم د نورو دوو کسانو خبرې نه شي لیدلای. نوی ترلاسه کوونکی باید فعال
داخلي کارکوونکی وي؛ ځان ته پیغام نه لېږل کېږي. د User ارزونه او message insert
جلا عملیات دي؛ د هممهاله حساب بندېدو پر وړاندې ګډ transaction نه لري.

پخوانۍ `/messages/new` فورمه هم شته: ټول فعال مجاز کارکوونکي په Recipient لېست کې له پیل څخه ښيي؛
د نوم لیکلو اړتیا او د ۳۰ کسانو حد لرې شو. یوازې کس وټاکئ، متن ولیکئ او ولېږئ.
دا لېست یوازې `_id,name,lastName,role` ورکوي؛ د عکسونو لوی معلومات نه ښکته کوي.
په خبرو او خبرتیاوو کې مقابل کس یوازې `_id,name,lastName,role,avatar` معلومات ورکوي؛ email، password،
phone، address او history نه ورکوي. عکس د User حساب avatar دی، د Doctor جلا
مسلکي photo نه دی. GET پیغام نه نښه کوي؛ frontend یوازې د ښکاره پرانیستې خبرې
له لوستلو وروسته recipient-only PATCH کوي. د read حد وروسته نوي پیغامونه
نالوستل شوي پاتې کېږي؛ پخوانی readAt نه بدلېږي. د خبرو پرانیستل تر لیدل شوي
وروستي ترلاسه شوي پیغام پورې پخواني پیغامونه هم لوستل شوي نښه کوي.

پیغامونه سمون/ړنګول او attachments نه لري. دا عمومي اداري خبرې دي؛ د ناروغ
طبي معلومات په مجازو clinical برخو کې وساتئ. پیغام طبي لاسرسی نه ورکوي.
Messages له Notifications جلا دی؛ end-to-end encryption، typing او delivery
receipts نه لري. د لوستلو نښه یوازې readAt ښيي. Polling session نه اوږدوي.

## API

ټولې لارې Bearer token، داخلي staff رول او `Cache-Control: no-store` غواړي.

| Method | Route | کار |
| --- | --- | --- |
| GET | `/api/messages/recipients` | ټول فعال مجاز کارکوونکي؛ خپل او ړنګ شوي حسابونه نه ښيي؛ اختیاري `search` لا منل کېږي |
| GET | `/api/messages/contacts?page=1&search=Ahmad&role=doctor` | مجاز فعال همکاران له avatar سره؛ په پاڼه کې ۲۰، ټول نوم/تخلص literal لټون؛ اختیاري داخلي staff role چاڼ |
| POST | `/api/messages` | نوی پیغام، له تکرار څخه خوندي UUID |
| GET | `/api/messages/conversations?page=1&search=Ahmad&unread=false` | خپل دوه‌اړخیز چټونه؛ په پاڼه کې ۲۰، د مقابل نوم/تخلص لټون؛ `unread=true` یوازې خپلې نالوستل شوې خبرې |
| GET | `/api/messages/conversations/:personId?before=MESSAGE_ID` | یوازې له همدې کس سره وروستي ۴۰؛ chronological ترتیب؛ `hasMore` |
| PATCH | `/api/messages/conversations/:personId/read` | `{ "through": "RECEIVED_MESSAGE_ID" }`؛ یوازې خپل ترلاسه شوي پیغامونه تر همدې حد پورې |
| GET | `/api/messages/updates?after=CURSOR` | خپل نوي ترلاسه شوي، زاړه نه نوي ته تر ۱۰؛ `cursor,unreadCount,messages` |
| GET | `/api/messages?box=inbox&page=1&search=meeting&unread=false` | پخوانی inbox/sent API؛ په پاڼه کې ۱۰ |
| GET | `/api/messages/:id` | یوازې ګډونوال؛ د frontend پخوانی لینک اوس خبره پرانیزي |
| PATCH | `/api/messages/:id/read` | پخوانی recipient-only read؛ تش body یا `{}` |

لومړی `/updates` بې `after` ووایئ: اوسنی cursor او تر هماغه حد پورې وروستی
خپل نالوستل شوی پیغام ورکوي؛ `messages` صفر یا یو عنصر لري. `unreadCount`
د خپل ټول inbox نالوستل شوی شمېر دی، څو frontend ګډه خبرتیا وښيي.
بیا هر poll هماغه cursor ورولېږئ؛ له ځواب وروسته نوی cursor وساتئ.
که inbox تش وي، cursor ټول صفرونه وي. Cursor د Message ObjectId دی؛ timestamp
یا د ټولو نورو حسابونو عمومي پیغام نه افشا کوي. ترتیب د ObjectId له مخې دی؛
د څو بېلو serverونو د ساعتونو/ID د جوړېدو او DB insert سخت هممهالي ترتیب لپاره
بشپړ realtime delivery تضمین نه دی. د refresh پر مهال cursor له سره اخیستل
کېږي او د پاتې نالوستل شوو خبرتیا بیا ښکاري. د toast timer/queue په حافظه کې
دي؛ پیغام او readAt په database کې دي. نوی collection یا toast-ack state نشته.

د POST بېلګه:

```json
{
  "recipientId": "REPLACE_WITH_STAFF_USER_ID",
  "subject": "Fictional staff meeting",
  "body": "Please attend the fictional staff meeting.",
  "requestId": "REPLACE_WITH_UUID_V4"
}
```

Subject: ۲–۱۰۰، body: ۱–۲۰۰۰ توري؛ plain text، څو کرښې منل کېږي؛ HTML او
نامناسب control characters نه منل کېږي. مستقیم ځواب ثابت `Staff conversation`
subject کاروي؛ لومړنی عنوان او پخواني عنوانونه په bubble کې ښکاري.
Backend `validator` او فورمې React Hook Form/Zod کاروي؛ نامعلوم fields رد کېږي.
`201 {message,replayed:false}` او د هماغه sender/UUID/متن retry
`200 {message,replayed:true}` دی؛ بدل payload په هماغه UUID کې 409 ورکوي.
په نامعلوم network/server ځواب کې فورمه هماغه payload قلفوي او Retry تڼۍ ښيي.
له refresh/وتلو وروسته دا حافظه پاکېږي؛ د نوي لېږلو مخکې مخینه وګورئ.
Clinical/message محتوا په localStorage کې نه ساتل کېږي.

## لاسي ازموینه

۱. backend بیا چالان کړئ. دوه خیالي داخلي staff حسابونه په عادي او private
browser کې دننه کړئ؛ دواړه پرانیستي وساتئ.
۲. لومړی کس `Messages → New message → People` کې کس وټاکي؛ لټون اختیاري دی.
په چټ کې متن ولیکئ او Send یا Enter ووهئ؛ Shift+Enter نوې کرښه ده.
۳. Send وروسته پیغام په خپله خبره کې ښکاري؛ لېږونکي ته د لېږلو toast نه راځي.
۴. دوهم کس ته شاوخوا پنځه ثانیو کې عکس، نوم او رول لرونکی toast راځي.
۵. لس ثانیې صبر وکړئ: toast پټېږي؛ په Messages کې خبره او نالوستل شوی شمېر شته.
تر لوستلو مخکې Logout/Login یا Refresh وکړئ؛ خبرتیا بیا ښکاري. همدا ازموینه
هغه وخت هم وکړئ چې ترلاسه کوونکی د لېږلو پر مهال Logout وي.
۶. خبره پرانیزئ؛ یوازې هماغه کس سره مخینه ښکاري. لاندې ځواب ولیکئ او Send وکړئ.
۷. لومړی کس خبرتیا او ځواب ویني. خپل bubble ښي او د مقابل چپ لوري ته دي.
۸. بل همکار وټاکئ؛ د لومړي کس پیغامونه په دوهم چټ کې نه ښکاري.
۹. تر ۴۰ ډېر پیغامونه، Load earlier messages، د نوم لټون، موبایل، درې ژبې او
light/dark وازمویئ. ژبه ترتیب نه بدلوي.
۱۰. درېیم حساب د بل چا message ID ته 404 اخلي؛ د history API یوازې خپل ګډ
پیغامونه ورکوي. Patient/external pharmacist ته 403 او menu پټ دی.

اتومات ازموینې جلا موقتي MongoDB او خیالي/mock معلومات کاروي؛ اصلي DB ته
معلومات نه اچوي. د دې بدلون Messages backend/UI او
production build پایلې په Git commit کې ثبتېږي.
