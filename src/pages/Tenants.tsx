import { useRef, useState } from "react";
import {
  App,
  Button,
  Card,
  DatePicker,
  Dropdown,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Select,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import { MoreOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useReactToPrint } from "react-to-print";
import { useTenants, useAddTenant, useDeleteTenant, useMoveOutTenant, useUpdateTenant } from "../hooks/useTenants";
import { useRooms } from "../hooks/useRooms";
import { useContracts, useCreateContract } from "../hooks/useContracts";
import { CardSkeleton, ErrorState, TableSkeleton } from "../components/Feedback";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePagination, DEFAULT_PAGE_SIZE } from "../hooks/usePagination";
import { useStatusColors } from "../lib/statusColors";
import { DATE_FORMAT, formatDate } from "../lib/date";
import { exportToExcel } from "../lib/excel";
import { PrintableTable } from "../components/print/PrintableTable";
import type { Contract, Gender, Tenant } from "../types";

const { Title, Text } = Typography;

interface TenantFormValues {
  Name: string;
  Phone: string;
  IDCard?: string;
  RoomID: string;
  MoveInDate: dayjs.Dayjs;
  Gender?: Gender;
  DateOfBirth?: dayjs.Dayjs;
  Nationality?: string;
}

interface TenantEditFormValues {
  Name: string;
  Phone: string;
  IDCard?: string;
  Gender?: Gender;
  DateOfBirth?: dayjs.Dayjs;
  Nationality?: string;
}

interface ContractQuickFormValues {
  RentType: Contract["RentType"];
  RentAmount: number;
  StartDate: dayjs.Dayjs;
  EndDate: dayjs.Dayjs;
  Deposit?: number;
}

// ເອົາເພດມາຄິດຄຳນຳໜ້າຊື່ອັດຕະໂນມັດ (ບໍ່ໄດ້ແກ້ໄຂຄ່າ Name ທີ່ບັນທຶກໄວ້ຈິງ, ສະແດງຜົນເທົ່ານັ້ນ)
function displayName(t: Tenant): string {
  if (t.Gender === "ຊາຍ") return `ທ້າວ ${t.Name}`;
  if (t.Gender === "ຍິງ") return `ນາງ ${t.Name}`;
  return t.Name;
}

// ຄິດໄລ່ອາຍຸເປັນປີຈາກວັນເດືອນປີເກີດ
function calculateAge(dateOfBirth: string): number {
  return dayjs().diff(dayjs(dateOfBirth), "year");
}

// ຄິດໄລ່ຈຳນວນວັນທີ່ຍັງເຫຼືອກ່ອນສັນຍາໝົດອາຍຸ
function formatDaysLeft(endDate: string): string {
  const days = dayjs(endDate).startOf("day").diff(dayjs().startOf("day"), "day");
  if (days < 0) return "ໝົດອາຍຸແລ້ວ";
  if (days === 0) return "ໝົດມື້ນີ້";
  return `${days} ວັນ`;
}

// ສັນຍາໃຊ້ງານມາກ່ອນສະເໝີ, ຖ້າບໍ່ມີໃຊ້ງານໃຫ້ເອົາອັນເລີ່ມລ່າສຸດ — ໃຊ້ dayjs ປຽບທຽບແທນ string
// ເພາະ StartDate ອາດຖືກ Google Sheets ປ່ຽນຮູບແບບ (ບັນຫາດຽວກັບທີ່ພົບໃນ Payments)
function pickLatestContract(a: Contract, b: Contract): Contract {
  const aActive = a.Status === "ໃຊ້ງານ";
  const bActive = b.Status === "ໃຊ້ງານ";
  if (aActive !== bActive) return aActive ? a : b;
  return dayjs(a.StartDate).isAfter(dayjs(b.StartDate)) ? a : b;
}

