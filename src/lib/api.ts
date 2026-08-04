import axios from "axios";
import type {
  ApiResult,
  Contract,
  DashboardSummary,
  Payment,
  RevenueTrendPoint,
  Room,
  Tenant,
} from "../types";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export class ApiError extends Error {
  type: string;
  errors?: Array<{ field: string; message: string }>;

  constructor(type: string, message: string, errors?: Array<{ field: string; message: string }>) {
    super(message);
    this.type = type;
    this.errors = errors;
  }
}

function unwrap<T>(result: ApiResult<T>): T {
  if (!result.success) {
    throw new ApiError(result.type, result.error, result.errors);
  }
  return result.data;
}

async function get<T>(action: string, params?: Record<string, string | undefined>): Promise<T> {
  const { data } = await client.get<ApiResult<T>>("", { params: { action, ...params } });
  return unwrap(data);
}

// GAS Web App ບໍ່ຮອງຮັບ CORS preflight ດີ — ສົ່ງ body ເປັນ text/plain ເພື່ອບໍ່ໃຫ້ browser ສົ່ງ OPTIONS ກ່ອນ
async function post<T>(action: string, body: Record<string, unknown>): Promise<T> {
  const { data } = await client.post<ApiResult<T>>(
    "",
    JSON.stringify({ action, ...body }),
    {
      params: { action },
      headers: { "Content-Type": "text/plain;charset=utf-8" },
    }
  );
  return unwrap(data);
}

export const api = {
  getRooms: () => get<Room[]>("getRooms"),
  getTenants: (roomId?: string) => get<Tenant[]>("getTenants", { roomId }),
  getContracts: (filters?: { roomId?: string; tenantId?: string }) =>
    get<Contract[]>("getContracts", filters),
  getPayments: (filters?: { period?: string; status?: string; contractId?: string }) =>
    get<Payment[]>("getPayments", filters),
  getDashboardSummary: () => get<DashboardSummary>("getDashboardSummary"),
  getRevenueTrend: (months = 6) => get<RevenueTrendPoint[]>("getRevenueTrend", { months: String(months) }),

  addRoom: (data: Omit<Room, "id" | "RoomID" | "Status">) => post<Room>("addRoom", data),
  updateRoom: (
    roomId: string,
    data: Partial<Pick<Room, "RoomNo" | "Type" | "MonthlyPrice" | "YearlyPrice" | "Note">>
  ) => post<Room>("updateRoom", { RoomID: roomId, ...data }),
  deleteRoom: (roomId: string) => post<{ id: string }>("deleteRoom", { RoomID: roomId }),

  addTenant: (data: Omit<Tenant, "id" | "TenantID" | "Status">) =>
    post<Tenant>("addTenant", data),
  updateTenant: (tenantId: string, data: Partial<Tenant>) =>
    post<Tenant>("updateTenant", { TenantID: tenantId, ...data }),
  moveOutTenant: (tenantId: string) =>
    post<Tenant>("moveOutTenant", { TenantID: tenantId }),
  deleteTenant: (tenantId: string) => post<{ id: string }>("deleteTenant", { TenantID: tenantId }),

  createContract: (data: Omit<Contract, "id" | "ContractID" | "Status">) =>
    post<{ contract: Contract; payments: Payment[] }>("createContract", data),
  updateContract: (
    contractId: string,
    data: Partial<Pick<Contract, "RentAmount" | "EndDate" | "Deposit" | "Status">>
  ) => post<Contract>("updateContract", { ContractID: contractId, ...data }),
  deleteContract: (contractId: string) =>
    post<{ id: string }>("deleteContract", { ContractID: contractId }),

  recordPayment: (paymentIds: string[], paidDate?: string) =>
    post<Payment[]>("recordPayment", { paymentIds, PaidDate: paidDate }),
  unpayPayment: (paymentId: string) => post<Payment>("unpayPayment", { PaymentID: paymentId }),
  updatePayment: (paymentId: string, data: Partial<Pick<Payment, "Amount" | "DueDate">>) =>
    post<Payment>("updatePayment", { PaymentID: paymentId, ...data }),
  deletePayment: (paymentId: string) =>
    post<{ id: string }>("deletePayment", { PaymentID: paymentId }),

  updateRoomStatus: (roomId: string, status: Room["Status"]) =>
    post<Room>("updateRoomStatus", { RoomID: roomId, Status: status }),
};
