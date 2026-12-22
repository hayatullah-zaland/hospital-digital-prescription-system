# د درملتون د Pharmacist غړیتوب

نېټه: ۲۰۲۶-۱۲-۰۱

اډمین pharmacist حساب له ټاکلي درملتون سره نښلوي، غړیتوب لغوه کوي او په
دلیل یې بیا ورکولای شي. یوازې pharmacist role درلودل directory ته عمومي
اجازه نه ورکوي. Role، د درملتون type، active membership او approved/active
pharmacy د هرې غوښتنې په لوستلو کې چک کېږي.

غړیتوب په `Pharmacy.memberships` کې embedded دی؛ جلا collection نه ده.
د همدې سند contact/approval/membership بدلونونه یو ګډ version او optimistic
concurrency لري. Membership، pharmacy version او `history` audit په یوه
atomic save کې ساتل کېږي. د User role لوستل جلا query دی؛ د چند سندونو
transaction ادعا نه کوي. اوسنی authenticated role هر request کې له DB لوستل کېږي.

تګلاره:
`pharmacyRoutes → protect/admin → membershipValidation → membershipController → Pharmacy/User`

اصلي فایلونه `models/Pharmacy.js`، `middleware/pharmacyMembershipValidation.js`
او `controller/pharmacyMembershipController.js` دي. د registry view، error او
audit واړه ګډ functions بیا کارول شوي؛ نوي فولډرونه/dependencies نشته.

## په Postman کې ترتیب

Base URL: `http://localhost:5000/api`. د admin token په
**Authorization → Bearer Token** کې واچوئ. لومړی د [Pharmacy لارښود](PHARMACY_API.md)
له مخې خیالي درملتون ثبت او approve کړئ؛ عموماً اوسنی version به `1` وي.

**۱. خیالي pharmacist حساب**

د admin په موجود `POST /auth/users` کې مناسب role وکاروئ:

```json
{
  "name": "Fictional Hospital Pharmacist",
  "email": "pharmacist@example.test",
  "password": "ExamplePassphrase123!",
  "role": "hospital_pharmacist"
}
```

د حساب ID د ځواب له `user.id` څخه واخلئ؛ دا `User._id` دی. د `external`
درملتون لپاره حساب باید `external_pharmacist` وي. Admin، doctor، patient
او receptionist حسابونه membership نه شي اخیستلای.

**۲. اجازه ورکول** — `POST /pharmacies/{{pharmacyId}}/memberships`:

```json
{
  "version": 1,
  "userId": "YOUR_PHARMACIST_USER_ID",
  "reason": "Assign fictional pharmacist for academic demonstration"
}
```

بریالی ځواب `201` دی؛ `pharmacy.version` به `2` او `membership.isActive`
به true وي. `membership._id` د revoke لپاره وساتئ. User، role، grantedBy،
grantedAt او نور flags سرور ټاکي. هر ځل response کې تازه pharmacy version واخلئ.

یوازې approved/active pharmacy ته grant کېږي. Active duplicate، stale
version او pending/suspended pharmacy `409` ورکوي. ناموندل شوی user `404`
او نامناسب role/type `400` دی. د User ID په نوم یا email سره اټکل نه کېږي.

**۳. د pharmacist خپل directory**

اوس د هماغه pharmacist حساب signin وکړئ او د هغه token وکاروئ:

```http
GET /pharmacies
GET /pharmacies/{{pharmacyId}}
```

یوازې خپل approved/active درملتونونه ویني. بې membership حساب ته لېست تش
دی؛ نااړوند detail `404` ورکوي. Hospital pharmacist ته `hospital` او external
pharmacist ته `external` type مجاز دی؛ د بل type query `403` ده. د ټول roster،
audit یا نورو کاروونکو معلومات نه ورسره خپرېږي. Doctor لا هم approved/active
directory ویني؛ د pharmacist role عمومي prescription/patient لاسرسی نه زیاتوي.

**۴. د اډمین لېست** — د admin token بېرته وکاروئ:

```http
GET /pharmacies/{{pharmacyId}}/memberships
GET /pharmacies/{{pharmacyId}}/memberships?active=true&page=1&limit=10
GET /pharmacies/{{pharmacyId}}/memberships?active=false
```

