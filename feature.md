# FEATURE.md — ລະບົບຈັດການຫ້ອງແຖວໃຫ້ເຊົ່າ (Room Rental Management System)

## 1. ພາບລວມໂປຣເຈັກ

ລະບົບຈັດການຫ້ອງແຖວໃຫ້ເຊົ່າ ຈຳນວນ 10 ຫ້ອງ ຮອງຮັບການເຊົ່າແບບ **ລາຍເດືອນ** ແລະ **ລາຍປີ**
ໃຊ້ສຳລັບເຈົ້າຂອງຫໍພັກ/ຫ້ອງແຖວ ຕິດຕາມສະຖານະຫ້ອງ, ຜູ້ເຊົ່າ, ສັນຍາ, ແລະ ການຊຳລະເງິນ

## 2. Tech Stack

| ສ່ວນ | ເທັກໂນໂລຢີ |
|---|---|
| Frontend | Vite + React + TypeScript |
| Backend / API | Google Apps Script (Web App: doGet / doPost) + **SheetORM** (https://github.com/Kittisayst/SheetORM) |
| Database | Google Sheets |
| Styling | Tailwind CSS (ແນະນຳ, ຫຼືເລືອກຕາມທີ່ project ມີແລ້ວ) |
| State/Data fetching | @tanstack/react-query + axios |
| Form/Validation (Frontend) | react-hook-form + zod |

**ໃຊ້ SheetORM ເປັນ data layer ຂອງ backend (ບໍ່ຂຽນ CRUD ດ້ວຍມື):**
- Copy `src/*.gs` ຈາກ SheetORM ໃສ່ Apps Script project ຕາມລຳດັບ load ທີ່ລະບຸໃນ README (ແນະນຳ rename prefix `01_Errors.gs`, `02_Utils.gs`, ... ເພື່ອບໍ່ໃຫ້ alphabetical order ຜິດ)
- ນິຍາມ schema ຂອງແຕ່ລະ table (`Rooms`, `Tenants`, `Contracts`, `Payments`) ດ້ວຍ `.schema({...})` — ໃຫ້ SheetORM validate ແລະ cast type ອັດຕະໂນມັດ ແທນທີ່ຈະ validate ດ້ວຍມືໃນ `doPost`
- ໃຊ້ `db.table(name).where(...).get()` ສຳລັບ query ແທນ loop `getDataRange()` ດ້ວຍມື
- ໃຊ້ SheetORM **Migration** ສ້າງໂຄງສ້າງ Sheet ທັງ 4 tab ຄັ້ງດຽວຕອນ setup (`createTable`) ແທນການສ້າງ Sheet ດ້ວຍມື
- ໃຊ້ SheetORM **Seeder** ໃສ່ຂໍ້ມູນຫ້ອງເລີ່ມຕົ້ນ 10 ຫ້ອງ (R01-R10) ຕອນ setup ຄັ້ງທຳອິດ
- Response format ຂອງ SheetORM (`{success, data}` / `{success:false, type, error, errors?}`) ໃຫ້ໃຊ້ເປັນ response format ມາດຕະຖານຂອງ API ທັງໝົດ — Frontend `axios` interceptor ຄວນ check `success` field ນີ້ໂດຍກົງ

**ຂໍ້ຈຳກັດສຳຄັນ:**
- Google Apps Script Web App ຕ້ອງ deploy ໃໝ່ (New Deployment) ທຸກຄັ້ງທີ່ແກ້ code backend ຈຶ່ງຈະມີຜົນ
- ໃຊ້ `action` parameter ດຽວແຍກ endpoint ທັງໝົດ ໃນ `doGet`/`doPost` (Apps Script ບໍ່ຮອງຮັບ REST routing ແທ້ຈິງ) — ພາຍໃນແຕ່ລະ action ໃຫ້ຮຽກ SheetORM table method ທີ່ກ່ຽວຂ້ອງ
- ຄວນ return JSON ດ້ວຍ `ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)` — ໃຊ້ object ທີ່ SheetORM return ມາໂດຍກົງໄດ້ເລີຍ ບໍ່ຕ້ອງ wrap ຊ້ຳ

---

## 3. ໂຄງສ້າງຂໍ້ມູນ (Google Sheets)

### Sheet 1: `Rooms`
| Column | Type | ໝາຍເຫດ |
|---|---|---|
| RoomID | string | ID ຫຼັກ ເຊັ່ນ R01-R10 |
| RoomNo | string | ເລກຫ້ອງສະແດງໜ້າຈໍ |
| Type | string | ປະເພດຫ້ອງ (ຖ້າມີ) |
| MonthlyPrice | number | ລາຄາ/ເດືອນ |
| YearlyPrice | number | ລາຄາ/ປີ (ຖ້າມີ discount ລາຍປີ) |
| Status | enum | `ຫວ່າງ` / `ມີຄົນເຊົ່າ` / `ສ້ອມແປງ` |
| Note | string | ໝາຍເຫດເພີ່ມເຕີມ |

### Sheet 2: `Tenants`
| Column | Type | ໝາຍເຫດ |
|---|---|---|
| TenantID | string | ID ຫຼັກ |
| Name | string | ຊື່ຜູ້ເຊົ່າ |
| Phone | string | ເບີໂທ |
| IDCard | string | ເລກບັດປະຈຳຕົວ (optional) |
| RoomID | string | FK -> Rooms |
| MoveInDate | date | ວັນທີເຂົ້າພັກ |
| Status | enum | `ພັກຢູ່` / `ຍ້າຍອອກແລ້ວ` |

### Sheet 3: `Contracts`
| Column | Type | ໝາຍເຫດ |
|---|---|---|
| ContractID | string | ID ຫຼັກ |
| TenantID | string | FK -> Tenants |
| RoomID | string | FK -> Rooms |
| RentType | enum | `ລາຍເດືອນ` / `ລາຍປີ` |
| StartDate | date | ວັນເລີ່ມສັນຍາ |
| EndDate | date | ວັນສິ້ນສຸດສັນຍາ |
| Deposit | number | ເງິນມັດຈຳ |
| RentAmount | number | ຄ່າເຊົ່າຕໍ່ງວດ (ຕໍ່ເດືອນ ຫຼື ຕໍ່ປີ ຕາມ RentType) |
| Status | enum | `ໃຊ້ງານ` / `ໝົດອາຍຸ` / `ຍົກເລີກ` |

### Sheet 4: `Payments`
| Column | Type | ໝາຍເຫດ |
|---|---|---|
| PaymentID | string | ID ຫຼັກ |
| ContractID | string | FK -> Contracts |
| PeriodLabel | string | ເຊັ່ນ "2026-08" ຫຼື "2026" (ຕາມ RentType) |
| DueDate | date | ວັນຄົບກຳນົດຊຳລະ |
| Amount | number | ຍອດຕ້ອງຈ່າຍ |
| PaidDate | date/null | ວັນທີຈ່າຍຈິງ (ວ່າງ = ຍັງບໍ່ຈ່າຍ) |
| PaidAmount | number/null | ຍອດຈ່າຍຈິງ |
| Status | enum | `ຄ້າງ` / `ຈ່າຍແລ້ວ` / `ເກີນກຳນົດ` |

> **ຫຼັກການ:** ເມື່ອສ້າງ Contract ລາຍເດືອນ ➜ ລະບົບຕ້ອງ auto-generate ແຖວ Payments ຮອບໃໝ່ (ອາດເປັນ trigger ລາຍເດືອນ ຫຼື generate ລ່ວງໜ້າ 12 ເດືອນ). ຖ້າ Contract ລາຍປີ ➜ ອາດ generate 1 ບິນຕໍ່ປີ ຫຼືແຕກເປັນ 12 ບິນຍ່ອຍ (ໃຫ້ Claude Code ຖາມຄືນຖ້າບໍ່ແນ່ໃຈ)

### SheetORM Schema Definition (ຕົວຢ່າງ)

ໃຫ້ Claude Code ນິຍາມ schema ຕໍ່ໄປນີ້ໃນ Apps Script ຫຼັງ `db.table(name)`:

```js
const rooms = db.table("Rooms").schema({
  RoomID:       { type: "string" },
  RoomNo:       { type: "string", required: true },
  Type:         { type: "string" },
  MonthlyPrice: { type: "number", required: true, min: 0 },
  YearlyPrice:  { type: "number", min: 0 },
  Status:       { type: "string", required: true, enum: ["ຫວ່າງ", "ມີຄົນເຊົ່າ", "ສ້ອມແປງ"], default: "ຫວ່າງ" },
  Note:         { type: "string" }
});

const tenants = db.table("Tenants").schema({
  TenantID:    { type: "string" },
  Name:        { type: "string", required: true, minLength: 2 },
  Phone:       { type: "string", required: true },
  IDCard:      { type: "string" },
  RoomID:      { type: "string", required: true },
  MoveInDate:  { type: "string", required: true },
  Status:      { type: "string", enum: ["ພັກຢູ່", "ຍ້າຍອອກແລ້ວ"], default: "ພັກຢູ່" }
});

const contracts = db.table("Contracts").schema({
  ContractID: { type: "string" },
  TenantID:   { type: "string", required: true },
  RoomID:     { type: "string", required: true },
  RentType:   { type: "string", required: true, enum: ["ລາຍເດືອນ", "ລາຍປີ"] },
  StartDate:  { type: "string", required: true },
  EndDate:    { type: "string", required: true },
  Deposit:    { type: "number", min: 0 },
  RentAmount: { type: "number", required: true, min: 0 },
  Status:     { type: "string", enum: ["ໃຊ້ງານ", "ໝົດອາຍຸ", "ຍົກເລີກ"], default: "ໃຊ້ງານ" }
});

const payments = db.table("Payments").schema({
  PaymentID:   { type: "string" },
  ContractID:  { type: "string", required: true },
  PeriodLabel: { type: "string", required: true },
  DueDate:     { type: "string", required: true },
  Amount:      { type: "number", required: true, min: 0 },
  PaidDate:    { type: "string" },
  PaidAmount:  { type: "number", min: 0 },
  Status:      { type: "string", enum: ["ຄ້າງ", "ຈ່າຍແລ້ວ", "ເກີນກຳນົດ"], default: "ຄ້າງ" }
});
```

> `id` / `createdAt` / `updatedAt` SheetORM auto-fill ໃຫ້ຢູ່ແລ້ວ ບໍ່ຈຳເປັນຕ້ອງໃສ່ໃນ schema ຂ້າງເທິງ (ຖ້າຢາກໃຊ້ຄຽງກັບ RoomID/TenantID ແບບ custom ID ໃຫ້ Claude Code ຕັດສິນໃຈວ່າຈະໃຊ້ SheetORM auto `id` ຫຼືສ້າງ RoomID ແບບອ່ານງ່າຍ (R01) ເອງ)

### Migration + Seeder ຕົ້ນທາງ

ໃຊ້ SheetORM Migration ສ້າງ 4 tables ຄັ້ງດຽວ (`createTable`) ແລະ SheetORM Seeder ໃສ່ຂໍ້ມູນຫ້ອງ 10 ຫ້ອງເລີ່ມຕົ້ນ (R01-R10) ຕອນ setup — ບໍ່ຄວນສ້າງ Sheet header ດ້ວຍມືອີກຕໍ່ໄປ

---

## 4. Backend API Spec (Google Apps Script)

Base URL: `{GAS_WEB_APP_URL}`

### GET Endpoints
| Action | Params | ອະທິບາຍ | ຮຽກ SheetORM |
|---|---|---|---|
| `getRooms` | - | ດຶງຂໍ້ມູນຫ້ອງທັງໝົດ + status | `rooms.findAll()` |
| `getTenants` | `roomId?` | ດຶງລາຍຊື່ຜູ້ເຊົ່າ (filter ຕາມຫ້ອງໄດ້) | `tenants.find({RoomID})` ຫຼື `findAll()` |
| `getContracts` | `roomId?`, `tenantId?` | ດຶງສັນຍາ | `contracts.find({...})` |
| `getPayments` | `period?`, `status?`, `contractId?` | ດຶງບິນ/ການຊຳລະ filter ຕາມເດືອນ/ສະຖານະ | `payments.where("PeriodLabel","=",period).where("Status","=",status).get()` |
| `getDashboardSummary` | - | ຍອດລວມ: ຈຳນວນຫ້ອງຫວ່າງ, ລາຍຮັບເດືອນນີ້, ບິນຄ້າງ | ປະສົມຫຼາຍ query (`rooms.find`, `payments.where`) ແລ້ວສະຫຼຸບໃນ backend |

### POST Endpoints
| Action | Body | ອະທິບາຍ | ຮຽກ SheetORM |
|---|---|---|---|
| `addTenant` | Tenant object | ເພີ່ມຜູ້ເຊົ່າໃໝ່ + update Room.Status | `tenants.insert({...})` ແລ້ວ `rooms.update(roomId, {Status:"ມີຄົນເຊົ່າ"})` |
| `updateTenant` | TenantID + fields | ແກ້ໄຂຂໍ້ມູນຜູ້ເຊົ່າ | `tenants.update(id, {...})` |
| `moveOutTenant` | TenantID | ຍ້າຍອອກ ➜ update Room.Status = ຫວ່າງ | `tenants.update(id,{Status:"ຍ້າຍອອກແລ້ວ"})` + `rooms.update(roomId,{Status:"ຫວ່າງ"})` |
| `createContract` | Contract object | ສ້າງສັນຍາໃໝ່ + generate Payments ອັດຕະໂນມັດ | `contracts.insert({...})` ແລ້ວ loop `payments.insertMany([...])` |
| `recordPayment` | PaymentID, PaidDate, PaidAmount | ບັນທຶກຈ່າຍເງິນ + update status | `payments.update(id, {PaidDate, PaidAmount, Status:"ຈ່າຍແລ້ວ"})` |
| `updateRoomStatus` | RoomID, Status | ປັບສະຖານະຫ້ອງດ້ວຍມື (ເຊັ່ນ ສົ່ງສ້ອມແປງ) | `rooms.update(id, {Status})` |

**ໂຄງສ້າງ Response ມາດຕະຖານ (ໃຊ້ຮູບແບບດຽວກັບ SheetORM ໂດຍກົງ):**
```json
{ "success": true, "data": [...] }
{ "success": false, "type": "ValidationError", "error": "Validation failed", "errors": [...] }
{ "success": false, "type": "NotFoundError", "error": "Not found" }
```

> ຂໍ້ດີ: ບໍ່ຕ້ອງຂຽນ validation ຊ້ຳໃນ `doPost` — SheetORM `.schema()` validate ໃຫ້ອັດຕະໂນມັດ, ພຽງແຕ່ catch error ແລ້ວ return object ນັ້ນອອກໄປໃຫ້ frontend ໄດ້ເລີຍ

---

## 5. Frontend Pages / Routes

| Route | ໜ້າທີ |
|---|---|
| `/` | Dashboard: grid 10 ຫ້ອງ ສະແດງສີສະຖານະ (ຂຽວ=ຫວ່າງ, ແດງ=ມີຄົນເຊົ່າ, ເຫຼືອງ=ສ້ອມແປງ) + ຍອດລວມລາຍຮັບ/ບິນຄ້າງ |
| `/tenants` | ຕາຕະລາງຜູ້ເຊົ່າ, ເພີ່ມ/ແກ້ໄຂ/ຍ້າຍອອກ |
| `/contracts` | ລາຍການສັນຍາ, ຟອມສ້າງສັນຍາໃໝ່ (ເລືອກຫ້ອງ ➜ ເລືອກຜູ້ເຊົ່າ ➜ ເລືອກປະເພດເຊົ່າ) |
| `/payments` | ລາຍການບິນ filter ຕາມເດືອນ/ສະຖານະ, ປຸ່ມ "ບັນທຶກຈ່າຍແລ້ວ" |
| `/rooms/:id` | ລາຍລະອຽດຫ້ອງດຽວ: ປະຫວັດຜູ້ເຊົ່າ, ສັນຍາ, ການຊຳລະ |

---

## 6. MVP Scope (ເຮັດຮອບທຳອິດ — ຫ້າມເກີນຂອບເຂດນີ້)

✅ **ຕ້ອງມີ:**
1. Dashboard grid ຫ້ອງ ພ້ອມສີສະຖານະ
2. ຈັດການຜູ້ເຊົ່າ (CRUD ພື້ນຖານ)
3. ສ້າງສັນຍາ (ລາຍເດືອນ/ລາຍປີ) + auto-generate ບິນ
4. ໜ້າຈັດການບິນ/ຊຳລະເງິນ
5. ເຊື່ອມຕໍ່ Google Apps Script API ຄົບຖ້ວນ

❌ **ຫ້າມເຮັດໃນ MVP (Phase 2):**
- ແຈ້ງເຕືອນ LINE/SMS
- ພິມໃບບິນ PDF
- ຄິດໄລ່ຄ່ານ້ຳ-ໄຟ
- ລະບົບ login/authentication ຫຼາຍ role (ຖ້າຕ້ອງການ auth ພື້ນຖານແບບ password ດຽວ ໃຫ້ລະບຸເພີ່ມຕ່າງຫາກ)
- Export Excel/report ຊັບຊ້ອນ

---

## 7. Non-Functional Requirements

- Responsive: ໃຊ້ໄດ້ດີທັງ mobile ແລະ desktop (ເຈົ້າຂອງຫ້ອງແຖວອາດເຊັກຈາກມືຖື)
- ຄ່າ config (GAS URL) ເກັບໃນ `.env` ➜ `VITE_API_URL`
- Error handling: ຖ້າ API fail ຕ້ອງສະແດງ error message ພາສາລາວ ບໍ່ແມ່ນ raw error object
- Loading state ທຸກໜ້າທີ່ດຶງຂໍ້ມູນຈາກ Sheets (Apps Script ຊ້າກວ່າ database ປົກກະຕິ)

---

## 8. ຄຳຖາມທີ່ Claude Code ຄວນຖາມກ່ອນເລີ່ມ (ຖ້າຍັງບໍ່ຊັດເຈນ)

1. ບິນລາຍປີ: ຕ້ອງການ 1 ບິນ/ປີ ຫຼືແຕກເປັນ 12 ບິນ/ເດືອນ?
2. ຕ້ອງການລະບົບ login ພື້ນຖານ (password ດຽວ) ບໍ່ ຫຼືເປີດເຂົ້າໄດ້ເລີຍ?
3. ມີ Google Sheet ແລະ Apps Script deploy ໄວ້ແລ້ວບໍ່ ຫຼືໃຫ້ຊ່ວຍສ້າງໃໝ່ຕັ້ງແຕ່ຕົ້ນ? (ຖ້າໃໝ່ ໃຫ້ໃຊ້ SheetORM Migration/Seeder ສ້າງໃຫ້ອັດຕະໂນມັດ)
4. ຮູບແບບສີ/ດີໄຊ ຕ້ອງການ style ສະເພາະ ຫຼືໃຫ້ Claude Code ອອກແບບເອງ (ຖ້າສະເພາະ ຄວນລະບຸ palette/font)?

---

## 9. Backend Library — SheetORM

Repo: https://github.com/Kittisayst/SheetORM (ພັດທະນາໂດຍເຈົ້າຂອງໂປຣເຈັກເອງ)

ນີ້ຄື ORM library ສຳລັບ Google Apps Script ທີ່ຈັດການ Google Sheets ຄືກັບ database ແທ້ໆ — Claude Code **ຕ້ອງໃຊ້ library ນີ້ເປັນ data layer ຫຼັກ** ແທນການຂຽນ `SpreadsheetApp` ດ້ວຍມືທັງໝົດ

**Feature ຫຼັກທີ່ຕ້ອງໃຊ້ໃນໂປຣເຈັກນີ້:**
- `schema()` — validate + type cast ອັດຕະໂນມັດ (ຕາມ section 3.1 ຂ້າງເທິງ)
- `find()` / `findAll()` / `findById()` — ດຶງຂໍ້ມູນ
- `where().orderBy().limit().get()` — Query builder ສຳລັບ filter ບິນຕາມເດືອນ/ສະຖານະ
- `insert()` / `insertMany()` — ສ້າງ Payments ຫຼາຍແຖວພ້ອມກັນຕອນສ້າງສັນຍາ
- `update()` / `updateMany()` — ບັນທຶກຈ່າຍເງິນ, ປ່ຽນສະຖານະຫ້ອງ
- **Migration** (`createTable`) — ສ້າງ 4 Sheets ຄັ້ງດຽວຕອນ setup project
- **Seeder** (`seed`) — ໃສ່ຂໍ້ມູນຫ້ອງ 10 ຫ້ອງເລີ່ມຕົ້ນ

**ຂັ້ນຕອນ setup ທີ່ Claude Code ຕ້ອງເຮັດ:**
1. Copy ໄຟລ໌ `src/*.gs` ຈາກ SheetORM ໃສ່ Apps Script project (rename prefix ຕົວເລກໃຫ້ load order ຖືກຕ້ອງ)
2. ຂຽນ migration ໄຟລ໌ ສ້າງ 4 tables (`Rooms`, `Tenants`, `Contracts`, `Payments`) ດ້ວຍ `db.createTable()`
3. ຂຽນ seeder ໃສ່ຫ້ອງ R01-R10 ເລີ່ມຕົ້ນ (Status = "ຫວ່າງ" ໝົດ)
4. ຂຽນ `doGet`/`doPost` ໃນ `Code.gs` ຮຽກ SheetORM ຕາມ action table ໃນ section 4
5. Deploy ເປັນ Web App, copy URL ໃສ່ `.env` ຝັ່ງ Frontend

> ຖ້າມີ `SKILL.md` ຂອງ SheetORM ຢູ່ໃນ repo ນຳ ໃຫ້ Claude Code ອ່ານ file ນັ້ນນຳ ເພື່ອຮູ້ convention ການໃຊ້ library ນີ້ໃຫ້ຄົບຖ້ວນກວ່າ README ຢ່າງດຽວ