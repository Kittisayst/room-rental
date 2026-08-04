import { formatDate } from "../../lib/date";
import { formatKip } from "../../lib/format";
import type { Contract, Room, Tenant } from "../../types";

interface ContractDocumentProps {
  contract: Contract;
  tenant?: Tenant;
  room?: Room;
}

export function ContractDocument({ contract, tenant, room }: ContractDocumentProps) {
  return (
    <div style={{ padding: 32, fontFamily: "'Noto Sans Lao', sans-serif", maxWidth: 560 }}>
      <h2 style={{ textAlign: "center", marginBottom: 0 }}>ສັນຍາເຊົ່າຫ້ອງ</h2>
      <p style={{ textAlign: "center", color: "#666", marginTop: 4 }}>ເລກທີ {contract.ContractID}</p>

      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 24, fontSize: 14 }}>
        <tbody>
          <Row label="ຜູ້ເຊົ່າ" value={tenant?.Name ?? "-"} />
          <Row label="ເບີໂທ" value={tenant?.Phone ?? "-"} />
          <Row label="ຫ້ອງ" value={room?.RoomNo ?? "-"} />
          <Row label="ປະເພດເຊົ່າ" value={contract.RentType} />
          <Row label="ຄ່າເຊົ່າຕໍ່ງວດ" value={formatKip(contract.RentAmount)} />
          <Row label="ເງິນມັດຈຳ" value={contract.Deposit ? formatKip(contract.Deposit) : "-"} />
          <Row label="ວັນເລີ່ມສັນຍາ" value={formatDate(contract.StartDate)} />
          <Row label="ວັນສິ້ນສຸດສັນຍາ" value={formatDate(contract.EndDate)} />
          <Row label="ສະຖານະ" value={contract.Status} />
        </tbody>
      </table>

      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 64 }}>
        <SignatureLine label="ລາຍເຊັນຜູ້ໃຫ້ເຊົ່າ" />
        <SignatureLine label="ລາຍເຊັນຜູ້ເຊົ່າ" />
      </div>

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

function SignatureLine({ label }: { label: string }) {
  return (
    <div style={{ textAlign: "center", width: "40%" }}>
      <div style={{ borderTop: "1px solid #333", marginBottom: 6 }} />
      <span style={{ fontSize: 13, color: "#666" }}>{label}</span>
    </div>
  );
}
