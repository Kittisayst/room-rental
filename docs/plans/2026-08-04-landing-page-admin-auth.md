# ໜ້າ Landing Page (WhatsApp Inquiry) + ລະບົບ Login ສຳລັບ Admin

- **Date:** 2026-08-04
- **Status:** planned
- **Project:** room-rental (ລະບົບຈັດການຫ້ອງແຖວໃຫ້ເຊົ່າ)

## ເປົ້າໝາຍ (Goal)

ສ້າງໜ້າ Landing Page ສາທາລະນະ (ບໍ່ຕ້ອງ login) ສະແດງຫ້ອງທີ່ຫວ່າງໃຫ້ລູກຄ້າເບິ່ງ, ມີຟອມສັ້ນໆເກັບຊື່/ເບີ ກ່ອນສົ່ງຕໍ່ໄປ WhatsApp — ຂໍ້ມູນນີ້ (Inquiry) ບັນທຶກໄວ້ໃນ Sheet ໃໝ່. ພ້ອມທັງເພີ່ມລະບົບ login ສຳລັບເຂົ້າ `/admin` (ລະບົບເກົ່າທັງໝົດ) ໂດຍຜູ້ໃຊ້ເກັບໄວ້ໃນ Sheet `Users`, ແລະ ເພີ່ມການອັບໂຫຼດຮູບຫ້ອງ (ຫຼາຍສຸດ 5 ຮູບ/ຫ້ອງ) ຜ່ານ SheetORM Drive Folder integration.

ຂໍ້ຕົກລົງທັງໝົດຂ້າງລຸ່ມນີ້ໄດ້ຜ່ານການສຳພາດ (`/grill-with-docs`) ກັບເຈົ້າຂອງໂປຣເຈັກແລ້ວ — ເບິ່ງລາຍລະອຽດຄຳສັບ/ນິຍາມທີ່ [CONTEXT.md](../../CONTEXT.md) ແລະ ເຫດຜົນການຕັດສິນໃຈທີ່ [ADR 0001](../adr/0001-token-based-auth-in-users-sheet.md) (token-based auth) ແລະ [ADR 0002](../adr/0002-landing-page-shares-spa-with-admin.md) (landing+admin ຢູ່ SPA ດຽວກັນ).

## Context ປັດຈຸບັນ

**ບໍ່ມີ auth ຫຍັງເລີຍໃນປັດຈຸບັນ.** `/` ຄື admin Dashboard ເປີດເຂົ້າໄດ້ເລີຍ ([src/App.tsx](../../src/App.tsx)):
```tsx
<Route element={<Layout />}>
  <Route index element={<Dashboard />} />
  <Route path="rooms" element={<Rooms />} />
  ...
</Route>
```

**Backend** ([backend/Code.js](../../backend/Code.js)) ໃຊ້ `action` param ດຽວແຍກ `doGet`/`doPost` ທັງໝົດ, ບໍ່ມີ middleware/guard ໃດໆ. ແຕ່ລະ table schema ນິຍາມຢູ່ [backend/Config.js](../../backend/Config.js) (`roomsTable_()`, `tenantsTable_()`, ...) — ຮູບແບບນີ້ຕ້ອງເພີ່ມ `usersTable_()`, `inquiriesTable_()`, `configTable_()` ໃໝ່ຄຽງກັນ.

**Response/error pattern**: ທຸກ handler return `{success, data}` ຫຼື `{success:false, type, error}` ໂດຍກົງ ([backend/Helpers.js](../../backend/Helpers.js): `jsonResponse_`, `errorResponse_`, `unwrap_`, `findOneWhere_`, `stripKeys_`, `padId_`/`nextId_`). Business ID ໃຊ້ pattern `nextId_(table, prefix, padLength)` (ເຊັ່ນ R01, T0001).

