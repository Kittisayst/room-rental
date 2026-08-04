# ປັບປຸງ UI Consistency ຈາກຜົນກວດສອບ (Status Color, Dark Mode, ຮູບແບບໂຕເລກ, Empty State, Pagination)

- **Date:** 2026-08-04
- **Status:** ສຳເລັດ (2026-08-04) — ແກ້ຄົບທັງ 5 ຈຸດ, lint+build ຜ່ານ, ກວດຜ່ານ browser ຈິງທັງ light/dark mode
- **Project:** room-rental (ລະບົບຈັດການຫ້ອງແຖວໃຫ້ເຊົ່າ)

## ເປົ້າໝາຍ (Goal)

ແກ້ 5 ຈຸດທີ່ພົບຈາກການກວດສອບ UI ຄັ້ງກ່ອນ (design-taste review) — ສ່ວນຫຼາຍແມ່ນບັນຫາ *ຄວາມສະໝ່ຳສະເໝີ* (consistency) ລະຫວ່າງໜ້າ, ບໍ່ແມ່ນ feature ໃໝ່:

1. ສີສະຖານະ "ຫວ່າງ" ບໍ່ກົງກັນລະຫວ່າງ Dashboard ກັບ Rooms
2. `color-scheme: light dark` ປະກາດໄວ້ແຕ່ບໍ່ໄດ້ implement dark mode ຈິງ
3. ຮູບແບບໂຕເລກ/ເງິນ (`.toLocaleString()` vs `Intl.NumberFormat("lo-LA")`) ບໍ່ຄົງທີ່
4. Dropdown ເລືອກຫ້ອງໃນ "ສ້າງສັນຍາໃໝ່" ອາດຫວ່າງເປົ່າໂດຍບໍ່ມີຄຳອະທິບາຍ
5. Pagination ຊ້ຳກັນ 2 ລະບົບ (custom `usePagination` ສຳລັບມືຖື vs AntD `Table` pagination ສຳລັບ desktop)

## Context ປັດຈຸບັນ

ອ່ານແລ້ວຈາກ codebase ຈິງ:

- **ສີສະຖານະຫ້ອງ ຖືກປະກາດແຍກກັນ 4 ບ່ອນ** ໂດຍບໍ່ມີແຫຼ່ງກາງ:
  - `src/pages/Dashboard.tsx:14-30` — `statusColor` / `statusBorder` / `statusTextColor` (Record<Room["Status"], string>), "ຫວ່າງ" = ຂຽວ `#52c41a`
  - `src/pages/Rooms.tsx:32-36` — `roomStatusColor`, "ຫວ່າງ" = ຟ້າ `#1677ff` (ໃຊ້ເປັນເສັ້ນຂອບ card ໃນມືຖື, `borderInlineStart`)
  - `src/pages/Contracts.tsx:34-38` — `contractStatusColor` (ຄົນລະ enum: `Contract["Status"]`)
  - `src/pages/Tenants.tsx:36-39` — `tenantStatusColor` (ຄົນລະ enum: `Tenant["Status"]`)
  - `src/types.ts` ມີ enum `RoomStatus`, `TenantStatus`, `ContractStatus`, `PaymentStatus` ເປັນ canonical string union ຢູ່ແລ້ວ ແຕ່ບໍ່ມີ color mapping ຢູ່ນຳ

- **Dark mode**: `src/index.css:6-8` ຕັ້ງ `:root { color-scheme: light dark; }`. `src/main.tsx:20-27` — `ConfigProvider` ຕັ້ງແຕ່ `fontFamily`/`colorPrimary`/`borderRadius`, ບໍ່ມີ `algorithm`. ສີ hardcode (`rgba(0,0,0,0.45)`, `#fff`, `#f0f0f0`) ກະຈາຍຢູ່ໃນ `Layout.tsx`, `Feedback.tsx`, ແລະທຸກໜ້າ page.

- **ຮູບແບບໂຕເລກ**: `formatKip()` ຢູ່ໃນ `Dashboard.tsx:32-34` ເທົ່ານັ້ນ (ໃຊ້ `Intl.NumberFormat("lo-LA")` + ຕໍ່ທ້າຍ " ກີບ"), ບໍ່ຢູ່ໃນ shared lib. ໜ້າອື່ນ (Rooms, Contracts, Tenants, Payments, RoomDetail) ໃຊ້ `v.toLocaleString()` ກົງໆໃນ column `render` ຫຼື JSX, ບໍ່ລະບຸ locale, ແລ້ວຕໍ່ຄຳ "ກີບ" ແຍກເປັນ text.

