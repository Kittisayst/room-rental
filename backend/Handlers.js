function login_(body) {
  const username = body.Username;
  const password = body.Password;
  if (!username || !password) {
    return { success: false, type: "ValidationError", error: "ກະລຸນາລະບຸຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ" };
  }

  const user = findOneWhere_(usersTable_(), "Username", username);
  if (!user || hashPassword_(password, user.PasswordSalt) !== user.PasswordHash) {
    return { success: false, type: "AuthError", error: "ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ" };
  }

  const token = generateToken_();
  const expiresAt = tokenExpiryFromNow_();
  const updated = usersTable_().update(user.id, { Token: token, TokenExpiresAt: expiresAt });
  if (updated && updated.success === false) return updated;

  return { success: true, data: { token: token, username: user.Username } };
}

// ຄືນ user row ຖ້າ token ຖືກຕ້ອງ+ຍັງບໍ່ໝົດອາຍຸ (ພ້ອມ refresh ອາຍຸໃໝ່ອີກ 7 ມື້), ຄືນ null ຖ້າບໍ່ຖືກຕ້ອງ
function requireAuth_(token) {
  if (!token) return null;
  const user = findOneWhere_(usersTable_(), "Token", token);
  if (!user || isTokenExpired_(user.TokenExpiresAt)) return null;

  usersTable_().update(user.id, { TokenExpiresAt: tokenExpiryFromNow_() });
  return user;
}

function logout_(token) {
  const user = findOneWhere_(usersTable_(), "Token", token);
  if (!user) return { success: true, data: null };
  return usersTable_().update(user.id, { Token: "", TokenExpiresAt: "" });
}

function getPublicRooms_() {
  const rooms = unwrap_(roomsTable_().where("Status", "=", "ຫວ່າງ").get()) || [];
  const data = rooms.map(function (r) {
    return {
      RoomID: r.RoomID,
      RoomNo: r.RoomNo,
      Type: r.Type,
      MonthlyPrice: r.MonthlyPrice,
      YearlyPrice: r.YearlyPrice,
      Description: r.Description,
      Images: r.Images
    };
  });
  return { success: true, data: data };
}

// body.Website ຄື honeypot field — ຄົນປົກກະຕິບໍ່ເຫັນ (ເຊື່ອງດ້ວຍ CSS), bot ມັກຈະຕື່ມ. ຖ້າມີຄ່າ ຄືນ success
// ປອມໆໂດຍບໍ່ບັນທຶກ ເພື່ອບໍ່ໃຫ້ bot ຮູ້ວ່າຖືກບລັອກ
// ລາຍການ key ທັງໝົດທີ່ອະນຸຍາດໃນ Config sheet — ເພີ່ມ key ໃໝ່ທີ່ນີ້ບ່ອນດຽວ ທັງ get/update ຈະຮອງຮັບອັດຕະໂນມັດ
const SITE_CONFIG_KEYS_ = ["WhatsAppNumber", "LocationAddress", "LocationHours", "LocationQuery"];

function getSiteConfig_() {
  const data = {};
  SITE_CONFIG_KEYS_.forEach(function (key) {
    data[key] = getConfig_(key) || "";
  });
  return { success: true, data: data };
}

function updateSiteConfig_(body) {
  SITE_CONFIG_KEYS_.forEach(function (key) {
    if (body[key] !== undefined) setConfig_(key, body[key]);
  });
  return getSiteConfig_();
}

function addRoom_(body) {
  const rooms = roomsTable_();
  const roomId = nextId_(rooms, "R", 2);
  const payload = Object.assign({}, body, { RoomID: roomId, Status: "ຫວ່າງ" });
  return rooms.insert(payload);
}

function updateRoom_(body) {
  const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
  if (!room) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" };
  return roomsTable_().update(room.id, stripKeys_(body, ["RoomID", "action", "Status"]));
}

function deleteRoom_(roomId) {
  const room = findOneWhere_(roomsTable_(), "RoomID", roomId);
  if (!room) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" };

  if (findOneWhere_(contractsTable_(), "RoomID", roomId)) {
    return { success: false, type: "ConflictError", error: "ລຶບບໍ່ໄດ້: ຫ້ອງນີ້ເຄີຍມີສັນຍາເຊົ່າ" };
  }
  if (findOneWhere_(tenantsTable_(), "RoomID", roomId)) {
    return { success: false, type: "ConflictError", error: "ລຶບບໍ່ໄດ້: ຫ້ອງນີ້ເຄີຍມີຜູ້ເຊົ່າ" };
  }

  return roomsTable_().delete(room.id);
}

