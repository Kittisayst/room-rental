import { Card, Col, Row, Space, Statistic, Tag, theme, Typography } from "antd";
import { Link } from "react-router-dom";
import dayjs from "dayjs";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useRooms } from "../hooks/useRooms";
import { useContracts } from "../hooks/useContracts";
import { useDashboardSummary, useRevenueTrend } from "../hooks/useDashboard";
import { LoadingState, ErrorState } from "../components/Feedback";
import { useStatusColors } from "../lib/statusColors";
import { formatKip } from "../lib/format";
import { formatDate, formatPeriod } from "../lib/date";

const { Title } = Typography;

function formatDaysLeft(endDate: string) {
  const days = dayjs(endDate).startOf("day").diff(dayjs().startOf("day"), "day");
  if (days < 0) return "ໝົດອາຍຸແລ້ວ";
  if (days === 0) return "ໝົດມື້ນີ້";
  return `${days} ວັນ`;
}

export function Dashboard() {
  const { token } = theme.useToken();
  const statusColors = useStatusColors();
  const rooms = useRooms();
  const contracts = useContracts();
  const summary = useDashboardSummary();
  const revenueTrend = useRevenueTrend(6);

  const trendData = (revenueTrend.data ?? []).map((p) => ({
    ...p,
    label: formatPeriod(p.period),
  }));

  const occupancyData = summary.data
    ? (["ຫວ່າງ", "ມີຄົນເຊົ່າ", "ສ້ອມແປງ"] as const)
        .map((s) => ({ name: s, value: summary.data!.rooms[s] }))
        .filter((d) => d.value > 0)
    : [];

  // ຫ້ອງໜຶ່ງຄວນມີສັນຍາໃຊ້ງານໄດ້ຄັ້ງລະ 1 ອັນ — ເກັບເອົາອັນລ້າສຸດຖ້າມີຫຼາຍກວ່ານັ້ນ
  const contractEndDateByRoom = new Map<string, string>();
  (contracts.data ?? []).forEach((c) => {
    if (c.Status !== "ໃຊ້ງານ") return;
    const existing = contractEndDateByRoom.get(c.RoomID);
    if (!existing || dayjs(c.EndDate).isAfter(dayjs(existing))) {
      contractEndDateByRoom.set(c.RoomID, c.EndDate);
    }
  });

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
              styles={{ content: { color: token.colorWarningText } }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="ບິນເກີນກຳນົດ"
              value={summary.data ? `${summary.data.overdue.count} ໃບ` : "-"}
              styles={{ content: { color: token.colorErrorText } }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[12, 24]}>
        <Col xs={24} lg={15}>
          <Title level={5}>ແນວໂນ້ມລາຍຮັບ (6 ເດືອນຍ້ອນຫຼັງ)</Title>
          {revenueTrend.isLoading && <LoadingState label="ກຳລັງໂຫຼດຂໍ້ມູນລາຍຮັບ..." />}
          {revenueTrend.isError && <ErrorState error={revenueTrend.error} />}
          {revenueTrend.data && (
            <Card size="small">
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={trendData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="label" fontSize={12} />
                    <YAxis
                      fontSize={12}
                      width={56}
                      tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}ລ້ານ` : String(v))}
                    />
                    <Tooltip formatter={(v) => [formatKip(Number(v)), "ລາຍຮັບ"]} />
                    <Bar dataKey="revenue" fill="#1677ff" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
        </Col>
        <Col xs={24} lg={9}>
          <Title level={5}>ອັດຕາການເຂົ້າພັກ</Title>
          {summary.isLoading && <LoadingState label="ກຳລັງໂຫຼດຂໍ້ມູນຫ້ອງ..." />}
          {summary.isError && <ErrorState error={summary.error} />}
          {summary.data && (
            <Card size="small">
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={occupancyData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={2}
                      label={({ value, percent }) => `${value} (${Math.round((percent ?? 0) * 100)}%)`}
                      labelLine={false}
                      fontSize={12}
                    >
                      {occupancyData.map((d) => (
                        <Cell key={d.name} fill={statusColors.room(d.name).border} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, name) => [`${Number(v)} ຫ້ອງ`, String(name)]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}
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
                <Link to={`/admin/rooms/${room.RoomID}`}>
                  <Card
                    size="small"
                    hoverable
                    style={{
                      textAlign: "center",
                      background: statusColors.room(room.Status).bg,
                      borderColor: statusColors.room(room.Status).border,
                    }}
                  >
                    <div style={{ fontSize: 20, fontWeight: 700, color: statusColors.room(room.Status).text }}>
                      {room.RoomNo}
                    </div>
                    <div style={{ fontSize: 12, color: statusColors.room(room.Status).text }}>{room.Status}</div>
                    {room.Status === "ມີຄົນເຊົ່າ" && contractEndDateByRoom.get(room.RoomID) && (
                      <div style={{ fontSize: 11, color: statusColors.room(room.Status).text, marginTop: 2 }}>
                        ໝົດ {formatDate(contractEndDateByRoom.get(room.RoomID))} (
                        {formatDaysLeft(contractEndDateByRoom.get(room.RoomID)!)})
                      </div>
                    )}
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