**Migration**: [backend/Migration.js](../../backend/Migration.js) ໃຊ້ `SheetORM.migrate(SPREADSHEET_ID, migrations)` ສ້າງ table ຄັ້ງດຽວດ້ວຍມືຈາກ Apps Script Editor — ບໍ່ມີ auto-run. ຕ້ອງເພີ່ມ migration ໃໝ່ (version 005+) ສຳລັບ `Users`/`Inquiries`/`Config`, ບວກກັບການເພີ່ມ column ໃໝ່ (`Description`, `Images`) ໃສ່ `Rooms` ທີ່ມີຢູ່ແລ້ວ (ຕ້ອງໃຊ້ pattern ດຽວກັບ `addTenantDemographicColumns()` — ເພີ່ມ column ດ້ວຍມືຜ່ານ `SpreadsheetApp`, ບໍ່ແມ່ນ `createTable`).

**Frontend API layer** ([src/lib/api.ts](../../src/lib/api.ts)): `axios` client, `get()`/`post()` helper, POST ສົ່ງເປັນ `text/plain` ເພື່ອຫຼີກລ່ຽງ CORS preflight (ສຳຄັນ: `login`/inquiry submit ຕ້ອງຮັກສາ pattern ນີ້ນຳ). `unwrap()` throw `ApiError` ຖ້າ `success:false`.

**Deploy**: `.env` → `VITE_API_URL` ຊີ້ໃສ່ deployment ID ສະເພາະ — `clasp push` ຢ່າງດຽວ **ບໍ່ອັບເດດ** live URL, ຕ້ອງ `clasp deploy --deploymentId <id>` ນຳທຸກຄັ້ງ (ກົດລະບຽບເກົ່າຂອງໂປຣເຈັກນີ້, ໃຊ້ນຳຕໍ່).

**SheetORM Drive** (ຈາກ SKILL.md ຂອງ library, verify ຜ່ານ WebFetch):
```js
const drive = SheetORM.driveConnect("FOLDER_ID");
drive.insert({ blob: someBlob, name: "photo.jpg" }); // return {success, data}
```
ເອກະສານ **ບໍ່ໄດ້ລະບຸໂຄງສ້າງ `data` ທີ່ຄືນມາຢ່າງລະອຽດ** (ບໍ່ແນ່ໃຈວ່າມີ field `url` ຫຼືຫຍັງທີ່ໃຊ້ໃສ່ `<img src>` ໄດ້ໂດຍກົງ) — ຄືກັບກໍລະນີ `.delete()` ໃນແຜນ CRUD ຮອບກ່ອນ, ຕ້ອງ **spike verify ກ່ອນ** ຈຶ່ງອອກແບບ handler ຈິງ.

## ແນວທາງ (Approach)

ແບ່ງເປັນ 3 phase ອິດສະຫຼະຈາກກັນພໍສົມຄວນ, ແຕ່ Phase 1 ຕ້ອງສຳເລັດກ່ອນ ເພາະ Phase 2/3 ອີງໃສ່ token auth ເພື່ອປົກປ້ອງ `/admin`:

1. **Phase 1 — Auth**: `Users` sheet + token-in-row (7 ມື້, refresh ທຸກຄັ້ງ), `login`/`logout` action, ຍ້າຍ route ເກົ່າທັງໝົດໄປ `/admin`, ເພີ່ມ route guard ຝັ່ງ frontend + token ຄຽງກັບ `action` ໃນທຸກ request ທີ່ `/admin` ໃຊ້.
2. **Phase 2 — Room images**: spike verify `drive.insert()` response shape ກ່ອນ, ເພີ່ມ `Description`+`Images` column ໃສ່ `Rooms`, ເພີ່ມ UI ອັບໂຫຼດຮູບໃນ Rooms edit form (`/admin/rooms`).
3. **Phase 3 — Landing + Inquiries + Config**: `Config` sheet (WhatsApp number, ແກ້ໄດ້ຈາກ `/admin/settings`), `Inquiries` sheet + `submitInquiry` action (public, ມີ honeypot), `getPublicRooms` action (public, filter `Status="ຫວ່າງ"`), ໜ້າ Landing Page ໃໝ່ທີ່ `/`, ໜ້າ `/admin/inquiries` (list + status).

