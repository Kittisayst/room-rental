function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function errorResponse_(err) {
  if (err && typeof err === "object" && "success" in err) {
    return jsonResponse_(err);
  }
  return jsonResponse_({
    success: false,
    type: (err && err.type) || "ServerError",
    error: (err && err.message) || String(err)
  });
}

// ຫຼາຍ method ຂອງ SheetORM return object ຮູບແບບ {success, data} ຢູ່ແລ້ວ — unwrap_ ດຶງເອົາສະເພາະ data ອອກມາໃຊ້ພາຍໃນ backend
function unwrap_(result) {
  if (!result) return result;
  return result.data !== undefined ? result.data : result;
}

// ຄົ້ນຫາ 1 ແຖວດ້ວຍ business code (ເຊັ່ນ RoomID/TenantID) — ໃຊ້ .where().get() ຄືກັບ pattern ຈິງຂອງ SheetORM
// (SheetORM ບໍ່ມີ .find(filterObject), update()/delete() ຕ້ອງໃຊ້ internal id ທີ່ໄດ້ຈາກແຖວນີ້)
function findOneWhere_(table, field, value) {
  const result = table.where(field, "=", value).get();
  const rows = unwrap_(result) || [];
  return rows[0] || null;
}

function stripKeys_(obj, keys) {
  const copy = Object.assign({}, obj);
  keys.forEach(function (k) { delete copy[k]; });
  return copy;
}

function padId_(prefix, num, padLength) {
  let s = String(num);
  while (s.length < padLength) s = "0" + s;
  return prefix + s;
}

function nextId_(table, prefix, padLength) {
  const count = (unwrap_(table.findAll()) || []).length;
  return padId_(prefix, count + 1, padLength);
}

function formatDate_(date) {
  return Utilities.formatDate(date, "Asia/Bangkok", "yyyy-MM-dd");
}

function getConfig_(key) {
  const row = findOneWhere_(configTable_(), "Key", key);
  return row ? row.Value : null;
}

function setConfig_(key, value) {
  const row = findOneWhere_(configTable_(), "Key", key);
  if (row) return configTable_().update(row.id, { Value: value });
  return configTable_().insert({ Key: key, Value: value });
}

// Google Sheets ບາງຄັ້ງ auto-convert cell ທີ່ຂຽນເປັນ string ວັນທີ ("2026-05-03") ໃຫ້ກາຍເປັນ Date cell ຈິງ,
// ແລະ SheetORM ເອງເມື່ອອ່ານຄືນມາ ກໍ່ String(dateObject) ແບບກົງໆ (ບໍ່ແມ່ນ toISOString/formatDate) ກ່ອນສົ່ງຄືນແຖວ —
// ຄ່າທີ່ໄດ້ຈຶ່ງເປັນ string ຮູບແບບ "Mon Aug 03 2026 00:00:00 GMT+0700 (...)" ບໍ່ແມ່ນ Date object ອີກຕໍ່ໄປ
// (instanceof Date ຈຶ່ງກວດບໍ່ໄດ້) ແລະ ບໍ່ແມ່ນ "yyyy-MM-dd" ຄືທີ່ code ຄາດໄວ້ — ຕ້ອງ parse ຄືນດ້ວຍ new Date()
// (ຮັບໄດ້ທັງ Date object ແລະ string ຮູບແບບນີ້) ແລ້ວ format ໃໝ່ໃຫ້ສະອາດທຸກຄັ້ງກ່ອນນຳໄປປຽບທຽບ/ຄຳນວນ ຫຼືສົ່ງອອກ API
function normalizeDateStr_(value, pattern) {
  if (!value) return value;
  if (typeof value === "string" && /^\d{4}-\d{2}(-\d{2})?$/.test(value)) return value; // ສະອາດແລ້ວ

  const d = value instanceof Date ? value : new Date(value);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, "Asia/Bangkok", pattern || "yyyy-MM-dd");
  }
  return value; // parse ບໍ່ໄດ້ ຄືນຄ່າເດີມໄວ້ກ່ອນ ບໍ່ໃຫ້ລົ້ມທັງລະບົບ
}

function normalizePaymentRow_(p) {
  return Object.assign({}, p, {
    PeriodLabel: normalizeDateStr_(p.PeriodLabel, "yyyy-MM"),
    DueDate: normalizeDateStr_(p.DueDate, "yyyy-MM-dd"),
    PaidDate: normalizeDateStr_(p.PaidDate, "yyyy-MM-dd")
  });
}

// Apps Script ບໍ່ມີ bcrypt — ໃຊ້ SHA-256 + per-user salt ແທນ (ມາດຕະຖານສຸດທີ່ເຮັດໄດ້ໂດຍບໍ່ພຶ່ງ library ພາຍນອກ)
function hashPassword_(password, salt) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, password + salt);
  return digest.map(function (byte) {
    const v = (byte < 0 ? byte + 256 : byte).toString(16);
    return v.length === 1 ? "0" + v : v;
  }).join("");
}

function generateSalt_() {
  return Utilities.getUuid();
}

function generateToken_() {
  return Utilities.getUuid();
}

function tokenExpiryFromNow_() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString();
}

