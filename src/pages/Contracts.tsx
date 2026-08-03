import { useState } from "react";
import {
  App,
  Button,
  DatePicker,
  Form,
  InputNumber,
  Modal,
  Select,
  Table,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useContracts, useCreateContract } from "../hooks/useContracts";
import { useRooms } from "../hooks/useRooms";
import { useTenants } from "../hooks/useTenants";
import { ErrorState } from "../components/Feedback";
import type { Contract } from "../types";

const { Title } = Typography;

interface ContractFormValues {
  RoomID: string;
  TenantID: string;
  RentType: Contract["RentType"];
  RentAmount: number;
  StartDate: dayjs.Dayjs;
  EndDate: dayjs.Dayjs;
  Deposit?: number;
}

export function Contracts() {
  const { message } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm<ContractFormValues>();

  const contracts = useContracts();
  const rooms = useRooms();
  const createContract = useCreateContract();

  const roomId = Form.useWatch("RoomID", form);
  const tenants = useTenants(roomId || undefined);

  const occupiedRooms = rooms.data?.filter((r) => r.Status === "ມີຄົນເຊົ່າ") ?? [];
  const activeTenants = tenants.data?.filter((t) => t.Status === "ພັກຢູ່") ?? [];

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
      render: (_: unknown, record: Contract) => `${record.StartDate} — ${record.EndDate}`,
    },
    {
      title: "ຄ່າເຊົ່າ",
      dataIndex: "RentAmount",
      key: "RentAmount",
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (status: Contract["Status"]) => (
        <Tag color={status === "ໃຊ້ງານ" ? "success" : "default"}>{status}</Tag>
      ),
    },
  ];

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ສັນຍາເຊົ່າ
        </Title>
        <Button type="primary" onClick={() => setModalOpen(true)}>
          + ສ້າງສັນຍາໃໝ່
        </Button>
      </div>

      {contracts.isError && <ErrorState error={contracts.error} />}
      <Table
        rowKey="ContractID"
        columns={columns}
        dataSource={contracts.data}
        loading={contracts.isLoading}
        pagination={false}
        scroll={{ x: true }}
      />

      <Modal
        title="ສ້າງສັນຍາໃໝ່"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={createContract.isPending}
        okText="ສ້າງສັນຍາ"
        cancelText="ຍົກເລີກ"
      >
        <Form form={form} layout="vertical" onFinish={onSubmit} initialValues={{ RentType: "ລາຍເດືອນ" }}>
          <Form.Item name="RoomID" label="ຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາເລືອກຫ້ອງ" }]}>
            <Select
              placeholder="-- ເລືອກຫ້ອງ --"
              options={occupiedRooms.map((r) => ({ value: r.RoomID, label: r.RoomNo }))}
              onChange={() => form.setFieldValue("TenantID", undefined)}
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
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="EndDate" label="ວັນສິ້ນສຸດສັນຍາ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນສິ້ນສຸດ" }]}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="Deposit" label="ເງິນມັດຈຳ">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
