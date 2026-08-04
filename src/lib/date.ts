import dayjs from "dayjs";

export const DATE_FORMAT = "DD/MM/YYYY";
export const PERIOD_FORMAT = "MM/YYYY";

// Google Sheets ບາງຄັ້ງ auto-convert ຄ່າ string ວັນທີ/ງວດ (ເຊັ່ນ "2026-05") ໃຫ້ເປັນ Date cell ຈິງ —
// ຄ່າທີ່ໄດ້ຈາກ API ຈຶ່ງອາດເປັນ string ຫຼື Date object ກໍ່ໄດ້, dayjs() ຮັບໄດ້ທັງສອງແບບ
export function formatDate(value?: string | null): string {
  if (!value) return "-";
  const d = dayjs(value);
  return d.isValid() ? d.format(DATE_FORMAT) : String(value);
}

// ສຳລັບ PeriodLabel ("YYYY-MM") ທີ່ອາດຖືກ Sheets ປ່ຽນເປັນ Date ຄືກັນ
export function formatPeriod(value?: string | null): string {
  if (!value) return "-";
  const d = dayjs(value);
  return d.isValid() ? d.format(PERIOD_FORMAT) : String(value);
}