function isTokenExpired_(expiresAt) {
  if (!expiresAt) return true;
  return new Date(expiresAt).getTime() < Date.now();
}

function addMonths_(date, months) {
  const d = new Date(date.getTime());
  d.setMonth(d.getMonth() + months);
  return d;
}

// ສະແດງ "ເກີນກຳນົດ" ໃນ response ຖ້າ DueDate ຜ່ານມາແລ້ວແຕ່ຍັງບໍ່ຈ່າຍ — ບໍ່ຂຽນທັບ Sheet ຈິງ (display-only)
function withComputedOverdue_(result) {
  if (!result || result.success === false) return result;
  const today = formatDate_(new Date());
  const data = (result.data || []).map(normalizePaymentRow_).map(function (p) {
    if (p.Status === "ຄ້າງ" && p.DueDate && String(p.DueDate) < today) {
      return Object.assign({}, p, { Status: "ເກີນກຳນົດ" });
    }
    return p;
  });
  return Object.assign({}, result, { data: data });
}

// ສັນຍາລາຍເດືອນ ແລະ ລາຍປີ ອອກ 12 ບິນຍ່ອຍລາຍເດືອນຄືກັນໝົດ (ຕົກລົງກັບເຈົ້າຂອງລະບົບແລ້ວ)
// ຢູ່ 12 ບິນນີ້ recordPayment ຮອງຮັບຈ່າຍຫຼາຍໃບພ້ອມກັນເພື່ອຈຳລອງ "ຈ່າຍລ່ວງໜ້າ 3-6 ເດືອນ ຫຼືທັງປີ"
function generatePaymentsForContract_(contract) {
  const payments = paymentsTable_();
  const existingCount = (unwrap_(payments.findAll()) || []).length;
  const startDate = new Date(contract.StartDate);
  const monthlyAmount = contract.RentType === "ລາຍປີ"
    ? Math.round((contract.RentAmount / 12) * 100) / 100
    : contract.RentAmount;

  const rows = [];
  for (let i = 0; i < 12; i++) {
    const dueDate = addMonths_(startDate, i);
    rows.push({
      PaymentID: padId_("P", existingCount + i + 1, 5),
      ContractID: contract.ContractID,
      PeriodLabel: Utilities.formatDate(dueDate, "Asia/Bangkok", "yyyy-MM"),
      DueDate: formatDate_(dueDate),
      Amount: monthlyAmount,
      Status: "ຄ້າງ"
    });
  }
  return payments.insertMany(rows);
}

function buildDashboardSummary_() {
  const rooms = unwrap_(roomsTable_().findAll()) || [];
  const payments = (unwrap_(paymentsTable_().findAll()) || []).map(normalizePaymentRow_);

  const roomCounts = { total: rooms.length, "ຫວ່າງ": 0, "ມີຄົນເຊົ່າ": 0, "ສ້ອມແປງ": 0 };
  rooms.forEach(function (r) {
    if (roomCounts[r.Status] !== undefined) roomCounts[r.Status]++;
  });

  const thisMonth = Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM");
  const today = formatDate_(new Date());

  let monthlyRevenue = 0;
  let pendingCount = 0;
  let pendingAmount = 0;
  let overdueCount = 0;
  let overdueAmount = 0;

  payments.forEach(function (p) {
    if (p.Status === "ຈ່າຍແລ້ວ" && p.PaidDate && String(p.PaidDate).slice(0, 7) === thisMonth) {
      monthlyRevenue += Number(p.PaidAmount || 0);
    }
    if (p.Status === "ຄ້າງ" || p.Status === "ເກີນກຳນົດ") {
      const isOverdue = p.Status === "ເກີນກຳນົດ" || (p.DueDate && String(p.DueDate) < today);
      if (isOverdue) {
        overdueCount++;
        overdueAmount += Number(p.Amount || 0);
      } else {
        pendingCount++;
        pendingAmount += Number(p.Amount || 0);
      }
    }
  });

  return {
    rooms: roomCounts,
    monthlyRevenue: monthlyRevenue,
    pending: { count: pendingCount, amount: pendingAmount },
    overdue: { count: overdueCount, amount: overdueAmount }
  };
}

// ແນວໂນ້ມລາຍຮັບ N ເດືອນຍ້ອນຫຼັງ (ຮວມເດືອນປັດຈຸບັນ) ສຳລັບກຣາບໃນ Dashboard
function buildRevenueTrend_(months) {
  const n = months && months > 0 ? Math.min(months, 24) : 6;
  const payments = (unwrap_(paymentsTable_().findAll()) || []).map(normalizePaymentRow_);

  const result = [];
  for (let i = n - 1; i >= 0; i--) {
    const label = Utilities.formatDate(addMonths_(new Date(), -i), "Asia/Bangkok", "yyyy-MM");
    let revenue = 0;
    payments.forEach(function (p) {
      if (p.Status === "ຈ່າຍແລ້ວ" && p.PaidDate && String(p.PaidDate).slice(0, 7) === label) {
        revenue += Number(p.PaidAmount || 0);
      }
    });
    result.push({ period: label, revenue: revenue });
  }
  return result;
}