ເຫດຜົນລຳດັບນີ້: Auth ເປັນ blocker ຂອງທຸກຢ່າງອື່ນ (ຖ້າບໍ່ມີ token guard, `/admin` ຍັງເປີດເຂົ້າໄດ້ຟຣີລະຫວ່າງພັດທະນາ Phase 2/3). Phase 2 ແຍກອອກມາກ່ອນ Phase 3 ເພາະ Landing Page (Phase 3) ຕ້ອງການຮູບຫ້ອງທີ່ມີຢູ່ແລ້ວຈຶ່ງຈະສະແດງໄດ້ຄົບຖ້ວນ, ແລະ ຄວາມສ່ຽງດ້ານເຕັກນິກ (Drive API) ຄວນແກ້ໄຂແຍກຕ່າງຫາກກ່ອນປະສົມກັບວຽກ UI ອື່ນ.

**Password hashing**: Apps Script ບໍ່ມີ bcrypt — ໃຊ້ `Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password + salt)` ບວກ per-user salt (random string) ເກັບຄຽງກັບ `PasswordHash` ໃນ `Users` row. ນີ້ແມ່ນ pattern ມາດຕະຖານສຸດທີ່ເຮັດໄດ້ໃນ Apps Script (ບໍ່ມີ npm package ພາຍນອກ).

## ຂັ້ນຕອນ (Steps)

### Phase 1 — Auth

1. ຂຽນ migration ໃໝ່ (`005_create_users`) ສ້າງ Sheet `Users`: `id, UserID, Username, PasswordHash, PasswordSalt, Token, TokenExpiresAt`. ນິຍາມ `usersTable_()` ໃນ `Config.js`.
2. ຂຽນ script ຊົ່ວຄາວ (ຄືກັບ `addTenantDemographicColumns` ຮູບແບບ) seed admin user ຄົນທຳອິດດ້ວຍມື (hash password, insert row), ຮັນຄັ້ງດຽວຈາກ Apps Script Editor.
3. ຂຽນ `login_(username, password)` handler: ຫາ user ດ້ວຍ `Username`, ປຽບທຽບ hash, ຖ້າກົງ → generate token ໃໝ່ (`Utilities.getUuid()`), ຄິດໄລ່ `TokenExpiresAt` (+7 ມື້), `update()` row, return `{token, username}`. ຖ້າບໍ່ກົງ → `{success:false, type:"AuthError", error:"..."}`.
4. ຂຽນ `requireAuth_(token)` helper: ຫາ user ດ້ວຍ `Token`, ກວດ `TokenExpiresAt > now`, ຖ້າຜ່ານ → refresh expiry ອີກ 7 ມື້ (`update()`), return user; ຖ້າບໍ່ຜ່ານ → throw/return `{success:false, type:"AuthError"}`.
5. ແກ້ `doGet`/`doPost` ໃນ `Code.js`: ແຍກ action ເປັນ "public" list (`getPublicRooms`, `submitInquiry`, `login`) ກັບທີ່ເຫຼືອທັງໝົດ (protected) — protected actions ຕ້ອງ `requireAuth_(params.token)` ກ່ອນ dispatch ໄປ handler ເກົ່າ.
6. Frontend: ສ້າງ `src/lib/auth.ts` (token storage ໃນ `localStorage`, key ເຊັ່ນ `admin-token`), ແກ້ `src/lib/api.ts` ໃຫ້ແນບ token ໃສ່ທຸກ protected call (params ຫຼື body), ຈັດການ `AuthError` (401-like) ດ້ວຍການລຶບ token + redirect ໄປ `/admin/login`.
7. ສ້າງ `useAuth()` hook / context (login mutation, logout, current-user state, `isAuthenticated`).
8. ແກ້ `src/App.tsx`: ຍ້າຍ route ເກົ່າໄປ prefix `/admin` (`/admin`, `/admin/rooms`, `/admin/rooms/:id`, `/admin/tenants`, `/admin/contracts`, `/admin/payments`), ເພີ່ມ `/admin/login` (ບໍ່ protected), wrap route ອື່ນທັງໝົດດ້ວຍ guard component (redirect ໄປ login ຖ້າບໍ່ມີ token/token ໝົດອາຍຸ).
9. ແກ້ `src/components/Layout.tsx`: nav link ທັງໝົດເພີ່ມ prefix `/admin`, ເພີ່ມ logout button ໃນ header.
10. `clasp push` + `clasp deploy --deploymentId <id>`, curl verify `login` (ຖືກ/ຜິດ password), verify protected action ຖືກ block ຖ້າບໍ່ມີ/token ຜິດ.

