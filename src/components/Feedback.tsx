import { Alert, Card, Skeleton, Space, Spin, theme } from "antd";
import { ApiError } from "../lib/api";

export function LoadingState({ label = "ກຳລັງໂຫຼດຂໍ້ມູນ..." }: { label?: string }) {
  const { token } = theme.useToken();
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        padding: "48px 0",
      }}
    >
      <Spin size="large" />
      <span style={{ color: token.colorTextSecondary, fontSize: 13 }}>{label}</span>
    </div>
  );
}

export function TableSkeleton({ columns = 5, rows = 5 }: { columns?: number; rows?: number }) {
  const { token } = theme.useToken();
  return (
    <div style={{ border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 8, overflow: "hidden" }}>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={r}
          style={{
            display: "flex",
            gap: 16,
            padding: "14px 16px",
            borderBottom: r < rows - 1 ? `1px solid ${token.colorBorderSecondary}` : undefined,
          }}
        >
          {Array.from({ length: columns }).map((__, c) => (
            <Skeleton.Input key={c} active size="small" style={{ flex: 1, minWidth: 0 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <Space orientation="vertical" size={10} style={{ width: "100%" }}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} size="small">
          <Skeleton active paragraph={{ rows: 2 }} title={{ width: "40%" }} />
        </Card>
      ))}
    </Space>
  );
}

export function ErrorState({ error }: { error: unknown }) {
  const message =
    error instanceof ApiError
      ? error.message
      : "ເກີດຂໍ້ຜິດພາດ ບໍ່ສາມາດເຊື່ອມຕໍ່ຂໍ້ມູນໄດ້ ກະລຸນາລອງໃໝ່ພາຍຫຼັງ";
  return <Alert type="error" showIcon message={message} />;
}