- **Empty dropdown ໃນ Contracts**: `src/pages/Contracts.tsx:77` — `occupiedRooms = rooms.data?.filter(r => r.Status === "ມີຄົນເຊົ່າ")`, ໃຊ້ເປັນ options ຂອງ `Form.Item name="RoomID"` (ບັນທັດ 313-319). ຖ້າ `occupiedRooms` ຫວ່າງ, `Select` ຈະສະແດງ default "No data" ຂອງ AntD ໂດຍບໍ່ບອກເຫດຜົນ ຫຼືທາງອອກ (ເຊັ່ນ ໄປໜ້າ Tenants ກ່ອນ).

- **Pagination**: `src/hooks/usePagination.ts` ຖືກ import ໃນ Rooms/Contracts/Tenants/Payments ສຳລັບໜ້າມືຖື (`paged`, `page`, `setPage`, `pageSize`, `total`), ຄຽງຄູ່ກັບ AntD `<Table pagination={{ pageSize: 10 }}>` ສຳລັບ desktop ໃນໜ້າດຽວກັນ — ສອງລະບົບແຍກ state ກັນຄົນລະບ່ອນ, page size 10 hardcode ຄົນລະບ່ອນເຊັ່ນກັນ.

## ແນວທາງ (Approach)

- ສ້າງ **single source of truth** ສຳລັບສີສະຖານະ ແລະ ຮູບແບບໂຕເລກ ໃນ `src/lib/` ແລ້ວແທນທີ່ຂອງເກົ່າທຸກບ່ອນ — ບໍ່ປ່ຽນ business logic, ປ່ຽນສະເພາະບ່ອນອ້າງອີງສີ/ໂຕເລກ
- Dark mode: ຕັດສິນໃຈລະຫວ່າງ 2 ທາງເລືອກ (ເບິ່ງ Open Questions) ກ່ອນລົງມືແກ້, ເພາະແຕ່ລະທາງໃຊ້ effort ຕ່າງກັນຫຼາຍ (1 ແຖວ CSS vs wiring token ໃໝ່ທົ່ວແອັບ)
- Empty dropdown: ເພີ່ມ `notFoundContent` custom message ໃນ `Select`, ບໍ່ປ່ຽນ filter logic (`occupiedRooms` logic ຖືກຕ້ອງແລ້ວຕາມ domain — ສັນຍາຕ້ອງຜູກກັບຫ້ອງທີ່ມີຜູ້ເຊົ່າຢູ່ແລ້ວ)
- Pagination: ບໍ່ລວມເປັນລະບົບດຽວ (desktop `Table` ຕ້ອງການ built-in pagination ຢູ່ແລ້ວເພື່ອຮອງຮັບ sort/filter ໃນອະນາຄົດ) — ແກ້ແບບຂັ້ນຕ່ຳ: extract page size (10) ເປັນ constant ດຽວທີ່ທັງສອງລະບົບ import ຮ່ວມກັນ ເພື່ອກັນ drift, ບໍ່ merge state

## ຂັ້ນຕອນ (Steps)

1. ສ້າງ `src/lib/statusColors.ts` — export `roomStatusColors`, `tenantStatusColors`, `contractStatusColors`, `paymentStatusColors` (ແຕ່ລະອັນເປັນ object ດຽວ ມີທັງ `bg`/`border`/`text`/`accent` ຕາມແຕ່ລະບ່ອນໃຊ້) ອີງ enum ຈາກ `src/types.ts`
2. ແກ້ `Dashboard.tsx`, `Rooms.tsx`, `Contracts.tsx`, `Tenants.tsx` ໃຫ້ import ຈາກ `statusColors.ts` ແທນ object ທ້ອງຖິ່ນ — ຢືນຢັນຄ່າສີ "ຫວ່າງ" ໃຫ້ເປັນຄ່າດຽວກັນ (ຂຽວ ຕາມ Dashboard ຊຶ່ງອອກແບບໄວ້ຖືກຕ້ອງແລ້ວ)
3. ສ້າງ `formatKip()` ໃນ `src/lib/format.ts` (ຍ້າຍຈາກ `Dashboard.tsx`), export ໃຫ້ໃຊ້ຮ່ວມ
4. ແທນທີ່ `v.toLocaleString()` + " ກີບ" ໃນ Rooms/Contracts/Tenants/Payments/RoomDetail ດ້ວຍ `formatKip(v)`
5. ຕັດສິນໃຈ dark-mode strategy ກັບຜູ້ໃຊ້ (ເບິ່ງ Open Questions) — ຈາກນັ້ນຄ່ອຍແກ້ `index.css` (`color-scheme: light`) ຫຼື wiring `theme.darkAlgorithm` + ແທນສີ hardcode ດ້ວຍ AntD token (`token.colorTextSecondary` ແທນ `rgba(0,0,0,0.45)`, ແລະອື່ນໆ)
6. ເພີ່ມ `notFoundContent` ໃນ `Form.Item name="RoomID"` ຂອງ `Contracts.tsx` (ບັນທັດ ~313-319) ບອກຜູ້ໃຊ້ໃຫ້ໄປໜ້າ "ຜູ້ເຊົ່າ" ກ່ອນ ຖ້າ `occupiedRooms.length === 0`
7. ສ້າງ constant `DEFAULT_PAGE_SIZE = 10` ໃນ `src/hooks/usePagination.ts`, ໃຫ້ desktop `<Table pagination={{ pageSize: DEFAULT_PAGE_SIZE }}>` ໃນ Rooms/Contracts/Tenants/Payments import ຄ່າດຽວກັນ ແທນການ hardcode `10` ແຍກກັນ
8. ແກ້ `npm run lint` ແລະ `npm run build` (tsc -b) ໃຫ້ຜ່ານ ຫຼັງແກ້ທຸກຂໍ້

