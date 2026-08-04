import { theme } from "antd";
import type { ContractStatus, PaymentStatus, RoomStatus, TenantStatus } from "../types";

type SemanticKey = "success" | "error" | "warning" | "default";

const roomStatusSemantic: Record<RoomStatus, SemanticKey> = {
  "ຫວ່າງ": "success",
  "ມີຄົນເຊົ່າ": "error",
  "ສ້ອມແປງ": "warning",
};

const tenantStatusSemantic: Record<TenantStatus, SemanticKey> = {
  "ພັກຢູ່": "success",
  "ຍ້າຍອອກແລ້ວ": "default",
};

const contractStatusSemantic: Record<ContractStatus, SemanticKey> = {
  "ໃຊ້ງານ": "success",
  "ໝົດອາຍຸ": "default",
  "ຍົກເລີກ": "error",
};

// AntD Tag `color` ຮັບ keyword ນີ້ໄດ້ໂດຍກົງ ແລະ resolve ຜ່ານ theme token ອັດຕະໂນມັດ — ຮອງຮັບ dark mode ໃນຕົວຢູ່ແລ້ວ
export const paymentStatusColors: Record<PaymentStatus, string> = {
  "ຄ້າງ": "warning",
  "ຈ່າຍແລ້ວ": "success",
  "ເກີນກຳນົດ": "error",
};

// ອ່ານສີຈາກ semantic token ຂອງ ConfigProvider theme ປັດຈຸບັນ (light/dark) ແທນ hex ຄົງທີ່
// ເພື່ອໃຫ້ສີສະຖານະປັບຕາມ dark mode ໄດ້ອັດຕະໂນມັດ, ບໍ່ຕ້ອງ maintain ສີ 2 ຊຸດແຍກກັນ.
// ນີ້ຄື single source of truth ດຽວສຳລັບສີສະຖານະຫ້ອງ/ຜູ້ເຊົ່າ/ສັນຍາທົ່ວແອັບ.
export function useStatusColors() {
  const { token } = theme.useToken();

  const palette: Record<SemanticKey, { bg: string; border: string; text: string }> = {
    success: { bg: token.colorSuccessBg, border: token.colorSuccessBorder, text: token.colorSuccessText },
    error: { bg: token.colorErrorBg, border: token.colorErrorBorder, text: token.colorErrorText },
    warning: { bg: token.colorWarningBg, border: token.colorWarningBorder, text: token.colorWarningText },
    default: { bg: token.colorFillTertiary, border: token.colorBorder, text: token.colorTextSecondary },
  };

  return {
    room: (status: RoomStatus) => palette[roomStatusSemantic[status]],
    tenant: (status: TenantStatus) => palette[tenantStatusSemantic[status]].border,
    contract: (status: ContractStatus) => palette[contractStatusSemantic[status]].border,
  };
}
