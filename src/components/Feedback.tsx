import { Alert, Spin } from "antd";
import { ApiError } from "../lib/api";

export function LoadingState({ label = "ກຳລັງໂຫຼດຂໍ້ມູນ..." }: { label?: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "48px 0" }}>
      <Spin description={label}>
        <div style={{ width: 1, height: 40 }} />
      </Spin>
    </div>
  );
}

export function ErrorState({ error }: { error: unknown }) {
  const message =
    error instanceof ApiError
      ? error.message
      : "ເກີດຂໍ້ຜິດພາດ ບໍ່ສາມາດເຊື່ອມຕໍ່ຂໍ້ມູນໄດ້ ກະລຸນາລອງໃໝ່ພາຍຫຼັງ";
  return <Alert type="error" showIcon message={message} />;
}
