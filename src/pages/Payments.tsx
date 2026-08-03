import { useState } from "react";
import { App, Button, DatePicker, Select, Space, Table, Tag, Typography } from "antd";
import { usePayments, useRecordPayment } from "../hooks/usePayments";
import { ErrorState } from "../components/Feedback";
import type { Payment, PaymentStatus } from "../types";

const { Title } = Typography;

const statusColor: Record<PaymentStatus, string> = {
  "ຄ້າງ": "warning",
  "ຈ່າຍແລ້ວ": "success",
  "ເກີນກຳນົດ": "error",
};

export function Payments() {
  const { message } = App.useApp();
  const [period, setPeriod] = useState<string | undefined>();
  const [status, setStatus] = useState<string | undefined>();
  const [selected, setSelected] = useState<string[]>([]);

  const payments = usePayments({ period, status });
  const recordPayment = useRecordPayment();

  const payNow = async () => {
    if (!selected.length) return;
    try {
      await recordPayment.mutateAsync({ paymentIds: selected });
      message.success(`ບັນທຶກຈ່າຍແລ້ວ ${selected.length} ໃບ`);
      setSelected([]);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const columns = [
    { title: "ງວດ", dataIndex: "PeriodLabel", key: "PeriodLabel" },
    { title: "ສັນຍາ", dataIndex: "ContractID", key: "ContractID" },
    { title: "ວັນຄົບກຳນົດ", dataIndex: "DueDate", key: "DueDate" },
    {
      title: "ຍອດ",
      dataIndex: "Amount",
      key: "Amount",
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (s: PaymentStatus) => <Tag color={statusColor[s]}>{s}</Tag>,
    },
  ];

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ບິນ / ການຊຳລະ
        </Title>
        <Space wrap>
          <DatePicker
            picker="month"
            placeholder="ທຸກເດືອນ"
            onChange={(date) => setPeriod(date ? date.format("YYYY-MM") : undefined)}
          />
          <Select
            placeholder="ທຸກສະຖານະ"
            allowClear
            style={{ width: 140 }}
            value={status}
            onChange={setStatus}
            options={[
              { value: "ຄ້າງ", label: "ຄ້າງ" },
              { value: "ຈ່າຍແລ້ວ", label: "ຈ່າຍແລ້ວ" },
              { value: "ເກີນກຳນົດ", label: "ເກີນກຳນົດ" },
            ]}
          />
        </Space>
      </div>

      {selected.length > 0 && (
        <Space style={{ marginBottom: 12 }}>
          <span>ເລືອກແລ້ວ {selected.length} ໃບ</span>
          <Button type="primary" loading={recordPayment.isPending} onClick={payNow}>
            ບັນທຶກຈ່າຍແລ້ວ
          </Button>
        </Space>
      )}

      {payments.isError && <ErrorState error={payments.error} />}
      <Table
        rowKey="PaymentID"
        columns={columns}
        dataSource={payments.data}
        loading={payments.isLoading}
        pagination={false}
        scroll={{ x: true }}
        rowSelection={{
          selectedRowKeys: selected,
          onChange: (keys) => setSelected(keys as string[]),
          getCheckboxProps: (record: Payment) => ({ disabled: record.Status === "ຈ່າຍແລ້ວ" }),
        }}
      />
    </>
  );
}
