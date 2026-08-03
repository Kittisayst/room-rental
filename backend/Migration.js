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
