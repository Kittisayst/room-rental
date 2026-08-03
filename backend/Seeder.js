/**
 * ຮັນຄັ້ງດຽວດ້ວຍມືຈາກ Apps Script Editor ຫຼັງ runMigration
 * ໃສ່ຂໍ້ມູນຕົວຢ່າງໃຫ້ຄົບທຸກ sheet (Rooms, Tenants, Contracts, Payments) ສຳລັບໃຊ້ທົດສອບລະບົບ.
 * ແຕ່ລະ sub-seeder ຂ້າມການໃສ່ຊ້ຳຖ້າ sheet ນັ້ນມີຂໍ້ມູນຢູ່ແລ້ວ.
 */
function runSeeder() {
  seedRooms_();
  seedTenants_();
  seedContractsAndPayments_();
}

function seedRooms_() {
  const rooms = roomsTable_();
  const existing = unwrap_(rooms.findAll()) || [];
  if (existing.length > 0) {
    Logger.log("Rooms ມີຂໍ້ມູນຢູ່ແລ້ວ (" + existing.length + " ແຖວ) — ຂ້າມ seeder");
    return;
  }

  // R01-R05 = ມີຄົນເຊົ່າ (ຈະສ້າງຜູ້ເຊົ່າ/ສັນຍາໃຫ້ຕໍ່), R06-R09 = ຫວ່າງ, R10 = ສ້ອມແປງ
  const plan = [
    { no: "01", monthly: 800000, status: "ມີຄົນເຊົ່າ" },
    { no: "02", monthly: 850000, status: "ມີຄົນເຊົ່າ" },
    { no: "03", monthly: 900000, status: "ມີຄົນເຊົ່າ" },
    { no: "04", monthly: 900000, status: "ມີຄົນເຊົ່າ" },
    { no: "05", monthly: 950000, status: "ມີຄົນເຊົ່າ" },
    { no: "06", monthly: 950000, status: "ຫວ່າງ" },
    { no: "07", monthly: 1000000, status: "ຫວ່າງ" },
    { no: "08", monthly: 1000000, status: "ຫວ່າງ" },
    { no: "09", monthly: 1100000, status: "ຫວ່າງ" },
    { no: "10", monthly: 1500000, status: "ສ້ອມແປງ" }
  ];

  const seedRows = plan.map(function (r) {
    return {
      RoomID: "R" + r.no,
      RoomNo: r.no,
      Type: r.no === "10" ? "ຫ້ອງແອ" : "ຫ້ອງທຳມະດາ",
      MonthlyPrice: r.monthly,
      YearlyPrice: r.monthly * 11,
      Status: r.status,
      Note: r.status === "ສ້ອມແປງ" ? "ກຳລັງສ້ອມແປງລະບົບໄຟຟ້າ" : ""
    };
  });

  rooms.insertMany(seedRows);
  Logger.log("Seed ຫ້ອງ R01-R10 ສຳເລັດ");
}

function seedTenants_() {
  const tenants = tenantsTable_();
  const existing = unwrap_(tenants.findAll()) || [];
  if (existing.length > 0) {
    Logger.log("Tenants ມີຂໍ້ມູນຢູ່ແລ້ວ (" + existing.length + " ແຖວ) — ຂ້າມ seeder");
    return;
  }

  const sample = [
    { RoomID: "R01", Name: "ທ. ສົມສັກ ວົງສະຫວັນ", Phone: "020-5555-1001", IDCard: "120010001", MoveInDate: "2026-05-01" },
    { RoomID: "R02", Name: "ນ. ແພງສີ ພົມມະຈັນ", Phone: "020-5555-1002", IDCard: "120010002", MoveInDate: "2026-06-01" },
    { RoomID: "R03", Name: "ທ. ບຸນມີ ສີວິໄລ", Phone: "020-5555-1003", IDCard: "120010003", MoveInDate: "2026-04-01" },
    { RoomID: "R04", Name: "ນ. ຄຳແພງ ດວງດີ", Phone: "020-5555-1004", IDCard: "120010004", MoveInDate: "2026-07-01" },
    { RoomID: "R05", Name: "ທ. ວິໄລພອນ ຈັນທະລາ", Phone: "020-5555-1005", IDCard: "120010005", MoveInDate: "2026-05-01" }
  ];

  const rows = sample.map(function (t, idx) {
    return Object.assign({}, t, { TenantID: padId_("T", idx + 1, 4), Status: "ພັກຢູ່" });
  });

  tenants.insertMany(rows);
  Logger.log("Seed ຜູ້ເຊົ່າ 5 ຄົນ ສຳເລັດ");
}

