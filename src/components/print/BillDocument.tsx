import { formatDate, formatPeriod } from "../../lib/date";
import { formatKip } from "../../lib/format";
import type { Payment, Room, Tenant } from "../../types";

interface BillDocumentProps {
  payment: Payment;
  tenant?: Tenant;
  room?: Room;
}

export function BillDocument({ payment, tenant, room }: BillDocumentProps) {
  return (
    <div style={{ padding: 32, fontFamily: "'Noto Sans Lao', sans-serif", maxWidth: 480 }}>
      <h2 style={{ textAlign: "center", marginBottom: 0 }}>ບິນຄ່າເຊົ່າ</h2>
      <p style={{ textAlign: "center", color: "#666", marginTop: 4 }}>ເລກທີ {payment.PaymentID}</p>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 24, fontSize: 14 }}>
        <tbody>
          <Row label="ຜູ້ເຊົ່າ" value={tenant?.Name ?? "-"} />
          <Row label="ຫ້ອງ" value={room?.RoomNo ?? "-"} />
          <Row label="ສັນຍາເລກທີ" value={payment.ContractID} />
          <Row label="ງວດ" value={formatPeriod(payment.PeriodLabel)} />
          <Row label="ວັນຄົບກຳນົດ" value={formatDate(payment.DueDate)} />
          <Row label="ຍອດຄ່າເຊົ່າ" value={formatKip(payment.Amount)} />
          <Row label="ສະຖານະ" value={payment.Status} />
        </tbody>
      </table>

      <p style={{ marginTop: 40, color: "#666", fontSize: 12, textAlign: "right" }}>
        ພິມເມື່ອ {new Date().toLocaleString("lo-LA")}
      </p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <tr>
      <td style={{ padding: "6px 4px", color: "#666", width: "40%" }}>{label}</td>
      <td style={{ padding: "6px 4px", fontWeight: 600 }}>{value}</td>
    </tr>
  );
}