Default active=all، page=1، limit=10 او max limit=50 دی. لېست د غړیتوب د
ثابت ثبت ترتیب کاروي؛ بیا grant هماغه ID او ځای ساتي. Response کې pharmacy
version، pagination او محدود membership metadata دي؛ user passwords/tokens
یا email نه populate کېږي. Roster یوازې admin ته دی، حتی pharmacist خپل
roster هم نه شي کتلی. Suspended pharmacy roster admin ته پاتې وي.

**۵. لغوه کول** — `POST /pharmacies/{{pharmacyId}}/memberships/{{membershipId}}/revoke`:

```json
{
  "version": 2,
  "reason": "Revoke fictional pharmacist access"
}
```

ځواب `200` دی؛ membership inactive، revokedBy/revokedAt ثبت او pharmacy
version زیاتېږي. د هماغه موجود pharmacist token راتلونکی directory GET تش
یا detail `404` کېږي؛ نوی logout/signin ته اړتیا نشته. لغوه غړیتوب نه حذفېږي.
Revoke د suspended pharmacy لپاره هم مجاز دی. تکراري revoke `409` دی.

بیا grant د هماغه user ID او تازه pharmacy version سره `201` ورکوي؛ هماغه
membership ID فعالېږي، grantedBy/At تازه او current revokedBy/At پاکېږي.
پخواني grant/revoke actor، وخت او reason په history کې پاتې دي.

## Scope، audit او حدود

- Pharmacy suspend ټول غړي موقتاً بندوي. بیا approve غیرلغوه غړي بېرته مجاز کوي؛ revoked غړیتوب بیا grant غواړي.
- د User اوسنی role او د غړیتوب ساتل شوی role دواړه د pharmacy type سره باید برابر وي. په DB کې role بدل شي، پخوانی token خپل زاړه membership ته عمومي اجازه نه ساتي.
- د یوه pharmacy ټول distinct حسابونه تر **۵۰** پورې دي، revoked هم پکې شمېرل کېږي. هماغه revoked حساب بیا grant کول نوی slot نه اخلي. د لویو rosters او اوږدې history archival راتلونکی کار دی.
- دوه هممهاله grants یا grant/suspend یوازې یو version بدلوي؛ بل request `409` اخلي. تازه GET او نوي version سره یې بیا ولېږئ. Duplicate user/pharmacy membership د API له لارې نه جوړېږي.
- زاړه registry records چې memberships array نه لري، تش roster ګڼل کېږي؛ د لومړي grant لپاره د DB پاکولو یا migration اړتیا نشته.
- د save ناکامي membership، version او audit هېڅ یو جزوي نه لیکي. رد شوې غوښتنې audit نه زیاتوي؛ د failure/security عمومي logging لا پاتې دی.

د admin audit لپاره:

```http
GET /audit-logs?action=pharmacy_member_granted
GET /audit-logs?action=pharmacy_member_revoked&actorId={{adminUserId}}
```

Events د pharmacy په history کې دي؛ actor، targetId، memberUser، membershipId،
reason، وخت، old/new version او membershipStatus بدلون لري. له نورو audit
سرچینو سره ګډ pagination کاروي. د غړیتوب لپاره DELETE یا arbitrary PATCH نشته.

ناسم body/query `400`، session `401`، role `403`، scoped ID `404`، conflict
`409` او DB ناکامي عمومي `500` ده. Reason ۲–۵۰۰ plain-text حرفونه، numeric
version او Mongo IDs پکار دي؛ client actor، role یا status نه ټاکي.

دا مرحله د خیالي directory صلاحیت جوړوي. د signed نسخې اصلي transmission،
recipient receipt/acceptance، dispensing او inventory لا نه دي جوړ شوي.
د clinical/provider پاتې محدودیتونه په اصلي پلان کې دي؛ عامه حساب ثبت اوس حذف دی.

## ازموینې

```powershell
node --test controller/pharmacyController.test.js controller/reportsAdminController.test.js
```

وروستۍ پایله: **۴۳ Pharmacy/ Membership + ۳۴ Report/Audit/Settings = ۷۷
بریالۍ، صفر ناکامې**. د membership ۲۳ نوې cases role/type/relationship،
same-token revoke/suspend، regrant، validation، pagination، concurrent grants،
atomic failures، role changes، cap، زاړه records، audit او sessions پوښي.
ټول tests جلا موقتي MongoDB او خیالي معلومات کاروي؛ `.env` او عادي DB نه لولي.
Shared auth نه دی بدل شوی او نور suites نه دي بیا چلول شوي.