### Phase 2 — Room images

11. Spike: ເພີ່ມ temp admin-only endpoint ທົດລອງ `drive.insert({blob, name})` ໃສ່ folder ທົດລອງ, log ຜົນ raw ອອກມາເບິ່ງ field ຈິງ (ໂດຍສະເພາະ URL ທີ່ໃຊ້ໄດ້ກັບ `<img>` — ອາດຕ້ອງ `file.getUrl()` ຫຼືປ່ຽນ sharing setting ເປັນ "Anyone with link" ດ້ວຍ `DriveApp.getFileById(id).setSharing(...)`). ລຶບ endpoint ອອກຫຼັງ verify ແລ້ວ.
12. ເພີ່ມ column `Description`, `Images` (comma-separated URL string) ໃສ່ Sheet `Rooms` ທີ່ມີຢູ່ແລ້ວ (ຮູບແບບ `addTenantDemographicColumns`), ອັບເດດ `roomsTable_()` schema.
13. ຂຽນ `uploadRoomImage_(roomId, base64Data, mimeType, filename)`: decode base64 → `Utilities.newBlob()` → `drive.insert()` → set sharing → append URL ໃສ່ `Room.Images` (update row). ຈຳກັດ 5 ຮູບ/ຫ້ອງ (validate ກ່ອນ insert).
14. `Code.js` ເພີ່ມ `uploadRoomImage`/`deleteRoomImage` action (protected).
15. Frontend: ແກ້ Rooms edit form ([src/pages/Rooms.tsx](../../src/pages/Rooms.tsx)) ເພີ่ม `Description` textarea + ຮູບອັບໂຫຼດ (Ant `Upload` component, convert file → base64 ຝັ່ງ client, ສະແດງ thumbnail ທີ່ອັບໂຫຼດແລ້ວ ພ້ອມປຸ່ມລຶບ).
16. `clasp push` + deploy, ທົດສອບອັບໂຫຼດ/ລຶບຮູບຈິງຜ່ານ UI, ກວດ Drive folder ວ່າໄຟລ໌ຂຶ້ນຈິງ ແລະ URL ເປີດເບິ່ງໄດ້ໂດຍບໍ່ login Google.

### Phase 3 — Landing + Inquiries + Config

