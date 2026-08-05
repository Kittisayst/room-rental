export type RoomStatus = "ຫວ່າງ" | "ມີຄົນເຊົ່າ" | "ສ້ອມແປງ";
export type TenantStatus = "ພັກຢູ່" | "ຍ້າຍອອກແລ້ວ";
export type Gender = "ຊາຍ" | "ຍິງ";
export type RentType = "ລາຍເດືອນ" | "ລາຍປີ";
export type ContractStatus = "ໃຊ້ງານ" | "ໝົດອາຍຸ" | "ຍົກເລີກ";
export type PaymentStatus = "ຄ້າງ" | "ຈ່າຍແລ້ວ" | "ເກີນກຳນົດ";

export interface Room {
  id: string;
  RoomID: string;
  RoomNo: string;
  Type?: string;
  MonthlyPrice: number;
  YearlyPrice?: number;
  Status: RoomStatus;
  Note?: string;
  Description?: string;
  Images?: string;
}

export interface Tenant {
  id: string;
  TenantID: string;
  Name: string;
  Phone: string;
  IDCard?: string;
  RoomID: string;
  MoveInDate: string;
  Status: TenantStatus;
  Gender?: Gender;
  DateOfBirth?: string;
  Nationality?: string;
}

export interface Contract {
  id: string;
  ContractID: string;
  TenantID: string;
  RoomID: string;
  RentType: RentType;
  StartDate: string;
  EndDate: string;
  Deposit?: number;
  RentAmount: number;
  Status: ContractStatus;
}

export interface Payment {
  id: string;
  PaymentID: string;
  ContractID: string;
  PeriodLabel: string;
  DueDate: string;
  Amount: number;
  PaidDate?: string;
  PaidAmount?: number;
  Status: PaymentStatus;
}

export interface PublicRoom {
  RoomID: string;
  RoomNo: string;
  Type?: string;
  MonthlyPrice: number;
  YearlyPrice?: number;
  Description?: string;
  Images?: string;
}

export interface SiteConfig {
  WhatsAppNumber: string;
  LocationAddress: string;
  LocationHours: string;
  // ຄຳຄົ້ນຫາ/ພິກັດສຳລັບ Google Maps ເຊັ່ນ "Vientiane, Laos" ຫຼື ທີ່ຢູ່ເຕັມ — ໃຊ້ສ້າງທັງ embed ແລະ ລິ້ງນຳທາງ
  LocationQuery: string;
}

export interface RevenueTrendPoint {
  period: string;
  revenue: number;
}

export interface DashboardSummary {
  rooms: {
    total: number;
    "ຫວ່າງ": number;
    "ມີຄົນເຊົ່າ": number;
    "ສ້ອມແປງ": number;
  };
  monthlyRevenue: number;
  pending: { count: number; amount: number };
  overdue: { count: number; amount: number };
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  type: string;
  error: string;
  errors?: Array<{ field: string; message: string }>;
}

export type ApiResult<T> = ApiSuccess<T> | ApiError;
