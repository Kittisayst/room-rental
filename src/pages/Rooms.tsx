import { useRef, useState } from "react";
import {
  App,
  Button,
  Card,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Table,
  theme,
  Typography,
  Upload,
} from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import {
  useAddRoom,
  useDeleteRoom,
  useDeleteRoomImage,
  useRooms,
  useUpdateRoom,
  useUpdateRoomStatus,
  useUploadRoomImage,
} from "../hooks/useRooms";
import { CardSkeleton, ErrorState, TableSkeleton } from "../components/Feedback";
import { useIsMobile } from "../hooks/useIsMobile";
import { usePagination, DEFAULT_PAGE_SIZE } from "../hooks/usePagination";
import { useStatusColors } from "../lib/statusColors";
import { formatKip } from "../lib/format";
import { exportToExcel } from "../lib/excel";
import { PrintableTable } from "../components/print/PrintableTable";
import type { Room } from "../types";

const { Title, Text } = Typography;

const roomStatuses: Room["Status"][] = ["ຫວ່າງ", "ມີຄົນເຊົ່າ", "ສ້ອມແປງ"];
const MAX_ROOM_IMAGES = 5;

interface RoomFormValues {
  RoomNo: string;
  Type?: string;
  MonthlyPrice: number;
  YearlyPrice?: number;
  Note?: string;
  Description?: string;
}

