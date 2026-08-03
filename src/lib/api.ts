import axios from "axios";
import type {
  ApiResult,
  Contract,
  DashboardSummary,
  Payment,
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

  addTenant: (data: Omit<Tenant, "id" | "TenantID" | "Status">) =>
    post<Tenant>("addTenant", data),
  updateTenant: (tenantId: string, data: Partial<Tenant>) =>
    post<Tenant>("updateTenant", { TenantID: tenantId, ...data }),
  moveOutTenant: (tenantId: string) =>
    post<Tenant>("moveOutTenant", { TenantID: tenantId }),

  createContract: (data: Omit<Contract, "id" | "ContractID" | "Status">) =>
    post<{ contract: Contract; payments: Payment[] }>("createContract", data),

  recordPayment: (paymentIds: string[], paidDate?: string) =>
    post<Payment[]>("recordPayment", { paymentIds, PaidDate: paidDate }),

  updateRoomStatus: (roomId: string, status: Room["Status"]) =>
    post<Room>("updateRoomStatus", { RoomID: roomId, Status: status }),
};
