import { Card, Col, Row, Space, Statistic, Tag, Typography } from "antd";
import { Link } from "react-router-dom";
import { useRooms } from "../hooks/useRooms";
import { useDashboardSummary } from "../hooks/useDashboard";
import { LoadingState, ErrorState } from "../components/Feedback";
import type { Room } from "../types";

const { Title } = Typography;

const statusColor: Record<Room["Status"], string> = {
  "ຫວ່າງ": "#e6f4ea",
  "ມີຄົນເຊົ່າ": "#fdecea",
  "ສ້ອມແປງ": "#fff7e6",
};

const statusBorder: Record<Room["Status"], string> = {
  "ຫວ່າງ": "#52c41a",
  "ມີຄົນເຊົ່າ": "#f5222d",
  "ສ້ອມແປງ": "#faad14",
};

const statusTextColor: Record<Room["Status"], string> = {
  "ຫວ່າງ": "#237804",
  "ມີຄົນເຊົ່າ": "#a8071a",
  "ສ້ອມແປງ": "#ad6800",
};

function formatKip(amount: number) {
  return new Intl.NumberFormat("lo-LA").format(amount) + " ກີບ";
}

export function Dashboard() {
  const rooms = useRooms();
  const summary = useDashboardSummary();

  return (
    <Space orientation="vertical" size={24} style={{ width: "100%" }}>
      <Row gutter={[12, 12]}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="ຫ້ອງຫວ່າງ"
              value={summary.data ? `${summary.data.rooms["ຫວ່າງ"]} / ${summary.data.rooms.total}` : "-"}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="ລາຍຮັບເດືອນນີ້"
              value={summary.data ? formatKip(summary.data.monthlyRevenue) : "-"}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="ບິນຄ້າງ"
              value={summary.data ? `${summary.data.pending.count} ໃບ` : "-"}
              styles={{ content: { color: "#ad6800" } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="ບິນເກີນກຳນົດ"
              value={summary.data ? `${summary.data.overdue.count} ໃບ` : "-"}
              styles={{ content: { color: "#a8071a" } }}
            />
          </Card>
        </Col>
      </Row>

      <div>
        <Title level={5}>ຜັງຫ້ອງ</Title>
        {rooms.isLoading && <LoadingState label="ກຳລັງໂຫຼດຂໍ້ມູນຫ້ອງ..." />}
        {rooms.isError && <ErrorState error={rooms.error} />}
        {rooms.data && (
          <Row gutter={[12, 12]}>
            {rooms.data.map((room) => (
              <Col key={room.RoomID} xs={8} sm={6} md={4}>
                <Link to={`/rooms/${room.RoomID}`}>
                  <Card
                    size="small"
                    hoverable
                    style={{
                      textAlign: "center",
                      background: statusColor[room.Status],
                      borderColor: statusBorder[room.Status],
                    }}
                  >
                    <div style={{ fontSize: 20, fontWeight: 700, color: statusTextColor[room.Status] }}>
                      {room.RoomNo}
                    </div>
                    <div style={{ fontSize: 12, color: statusTextColor[room.Status] }}>{room.Status}</div>
                  </Card>
                </Link>
              </Col>
            ))}
          </Row>
        )}
      </div>

      <Space size={16}>
        <Tag color="success">ຫວ່າງ</Tag>
        <Tag color="error">ມີຄົນເຊົ່າ</Tag>
        <Tag color="warning">ສ້ອມແປງ</Tag>
      </Space>
    </Space>
  );
}