function seedContractsAndPayments_() {
  const contracts = contractsTable_();
  const existing = unwrap_(contracts.findAll()) || [];
  if (existing.length > 0) {
    Logger.log("Contracts ມີຂໍ້ມູນຢູ່ແລ້ວ (" + existing.length + " ແຖວ) — ຂ້າມ seeder");
    return;
  }

  const rooms = unwrap_(roomsTable_().findAll()) || [];
  const roomByID = {};
  rooms.forEach(function (r) { roomByID[r.RoomID] = r; });

  const tenants = unwrap_(tenantsTable_().findAll()) || [];
  if (!tenants.length) {
    Logger.log("ຍັງບໍ່ມີ Tenants — ຂ້າມການ seed ສັນຍາ/ບິນ (ໃຫ້ຮັນ seedTenants_ ກ່ອນ)");
    return;
  }

  // monthsAgoStart = ສັນຍາເລີ່ມແຕ່ຈັກເດືອນກ່ອນມື້ນີ້ — ໃຊ້ຈຳລອງໃຫ້ບິນມີທັງ ຈ່າຍແລ້ວ/ເກີນກຳນົດ/ຄ້າງ
  const plans = [
    { RoomID: "R01", RentType: "ລາຍເດືອນ", monthsAgoStart: 3 },
    { RoomID: "R02", RentType: "ລາຍເດືອນ", monthsAgoStart: 2 },
    { RoomID: "R03", RentType: "ລາຍປີ", monthsAgoStart: 4 },
    { RoomID: "R04", RentType: "ລາຍເດືອນ", monthsAgoStart: 1 },
    { RoomID: "R05", RentType: "ລາຍປີ", monthsAgoStart: 3 }
  ];

  plans.forEach(function (plan, idx) {
    const tenant = tenants.filter(function (t) { return t.RoomID === plan.RoomID; })[0];
    const room = roomByID[plan.RoomID];
    if (!tenant || !room) return;

    const startDate = addMonths_(new Date(), -plan.monthsAgoStart);
    const rentAmount = plan.RentType === "ລາຍປີ" ? room.MonthlyPrice * 12 : room.MonthlyPrice;

    const contract = {
      ContractID: padId_("C", idx + 1, 4),
      TenantID: tenant.TenantID,
      RoomID: plan.RoomID,
      RentType: plan.RentType,
      StartDate: formatDate_(startDate),
      EndDate: formatDate_(addMonths_(startDate, 12)),
      Deposit: room.MonthlyPrice,
      RentAmount: rentAmount,
      Status: "ໃຊ້ງານ"
    };
    contracts.insert(contract);

    const paymentsResult = generatePaymentsForContract_(contract);
    markSamplePaymentStatuses_(unwrap_(paymentsResult) || [], plan.monthsAgoStart);
  });

  Logger.log("Seed ສັນຍາ ແລະ ບິນຕົວຢ່າງສຳເລັດ");
}

// ຈຳລອງສະຖານະບິນຫຼາກຫຼາຍ (ຈ່າຍແລ້ວ / ເກີນກຳນົດ / ຄ້າງ) ຈາກງວດທຳອິດຂອງແຕ່ລະສັນຍາ ເພື່ອໃຫ້ມີຄົບທຸກສະຖານະໄວ້ທົດສອບ UI
function markSamplePaymentStatuses_(payments, monthsAgoStart) {
  const table = paymentsTable_();
  const paidCount = Math.max(0, monthsAgoStart - 1); // ຈ່າຍທຸກງວດທີ່ຜ່ານມາແລ້ວ ຍົກເວັ້ນງວດຫຼ້າສຸດ
  payments.forEach(function (p, i) {
    if (i < paidCount) {
      table.update(p.id, { PaidDate: p.DueDate, PaidAmount: p.Amount, Status: "ຈ່າຍແລ້ວ" });
    } else if (i === paidCount && monthsAgoStart > 0) {
      table.update(p.id, { Status: "ເກີນກຳນົດ" });
    }
    // ງວດຖັດໄປປ່ອຍໄວ້ "ຄ້າງ" (ຄ່າ default ຈາກຕອນ generatePaymentsForContract_)
  });
}