17. Migration `006_create_config` (`Config` sheet: key-value, row ດຽວ ຫຼື `Key`/`Value` ຫຼາຍແຖວ), `007_create_inquiries` (`Inquiries`: `id, InquiryID, Name, Phone, RoomID, Status, CreatedAt`).
18. `configTable_()`/`inquiriesTable_()` ໃນ `Config.js`. ຂຽນ `getConfig_(key)`/`setConfig_(key, value)` helper.
19. `getPublicRooms_()`: `roomsTable_().where("Status","=","ຫວ່າງ").get()`, ຄືນສະເພາະ field ທີ່ຈຳເປັນສະແດງ public (RoomNo, Type, ລາຄາ, Description, Images) — ບໍ່ຄືນ field ພາຍໃນ.
20. `submitInquiry_(body)`: validate honeypot field ຫວ່າງ (ຖ້າບໍ່ຫວ່າງ → return success ປອມໆ ບໍ່ບັນທຶກ, ບໍ່ໃຫ້ bot ຮູ້ວ່າຖືກບລັອກ), insert `Inquiries` row (`Status:"ໃໝ່"`).
21. `getInquiries_()`/`updateInquiryStatus_()` (protected, ສຳລັບ `/admin/inquiries`).
22. `getWhatsappNumber_()` (public)/`updateConfig_()` (protected).
23. `Code.js` ເພີ່ມ action: `getPublicRooms`, `submitInquiry` (public); `getInquiries`, `updateInquiryStatus`, `getConfig`, `updateConfig` (protected).
24. Frontend: `src/lib/api.ts`/`useLanding.ts` hook ໃໝ່ສຳລັບ public call (ບໍ່ຕ້ອງແນບ token).
25. ສ້າງໜ້າ Landing Page ໃໝ່ (`src/pages/Landing.tsx` + component ຍ່ອຍ, ໜູບແບຕ່າງຫາກຈາກ AntD admin theme ຕາມ [ADR 0002](../adr/0002-landing-page-shares-spa-with-admin.md)): grid ຫ້ອງຫວ່າງ, card ຮູບ+ລາຄາ+description, form (ຊື່/ເບີ+honeypot hidden field) → submit → `wa.me/<number>?text=...`.
26. ສ້າງໜ້າ `/admin/inquiries` (list, filter Status, ປຸ່ມປ່ຽນ Status).
27. ສ້າງໜ້າ `/admin/settings` (ຫຼືເພີ່ມ section ໃນໜ້າມີຢູ່ແລ້ວ) ສຳລັບແກ້ WhatsApp number.
28. `App.tsx` ເພີ່ມ route `/` (Landing, public) ແລະ `/admin/inquiries` (protected).
29. `clasp push` + deploy, curl verify `submitInquiry`/`getPublicRooms` ບໍ່ຕ້ອງການ token, browser-verify ຄົບຮອບ: ເປີດ `/` → ເລືອກຫ້ອງ → ຕື່ມຟອມ → ຖືກສົ່ງໄປ WhatsApp + ຂຶ້ນຢູ່ `/admin/inquiries`.

## Files ທີ່ຈະຖືກກະທົບ

- `backend/Config.js` — ເພີ່ມ `usersTable_()`, `inquiriesTable_()`, `configTable_()`
- `backend/Migration.js` — ເພີ່ມ migration 005-007 + column-add script ສຳລັບ `Rooms`
- `backend/Handlers.js` — ເພີ່ມ `login_`, `requireAuth_`, `uploadRoomImage_`, `getPublicRooms_`, `submitInquiry_`, `getInquiries_`, `updateInquiryStatus_`, `getConfig_`/`updateConfig_`
- `backend/Helpers.js` — ອາດເພີ່ມ password hash helper, token generate helper
- `backend/Code.js` — ແຍກ public/protected action list, ເພີ່ມ action ໃໝ່ທັງໝົດຂ້າງເທິງ
- `src/App.tsx` — ປັບໂຄງສ້າງ route ທັງໝົດ (prefix `/admin`, ເພີ່ມ `/`, `/admin/login`, `/admin/inquiries`)
- `src/components/Layout.tsx` — nav link prefix, logout button
- `src/lib/api.ts` — ເພີ່ມ public/protected call ໃໝ່, ແນບ token
- `src/lib/auth.ts` (ໃໝ່) — token storage
- `src/hooks/useAuth.ts` (ໃໝ່)
- `src/hooks/useLanding.ts` (ໃໝ່) — public queries
- `src/hooks/useInquiries.ts` (ໃໝ່)
- `src/pages/Login.tsx` (ໃໝ່)
- `src/pages/Landing.tsx` + component ຍ່ອຍ (ໃໝ່)
- `src/pages/Inquiries.tsx` (ໃໝ່, `/admin/inquiries`)
- `src/pages/Settings.tsx` (ໃໝ່ ຫຼື ເພີ່ມໃສ່ໜ້າມີຢູ່) — ແກ້ WhatsApp number
- `src/pages/Rooms.tsx` — ເພີ່ມ Description/Images ໃນ form
- `src/types.ts` — ເພີ່ມ `User`, `Inquiry`, `Config` type, ແກ້ `Room` (Description, Images)
- `.env` — ອາດເພີ່ມ key ໃໝ່ (ຖ້າຕ້ອງການ, ແຕ່ WhatsApp number ຕົກລົງໃຫ້ຢູ່ Sheet ບໍ່ແມ່ນ `.env`)