export function Tenants() {
  const { message, modal } = App.useApp();
  const statusColors = useStatusColors();
  const [modalOpen, setModalOpen] = useState(false);
  const [contractTenant, setContractTenant] = useState<Tenant | null>(null);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [form] = Form.useForm<TenantFormValues>();
  const [contractForm] = Form.useForm<ContractQuickFormValues>();
  const [editForm] = Form.useForm<TenantEditFormValues>();
  const isMobile = useIsMobile();
  const [tablePage, setTablePage] = useState(1);

  const tenants = useTenants();
  const rooms = useRooms();
  const contracts = useContracts();
  const addTenant = useAddTenant();
  const moveOut = useMoveOutTenant();
  const createContract = useCreateContract();
  const updateTenant = useUpdateTenant();
  const deleteTenant = useDeleteTenant();
  const { page, setPage, pageSize, total, paged } = usePagination(tenants.data);

  const vacantRooms = rooms.data?.filter((r) => r.Status === "ຫວ່າງ") ?? [];

  const latestContractByTenant = new Map<string, Contract>();
  (contracts.data ?? []).forEach((c) => {
    const existing = latestContractByTenant.get(c.TenantID);
    latestContractByTenant.set(c.TenantID, existing ? pickLatestContract(existing, c) : c);
  });

  const listPrintRef = useRef<HTMLDivElement>(null);
  const printList = useReactToPrint({ contentRef: listPrintRef, documentTitle: "ລາຍງານຜູ້ເຊົ່າ" });

  const handleExport = () => {
    const rows = (tenants.data ?? []).map((t) => {
      const c = latestContractByTenant.get(t.TenantID);
      return {
        ຊື່: displayName(t),
        ເບີໂທ: t.Phone,
        ອາຍຸ: t.DateOfBirth ? `${calculateAge(t.DateOfBirth)} ປີ` : "-",
        ສັນຊາດ: t.Nationality || "-",
        ຫ້ອງ: t.RoomID,
        ວັນທີເຂົ້າພັກ: formatDate(t.MoveInDate),
        ສະຖານະ: t.Status,
        ສັນຍາລ່າສຸດ: c ? `${c.RentType} (${c.Status})` : "-",
      };
    });
    exportToExcel("ຜູ້ເຊົ່າ", "ຜູ້ເຊົ່າ", rows);
  };

  const onSubmit = async (values: TenantFormValues) => {
    try {
      await addTenant.mutateAsync({
        Name: values.Name,
        Phone: values.Phone,
        IDCard: values.IDCard,
        RoomID: values.RoomID,
        MoveInDate: values.MoveInDate.format("YYYY-MM-DD"),
        Gender: values.Gender,
        DateOfBirth: values.DateOfBirth ? values.DateOfBirth.format("YYYY-MM-DD") : undefined,
        Nationality: values.Nationality,
      });
      message.success("ເພີ່ມຜູ້ເຊົ່າສຳເລັດ");
      form.resetFields();
      setModalOpen(false);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleMoveOut = async (tenantId: string) => {
    try {
      await moveOut.mutateAsync(tenantId);
      message.success("ບັນທຶກການຍ້າຍອອກສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const openEditModal = (tenant: Tenant) => {
    editForm.setFieldsValue({
      Name: tenant.Name,
      Phone: tenant.Phone,
      IDCard: tenant.IDCard,
      Gender: tenant.Gender,
      DateOfBirth: tenant.DateOfBirth ? dayjs(tenant.DateOfBirth) : undefined,
      Nationality: tenant.Nationality,
    });
    setEditingTenant(tenant);
  };

  const onSubmitEdit = async (values: TenantEditFormValues) => {
    if (!editingTenant) return;
    try {
      await updateTenant.mutateAsync({
        tenantId: editingTenant.TenantID,
        data: {
          Name: values.Name,
          Phone: values.Phone,
          IDCard: values.IDCard,
          Gender: values.Gender,
          DateOfBirth: values.DateOfBirth ? values.DateOfBirth.format("YYYY-MM-DD") : undefined,
          Nationality: values.Nationality,
        },
      });
      message.success("ແກ້ໄຂຜູ້ເຊົ່າສຳເລັດ");
      setEditingTenant(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleDelete = async (tenantId: string) => {
    try {
      await deleteTenant.mutateAsync(tenantId);
      message.success("ລຶບຜູ້ເຊົ່າສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const confirmMoveOut = (tenant: Tenant) => {
    modal.confirm({
      title: "ຢືນຢັນການຍ້າຍອອກ",
      content: `${displayName(tenant)} ຍ້າຍອອກຈາກຫ້ອງ ${tenant.RoomID} ແລ້ວແທ້ບໍ?`,
      okText: "ຍ້າຍອອກ",
      cancelText: "ຍົກເລີກ",
      okButtonProps: { danger: true },
      onOk: () => handleMoveOut(tenant.TenantID),
    });
  };

  const confirmDelete = (tenant: Tenant) => {
    modal.confirm({
      title: "ຢືນຢັນການລຶບຜູ້ເຊົ່າ",
      content: `ລຶບ ${displayName(tenant)} ອອກຖາວອນ?`,
      okText: "ລຶບ",
      cancelText: "ຍົກເລີກ",
      okButtonProps: { danger: true },
      onOk: () => handleDelete(tenant.TenantID),
    });
  };

  const tenantActionItems = (record: Tenant) => [
    { key: "edit", label: "ແກ້ໄຂ", onClick: () => openEditModal(record) },
    ...(record.Status === "ພັກຢູ່"
      ? [{ key: "moveout", label: "ຍ້າຍອອກ", danger: true, onClick: () => confirmMoveOut(record) }]
      : []),
    { key: "delete", label: "ລຶບ", danger: true, onClick: () => confirmDelete(record) },
  ];

  const openContractModal = (tenant: Tenant) => {
    const room = rooms.data?.find((r) => r.RoomID === tenant.RoomID);
    contractForm.resetFields();
    contractForm.setFieldsValue({
      RentType: "ລາຍເດືອນ",
      RentAmount: room?.MonthlyPrice,
      StartDate: dayjs(),
      EndDate: dayjs().add(1, "year"),
    });
    setContractTenant(tenant);
  };

  const onSubmitContract = async (values: ContractQuickFormValues) => {
    if (!contractTenant) return;
    if (values.EndDate.isBefore(values.StartDate)) {
      message.error("ວັນສິ້ນສຸດຕ້ອງບໍ່ກ່ອນວັນເລີ່ມ");
      return;
    }
    try {
      await createContract.mutateAsync({
        RoomID: contractTenant.RoomID,
        TenantID: contractTenant.TenantID,
        RentType: values.RentType,
        RentAmount: values.RentAmount,
        StartDate: values.StartDate.format("YYYY-MM-DD"),
        EndDate: values.EndDate.format("YYYY-MM-DD"),
        Deposit: values.Deposit,
      });
      message.success("ສ້າງສັນຍາສຳເລັດ");
      setContractTenant(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const columns = [
    {
      title: "ລຳດັບ",
      key: "index",
      width: 60,
      render: (_: unknown, __: Tenant, index: number) => (tablePage - 1) * DEFAULT_PAGE_SIZE + index + 1,
    },
    { title: "ຊື່", dataIndex: "Name", key: "Name", render: (_: string, record: Tenant) => displayName(record) },
    { title: "ເບີໂທ", dataIndex: "Phone", key: "Phone" },
    {
      title: "ອາຍຸ",
      dataIndex: "DateOfBirth",
      key: "DateOfBirth",
      render: (v?: string) => (v ? `${calculateAge(v)} ປີ` : "-"),
    },
    { title: "ສັນຊາດ", dataIndex: "Nationality", key: "Nationality", render: (v?: string) => v || "-" },
    { title: "ຫ້ອງ", dataIndex: "RoomID", key: "RoomID" },
    {
      title: "ວັນທີເຂົ້າພັກ",
      dataIndex: "MoveInDate",
      key: "MoveInDate",
      render: (v: string) => formatDate(v),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (status: Tenant["Status"]) => (
        <Tag color={status === "ພັກຢູ່" ? "success" : "default"}>{status}</Tag>
      ),
    },
    {
      title: "ສັນຍາລ່າສຸດ",
      key: "latestContract",
      render: (_: unknown, record: Tenant) => {
        const c = latestContractByTenant.get(record.TenantID);
        if (!c) return <Text type="secondary">ຍັງບໍ່ມີສັນຍາ</Text>;
        return (
          <Space size={4} wrap>
            <Tag color={c.Status === "ໃຊ້ງານ" ? "success" : "default"}>{c.Status}</Tag>
            <Tooltip title={`${c.RentType} · ${formatDate(c.StartDate)} — ${formatDate(c.EndDate)}`}>
              <Text type="secondary" style={{ cursor: "default" }}>
                {formatDaysLeft(c.EndDate)}
              </Text>
            </Tooltip>
          </Space>
        );
      },
    },
    {
      title: "",
      key: "actions",
      render: (_: unknown, record: Tenant) => (
        <Space size={4}>
          {record.Status === "ພັກຢູ່" && (
            <Button type="link" onClick={() => openContractModal(record)}>
              ສັນຍາ
            </Button>
          )}
          <Dropdown menu={{ items: tenantActionItems(record) }} trigger={["click"]}>
            <Button type="text" icon={<MoreOutlined />} />
          </Dropdown>
        </Space>
      ),
    },
  ];

  const printColumns = [
    { title: "ຊື່", render: (t: Tenant) => displayName(t) },
    { title: "ເບີໂທ", render: (t: Tenant) => t.Phone },
    { title: "ອາຍຸ", render: (t: Tenant) => (t.DateOfBirth ? `${calculateAge(t.DateOfBirth)} ປີ` : "-") },
    { title: "ສັນຊາດ", render: (t: Tenant) => t.Nationality || "-" },
    { title: "ຫ້ອງ", render: (t: Tenant) => t.RoomID },
    { title: "ວັນທີເຂົ້າພັກ", render: (t: Tenant) => formatDate(t.MoveInDate) },
    { title: "ສະຖານະ", render: (t: Tenant) => t.Status },
  ];

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ຜູ້ເຊົ່າ
        </Title>
        <Button type="primary" onClick={() => setModalOpen(true)}>
          + ເພີ່ມຜູ້ເຊົ່າ
        </Button>
      </div>

      <Space wrap style={{ marginBottom: 16 }}>
        <Button onClick={handleExport}>ດາວໂຫຼດ Excel</Button>
        <Button onClick={() => printList()}>ພິມລາຍງານ</Button>
      </Space>

      {tenants.isError && <ErrorState error={tenants.error} />}

      {isMobile ? (
        tenants.isLoading && !tenants.data ? (
          <CardSkeleton count={4} />
        ) : tenants.data && tenants.data.length > 0 ? (
          <>
          <Space orientation="vertical" size={10} style={{ width: "100%" }}>
            {paged.map((t) => {
              const c = latestContractByTenant.get(t.TenantID);
              return (
                <Card
                  key={t.TenantID}
                  size="small"
                  style={{ borderInlineStart: `4px solid ${statusColors.tenant(t.Status)}` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 600 }}>{displayName(t)}</div>
                      <Text type="secondary">{t.Phone}</Text>
                    </div>
                    <Tag color={t.Status === "ພັກຢູ່" ? "success" : "default"}>{t.Status}</Tag>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, flexWrap: "wrap", gap: 4 }}>
                    <Text type="secondary">ຫ້ອງ {t.RoomID}</Text>
                    <Text type="secondary">ເຂົ້າພັກ {formatDate(t.MoveInDate)}</Text>
                  </div>
                  {(t.DateOfBirth || t.Nationality) && (
                    <div style={{ marginTop: 4 }}>
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        {[t.DateOfBirth ? `${calculateAge(t.DateOfBirth)} ປີ` : null, t.Nationality]
                          .filter(Boolean)
                          .join(" · ")}
                      </Text>
                    </div>
                  )}
                  <div style={{ marginTop: 6 }}>
                    {c ? (
                      <Space size={4} wrap>
                        <Tag color={c.Status === "ໃຊ້ງານ" ? "success" : "default"}>{c.Status}</Tag>
                        <Text type="secondary" style={{ fontSize: 13 }}>
                          {c.RentType} · {formatDate(c.StartDate)} — {formatDate(c.EndDate)}
                        </Text>
                      </Space>
                    ) : (
                      <Text type="secondary" style={{ fontSize: 13 }}>
                        ຍັງບໍ່ມີສັນຍາ
                      </Text>
                    )}
                  </div>
                  <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    {t.Status === "ພັກຢູ່" && (
                      <Button onClick={() => openContractModal(t)}>ສັນຍາ</Button>
                    )}
                    <Dropdown menu={{ items: tenantActionItems(t) }} trigger={["click"]}>
                      <Button icon={<MoreOutlined />}>ຈັດການ</Button>
                    </Dropdown>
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
          <Empty description="ຍັງບໍ່ມີຜູ້ເຊົ່າ" />
        )
      ) : tenants.isLoading && !tenants.data ? (
        <TableSkeleton columns={columns.length} />
      ) : (
        <Table
          rowKey="TenantID"
          columns={columns}
          dataSource={tenants.data}
          loading={tenants.isLoading}
          pagination={{ pageSize: DEFAULT_PAGE_SIZE, current: tablePage, onChange: setTablePage }}
          scroll={{ x: "max-content" }}
        />
      )}

      <Modal
        title="ເພີ່ມຜູ້ເຊົ່າ"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={addTenant.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item name="Name" label="ຊື່ຜູ້ເຊົ່າ" rules={[{ required: true, min: 2, message: "ຊື່ຕ້ອງມີຢ່າງໜ້ອຍ 2 ຕົວອັກສອນ" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="Phone" label="ເບີໂທ" rules={[{ required: true, message: "ກະລຸນາລະບຸເບີໂທ" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="IDCard" label="ເລກບັດປະຈຳຕົວ (ຖ້າມີ)">
            <Input />
          </Form.Item>
          <Form.Item name="Gender" label="ເພດ (ຖ້າມີ)">
            <Select
              allowClear
              placeholder="-- ເລືອກເພດ --"
              options={[
                { value: "ຊາຍ", label: "ຊາຍ" },
                { value: "ຍິງ", label: "ຍິງ" },
              ]}
            />
          </Form.Item>
          <Form.Item name="DateOfBirth" label="ວັນເດືອນປີເກີດ (ຖ້າມີ)">
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
          <Form.Item name="Nationality" label="ສັນຊາດ (ຖ້າມີ)">
            <Input placeholder="ເຊັ່ນ ລາວ" />
          </Form.Item>
          <Form.Item name="RoomID" label="ຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາເລືອກຫ້ອງ" }]}>
            <Select
              placeholder="-- ເລືອກຫ້ອງ --"
              options={vacantRooms.map((r) => ({ value: r.RoomID, label: r.RoomNo }))}
            />
          </Form.Item>
          <Form.Item name="MoveInDate" label="ວັນທີເຂົ້າພັກ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນທີ" }]}>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingTenant ? `ແກ້ໄຂຜູ້ເຊົ່າ - ${displayName(editingTenant)}` : "ແກ້ໄຂຜູ້ເຊົ່າ"}
        open={!!editingTenant}
        onCancel={() => setEditingTenant(null)}
        onOk={() => editForm.submit()}
        confirmLoading={updateTenant.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={editForm} layout="vertical" onFinish={onSubmitEdit}>
          <Form.Item name="Name" label="ຊື່ຜູ້ເຊົ່າ" rules={[{ required: true, min: 2, message: "ຊື່ຕ້ອງມີຢ່າງໜ້ອຍ 2 ຕົວອັກສອນ" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="Phone" label="ເບີໂທ" rules={[{ required: true, message: "ກະລຸນາລະບຸເບີໂທ" }]}>
            <Input />
          </Form.Item>
          <Form.Item name="IDCard" label="ເລກບັດປະຈຳຕົວ (ຖ້າມີ)">
            <Input />
          </Form.Item>
          <Form.Item name="Gender" label="ເພດ (ຖ້າມີ)">
            <Select
              allowClear
              placeholder="-- ເລືອກເພດ --"
              options={[
                { value: "ຊາຍ", label: "ຊາຍ" },
                { value: "ຍິງ", label: "ຍິງ" },
              ]}
            />
          </Form.Item>
          <Form.Item name="DateOfBirth" label="ວັນເດືອນປີເກີດ (ຖ້າມີ)">
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} />
          </Form.Item>
          <Form.Item name="Nationality" label="ສັນຊາດ (ຖ້າມີ)">
            <Input placeholder="ເຊັ່ນ ລາວ" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={contractTenant ? `ສ້າງສັນຍາໃໝ່ - ${displayName(contractTenant)} (ຫ້ອງ ${contractTenant.RoomID})` : "ສ້າງສັນຍາໃໝ່"}
        open={!!contractTenant}
        onCancel={() => setContractTenant(null)}
        onOk={() => contractForm.submit()}
        confirmLoading={createContract.isPending}
        okText="ສ້າງສັນຍາ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={contractForm} layout="vertical" onFinish={onSubmitContract}>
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

      <div style={{ display: "none" }}>
        <div ref={listPrintRef}>
          <PrintableTable title="ລາຍງານຜູ້ເຊົ່າ" columns={printColumns} rows={tenants.data ?? []} />
        </div>
      </div>
    </>
  );
}
