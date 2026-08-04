/**
 * ຮັນຄັ້ງດຽວດ້ວຍມືຈາກ Apps Script Editor (ເລືອກຟັງຊັນ runMigration ແລ້ວກົດ Run)
 * ເພື່ອສ້າງໂຄງສ້າງ Sheet ທັງ 4 tab. ບໍ່ຕ້ອງສ້າງ header ດ້ວຍມືອີກ.
 */
function runMigration() {
  const migrations = [
    {
      version: "001",
      name: "create_rooms",
      up: function (db) {
        db.createTable("Rooms", ["id", "RoomID", "RoomNo", "Type", "MonthlyPrice", "YearlyPrice", "Status", "Note"]);
      },
      down: function (db) {
        db.dropTable("Rooms");
      }
    },
    {
      version: "002",
      name: "create_tenants",
      up: function (db) {
        db.createTable("Tenants", ["id", "TenantID", "Name", "Phone", "IDCard", "RoomID", "MoveInDate", "Status"]);
      },
      down: function (db) {
        db.dropTable("Tenants");
      }
    },
    {
      version: "003",
      name: "create_contracts",
      up: function (db) {
        db.createTable("Contracts", [
          "id", "ContractID", "TenantID", "RoomID", "RentType",
          "StartDate", "EndDate", "Deposit", "RentAmount", "Status"
        ]);
      },
      down: function (db) {
        db.dropTable("Contracts");
      }
    },
    {
      version: "004",
      name: "create_payments",
      up: function (db) {
        db.createTable("Payments", [
          "id", "PaymentID", "ContractID", "PeriodLabel", "DueDate",
          "Amount", "PaidDate", "PaidAmount", "Status"
        ]);
      },
      down: function (db) {
        db.dropTable("Payments");
      }
    }
  ];

  const result = SheetORM.migrate(SPREADSHEET_ID, migrations);
  Logger.log(JSON.stringify(result));
}

/**
 * ຮັນຄັ້ງດຽວດ້ວຍມືຈາກ Apps Script Editor ເພື່ອເພີ່ມ column ໃໝ່ (ເພດ/ວັນເດືອນປີເກີດ/ສັນຊາດ)
 * ໃສ່ Sheet "Tenants" ທີ່ມີຢູ່ແລ້ວ — runMigration() ບໍ່ແກ້ໄຂ header ຂອງຕາຕະລາງທີ່ສ້າງໄປແລ້ວ ຈຶ່ງຕ້ອງເພີ່ມແຍກ.
 */
function addTenantDemographicColumns() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName("Tenants");
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const newColumns = ["Gender", "DateOfBirth", "Nationality"];

  newColumns.forEach(function (col) {
    if (headers.indexOf(col) === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(col);
    }
  });

  Logger.log("ເພີ່ມ column ໃໝ່ໃຫ້ Tenants ສຳເລັດ");
}

/**
 * ຮັນຄັ້ງດຽວດ້ວຍມືຈາກ Apps Script Editor ເພື່ອແກ້ຂໍ້ມູນເກົ່າທີ່ຖືກ recordPayment_ (ກ່ອນແກ້ bug)
 * stamp PaidDate ດຽວກັນທັບໃສ່ທຸກງວດຕອນຈ່າຍລ່ວງໜ້າຫຼາຍງວດພ້ອມກັນ.
 *
 * ຮ່ອງຮອຍ bug: ແຖວທີ່ Status = "ຈ່າຍແລ້ວ" ແຕ່ PaidDate < DueDate ຂອງມັນເອງ — ໃນສະພາບການໃຊ້ງານປົກກະຕິ
 * ບໍ່ມີທາງເປັນໄປໄດ້ (ຈ່າຍລ່ວງໜ້າກ່ອນເຖິງກຳນົດ), ສະແດງວ່າແຖວນີ້ຖືກຈ່າຍລ່ວງໜ້າພ້ອມກັບແຖວອື່ນ ແລ້ວໂດນ stamp
 * ວັນທີ່ຂອງມື້ທີ່ກົດຈ່າຍແທນທີ່ຈະເປັນເດືອນຂອງງວດນັ້ນເອງ. ແກ້ໂດຍ set PaidDate = DueDate ຂອງແຖວນັ້ນ —
 * ບໍ່ແຕະຕ້ອງແຖວທີ່ຈ່າຍວັນນີ້ ຫຼືຈ່າຍຊ້າ (PaidDate >= DueDate) ເພາະນັ້ນເປັນຄ່າທີ່ຖືກຕ້ອງແລ້ວ.
 */
function fixPrepaidPaymentDates() {
  const table = paymentsTable_();
  const rows = unwrap_(table.findAll()) || [];
  let fixedCount = 0;

  rows.forEach(function (row) {
    if (row.Status !== "ຈ່າຍແລ້ວ") return;
    const dueDate = normalizeDateStr_(row.DueDate, "yyyy-MM-dd");
    const paidDate = normalizeDateStr_(row.PaidDate, "yyyy-MM-dd");
    if (paidDate && dueDate && paidDate < dueDate) {
      table.update(row.id, { PaidDate: dueDate });
      fixedCount++;
    }
  });

  Logger.log("ແກ້ PaidDate ຄືນສຳເລັດ: " + fixedCount + " ແຖວ");
  return fixedCount;
}