## ຄວາມສ່ຽງ / ຄຳຖາມທີ່ຍັງເປີດ (Risks / Open Questions)

- **SheetORM `drive.insert()` response shape ບໍ່ຮູ້ແນ່ນອນ** — ເອກະສານບໍ່ລະບຸ field `url`. ອາດຕ້ອງໃຊ້ `DriveApp` ໂດຍກົງ (`file.getUrl()`, `setSharing()`) ຮ່ວມກັບ SheetORM metadata — ຕ້ອງ spike ກ່ອນ (ຂັ້ນຕອນ 11) ຈຶ່ງອອກແບບ handler ຈິງໄດ້.
- **Drive folder ຕ້ອງມີ + ແບ່ງປັນສິດ** — ຕ້ອງສ້າງ/ລະບຸ Drive folder ID ດ້ວຍມືກ່ອນ (ຄືກັບ `SPREADSHEET_ID` hardcode), ແລະ ຮູບພາບຕ້ອງເປັນ "Anyone with link can view" ຈຶ່ງຈະສະແດງເທິງ Landing Page ສາທາລະນະໄດ້ — ຢືນຢັນກັບເຈົ້າຂອງລະບົບວ່າຍອມຮັບໄດ້ (ຮູບຫ້ອງກໍ່ຄືສິ່ງທີ່ຕ້ອງການ public ຢູ່ແລ້ວ, ຄວນບໍ່ມີບັນຫາ).
- **Base64 payload size** — ອັບໂຫຼດຮູບຜ່ານ `text/plain` POST body ດຽວກັບ pattern ເກົ່າ ອາດຊົນຂອບເຂດ GAS payload limit ຖ້າຮູບໃຫຍ່ — ຄວນ resize/compress ຝັ່ງ client ກ່ອນສົ່ງ (ຍັງບໍ່ໄດ້ຕົກລົງລະອຽດ, ຈະຕັດສິນຕອນ implement Phase 2).
- **Password reset flow ຍັງບໍ່ມີ** — ຖ້າ admin ລືມ password, ວິທີດຽວຄືແກ້ໂດຍກົງໃນ Sheet `Users` ຫຼືຮັນ script — ຍອມຮັບໄດ້ສຳລັບຂະໜາດໂປຣເຈັກນີ້ (ຜູ້ໃຊ້ໜ້ອຍ), ບໍ່ຢູ່ໃນ scope.
- **`normalizeDateStr_`/date-corruption bug ຄືເກົ່າ** — `Inquiries.CreatedAt` ອາດຖືກ Sheets ປ່ຽນຮູບແບບຄືກັບ Payment dates ທີ່ເຄີຍພົບມາກ່ອນ, ຕ້ອງຈື່ໃຊ້ `normalizeDateStr_`/pattern ດຽວກັນຕອນ implement.
- **ຄຳຖາມ scope**: ຕ້ອງການໃຫ້ Phase ໃດເຮັດກ່ອນ ຫຼືເຮັດຄັ້ງດຽວທັງໝົດ? ແຜນນີ້ຮຽງລຳດັບ 1→2→3 ຕາມ dependency ແຕ່ບໍ່ໄດ້ບັງຄັບວ່າຕ້ອງເຮັດຮວດດຽວ.
