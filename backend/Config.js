// ID ຂອງ Google Sheet ທີ່ໃຊ້ເປັນ database
const SPREADSHEET_ID = "128Ke7xxxnlEweStKDh5UdAeos6be0LOrgYDWj5R2BuU";

// ID ຂອງ Drive folder ທີ່ໃຊ້ເກັບຮູບຫ້ອງ — ຮັນ setupDriveFolder() (Migration.js) ຄັ້ງດຽວກ່ອນ ແລ້ວແທນຄ່ານີ້
const DRIVE_FOLDER_ID = "11GVHeDNvp-CcGhOYNbBR7GepaqUJnsLJ";

function getDb_() {
  return SheetORM.connect(SPREADSHEET_ID);
}

function getDriveFolder_() {
  return SheetORM.driveConnect(DRIVE_FOLDER_ID);
}

function roomsTable_() {
  return getDb_().table("Rooms").schema({
    id: { type: "string" },
    RoomID: { type: "string" },
    RoomNo: { type: "string", required: true },
    Type: { type: "string" },
    MonthlyPrice: { type: "number", required: true, min: 0 },
    YearlyPrice: { type: "number", min: 0 },
    Status: { type: "string", required: true, enum: ["ຫວ່າງ", "ມີຄົນເຊົ່າ", "ສ້ອມແປງ"], default: "ຫວ່າງ" },
    Note: { type: "string" },
    Description: { type: "string" },
    Images: { type: "string" } // comma-separated URL ຫຼາຍສຸດ 5 ຮູບ, ຈັດການ append/remove ຜ່ານ uploadRoomImage_/deleteRoomImage_
  });
}

function tenantsTable_() {
  return getDb_().table("Tenants").schema({
    id: { type: "string" },
    TenantID: { type: "string" },
    Name: { type: "string", required: true, minLength: 2 },
    Phone: { type: "string", required: true },
    IDCard: { type: "string" },
    RoomID: { type: "string", required: true },
    MoveInDate: { type: "string", required: true },
    Status: { type: "string", enum: ["ພັກຢູ່", "ຍ້າຍອອກແລ້ວ"], default: "ພັກຢູ່" },
    Gender: { type: "string", enum: ["ຊາຍ", "ຍິງ"] },
    DateOfBirth: { type: "string" },
    Nationality: { type: "string" }
  });
}

function contractsTable_() {
  return getDb_().table("Contracts").schema({
    id: { type: "string" },
    ContractID: { type: "string" },
    TenantID: { type: "string", required: true },
    RoomID: { type: "string", required: true },
    RentType: { type: "string", required: true, enum: ["ລາຍເດືອນ", "ລາຍປີ"] },
    StartDate: { type: "string", required: true },
    EndDate: { type: "string", required: true },
    Deposit: { type: "number", min: 0 },
    RentAmount: { type: "number", required: true, min: 0 },
    Status: { type: "string", enum: ["ໃຊ້ງານ", "ໝົດອາຍຸ", "ຍົກເລີກ"], default: "ໃຊ້ງານ" }
  });
}

function usersTable_() {
  return getDb_().table("Users").schema({
    id: { type: "string" },
    UserID: { type: "string" },
    Username: { type: "string", required: true },
    PasswordHash: { type: "string", required: true },
    PasswordSalt: { type: "string", required: true },
    Token: { type: "string" },
    TokenExpiresAt: { type: "string" }
  });
}

function configTable_() {
  return getDb_().table("Config").schema({
    id: { type: "string" },
    Key: { type: "string", required: true },
    Value: { type: "string" }
  });
}

function paymentsTable_() {
  return getDb_().table("Payments").schema({
    id: { type: "string" },
    PaymentID: { type: "string" },
    ContractID: { type: "string", required: true },
    PeriodLabel: { type: "string", required: true },
    DueDate: { type: "string", required: true },
    Amount: { type: "number", required: true, min: 0 },
    PaidDate: { type: "string" },
    PaidAmount: { type: "number", min: 0 },
    Status: { type: "string", enum: ["ຄ້າງ", "ຈ່າຍແລ້ວ", "ເກີນກຳນົດ"], default: "ຄ້າງ" }
  });
}