## Files ທີ່ຈະຖືກກະທົບ

- `src/lib/statusColors.ts` — ສ້າງໃໝ່, ລວມ status color mapping ທັງໝົດ
- `src/lib/format.ts` — ສ້າງໃໝ່ (ຫຼືເພີ່ມໃສ່ `src/lib/date.ts` ຖ້າຢາກລວມ formatter ໄວ້ບ່ອນດຽວ), ມີ `formatKip()`
- `src/pages/Dashboard.tsx` — ຖອດ `statusColor`/`statusBorder`/`statusTextColor`/`formatKip` ອອກ, import ຈາກ lib ແທນ
- `src/pages/Rooms.tsx` — ຖອດ `roomStatusColor` ອອກ, import ຈາກ lib, ໃຊ້ `formatKip()`
- `src/pages/Contracts.tsx` — ຖອດ `contractStatusColor` ອອກ, import ຈາກ lib, ໃຊ້ `formatKip()`, ເພີ່ມ `notFoundContent`
- `src/pages/Tenants.tsx` — ຖອດ `tenantStatusColor` ອອກ, import ຈາກ lib, ໃຊ້ `formatKip()`
- `src/pages/Payments.tsx` — ໃຊ້ `formatKip()`
- `src/pages/RoomDetail.tsx` — ໃຊ້ `formatKip()`
- `src/hooks/usePagination.ts` — ເພີ່ມ `DEFAULT_PAGE_SIZE` export
- `src/index.css` — ອາດແກ້ `color-scheme` (ຂຶ້ນກັບການຕັດສິນໃຈ dark mode)
- `src/main.tsx` — ອາດແກ້ `ConfigProvider theme` (ຂຶ້ນກັບການຕັດສິນໃຈ dark mode)
- `src/components/Layout.tsx`, `src/components/Feedback.tsx` — ອາດແກ້ສີ hardcode (ຖ້າເລືອກ implement dark mode ຈິງ)

## ຄວາມສ່ຽງ / ຄຳຖາມທີ່ຍັງເປີດ (Risks / Open Questions)

1. ~~Dark mode: implement ຈິງ ຫຼືປິດ signal?~~ **ຕັດສິນໃຈແລ້ວ (2026-08-04): implement dark mode ຈິງ** — wiring `theme.darkAlgorithm` + ແທນສີ hardcode ດ້ວຍ AntD token ທົ່ວແອັບ
2. ~~ສີ canonical ຂອງ "ຫວ່າງ"?~~ **ຕັດສິນໃຈແລ້ວ (2026-08-04): ຂຽວ `#52c41a`** ຕາມ Dashboard
3. ການປ່ຽນ `formatKip()` ອາດປ່ຽນ output ນ້ອຍໜ້ອຍ (thousand separator) ໃນບາງໜ້າຖ້າ browser locale ຂອງຜູ້ໃຊ້ບໍ່ແມ່ນ default — ຄວນທົດສອບ visual ຫຼັງແກ້
4. Dark mode ເຕັມຮູບແບບຕ້ອງກວດທຸກໜ້າ (Dashboard chart, print documents, Layout sider/nav, Feedback skeleton) ໃຫ້ contrast ຜ່ານ WCAG AA ທັງສອງ mode — print documents (`components/print/*`) ຄວນຄົງເປັນ light-only ສະເໝີ (ເອກະສານພິມ) ບໍ່ຄວນ apply dark token
