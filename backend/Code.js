// action ໃນລາຍການນີ້ບໍ່ຕ້ອງການ token — ທຸກ action ອື່ນຕ້ອງຜ່ານ requireAuth_ ກ່ອນ
const PUBLIC_ACTIONS_ = ["login", "logout", "getPublicRooms", "getConfig"];

function authErrorResponse_() {
  return { success: false, type: "AuthError", error: "ກະລຸນາເຂົ້າສູ່ລະບົບ" };
}

function doGet(e) {
  try {
    const action = e.parameter.action;

    if (PUBLIC_ACTIONS_.indexOf(action) === -1 && !requireAuth_(e.parameter.token)) {
      return jsonResponse_(authErrorResponse_());
    }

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

      case "getRevenueTrend": {
        const months = e.parameter.months ? parseInt(e.parameter.months, 10) : 6;
        return jsonResponse_({ success: true, data: buildRevenueTrend_(months) });
      }

      case "getPublicRooms":
        return jsonResponse_(getPublicRooms_());

      case "getConfig":
        return jsonResponse_(getSiteConfig_());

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
    const token = (e.parameter && e.parameter.token) || body.token;

    if (PUBLIC_ACTIONS_.indexOf(action) === -1 && !requireAuth_(token)) {
      return jsonResponse_(authErrorResponse_());
    }

    switch (action) {
      case "login":
        return jsonResponse_(login_(body));

      case "logout":
        return jsonResponse_(logout_(token));

      case "addRoom":
        return jsonResponse_(addRoom_(body));

      case "addTenant":
        return jsonResponse_(addTenant_(body));

      case "updateTenant": {
        const tenant = findOneWhere_(tenantsTable_(), "TenantID", body.TenantID);
        if (!tenant) return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ພົບຜູ້ເຊົ່ານີ້" });
        return jsonResponse_(tenantsTable_().update(tenant.id, stripKeys_(body, ["TenantID", "action"])));
      }

      case "moveOutTenant":
        return jsonResponse_(moveOutTenant_(body.TenantID));

      case "deleteTenant":
        return jsonResponse_(deleteTenant_(body.TenantID));

      case "createContract":
        return jsonResponse_(createContract_(body));

      case "updateContract":
        return jsonResponse_(updateContract_(body));

      case "deleteContract":
        return jsonResponse_(deleteContract_(body.ContractID));

      case "recordPayment":
        return jsonResponse_(recordPayment_(body));

      case "unpayPayment":
        return jsonResponse_(unpayPayment_(body.PaymentID));

      case "updatePayment":
        return jsonResponse_(updatePayment_(body));

      case "deletePayment":
        return jsonResponse_(deletePayment_(body.PaymentID));

      case "updateRoomStatus": {
        const room = findOneWhere_(roomsTable_(), "RoomID", body.RoomID);
        if (!room) return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ພົບຫ້ອງນີ້" });
        return jsonResponse_(roomsTable_().update(room.id, { Status: body.Status }));
      }

      case "updateRoom":
        return jsonResponse_(updateRoom_(body));

      case "deleteRoom":
        return jsonResponse_(deleteRoom_(body.RoomID));

      case "uploadRoomImage":
        return jsonResponse_(uploadRoomImage_(body));

      case "deleteRoomImage":
        return jsonResponse_(deleteRoomImage_(body));

      case "updateConfig":
        return jsonResponse_(updateSiteConfig_(body));

      default:
        return jsonResponse_({ success: false, type: "NotFoundError", error: "ບໍ່ຮູ້ຈັກ action: " + action });
    }
  } catch (err) {
    return errorResponse_(err);
  }
}
