import { useRef, useState } from "react";
import {
  App,
  Button,
  Card,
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
import { useContracts, useCreateContract, useDeleteContract, useUpdateContract } from "../hooks/useContracts";
import { useRooms } from "../hooks/useRooms";
import { useTenants } from "../hooks/useTenants";
import { CardSkeleton, ErrorState, TableSkeleton } from "../components/Feedback";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePagination, DEFAULT_PAGE_SIZE } from "../hooks/usePagination";
import { useStatusColors } from "../lib/statusColors";
import { formatKip } from "../lib/format";
import { DATE_FORMAT, formatDate } from "../lib/date";
import { PrintableTable } from "../components/print/PrintableTable";
import { ContractDocument } from "../components/print/ContractDocument";
import type { Contract } from "../types";

const { Title, Text } = Typography;

interface ContractFormValues {
  RoomID: string;
  TenantID: string;
  RentType: Contract["RentType"];
  RentAmount: number;
  StartDate: dayjs.Dayjs;
  EndDate: dayjs.Dayjs;
  Deposit?: number;
}

interface ContractEditFormValues {
  RentAmount: number;
  EndDate: dayjs.Dayjs;
  Deposit?: number;
  Status: Contract["Status"];
}

export function Contracts() {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const statusColors = useStatusColors();
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm<ContractFormValues>();
  const [editForm] = Form.useForm<ContractEditFormValues>();
  const isMobile = useIsMobile();

  const [printContract, setPrintContract] = useState<Contract | null>(null);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);

  const contracts = useContracts();
  const rooms = useRooms();
  const createContract = useCreateContract();
  const updateContract = useUpdateContract();
  const deleteContract = useDeleteContract();
  const allTenants = useTenants();

  const roomId = Form.useWatch("RoomID", form);
  const tenants = useTenants(roomId || undefined);

  const occupiedRooms = rooms.data?.filter((r) => r.Status === "ມີຄົນເຊົ່າ") ?? [];
  const activeTenants = tenants.data?.filter((t) => t.Status === "ພັກຢູ່") ?? [];
  const { page, setPage, pageSize, total, paged } = usePagination(contracts.data);

  const listPrintRef = useRef<HTMLDivElement>(null);
  const printList = useReactToPrint({ contentRef: listPrintRef, documentTitle: "ລາຍງານສັນຍາ" });

  const contractPrintRef = useRef<HTMLDivElement>(null);
  const printContractDoc = useReactToPrint({
    contentRef: contractPrintRef,
    documentTitle: printContract ? `contract-${printContract.ContractID}` : "contract",
    onAfterPrint: () => setPrintContract(null),
  });

  const handlePrintContract = (contract: Contract) => {
    setPrintContract(contract);
    requestAnimationFrame(() => printContractDoc());
  };

  const printContractTenant = printContract ? allTenants.data?.find((t) => t.TenantID === printContract.TenantID) : undefined;
  const printContractRoom = printContract ? rooms.data?.find((r) => r.RoomID === printContract.RoomID) : undefined;

  const openEditModal = (contract: Contract) => {
    editForm.setFieldsValue({
      RentAmount: contract.RentAmount,
      EndDate: dayjs(contract.EndDate),
      Deposit: contract.Deposit,
      Status: contract.Status,
    });
    setEditingContract(contract);
  };

  const onSubmitEdit = async (values: ContractEditFormValues) => {
    if (!editingContract) return;
    try {
      await updateContract.mutateAsync({
        contractId: editingContract.ContractID,
        data: {
          RentAmount: values.RentAmount,
          EndDate: values.EndDate.format("YYYY-MM-DD"),
          Deposit: values.Deposit,
          Status: values.Status,
        },
      });
      message.success("ອັບເດດສັນຍາ ແລະ ປັບຍອດບິນຄ້າງແລ້ວ");
      setEditingContract(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleDelete = async (contractId: string) => {
    try {
      await deleteContract.mutateAsync(contractId);
      message.success("ລຶບສັນຍາສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const onSubmit = async (values: ContractFormValues) => {
    if (values.EndDate.isBefore(values.StartDate)) {
      message.error("ວັນສິ້ນສຸດຕ້ອງບໍ່ກ່ອນວັນເລີ່ມ");
      return;
    }
    try {
      await createContract.mutateAsync({
        RoomID: values.RoomID,
        TenantID: values.TenantID,
        RentType: values.RentType,
        RentAmount: values.RentAmount,
        StartDate: values.StartDate.format("YYYY-MM-DD"),
        EndDate: values.EndDate.format("YYYY-MM-DD"),
        Deposit: values.Deposit,
      });
      message.success("ສ້າງສັນຍາສຳເລັດ");
      form.resetFields();
      setModalOpen(false);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const columns = [
    { title: "ຫ້ອງ", dataIndex: "RoomID", key: "RoomID" },
    { title: "ຜູ້ເຊົ່າ", dataIndex: "TenantID", key: "TenantID" },
    { title: "ປະເພດ", dataIndex: "RentType", key: "RentType" },
    {
      title: "ວັນເລີ່ມ - ສິ້ນສຸດ",
      key: "period",
      render: (_: unknown, record: Contract) => `${formatDate(record.StartDate)} — ${formatDate(record.EndDate)}`,
    },
    {
      title: "ຄ່າເຊົ່າ",
      dataIndex: "RentAmount",
      key: "RentAmount",
      render: (v: number) => formatKip(v),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (status: Contract["Status"]) => (
        <Tag color={status === "ໃຊ້ງານ" ? "success" : "default"}>{status}</Tag>
      ),
    },
    {
      title: "",
      key: "actions",
      render: (_: unknown, record: Contract) => (
        <Space size={4}>
          <Button type="link" onClick={() => handlePrintContract(record)}>
            ພິມສັນຍາ
          </Button>
          <Button type="link" onClick={() => openEditModal(record)}>
            ແກ້ໄຂ
          </Button>
          <Popconfirm
            title="ຢືນຢັນການລຶບສັນຍາ"
            description={`ລຶບສັນຍາ ${record.ContractID} ອອກຖາວອນ?`}
            okText="ລຶບ"
            cancelText="ຍົກເລີກ"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(record.ContractID)}
          >
            <Button danger type="link" loading={deleteContract.isPending}>
              ລຶບ
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const printColumns = [
    { title: "ຫ້ອງ", render: (c: Contract) => c.RoomID },
    { title: "ຜູ້ເຊົ່າ", render: (c: Contract) => c.TenantID },
    { title: "ປະເພດ", render: (c: Contract) => c.RentType },
    { title: "ວັນເລີ່ມ - ສິ້ນສຸດ", render: (c: Contract) => `${formatDate(c.StartDate)} — ${formatDate(c.EndDate)}` },
    { title: "ຄ່າເຊົ່າ", render: (c: Contract) => formatKip(c.RentAmount) },
    { title: "ສະຖານະ", render: (c: Contract) => c.Status },
  ];

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ສັນຍາເຊົ່າ
        </Title>
        <Button type="primary" onClick={() => setModalOpen(true)}>
          + ສ້າງສັນຍາໃໝ່
        </Button>
      </div>

      <Space wrap style={{ marginBottom: 16 }}>
        <Button onClick={() => printList()}>ພິມລາຍງານ</Button>
      </Space>

      {contracts.isError && <ErrorState error={contracts.error} />}

      {isMobile ? (
        contracts.isLoading && !contracts.data ? (
          <CardSkeleton count={4} />
        ) : contracts.data && contracts.data.length > 0 ? (
          <>
          <Space orientation="vertical" size={10} style={{ width: "100%" }}>
            {paged.map((c) => (
              <Card
                key={c.ContractID}
                size="small"
                style={{ borderInlineStart: `4px solid ${statusColors.contract(c.Status)}` }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600 }}>ຫ້ອງ {c.RoomID}</div>
                    <Text type="secondary">{c.TenantID} · {c.RentType}</Text>
                  </div>
                  <Tag color={c.Status === "ໃຊ້ງານ" ? "success" : "default"}>{c.Status}</Tag>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, flexWrap: "wrap", gap: 4 }}>
                  <Text type="secondary">{formatDate(c.StartDate)} — {formatDate(c.EndDate)}</Text>
                  <Text type="secondary">{formatKip(c.RentAmount)}</Text>
                </div>
                <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
                  <Button onClick={() => handlePrintContract(c)}>ພິມສັນຍາ</Button>
                  <Button onClick={() => openEditModal(c)}>ແກ້ໄຂ</Button>
                  <Popconfirm
                    title="ຢືນຢັນການລຶບສັນຍາ"
                    description={`ລຶບສັນຍາ ${c.ContractID} ອອກຖາວອນ?`}
                    okText="ລຶບ"
                    cancelText="ຍົກເລີກ"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => handleDelete(c.ContractID)}
                  >
                    <Button danger loading={deleteContract.isPending}>
                      ລຶບ
                    </Button>
                  </Popconfirm>
                </div>
              </Card>
            ))}
          </Space>
          {total > pageSize && (
            <div style={{ textAlign: "center", marginTop: 16 }}>
              <Pagination current={page} pageSize={pageSize} total={total} onChange={setPage} />
            </div>
          )}
          </>
        ) : (
          <Empty description="ຍັງບໍ່ມີສັນຍາ" />
        )
      ) : contracts.isLoading && !contracts.data ? (
        <TableSkeleton columns={columns.length} />
      ) : (
        <Table
          rowKey="ContractID"
          columns={columns}
          dataSource={contracts.data}
          loading={contracts.isLoading}
          pagination={{ pageSize: DEFAULT_PAGE_SIZE }}
          scroll={{ x: "max-content" }}
        />
      )}

      <Modal
        title="ສ້າງສັນຍາໃໝ່"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createContract.isPending}
        okText="ສ້າງສັນຍາ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={form} layout="vertical" onFinish={onSubmit} initialValues={{ RentType: "ລາຍເດືອນ" }}>
          <Form.Item name="RoomID" label="ຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາເລືອກຫ້ອງ" }]}>
            <Select
              placeholder="-- ເລືອກຫ້ອງ --"
              options={occupiedRooms.map((r) => ({ value: r.RoomID, label: r.RoomNo }))}
              onChange={() => form.setFieldValue("TenantID", undefined)}
              notFoundContent={
                <Text type="secondary" style={{ padding: 8, display: "block" }}>
                  ຍັງບໍ່ມີຫ້ອງທີ່ມີຜູ້ເຊົ່າ — ໄປໜ້າ "ຜູ້ເຊົ່າ" ເພື່ອເພີ່ມຜູ້ເຊົ່າໃສ່ຫ້ອງກ່ອນ
                </Text>
              }
            />
          </Form.Item>
          <Form.Item name="TenantID" label="ຜູ້ເຊົ່າ" rules={[{ required: true, message: "ກະລຸນາເລືອກຜູ້ເຊົ່າ" }]}>
            <Select
              placeholder="-- ເລືອກຜູ້ເຊົ່າ --"
              disabled={!roomId}
              options={activeTenants.map((t) => ({ value: t.TenantID, label: t.Name }))}
            />
          </Form.Item>
          <Form.Item name="RentType" label="ປະເພດເຊົ່າ" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "ລາຍເດືອນ", label: "ລາຍເດືອນ" },
                { value: "ລາຍປີ", label: "ລາຍປີ" },
              ]}
            />
          </Form.Item>
          <Form.Item name="RentAmount" label="ຄ່າເຊົ່າຕໍ່ງວດ" rules={[{ required: true, message: "ກະລຸນາລະບຸຄ່າເຊົ່າ" }]}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="StartDate" label="ວັນເລີ່ມສັນຍາ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນເລີ່ມ" }]}>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
          <Form.Item name="EndDate" label="ວັນສິ້ນສຸດສັນຍາ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນສິ້ນສຸດ" }]}>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
          <Form.Item name="Deposit" label="ເງິນມັດຈຳ">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingContract ? `ແກ້ໄຂສັນຍາ ${editingContract.ContractID}` : "ແກ້ໄຂສັນຍາ"}
        open={!!editingContract}
        onCancel={() => setEditingContract(null)}
        onOk={() => editForm.submit()}
        confirmLoading={updateContract.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        {editingContract && (
          <div style={{ marginBottom: 16, color: token.colorTextSecondary, fontSize: 13 }}>
            ຫ້ອງ {editingContract.RoomID} · ຜູ້ເຊົ່າ {editingContract.TenantID} · {editingContract.RentType} ·
            ເລີ່ມ {formatDate(editingContract.StartDate)}
          </div>
        )}
        <Form form={editForm} layout="vertical" onFinish={onSubmitEdit}>
          <Form.Item name="RentAmount" label="ຄ່າເຊົ່າຕໍ່ງວດ" rules={[{ required: true, message: "ກະລຸນາລະບຸຄ່າເຊົ່າ" }]}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="EndDate" label="ວັນສິ້ນສຸດສັນຍາ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນສິ້ນສຸດ" }]}>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
          <Form.Item name="Deposit" label="ເງິນມັດຈຳ">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="Status" label="ສະຖານະ" rules={[{ required: true }]}>
            <Select
              options={[
                { value: "ໃຊ້ງານ", label: "ໃຊ້ງານ" },
                { value: "ໝົດອາຍຸ", label: "ໝົດອາຍຸ" },
                { value: "ຍົກເລີກ", label: "ຍົກເລີກ" },
              ]}
            />
          </Form.Item>
        </Form>
      </Modal>

      <div style={{ display: "none" }}>
        <div ref={listPrintRef}>
          <PrintableTable title="ລາຍງານສັນຍາ" columns={printColumns} rows={contracts.data ?? []} />
        </div>
        <div ref={contractPrintRef}>
          {printContract && (
            <ContractDocument contract={printContract} tenant={printContractTenant} room={printContractRoom} />
          )}
        </div>
      </div>
    </>
  );
}
