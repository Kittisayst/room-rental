import { useEffect, useRef, useState } from "react";
import {
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Empty,
  Form,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  theme,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useReactToPrint } from "react-to-print";
import {
  usePayments,
  useRecordPayment,
  useUnpayPayment,
  useUpdatePayment,
  useDeletePayment,
} from "../hooks/usePayments";
import { useContracts } from "../hooks/useContracts";
import { useTenants } from "../hooks/useTenants";
import { useRooms } from "../hooks/useRooms";
import { CardSkeleton, ErrorState, TableSkeleton } from "../components/Feedback";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePagination, DEFAULT_PAGE_SIZE } from "../hooks/usePagination";
import { paymentStatusColors } from "../lib/statusColors";
import { formatKip } from "../lib/format";
import { DATE_FORMAT, formatDate, formatPeriod } from "../lib/date";
import { exportToExcel } from "../lib/excel";
import { PrintableTable } from "../components/print/PrintableTable";
import { ReceiptDocument } from "../components/print/ReceiptDocument";
import { BillDocument } from "../components/print/BillDocument";
import type { Payment, PaymentStatus } from "../types";

const { Title, Text } = Typography;

interface PaymentEditFormValues {
  Amount: number;
  DueDate: dayjs.Dayjs;
}

export function Payments() {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const [period, setPeriod] = useState<string | undefined>();
  // ຄ່າເລີ່ມຕົ້ນສະແດງ "ຄ້າງ" — Backend filter ນີ້ຮວມເອົາງວດທີ່ສະແດງເປັນ "ເກີນກຳນົດ" ນຳ
  // (ໃນ Sheet ຄ່າ Status ບໍ່ເຄີຍເປັນ "ເກີນກຳນົດ" ຈິງ, ມັນຄິດຄືນຕອນອ່ານຈາກ DueDate ທີ່ຜ່ານມາ)
  const [status, setStatus] = useState<string | undefined>("ຄ້າງ");
  const [selected, setSelected] = useState<string[]>([]);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [billPayment, setBillPayment] = useState<Payment | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [editForm] = Form.useForm<PaymentEditFormValues>();
  const isMobile = useIsMobile();

  const payments = usePayments({ period, status });
  const recordPayment = useRecordPayment();
  const unpayPayment = useUnpayPayment();
  const updatePayment = useUpdatePayment();
  const deletePayment = useDeletePayment();
  const contracts = useContracts();
  const tenants = useTenants();
  const rooms = useRooms();
  const { page, setPage, pageSize, total, paged } = usePagination(payments.data);

  useEffect(() => {
    setPage(1);
  }, [period, status, setPage]);

  const listPrintRef = useRef<HTMLDivElement>(null);
  const printList = useReactToPrint({ contentRef: listPrintRef, documentTitle: "ລາຍງານບິນ" });

  const receiptPrintRef = useRef<HTMLDivElement>(null);
  const printReceipt = useReactToPrint({
    contentRef: receiptPrintRef,
    documentTitle: receiptPayment ? `receipt-${receiptPayment.PaymentID}` : "receipt",
    onAfterPrint: () => setReceiptPayment(null),
  });

  const billPrintRef = useRef<HTMLDivElement>(null);
  const printBill = useReactToPrint({
    contentRef: billPrintRef,
    documentTitle: billPayment ? `bill-${billPayment.PaymentID}` : "bill",
    onAfterPrint: () => setBillPayment(null),
  });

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

  const toggleSelect = (id: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...prev, id] : prev.filter((k) => k !== id)));
  };

  const handleExport = () => {
    const rows = (payments.data ?? []).map((p) => ({
      ງວດ: formatPeriod(p.PeriodLabel),
      ສັນຍາ: p.ContractID,
      ວັນຄົບກຳນົດ: formatDate(p.DueDate),
      ຍອດ: p.Amount,
      ວັນທີ່ຈ່າຍ: p.PaidDate ? formatDate(p.PaidDate) : "-",
      ຍອດຈ່າຍຈິງ: p.PaidAmount ?? "-",
      ສະຖານະ: p.Status,
    }));
    exportToExcel("ບິນ", "ບິນ", rows);
  };

  const handleUnpay = async (paymentId: string) => {
    try {
      await unpayPayment.mutateAsync(paymentId);
      message.success("ຍົກເລີກການຈ່າຍສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const openEditModal = (payment: Payment) => {
    editForm.setFieldsValue({
      Amount: payment.Amount,
      DueDate: dayjs(payment.DueDate),
    });
    setEditingPayment(payment);
  };

  const onSubmitEdit = async (values: PaymentEditFormValues) => {
    if (!editingPayment) return;
    try {
      await updatePayment.mutateAsync({
        paymentId: editingPayment.PaymentID,
        data: { Amount: values.Amount, DueDate: values.DueDate.format("YYYY-MM-DD") },
      });
      message.success("ແກ້ໄຂບິນສຳເລັດ");
      setEditingPayment(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleDelete = async (paymentId: string) => {
    try {
      await deletePayment.mutateAsync(paymentId);
      message.success("ລຶບບິນສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handlePrintReceipt = (payment: Payment) => {
    setReceiptPayment(payment);
    // ລໍຖ້າ state render ຄ່າໃສ່ hidden receipt div ກ່ອນຄ່ອຍສັ່ງພິມ
    requestAnimationFrame(() => printReceipt());
  };

  const receiptContract = receiptPayment ? contracts.data?.find((c) => c.ContractID === receiptPayment.ContractID) : undefined;
  const receiptTenant = receiptContract ? tenants.data?.find((t) => t.TenantID === receiptContract.TenantID) : undefined;
  const receiptRoom = receiptContract ? rooms.data?.find((r) => r.RoomID === receiptContract.RoomID) : undefined;

  const handlePrintBill = (payment: Payment) => {
    setBillPayment(payment);
    // ລໍຖ້າ state render ຄ່າໃສ່ hidden bill div ກ່ອນຄ່ອຍສັ່ງພິມ
    requestAnimationFrame(() => printBill());
  };

  const billContract = billPayment ? contracts.data?.find((c) => c.ContractID === billPayment.ContractID) : undefined;
  const billTenant = billContract ? tenants.data?.find((t) => t.TenantID === billContract.TenantID) : undefined;
  const billRoom = billContract ? rooms.data?.find((r) => r.RoomID === billContract.RoomID) : undefined;

  const columns = [
    {
      title: "ງວດ",
      dataIndex: "PeriodLabel",
      key: "PeriodLabel",
      render: (v: string) => formatPeriod(v),
    },
    { title: "ສັນຍາ", dataIndex: "ContractID", key: "ContractID" },
    {
      title: "ວັນຄົບກຳນົດ",
      dataIndex: "DueDate",
      key: "DueDate",
      render: (v: string) => formatDate(v),
    },
    {
      title: "ຍອດ",
      dataIndex: "Amount",
      key: "Amount",
      render: (v: number) => formatKip(v),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (s: PaymentStatus) => <Tag color={paymentStatusColors[s]}>{s}</Tag>,
    },
    {
      title: "",
      key: "actions",
      render: (_: unknown, record: Payment) =>
        record.Status === "ຈ່າຍແລ້ວ" ? (
          <Space size={4}>
            <Button type="link" onClick={() => handlePrintBill(record)}>
              ພິມບິນ
            </Button>
            <Button type="link" onClick={() => handlePrintReceipt(record)}>
              ພິມໃບຮັບເງິນ
            </Button>
            <Popconfirm
              title="ຢືນຢັນການຍົກເລີກການຈ່າຍ"
              description="ປ່ຽນບິນນີ້ກັບຄືນເປັນ 'ຄ້າງ'?"
              okText="ຍົກເລີກການຈ່າຍ"
              cancelText="ຍົກເລີກ"
              okButtonProps={{ danger: true }}
              onConfirm={() => handleUnpay(record.PaymentID)}
            >
              <Button danger type="link" loading={unpayPayment.isPending}>
                ຍົກເລີກການຈ່າຍ
              </Button>
            </Popconfirm>
          </Space>
        ) : (
          <Space size={4}>
            <Button type="link" onClick={() => handlePrintBill(record)}>
              ພິມບິນ
            </Button>
            <Button type="link" onClick={() => openEditModal(record)}>
              ແກ້ໄຂ
            </Button>
            <Popconfirm
              title="ຢືນຢັນການລຶບບິນ"
              description={`ລຶບບິນງວດ ${formatPeriod(record.PeriodLabel)} ອອກຖາວອນ?`}
              okText="ລຶບ"
              cancelText="ຍົກເລີກ"
              okButtonProps={{ danger: true }}
              onConfirm={() => handleDelete(record.PaymentID)}
            >
              <Button danger type="link" loading={deletePayment.isPending}>
                ລຶບ
              </Button>
            </Popconfirm>
          </Space>
        ),
    },
  ];

  const printColumns = [
    { title: "ງວດ", render: (p: Payment) => formatPeriod(p.PeriodLabel) },
    { title: "ສັນຍາ", render: (p: Payment) => p.ContractID },
    { title: "ວັນຄົບກຳນົດ", render: (p: Payment) => formatDate(p.DueDate) },
    { title: "ຍອດ", render: (p: Payment) => formatKip(p.Amount) },
    { title: "ສະຖານະ", render: (p: Payment) => p.Status },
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

      <Space wrap style={{ marginBottom: 16 }}>
        <Button onClick={handleExport}>ດາວໂຫຼດ Excel</Button>
        <Button onClick={() => printList()}>ພິມລາຍງານ</Button>
      </Space>

      {selected.length > 0 && (
        <Space style={{ marginBottom: 12 }}>
          <span>ເລືອກແລ້ວ {selected.length} ໃບ</span>
          <Button type="primary" loading={recordPayment.isPending} onClick={payNow}>
            ບັນທຶກຈ່າຍແລ້ວ
          </Button>
        </Space>
      )}

      {payments.isError && <ErrorState error={payments.error} />}

      {isMobile ? (
        payments.isLoading && !payments.data ? (
          <CardSkeleton count={4} />
        ) : payments.data && payments.data.length > 0 ? (
          <>
          <Space orientation="vertical" size={10} style={{ width: "100%" }}>
            {paged.map((p) => {
              const paid = p.Status === "ຈ່າຍແລ້ວ";
              return (
                <Card key={p.PaymentID} size="small">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <Space align="start">
                      <Checkbox
                        checked={selected.includes(p.PaymentID)}
                        disabled={paid}
                        onChange={(e) => toggleSelect(p.PaymentID, e.target.checked)}
                      />
                      <div>
                        <div style={{ fontSize: 16, fontWeight: 600 }}>{formatPeriod(p.PeriodLabel)}</div>
                        <Text type="secondary">ສັນຍາ {p.ContractID}</Text>
                      </div>
                    </Space>
                    <Tag color={paymentStatusColors[p.Status]}>{p.Status}</Tag>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, flexWrap: "wrap", gap: 4 }}>
                    <Text type="secondary">ຄົບກຳນົດ {formatDate(p.DueDate)}</Text>
                    <Text type="secondary">{formatKip(p.Amount)}</Text>
                  </div>
                  <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                    {paid ? (
                      <>
                        <Button onClick={() => handlePrintBill(p)}>ພິມບິນ</Button>
                        <Button onClick={() => handlePrintReceipt(p)}>ພິມໃບຮັບເງິນ</Button>
                        <Popconfirm
                          title="ຢືນຢັນການຍົກເລີກການຈ່າຍ"
                          description="ປ່ຽນບິນນີ້ກັບຄືນເປັນ 'ຄ້າງ'?"
                          okText="ຍົກເລີກການຈ່າຍ"
                          cancelText="ຍົກເລີກ"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleUnpay(p.PaymentID)}
                        >
                          <Button danger loading={unpayPayment.isPending}>
                            ຍົກເລີກການຈ່າຍ
                          </Button>
                        </Popconfirm>
                      </>
                    ) : (
                      <>
                        <Button onClick={() => handlePrintBill(p)}>ພິມບິນ</Button>
                        <Button onClick={() => openEditModal(p)}>ແກ້ໄຂ</Button>
                        <Popconfirm
                          title="ຢືນຢັນການລຶບບິນ"
                          description={`ລຶບບິນງວດ ${formatPeriod(p.PeriodLabel)} ອອກຖາວອນ?`}
                          okText="ລຶບ"
                          cancelText="ຍົກເລີກ"
                          okButtonProps={{ danger: true }}
                          onConfirm={() => handleDelete(p.PaymentID)}
                        >
                          <Button danger loading={deletePayment.isPending}>
                            ລຶບ
                          </Button>
                        </Popconfirm>
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </Space>
          {total > pageSize && (
            <div style={{ textAlign: "center", marginTop: 16 }}>
              <Pagination current={page} pageSize={pageSize} total={total} onChange={setPage} />
            </div>
          )}
          </>
        ) : (
          <Empty description="ບໍ່ພົບຂໍ້ມູນການຊຳລະ" />
        )
      ) : payments.isLoading && !payments.data ? (
        <TableSkeleton columns={columns.length} />
      ) : (
        <Table
          rowKey="PaymentID"
          columns={columns}
          dataSource={payments.data}
          loading={payments.isLoading}
          pagination={{ pageSize: DEFAULT_PAGE_SIZE }}
          scroll={{ x: "max-content" }}
          rowSelection={{
            selectedRowKeys: selected,
            onChange: (keys) => setSelected(keys as string[]),
            getCheckboxProps: (record: Payment) => ({ disabled: record.Status === "ຈ່າຍແລ້ວ" }),
          }}
        />
      )}

      <Modal
        title={editingPayment ? `ແກ້ໄຂບິນ ${formatPeriod(editingPayment.PeriodLabel)}` : "ແກ້ໄຂບິນ"}
        open={!!editingPayment}
        onCancel={() => setEditingPayment(null)}
        onOk={() => editForm.submit()}
        confirmLoading={updatePayment.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        {editingPayment && (
          <div style={{ marginBottom: 16, color: token.colorTextSecondary, fontSize: 13 }}>
            ສັນຍາ {editingPayment.ContractID} · ງວດ {formatPeriod(editingPayment.PeriodLabel)}
          </div>
        )}
        <Form form={editForm} layout="vertical" onFinish={onSubmitEdit}>
          <Form.Item name="Amount" label="ຍອດ" rules={[{ required: true, message: "ກະລຸນາລະບຸຍອດ" }]}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="DueDate" label="ວັນຄົບກຳນົດ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນຄົບກຳນົດ" }]}>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
        </Form>
      </Modal>

      <div style={{ display: "none" }}>
        <div ref={listPrintRef}>
          <PrintableTable title="ລາຍງານບິນ / ການຊຳລະ" columns={printColumns} rows={payments.data ?? []} />
        </div>
        <div ref={receiptPrintRef}>
          {receiptPayment && (
            <ReceiptDocument payment={receiptPayment} tenant={receiptTenant} room={receiptRoom} />
          )}
        </div>
        <div ref={billPrintRef}>
          {billPayment && <BillDocument payment={billPayment} tenant={billTenant} room={billRoom} />}
        </div>
      </div>
    </>
  );
}
