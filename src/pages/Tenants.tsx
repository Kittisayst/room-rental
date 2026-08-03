import { useState } from "react";
import { App, Button, DatePicker, Form, Input, Modal, Select, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useTenants, useAddTenant, useMoveOutTenant } from "../hooks/useTenants";
import { useRooms } from "../hooks/useRooms";
import { ErrorState } from "../components/Feedback";
import type { Tenant } from "../types";

const { Title } = Typography;

interface TenantFormValues {
  Name: string;
  Phone: string;
  IDCard?: string;
  RoomID: string;
  MoveInDate: dayjs.Dayjs;
}

export function Tenants() {
  const { message } = App.useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm<TenantFormValues>();

  const tenants = useTenants();
  const rooms = useRooms();
  const addTenant = useAddTenant();
  const moveOut = useMoveOutTenant();

  const vacantRooms = rooms.data?.filter((r) => r.Status === "ຫວ່າງ") ?? [];

  const onSubmit = async (values: TenantFormValues) => {
    try {
      await addTenant.mutateAsync({
        Name: values.Name,
        Phone: values.Phone,
        IDCard: values.IDCard,
        RoomID: values.RoomID,
        MoveInDate: values.MoveInDate.format("YYYY-MM-DD"),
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

  const columns = [
    { title: "ຊື່", dataIndex: "Name", key: "Name" },
    { title: "ເບີໂທ", dataIndex: "Phone", key: "Phone" },
    { title: "ຫ້ອງ", dataIndex: "RoomID", key: "RoomID" },
    { title: "ວັນທີເຂົ້າພັກ", dataIndex: "MoveInDate", key: "MoveInDate" },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (status: Tenant["Status"]) => (
        <Tag color={status === "ພັກຢູ່" ? "success" : "default"}>{status}</Tag>
      ),
    },
    {
      title: "",
      key: "actions",
      render: (_: unknown, record: Tenant) =>
        record.Status === "ພັກຢູ່" ? (
          <Button
            size="small"
            danger
            type="link"
            loading={moveOut.isPending}
            onClick={() => handleMoveOut(record.TenantID)}
          >
            ຍ້າຍອອກ
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ຜູ້ເຊົ່າ
        </Title>
        <Button type="primary" onClick={() => setModalOpen(true)}>
          + ເພີ່ມຜູ້ເຊົ່າ
        </Button>
      </div>

      {tenants.isError && <ErrorState error={tenants.error} />}
      <Table
        rowKey="TenantID"
        columns={columns}
        dataSource={tenants.data}
        loading={tenants.isLoading}
        pagination={false}
        scroll={{ x: true }}
      />

      <Modal
        title="ເພີ່ມຜູ້ເຊົ່າ"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={addTenant.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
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
          <Form.Item name="RoomID" label="ຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາເລືອກຫ້ອງ" }]}>
            <Select
              placeholder="-- ເລືອກຫ້ອງ --"
              options={vacantRooms.map((r) => ({ value: r.RoomID, label: r.RoomNo }))}
            />
          </Form.Item>
          <Form.Item name="MoveInDate" label="ວັນທີເຂົ້າພັກ" rules={[{ required: true, message: "ກະລຸນາເລືອກວັນທີ" }]}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