const MAX_ROOM_IMAGES_ = 5;

function parseImageList_(images) {
  return (images || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
}

function driveFileIdFromUrl_(url) {
  // ຮອງຮັບທັງ 2 ຮູບແບບ: uc?export=view&id=<id> (ປັດຈຸບັນ) ແລະ /d/<id> (ຮູບແບບເກົ່າ, ຖືກ Google throttle)
  const queryMatch = /[?&]id=([^&]+)/.exec(url || "");
  if (queryMatch) return queryMatch[1];
  const pathMatch = /\/d\/([^/]+)/.exec(url || "");
  return pathMatch ? pathMatch[1] : null;
}

function uploadRoomImage_(body) {
  const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
  if (!room) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" };

  const images = parseImageList_(room.Images);
  if (images.length >= MAX_ROOM_IMAGES_) {
    return { success: false, type: "ValidationError", error: "ອັບໂຫຼດໄດ້ສູງສຸດ " + MAX_ROOM_IMAGES_ + " ຮູບຕໍ່ຫ້ອງ" };
  }
  if (!body.ImageBase64 || !body.MimeType) {
    return { success: false, type: "ValidationError", error: "ຂໍ້ມູນຮູບບໍ່ຄົບຖ້ວນ" };
  }

  const blob = Utilities.newBlob(Utilities.base64Decode(body.ImageBase64), body.MimeType, body.FileName || "room-image");
  const inserted = getDriveFolder_().insert({ blob: blob, name: body.FileName || "room-image", sharing: "public" });
  if (inserted && inserted.success === false) return inserted;

  const fileId = unwrap_(inserted) && unwrap_(inserted).id;
  if (!fileId) return { success: false, type: "ServerError", error: "ອັບໂຫຼດຮູບບໍ່ສຳເລັດ" };

  const imageUrl = getDriveFolder_().getImageUrl(fileId);

  images.push(imageUrl);
  const updated = roomsTable_().update(room.id, { Images: images.join(",") });
  if (updated && updated.success === false) return updated;

  return { success: true, data: unwrap_(updated) || Object.assign({}, room, { Images: images.join(",") }) };
}

function deleteRoomImage_(body) {
  const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
  if (!room) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" };

  const images = parseImageList_(room.Images).filter(function (url) { return url !== body.ImageUrl; });

  const fileId = driveFileIdFromUrl_(body.ImageUrl);
  if (fileId) {
    try {
      DriveApp.getFileById(fileId).setTrashed(true);
    } catch (err) {
      // ຮູບອາດຖືກລຶບໄປແລ້ວ ຫຼື ບໍ່ພົບໄຟລ໌ — ບໍ່ໃຫ້ຢຸດການລຶບອອກຈາກລາຍການ
    }
  }

  const updated = roomsTable_().update(room.id, { Images: images.join(",") });
  if (updated && updated.success === false) return updated;

  return { success: true, data: unwrap_(updated) || Object.assign({}, room, { Images: images.join(",") }) };
}

function addTenant_(body) {
  const tenants = tenantsTable_();
  const tenantId = nextId_(tenants, "T", 4);
  const payload = Object.assign({}, body, { TenantID: tenantId, Status: "ພັກຢູ່" });
  const inserted = tenants.insert(payload);
  if (inserted && inserted.success === false) return inserted;

  const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
  if (room) roomsTable_().update(room.id, { Status: "ມີຄົນເຊົ່າ" });
  return inserted;
}

function deleteTenant_(tenantId) {
  const tenant = findOneWhere_(tenantsTable_(), "TenantID", tenantId);
  if (!tenant) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຜູ້ເຊົ່ານີ້" };

  if (findOneWhere_(contractsTable_(), "TenantID", tenantId)) {
    return { success: false, type: "ConflictError", error: "ລຶບບໍ່ໄດ້: ຜູ້ເຊົ່ານີ້ມີສັນຍາເຊົ່າ" };
  }

  const deleted = tenantsTable_().delete(tenant.id);
  if (deleted && deleted.success === false) return deleted;

  // ຖ້າຜູ້ເຊົ່າທີ່ລຶບຍັງ "ພັກຢູ່" (ບໍ່ເຄີຍຍ້າຍອອກ) ໃຫ້ຄືນສະຖານະຫ້ອງເປັນ "ຫວ່າງ" ຄືກັບ moveOutTenant_
  // (ບໍ່ແຕະຖ້າ Status ເປັນ "ຍ້າຍອອກແລ້ວ" ຢູ່ແລ້ວ ເພາະຫ້ອງອາດຖືກຄົນອື່ນເຊົ່າຕໍ່ໄປແລ້ວ)
  if (tenant.Status === "ພັກຢູ່") {
    const room = findOneWhere_(roomsTable_(), "RoomID", tenant.RoomID);
    if (room) roomsTable_().update(room.id, { Status: "ຫວ່າງ" });
  }

  return deleted;
}

function moveOutTenant_(tenantId) {
  const tenant = findOneWhere_(tenantsTable_(), "TenantID", tenantId);
  if (!tenant) {
    return { success: false, type: "NotFoundError", error: "ບໍ່ພົບຜູ້ເຊົ່ານີ້" };
  }

  const updated = tenantsTable_().update(tenant.id, { Status: "ຍ້າຍອອກແລ້ວ" });
  if (updated && updated.success === false) return updated;

  const room = findOneWhere_(roomsTable_(), "RoomID", tenant.RoomID);
  if (room) roomsTable_().update(room.id, { Status: "ຫວ່າງ" });
  return updated;
}

function createContract_(body) {
  const contracts = contractsTable_();
  const contractId = nextId_(contracts, "C", 4);
  const payload = Object.assign({}, body, { ContractID: contractId, Status: "ໃຊ້ງານ" });
  const inserted = contracts.insert(payload);
  if (inserted && inserted.success === false) return inserted;

  const paymentsResult = generatePaymentsForContract_(payload);
  if (paymentsResult && paymentsResult.success === false) return paymentsResult;

  return {
    success: true,
    data: { contract: unwrap_(inserted) || payload, payments: unwrap_(paymentsResult) }
  };
}

function updateContract_(body) {
  const contract = findOneWhere_(contractsTable_(), "ContractID", body.ContractID);
  if (!contract) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບສັນຍານີ້" };

  const allowed = stripKeys_(body, ["ContractID", "action", "TenantID", "RoomID", "RentType", "StartDate"]);
  const updated = contractsTable_().update(contract.id, allowed);
  if (updated && updated.success === false) return updated;

  // ຖ້າປ່ຽນ RentAmount ໃຫ້ cascade ອັບເດດຍອດ Amount ຂອງທຸກງວດທີ່ຍັງ "ຄ້າງ" ຂອງສັນຍານີ້ (ບໍ່ແຕະງວດຈ່າຍແລ້ວ)
  if (body.RentAmount !== undefined && Number(body.RentAmount) !== Number(contract.RentAmount)) {
    const newMonthlyAmount = contract.RentType === "ລາຍປີ"
      ? Math.round((body.RentAmount / 12) * 100) / 100
      : body.RentAmount;
    const contractPayments = unwrap_(paymentsTable_().where("ContractID", "=", body.ContractID).get()) || [];
    contractPayments.forEach(function (p) {
      if (p.Status === "ຄ້າງ") {
        paymentsTable_().update(p.id, { Amount: newMonthlyAmount });
      }
    });
  }

  return updated;
}

function deleteContract_(contractId) {
  const contract = findOneWhere_(contractsTable_(), "ContractID", contractId);
  if (!contract) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບສັນຍານີ້" };

  const contractPayments = unwrap_(paymentsTable_().where("ContractID", "=", contractId).get()) || [];
  const hasPaid = contractPayments.some(function (p) { return p.Status === "ຈ່າຍແລ້ວ"; });
  if (hasPaid) {
    return { success: false, type: "ConflictError", error: "ລຶບບໍ່ໄດ້: ສັນຍານີ້ມີບິນທີ່ຈ່າຍແລ້ວ" };
  }

  for (let i = 0; i < contractPayments.length; i++) {
    const delResult = paymentsTable_().delete(contractPayments[i].id);
    if (delResult && delResult.success === false) return delResult;
  }

  return contractsTable_().delete(contract.id);
}

// ຮອງຮັບຈ່າຍຫຼາຍບິນພ້ອມກັນ: body = { paymentIds: [...], PaidDate? } ຫຼື body = { PaymentID, PaidDate?, PaidAmount? }
function recordPayment_(body) {
  const table = paymentsTable_();
  const ids = body.paymentIds || (body.PaymentID ? [body.PaymentID] : []);
  if (!ids.length) {
    return { success: false, type: "ValidationError", error: "ຕ້ອງລະບຸ paymentIds ຢ່າງໜ້ອຍ 1 ລາຍການ" };
  }

  const today = formatDate_(new Date());
  const results = [];

  for (let i = 0; i < ids.length; i++) {
    const rawRow = findOneWhere_(table, "PaymentID", ids[i]);
    if (!rawRow) {
      return { success: false, type: "NotFoundError", error: "ບໍ່ພົບບິນ " + ids[i] };
    }
    const row = normalizePaymentRow_(rawRow);

    // ຖ້າຈ່າຍລ່ວງໜ້າ (DueDate ຂອງງວດຍັງບໍ່ຮອດ) ໃຫ້ນັບລາຍຮັບເຂົ້າເດືອນຂອງງວດນັ້ນ (DueDate)
    // ບໍ່ແມ່ນເດືອນທີ່ກົດຈ່າຍ ເພື່ອບໍ່ໃຫ້ dashboard ພຸ່ງລວມທຸກງວດເຂົ້າເດືອນດຽວຕອນຈ່າຍລ່ວງໜ້າຫຼາຍງວດ
    // (ຈ່າຍວັນນີ້/ຄ້າງ/ເກີນກຳນົດ ຍັງນັບຕາມວັນທີ່ຈ່າຍຈິງຄືເກົ່າ)
    const paidDate = body.PaidDate || (row.DueDate && String(row.DueDate) > today ? row.DueDate : today);

    // ບໍ່ອະນຸຍາດໃຫ້ PaidAmount ດຽວທັບຄ່າຫຼາຍໃບພ້ອມກັນ (ແຕ່ລະໃບອາດມີຍອດຕ່າງກັນ) ໃຊ້ໄດ້ສະເພາະຈ່າຍເທື່ອລະໃບ
    const paidAmount = ids.length === 1 && body.PaidAmount !== undefined ? body.PaidAmount : row.Amount;
    const updated = table.update(row.id, { PaidDate: paidDate, PaidAmount: paidAmount, Status: "ຈ່າຍແລ້ວ" });
    if (updated && updated.success === false) {
      return updated; // ຢຸດທັນທີຖ້າມີບິນໃດຜິດພາດ ເພື່ອບໍ່ໃຫ້ຈ່າຍລວມແບບເຄິ່ງໆກາງໆ
    }
    results.push(unwrap_(updated));
  }

  return { success: true, data: results };
}

function unpayPayment_(paymentId) {
  const row = findOneWhere_(paymentsTable_(), "PaymentID", paymentId);
  if (!row) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບບິນນີ້" };
  if (row.Status !== "ຈ່າຍແລ້ວ") {
    return { success: false, type: "ConflictError", error: "ບິນນີ້ຍັງບໍ່ໄດ້ຈ່າຍ" };
  }
  return paymentsTable_().update(row.id, { PaidDate: "", PaidAmount: "", Status: "ຄ້າງ" });
}

function updatePayment_(body) {
  const row = findOneWhere_(paymentsTable_(), "PaymentID", body.PaymentID);
  if (!row) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບບິນນີ້" };
  if (row.Status === "ຈ່າຍແລ້ວ") {
    return { success: false, type: "ConflictError", error: "ແກ້ບໍ່ໄດ້: ບິນນີ້ຈ່າຍແລ້ວ" };
  }
  const allowed = stripKeys_(body, ["PaymentID", "action", "ContractID", "PeriodLabel", "PaidDate", "PaidAmount", "Status"]);
  return paymentsTable_().update(row.id, allowed);
}

function deletePayment_(paymentId) {
  const row = findOneWhere_(paymentsTable_(), "PaymentID", paymentId);
  if (!row) return { success: false, type: "NotFoundError", error: "ບໍ່ພົບບິນນີ້" };
  if (row.Status === "ຈ່າຍແລ້ວ") {
    return { success: false, type: "ConflictError", error: "ລຶບບໍ່ໄດ້: ບິນນີ້ຈ່າຍແລ້ວ, ໃຫ້ໃຊ້ຍົກເລີກການຈ່າຍແທນ" };
  }
  return paymentsTable_().delete(row.id);
}