function parseImageList(images?: string): string[] {
  return (images ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.slice(result.indexOf(",") + 1);
      resolve({ base64, mimeType: file.type });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function Rooms() {
  const { message } = App.useApp();
  const { token } = theme.useToken();
  const statusColors = useStatusColors();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [form] = Form.useForm<RoomFormValues>();
  const [editForm] = Form.useForm<RoomFormValues>();
  const isMobile = useIsMobile();

  const rooms = useRooms();
  const addRoom = useAddRoom();
  const updateRoom = useUpdateRoom();
  const deleteRoom = useDeleteRoom();
  const updateStatus = useUpdateRoomStatus();
  const uploadImage = useUploadRoomImage();
  const deleteImage = useDeleteRoomImage();
  const { page, setPage, pageSize, total, paged } = usePagination(rooms.data);

  // ອີງໃສ່ຂໍ້ມູນລ່າສຸດຈາກ query ແທນ editingRoom snapshot ເກົ່າ ເພື່ອໃຫ້ gallery ອັບເດດທັນທີຫຼັງອັບໂຫຼດ/ລຶບຮູບ
  const liveEditingRoom = editingRoom ? rooms.data?.find((r) => r.RoomID === editingRoom.RoomID) ?? editingRoom : null;
  const editingImages = parseImageList(liveEditingRoom?.Images);

  const handleUploadImage = async (file: File) => {
    if (!editingRoom) return false;
    try {
      const { base64, mimeType } = await fileToBase64(file);
      await uploadImage.mutateAsync({ roomId: editingRoom.RoomID, imageBase64: base64, mimeType, fileName: file.name });
      message.success("ອັບໂຫຼດຮູບສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ອັບໂຫຼດຮູບບໍ່ສຳເລັດ");
    }
    return false;
  };

  const handleDeleteImage = async (imageUrl: string) => {
    if (!editingRoom) return;
    try {
      await deleteImage.mutateAsync({ roomId: editingRoom.RoomID, imageUrl });
      message.success("ລຶບຮູບສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const listPrintRef = useRef<HTMLDivElement>(null);
  const printList = useReactToPrint({ contentRef: listPrintRef, documentTitle: "ລາຍງານຫ້ອງ" });

  const handleExport = () => {
    const rows = (rooms.data ?? []).map((r) => ({
      ຫ້ອງ: r.RoomNo,
      ປະເພດ: r.Type ?? "-",
      "ລາຄາ/ເດືອນ": r.MonthlyPrice,
      "ລາຄາ/ປີ": r.YearlyPrice ?? "-",
      ສະຖານະ: r.Status,
      ໝາຍເຫດ: r.Note ?? "-",
    }));
    exportToExcel("ຫ້ອງ", "ຫ້ອງ", rows);
  };

  const onSubmit = async (values: RoomFormValues) => {
    try {
      await addRoom.mutateAsync(values);
      message.success("ເພີ່ມຫ້ອງສຳເລັດ");
      form.resetFields();
      setModalOpen(false);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleStatusChange = async (roomId: string, status: Room["Status"]) => {
    try {
      await updateStatus.mutateAsync({ roomId, status });
      message.success("ອັບເດດສະຖານະຫ້ອງແລ້ວ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const openEditModal = (room: Room) => {
    editForm.setFieldsValue({
      RoomNo: room.RoomNo,
      Type: room.Type,
      MonthlyPrice: room.MonthlyPrice,
      YearlyPrice: room.YearlyPrice,
      Note: room.Note,
      Description: room.Description,
    });
    setEditingRoom(room);
  };

  const onSubmitEdit = async (values: RoomFormValues) => {
    if (!editingRoom) return;
    try {
      await updateRoom.mutateAsync({ roomId: editingRoom.RoomID, data: values });
      message.success("ແກ້ໄຂຫ້ອງສຳເລັດ");
      setEditingRoom(null);
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const handleDelete = async (roomId: string) => {
    try {
      await deleteRoom.mutateAsync(roomId);
      message.success("ລຶບຫ້ອງສຳເລັດ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  const columns = [
    {
      title: "ຫ້ອງ",
      dataIndex: "RoomNo",
      key: "RoomNo",
      render: (v: string, record: Room) => <Link to={`/admin/rooms/${record.RoomID}`}>{v}</Link>,
    },
    { title: "ປະເພດ", dataIndex: "Type", key: "Type" },
    {
      title: "ລາຄາ/ເດືອນ",
      dataIndex: "MonthlyPrice",
      key: "MonthlyPrice",
      render: (v: number) => formatKip(v),
    },
    {
      title: "ລາຄາ/ປີ",
      dataIndex: "YearlyPrice",
      key: "YearlyPrice",
      render: (v?: number) => (v ? formatKip(v) : "-"),
    },
    {
      title: "ສະຖານະ",
      dataIndex: "Status",
      key: "Status",
      render: (status: Room["Status"], record: Room) => (
        <Select<Room["Status"]>
          value={status}
          style={{ width: 140 }}
          loading={updateStatus.isPending}
          onChange={(value) => handleStatusChange(record.RoomID, value)}
          options={roomStatuses.map((s) => ({ value: s, label: s }))}
        />
      ),
    },
    { title: "ໝາຍເຫດ", dataIndex: "Note", key: "Note" },
    {
      title: "",
      key: "actions",
      render: (_: unknown, record: Room) => (
        <Space size={4}>
          <Button type="link" onClick={() => openEditModal(record)}>
            ແກ້ໄຂ
          </Button>
          <Popconfirm
            title="ຢືນຢັນການລຶບຫ້ອງ"
            description={`ລຶບຫ້ອງ ${record.RoomNo} ອອກຖາວອນ?`}
            okText="ລຶບ"
            cancelText="ຍົກເລີກ"
            okButtonProps={{ danger: true }}
            onConfirm={() => handleDelete(record.RoomID)}
          >
            <Button danger type="link" loading={deleteRoom.isPending}>
              ລຶບ
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const printColumns = [
    { title: "ຫ້ອງ", render: (r: Room) => r.RoomNo },
    { title: "ປະເພດ", render: (r: Room) => r.Type ?? "-" },
    { title: "ລາຄາ/ເດືອນ", render: (r: Room) => formatKip(r.MonthlyPrice) },
    { title: "ລາຄາ/ປີ", render: (r: Room) => (r.YearlyPrice ? formatKip(r.YearlyPrice) : "-") },
    { title: "ສະຖານະ", render: (r: Room) => r.Status },
    { title: "ໝາຍເຫດ", render: (r: Room) => r.Note ?? "-" },
  ];

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <Title level={5} style={{ margin: 0 }}>
          ຈັດການຫ້ອງ
        </Title>
        <Button type="primary" onClick={() => setModalOpen(true)}>
          + ເພີ່ມຫ້ອງ
        </Button>
      </div>

      <Space wrap style={{ marginBottom: 16 }}>
        <Button onClick={handleExport}>ດາວໂຫຼດ Excel</Button>
        <Button onClick={() => printList()}>ພິມລາຍງານ</Button>
      </Space>

      {rooms.isError && <ErrorState error={rooms.error} />}

      {isMobile ? (
        rooms.isLoading && !rooms.data ? (
          <CardSkeleton count={4} />
        ) : rooms.data && rooms.data.length > 0 ? (
          <>
            <Space orientation="vertical" size={10} style={{ width: "100%" }}>
              {paged.map((r) => (
                <Card
                  key={r.RoomID}
                  size="small"
                  style={{ borderInlineStart: `4px solid ${statusColors.room(r.Status).border}` }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                    <div>
                      <Link to={`/admin/rooms/${r.RoomID}`} style={{ fontSize: 16, fontWeight: 600 }}>
                        ຫ້ອງ {r.RoomNo}
                      </Link>
                      {r.Type && <div style={{ color: token.colorTextSecondary, fontSize: 13 }}>{r.Type}</div>}
                    </div>
                    <Select<Room["Status"]>
                      value={r.Status}
                      style={{ width: 140, flexShrink: 0 }}
                      loading={updateStatus.isPending}
                      onChange={(value) => handleStatusChange(r.RoomID, value)}
                      options={roomStatuses.map((s) => ({ value: s, label: s }))}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, flexWrap: "wrap", gap: 4 }}>
                    <Text type="secondary">{formatKip(r.MonthlyPrice)} / ເດືອນ</Text>
                    {r.YearlyPrice ? (
                      <Text type="secondary">{formatKip(r.YearlyPrice)} / ປີ</Text>
                    ) : null}
                  </div>
                  {r.Note && (
                    <Text type="secondary" style={{ display: "block", marginTop: 6, fontSize: 13 }}>
                      ໝາຍເຫດ: {r.Note}
                    </Text>
                  )}
                  <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 8 }}>
                    <Button onClick={() => openEditModal(r)}>ແກ້ໄຂ</Button>
                    <Popconfirm
                      title="ຢືນຢັນການລຶບຫ້ອງ"
                      description={`ລຶບຫ້ອງ ${r.RoomNo} ອອກຖາວອນ?`}
                      okText="ລຶບ"
                      cancelText="ຍົກເລີກ"
                      okButtonProps={{ danger: true }}
                      onConfirm={() => handleDelete(r.RoomID)}
                    >
                      <Button danger loading={deleteRoom.isPending}>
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
          <Empty description="ຍັງບໍ່ມີຫ້ອງ" />
        )
      ) : rooms.isLoading && !rooms.data ? (
        <TableSkeleton columns={columns.length} />
      ) : (
        <Table
          rowKey="RoomID"
          columns={columns}
          dataSource={rooms.data}
          loading={rooms.isLoading}
          pagination={{ pageSize: DEFAULT_PAGE_SIZE }}
          scroll={{ x: "max-content" }}
        />
      )}

      <Modal
        title="ເພີ່ມຫ້ອງເຊົ່າ"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={addRoom.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={form} layout="vertical" onFinish={onSubmit}>
          <Form.Item name="RoomNo" label="ເລກຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາລະບຸເລກຫ້ອງ" }]}>
            <Input placeholder="ເຊັ່ນ 11" />
          </Form.Item>
          <Form.Item name="Type" label="ປະເພດຫ້ອງ (ຖ້າມີ)">
            <Input placeholder="ເຊັ່ນ ຫ້ອງແອ" />
          </Form.Item>
          <Form.Item name="MonthlyPrice" label="ລາຄາ/ເດືອນ" rules={[{ required: true, message: "ກະລຸນາລະບຸລາຄາ/ເດືອນ" }]}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="YearlyPrice" label="ລາຄາ/ປີ (ຖ້າມີ)">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="Note" label="ໝາຍເຫດ (ຖ້າມີ)">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="Description" label="ຄຳອະທິບາຍຫ້ອງ (ສະແດງໃນໜ້າ landing page)">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingRoom ? `ແກ້ໄຂຫ້ອງ ${editingRoom.RoomNo}` : "ແກ້ໄຂຫ້ອງ"}
        open={!!editingRoom}
        onCancel={() => setEditingRoom(null)}
        onOk={() => editForm.submit()}
        confirmLoading={updateRoom.isPending}
        okText="ບັນທຶກ"
        cancelText="ຍົກເລີກ"
        width="min(520px, 92vw)"
        styles={{ body: { maxHeight: "70vh", overflowY: "auto" } }}
      >
        <Form form={editForm} layout="vertical" onFinish={onSubmitEdit}>
          <Form.Item name="RoomNo" label="ເລກຫ້ອງ" rules={[{ required: true, message: "ກະລຸນາລະບຸເລກຫ້ອງ" }]}>
            <Input placeholder="ເຊັ່ນ 11" />
          </Form.Item>
          <Form.Item name="Type" label="ປະເພດຫ້ອງ (ຖ້າມີ)">
            <Input placeholder="ເຊັ່ນ ຫ້ອງແອ" />
          </Form.Item>
          <Form.Item name="MonthlyPrice" label="ລາຄາ/ເດືອນ" rules={[{ required: true, message: "ກະລຸນາລະບຸລາຄາ/ເດືອນ" }]}>
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="YearlyPrice" label="ລາຄາ/ປີ (ຖ້າມີ)">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
          <Form.Item name="Note" label="ໝາຍເຫດ (ຖ້າມີ)">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="Description" label="ຄຳອະທິບາຍຫ້ອງ (ສະແດງໃນໜ້າ landing page)">
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>

        <div style={{ marginTop: 8 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>ຮູບຫ້ອງ ({editingImages.length}/{MAX_ROOM_IMAGES})</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
            {editingImages.map((url) => (
              <div key={url} style={{ position: "relative" }}>
                <img
                  src={url}
                  alt=""
                  style={{ width: 88, height: 88, objectFit: "cover", borderRadius: 6, display: "block" }}
                />
                <Button
                  danger
                  size="small"
                  type="primary"
                  icon={<DeleteOutlined />}
                  loading={deleteImage.isPending}
                  onClick={() => handleDeleteImage(url)}
                  style={{ position: "absolute", top: 2, right: 2, minWidth: 0, width: 22, height: 22, padding: 0 }}
                />
              </div>
            ))}
          </div>
          <Upload
            accept="image/*"
            showUploadList={false}
            disabled={editingImages.length >= MAX_ROOM_IMAGES || uploadImage.isPending}
            beforeUpload={handleUploadImage}
          >
            <Button loading={uploadImage.isPending} disabled={editingImages.length >= MAX_ROOM_IMAGES}>
              + ອັບໂຫຼດຮູບ
            </Button>
          </Upload>
        </div>
      </Modal>

      <div style={{ display: "none" }}>
        <div ref={listPrintRef}>
          <PrintableTable title="ລາຍງານຫ້ອງ" columns={printColumns} rows={rooms.data ?? []} />
        </div>
      </div>
    </>
  );
}
