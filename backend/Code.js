function doGet(e) {
  try {
    const action = e.parameter.action;

    switch (action) {
      case "getRooms":
        return jsonResponse_(roomsTable_().findAll());

      case "getTenants": {
        const roomId = e.parameter.roomId;
        const result = roomId ? tenantsTable_().where("RoomID", "=", roomId).get() : tenantsTable_().findAll();
        return jsonResponse_(result);
      }

      case "getContracts": {
        const table = contractsTable_();
        let query = null;
        if (e.parameter.roomId) query = (query || table).where("RoomID", "=", e.parameter.roomId);
        if (e.parameter.tenantId) query = (query || table).where("TenantID", "=", e.parameter.tenantId);
        const result = query ? query.get() : table.findAll();
        return jsonResponse_(result);
      }

      case "getPayments": {
        const table = paymentsTable_();
        let query = null;
        if (e.parameter.period) query = (query || table).where("PeriodLabel", "=", e.parameter.period);
        if (e.parameter.status) query = (query || table).where("Status", "=", e.parameter.status);
        if (e.parameter.contractId) query = (query || table).where("ContractID", "=", e.parameter.contractId);
        const result = query ? query.get() : table.findAll();
        return jsonResponse_(withComputedOverdue_(result));
      }

      case "getDashboardSummary":
        return jsonResponse_({ success: true, data: buildDashboardSummary_() });

      default:
        return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ຮູ້ຈັກ action: " + action });
    }
  } catch (err) {
    return errorResponse_(err);
  }
}

function doPost(e) {
  try {
    const body = e.postData && e.postData.contents ? JSON.parse(e.postData.contents) : {};
    const action = (e.parameter && e.parameter.action) || body.action;

    switch (action) {
      case "addTenant":
        return jsonResponse_(addTenant_(body));

      case "updateTenant": {
        const tenant = findOneWhere_(tenantsTable_(), "TenantID", body.TenantID);
        if (!tenant) return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ພົບຜູ້ເຊົ່ານີ້" });
        return jsonResponse_(tenantsTable_().update(tenant.id, stripKeys_(body, ["TenantID", "action"])));
      }

      case "moveOutTenant":
        return jsonResponse_(moveOutTenant_(body.TenantID));

      case "createContract":
        return jsonResponse_(createContract_(body));

      case "recordPayment":
        return jsonResponse_(recordPayment_(body));

      case "updateRoomStatus": {
        const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
        if (!room) return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" });
        return jsonResponse_(roomsTable_().update(room.id, { Status: body.Status }));
      }

      default:
        return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ຮູ້ຈັກ action: " + action });
    }
  } catch (err) {
    return errorResponse_(err);
  }
}
