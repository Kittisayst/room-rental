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

// ຮອງຮັບຈ່າຍຫຼາຍບິນພ້ອມກັນ: body = { paymentIds: [...], PaidDate? } ຫຼື body = { PaymentID, PaidDate? }
function recordPayment_(body) {
  const table = paymentsTable_();
  const ids = body.paymentIds || (body.PaymentID ? [body.PaymentID] : []);
  if (!ids.length) {
    return { success: false, type: "ValidationError", error: "ຕ້ອງລະບຸ paymentIds ຢ່າງໜ້ອຍ 1 ລາຍການ" };
  }

  const paidDate = body.PaidDate || formatDate_(new Date());
  const results = [];

  for (let i = 0; i < ids.length; i++) {
    const row = findOneWhere_(table, "PaymentID", ids[i]);
    if (!row) {
      return { success: false, type: "NotFoundError", error: "ບໍ່ພົບບິນ " + ids[i] };
    }

    const paidAmount = body.PaidAmount !== undefined ? body.PaidAmount : row.Amount;
    const updated = table.update(row.id, { PaidDate: paidDate, PaidAmount: paidAmount, Status: "ຈ່າຍແລ້ວ" });
    if (updated && updated.success === false) {
      return updated; // ຢຸດທັນທີຖ້າມີບິນໃດຜິດພາດ ເພື່ອບໍ່ໃຫ້ຈ່າຍລວມແບບເຄິ່ງໆກາງໆ
    }
    results.push(unwrap_(updated));
  }

  return { success: true, data: results };
}
