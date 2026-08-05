import { Link, useParams } from "react-router-dom";
import { App, Card, List, Select, Space, Tag, Typography } from "antd";
import { useRooms, useUpdateRoomStatus } from "../hooks/useRooms";
import { useTenants } from "../hooks/useTenants";
import { useContracts } from "../hooks/useContracts";
import { usePayments } from "../hooks/usePayments";
import { LoadingState, ErrorState } from "../components/Feedback";
import { formatDate, formatPeriod } from "../lib/date";
import { formatKip } from "../lib/format";
import type { Room } from "../types";

const { Title, Text } = Typography;

const roomStatuses: Room["Status"][] = ["ຫວ່າງ", "ມີຄົນເຊົ່າ", "ສ້ອມແປງ"];

export function RoomDetail() {
  const { message } = App.useApp();
  const { id } = useParams<{ id: string }>();
  const rooms = useRooms();
  const tenants = useTenants(id);
  const contracts = useContracts({ roomId: id });
  const updateStatus = useUpdateRoomStatus();

  const room = rooms.data?.find((r) => r.RoomID === id);
  const activeContract = contracts.data?.find((c) => c.Status === "ໃຊ້ງານ");
  const payments = usePayments(activeContract ? { contractId: activeContract.ContractID } : undefined);

  if (rooms.isLoading) return <LoadingState />;
  if (rooms.isError) return <ErrorState error={rooms.error} />;
  if (!room) return <ErrorState error={new Error("ບໍ່ພົບຫ້ອງນີ້")} />;

  const handleStatusChange = async (value: Room["Status"]) => {
    try {
      await updateStatus.mutateAsync({ roomId: room.RoomID, status: value });
      message.success("ອັບເດດສະຖານະຫ້ອງແລ້ວ");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "ເກີດຂໍ້ຜິດພາດ");
    }
  };

  return (
    <Space orientation="vertical" size={24} style={{ width: "100%" }}>
      <Link to="/admin">← ກັບໄປໜ້າຫຼັກ</Link>

      <Card>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12 }}>
          <div>
            <Title level={4} style={{ margin: 0 }}>
              ຫ້ອງ {room.RoomNo}
            </Title>
            <Text type="secondary">
              ຄ່າເຊົ່າ/ເດືອນ {formatKip(room.MonthlyPrice)}
              {room.YearlyPrice ? ` · ຄ່າເຊົ່າ/ປີ ${formatKip(room.YearlyPrice)}` : ""}
            </Text>
          </div>
          <Select<Room["Status"]>
            value={room.Status}
            style={{ width: 160, flexShrink: 0 }}
            loading={updateStatus.isPending}
            onChange={handleStatusChange}
            options={roomStatuses.map((s) => ({ value: s, label: s }))}
          />
        </div>
        {room.Note && (
          <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
            ໝາຍເຫດ: {room.Note}
          </Text>
        )}
      </Card>

      <div>
        <Title level={5}>ປະຫວັດຜູ້ເຊົ່າ</Title>
        {tenants.isLoading && <LoadingState />}
        {tenants.isError && <ErrorState error={tenants.error} />}
        {tenants.data && (
          <Card size="small">
            <List
              dataSource={tenants.data}
              locale={{ emptyText: "ຍັງບໍ່ເຄີຍມີຜູ້ເຊົ່າ" }}
              renderItem={(t) => (
                <List.Item style={{ flexWrap: "wrap", gap: 8 }}>
                  <span>
                    {t.Name} · {t.Phone}
                  </span>
                  <Text type="secondary">
                    {formatDate(t.MoveInDate)} · {t.Status}
                  </Text>
                </List.Item>
              )}
            />
          </Card>
        )}
      </div>

      <div>
        <Title level={5}>ສັນຍາ</Title>
        {contracts.isLoading && <LoadingState />}
        {contracts.isError && <ErrorState error={contracts.error} />}
        {contracts.data && (
          <Card size="small">
            <List
              dataSource={contracts.data}
              locale={{ emptyText: "ຍັງບໍ່ເຄີຍມີສັນຍາ" }}
              renderItem={(c) => (
                <List.Item style={{ flexWrap: "wrap", gap: 8 }}>
                  <span>
                    {c.RentType} · {formatDate(c.StartDate)} — {formatDate(c.EndDate)}
                  </span>
                  <Space>
                    <Text type="secondary">{formatKip(c.RentAmount)}</Text>
                    <Tag color={c.Status === "ໃຊ້ງານ" ? "success" : "default"}>{c.Status}</Tag>
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        )}
      </div>

      {activeContract && (
        <div>
          <Title level={5}>ການຊຳລະ (ສັນຍາປັດຈຸບັນ)</Title>
          {payments.isLoading && <LoadingState />}
          {payments.isError && <ErrorState error={payments.error} />}
          {payments.data && (
            <Card size="small">
              <List
                dataSource={payments.data}
                renderItem={(p) => (
                  <List.Item style={{ flexWrap: "wrap", gap: 8 }}>
                    <span>
                      {formatPeriod(p.PeriodLabel)} · ຄົບກຳນົດ {formatDate(p.DueDate)}
                    </span>
                    <Space>
                      <Text type="secondary">{formatKip(p.Amount)}</Text>
                      <Tag>{p.Status}</Tag>
                    </Space>
                  </List.Item>
                )}
              />
            </Card>
          )}
        </div>
      )}
    </Space>
  );
}
