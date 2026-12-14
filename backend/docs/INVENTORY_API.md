# تعلیمي ذخیره او درمل ورکول

## Frontend تازه حالت — ۲۰۲۶-۱۲-۱۴

Transmission details کې د خپل recipient Pharmacist لپاره batch allocation، جزوي او
بشپړ dispensing او in-memory UUID replay شته. د scoped inventory GET له پاڼو څخه
مناسب batches ټاکل کېږي؛ direct dispense POST یوازې version/requestId/reason/lines
لېږي. Admin او sender Doctor د dispensing history GET لولي. عمومي Inventory receipt،
adjustment، summary او movement مخونه هم اوس د Admin او اړوند Pharmacists لپاره شته.
External pharmacist د موجود Catalog permissions له امله د اډمین ورکړل شوی Medicine ID
کاروي؛ backend اجازه نه ده پراخه شوې. د expiry وخت د کابل له مخې دقیق UTC ته بدلېږي.
[د frontend ترتیب او حدود](../../frontend/README.md). Backend logic
په دې پړاو کې نه دی بدل شوی.

ټول معلومات simulated او د حقیقي درملنې لپاره نامناسب دي. MongoDB replica set transactions ضرور دي.
نوي فولډرونه او dependencies نه دي زیات شوي. `InventoryBatch` مقدار/expiry، `InventoryMovement` بدلون
او `DispenseRecord` ورکړل شوي درمل ساتي. دا درې ریکارډونه، transmission او audit په یوه transaction کې بدلېږي.

Base URL: `http://localhost:5000/api`، خپل Bearer token وکاروئ.
Admin یا د approved/active درملتون خپل مناسب pharmacist stock اداره کوي؛ doctor/patient ته اجازه نشته.

## Stock receipt

`POST /pharmacies/:pharmacyId/inventory/batches`

```json
{
  "medicineId": "CATALOG_MEDICINE_ID",
  "batchNumber": "DEMO-LOT-01",
  "expiresAt": "2027-12-01T23:59:59Z",
  "quantity": 100,
  "requestId": "UUID_V4",
  "reason": "Fictional academic stock receipt"
}
```

د expiresAt دقیق UTC وخت د استعمال وروستی حد دی؛ تېر وخت نه منل کېږي.
quantity د همدې Medicine بشپړ stock units دي، لکه د یوه tablet شمېر؛ packages او dose اتومات نه بدلېږي.
Medicine باید د اوسني فعال simulated catalog وي. batchNumber trim/uppercase او pharmacy+medicine+batchNumber unique دی.
هماغه requestId او body retry `200/replayed:true`، نوی receipt `201` دی؛ بدل body `409` دی.

`GET /pharmacies/:id/inventory`، `/inventory/movements` او `/inventory/summary`.
Lists page/limit (تر۵۰) لري. Batch list د expiry له مخې ترتیبېږي او expired batches هم د حساب لپاره ښيي؛
summary usableUnits او expiredUnits جلا کوي. دا لوستل یو ګډ DB snapshot نه دي.

## Adjustment

`POST /inventory-batches/:batchId/adjustments`

```json
{ "delta": -2, "version": 0, "requestId": "UUID_V4", "reason": "Fictional stock reconciliation" }
```

Delta صحیح، غیرصفر او تر یو میلیون پورې دی. Balance له۰ تر۱۰۰۰۰۰۰ وي. تازه batch.version غواړي؛
ناسم version `409`، هماغه request/body retry خوندي دی. Expired batch ته stock نه زیاتېږي؛ په منفي adjustment یې write-off کولای شئ.
Batch expiry/medicine/pharmacy او پخوانی movement نه بدلېږي او DELETE نشته.

## Partial dispensing

لومړی د TRANSMISSION_API.md له مخې نسخه sign/send/acknowledge/accept کړئ.
یوازې recipient pharmacist: `POST /prescription-transmissions/:id/dispense`

```json
{
  "version": 2,
  "requestId": "UUID_V4",
  "reason": "Fictional dispensing for academic demonstration",
  "lines": [{ "batchId": "BATCH_ID", "quantity": 4 }]
}
```

له۱ تر۲۰ distinct batches، صحیح مقدارونه او اوسنی transmission.version غواړي. څو batches د یوې دوا لپاره کارول کېدای شي.
Batch باید د recipient pharmacy او د signed plan دوا وي، نه وي ختم شوی، کافي stock ولري او د نسخې پاتې مقدار نه تېروي.
لومړی لږ مقدار `partially_dispensed`، ټول مقدار `dispensed` کوي؛ transmission.lines.dispensed پاتې مقدار معلوموي.
هر تازه dispense `201` دی. هماغه actor/requestId/lines/reason retry `200` دی، حتی پخوانی version ورسره وي؛ stock بیا نه کمېږي.
د retry لپاره د lines ترتیب هماغسې وساتئ. نوی request تازه version غواړي. بشپړه نسخه بیا dispense نه مني.
Admin stock اداره کوي خو د pharmacist پر ځای dispensing نه شي کولای.

`GET /prescription-transmissions/:id/dispenses?page=1&limit=10` خپل sender doctor، recipient او admin ته history ورکوي.
یوازې خپل verified patient به یې د Portal له لارې ویني. Cancellation وروسته dispensing بند دی؛
له لومړي dispensing وروسته cancellation رد کېږي. Clinical returns، transfer او وروسته correction جلا workflow غواړي.

Stock، movement، dispense، transmission او audit د یوې برخې ناکامۍ سره ټول rollback کېږي.
Concurrent retry، dispensing/cancel او membership revoke د pharmacy/prescription locks له لارې serialize کېږي.
د standalone MongoDB لپاره mutation `503` دی؛ دا پروژه عادي DB په اتومات نه migrate کوي.
