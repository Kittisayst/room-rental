import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Button, Collapse, Modal, Skeleton } from "antd";
import {
  WhatsAppOutlined,
  EnvironmentOutlined,
  DollarCircleOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  SearchOutlined,
  MessageOutlined,
  FileDoneOutlined,
  ClockCircleOutlined,
  PhoneOutlined,
  ExclamationCircleOutlined,
} from "@ant-design/icons";
import { usePublicRooms, useSiteConfig } from "../hooks/useLanding";
import { useIsMobile } from "../hooks/useIsMobile";
import { formatKip } from "../lib/format";
import type { PublicRoom } from "../types";

// TODO: ແທນຄ່າ placeholder ພວກນີ້ດ້ວຍຈຸດເດັ່ນ/ຂໍ້ມູນຈິງຂອງຫ້ອງແຖວ
const WHY_US = [
  { icon: <EnvironmentOutlined />, title: "ທຳເລດີ", description: "ໃກ້ຕົວເມືອງ, ເດີນທາງສະດວກ" },
  { icon: <DollarCircleOutlined />, title: "ລາຄາຍຸຕິທຳ", description: "ລາຄາຄົງທີ່ ບໍ່ມີຄ່າໃຊ້ຈ່າຍແອບແຝງ" },
  { icon: <SafetyCertificateOutlined />, title: "ປອດໄພ 24 ຊມ.", description: "ມີຮັ້ວ ແລະ ລະບົບຮັກສາຄວາມປອດໄພ" },
  { icon: <ThunderboltOutlined />, title: "ພ້ອມເຂົ້າຢູ່ທັນທີ", description: "ຫ້ອງພ້ອມໃຊ້ງານ ບໍ່ຕ້ອງລໍຖ້າດົນ" },
];

// TODO: ແທນຄ່າ placeholder ຂັ້ນຕອນຕາມຂະບວນການຈິງ
const STEPS = [
  { icon: <SearchOutlined />, title: "ເລືອກຫ້ອງ", description: "ເບິ່ງຫ້ອງທີ່ຫວ່າງ ແລະ ເລືອກອັນທີ່ຖືກໃຈ" },
  { icon: <MessageOutlined />, title: "ຕິດຕໍ່ WhatsApp", description: "ຝາກຊື່-ເບີໂທ ແລ້ວລົມລາຍລະອຽດກັບພວກເຮົາ" },
  { icon: <FileDoneOutlined />, title: "ນັດເບິ່ງຫ້ອງ/ເຊັນສັນຍາ", description: "ນັດວັນເວລາເບິ່ງຫ້ອງ ແລ້ວເຊັນສັນຍາເຂົ້າຢູ່ໄດ້ເລີຍ" },
];

// TODO: ແທນຄ່າ placeholder ດ້ວຍຄຳຖາມ-ຄຳຕອບຈິງ
const FAQ_ITEMS = [
  { question: "ມັດຈຳເທົ່າໃດ?", answer: "[ຄຳຕອບ placeholder — ແທນດ້ວຍຈຳນວນມັດຈຳຈິງ]" },
  { question: "ສັນຍາຂັ້ນຕ່ຳກີ່ເດືອນ?", answer: "[ຄຳຕອບ placeholder — ແທນດ້ວຍເງື່ອນໄຂສັນຍາຈິງ]" },
  { question: "ລວມຄ່ານ້ຳ-ໄຟບໍ່?", answer: "[ຄຳຕອບ placeholder — ແທນດ້ວຍນະໂຍບາຍຄ່ານ້ຳ-ໄຟຈິງ]" },
  { question: "ຈອງລ່ວງໜ້າໄດ້ບໍ່?", answer: "[ຄຳຕອບ placeholder — ແທນດ້ວຍນະໂຍບາຍການຈອງຈິງ]" },
];

function iconBadgeStyle(size = 48): CSSProperties {
  return {
    width: size,
    height: size,
    borderRadius: "50%",
    background: "#FBEEE2",
    color: "#C2410C",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: size * 0.42,
    flexShrink: 0,
  };
} 

function stepNodeStyle(size = 48): CSSProperties {
  return {
    width: size,
    height: size,
    borderRadius: "50%",
    background: "#C2410C",
    color: "#fff",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 800,
    fontSize: size * 0.375,
    flexShrink: 0,
    boxShadow: "0 4px 14px rgba(194,65,12,0.25)",
  };
}

function SectionHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ textAlign: "center", marginBottom: 36 }}>
      <h2 style={{ fontSize: "clamp(22px, 3.5vw, 30px)", fontWeight: 800, margin: "0 0 8px" }}>{title}</h2>
      {subtitle && <p style={{ fontSize: 15, color: "#57534E", margin: 0 }}>{subtitle}</p>}
    </div>
  );
}

function parseImages(images?: string): string[] {
  return (images ?? "").split(",").map((s) => s.trim()).filter(Boolean);
}

function buildWhatsAppUrl(number: string, text: string): string {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

// ຄ່າເລີ່ມຕົ້ນ (ຕົວຢ່າງ) — ໃຊ້ເມື່ອຍັງບໍ່ໄດ້ຕັ້ງຄ່າໃນ /admin/settings, ຈຸດແຜນທີ່ຕົວຢ່າງແມ່ນນະຄອນຫຼວງວຽງຈັນ
const DEFAULT_LOCATION_ADDRESS = "ບ້ານ..., ເມືອງ..., ແຂວງ...";
const DEFAULT_LOCATION_HOURS = "ຈັນ - ອາທິດ, 08:00 - 18:00";
const DEFAULT_LOCATION_QUERY = "Vientiane, Laos";

function buildMapUrls(query: string) {
  const q = encodeURIComponent(query);
  return {
    embed: `https://www.google.com/maps?q=${q}&output=embed`,
    link: `https://www.google.com/maps/search/?api=1&query=${q}`,
  };
}

export function Landing() {
  const rooms = usePublicRooms();
  const config = useSiteConfig();
  const isMobile = useIsMobile();
  const [detailRoom, setDetailRoom] = useState<PublicRoom | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [showFab, setShowFab] = useState(false);
  const [fabViewportOffset, setFabViewportOffset] = useState(0);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setShowFab(!entry.isIntersecting), { threshold: 0 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Mobile browser (ໂດຍສະເພາະ iOS Safari) ເລື່ອນ toolbar ດ້ານລຸ່ມເຂົ້າ-ອອກຕອນ scroll ຂຶ້ນ-ລົງ, ເຮັດໃຫ້
  // position:fixed ອີງໃສ່ layout viewport ເກົ່າຄິດໄລ່ຕຳແໜ່ງຜິດຊົ່ວຄາວ (ປຸ່ມລົງໄປທັບ toolbar) — ໃຊ້
  // visualViewport API ຄິດໄລ່ໄລຍະຫ່າງທີ່ແທ້ຈິງແທນ ເພື່ອໃຫ້ປຸ່ມຄົງຢູ່ຈຸດດຽວກັບຂອບຈໍທີ່ເບິ່ງເຫັນໄດ້ຈິງສະເໝີ
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const updateOffset = () => {
      const offset = window.innerHeight - vv.height - vv.offsetTop;
      setFabViewportOffset(Math.max(0, offset));
    };
    updateOffset();
    vv.addEventListener("resize", updateOffset);
    vv.addEventListener("scroll", updateOffset);
    return () => {
      vv.removeEventListener("resize", updateOffset);
      vv.removeEventListener("scroll", updateOffset);
    };
  }, []);

  const whatsAppNumber = config.data?.WhatsAppNumber ?? "";
  const locationAddress = config.data?.LocationAddress || DEFAULT_LOCATION_ADDRESS;
  const locationHours = config.data?.LocationHours || DEFAULT_LOCATION_HOURS;
  const mapUrls = buildMapUrls(config.data?.LocationQuery || DEFAULT_LOCATION_QUERY);

  const roomWhatsAppUrl = (room: PublicRoom) =>
    whatsAppNumber
      ? buildWhatsAppUrl(whatsAppNumber, `ສະບາຍດີ ສົນໃຈຫ້ອງ ${room.RoomNo} ລາຄາ ${formatKip(room.MonthlyPrice)}/ເດືອນ`)
      : undefined;

  const generalWhatsAppUrl = whatsAppNumber
    ? buildWhatsAppUrl(whatsAppNumber, "ສະບາຍດີ ສົນໃຈສອບຖາມຫ້ອງເຊົ່າ")
    : undefined;

  const openDetail = (room: PublicRoom) => {
    setActiveImage(0);
    setDetailRoom(room);
  };

  const detailImages = detailRoom ? parseImages(detailRoom.Images) : [];

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#FAF6F0",
        color: "#292524",
        fontFamily: '"Noto Sans Lao", system-ui, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <header
        ref={heroRef}
        style={{
          padding: "64px 20px 56px",
          textAlign: "center",
          background: "linear-gradient(180deg, #FBEEE2 0%, #FAF6F0 100%)",
          borderBottom: "1px solid #EEE1D1",
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: 2, color: "#C2410C", fontWeight: 700, marginBottom: 12 }}>
          ຫ້ອງແຖວໃຫ້ເຊົ່າ
        </div>
        <h1 style={{ fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, margin: "0 0 16px", lineHeight: 1.25 }}>
          ຫ້ອງແຖວສະອາດ ປອດໄພ
          <br />
          ພ້ອມເຂົ້າຢູ່ໄດ້ເລີຍ
        </h1>
        <p style={{ fontSize: 16, color: "#57534E", maxWidth: 460, margin: "0 auto 28px" }}>
          ເລືອກຫ້ອງທີ່ທ່ານສົນໃຈ ແລ້ວກົດຕິດຕໍ່ສອບຖາມຜ່ານ WhatsApp ໄດ້ທັນທີ
        </p>
        {generalWhatsAppUrl && (
          <a
            href={generalWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              background: "#25D366",
              color: "#fff",
              padding: "10px 22px",
              borderRadius: 999,
              fontWeight: 600,
              textDecoration: "none",
              boxShadow: "0 4px 14px rgba(37,211,102,0.35)",
            }}
          >
            <WhatsAppOutlined /> ຕິດຕໍ່ຜ່ານ WhatsApp
          </a>
        )}
      </header>

      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "56px 20px 0" }}>
        <SectionHeading title="ເປັນຫຍັງຕ້ອງເລືອກຫ້ອງແຖວຂອງເຮົາ" subtitle="ຈຸດເດັ່ນທີ່ລູກຄ້າຂອງເຮົາໄວ້ວາງໃຈ" />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 24 }}>
          {WHY_US.map((item) => (
            <div key={item.title} style={{ textAlign: "center" }}>
              <div style={{ ...iconBadgeStyle(56), margin: "0 auto 16px" }}>{item.icon}</div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 6 }}>{item.title}</div>
              <div style={{ fontSize: 14, color: "#57534E" }}>{item.description}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "56px 20px 0" }}>
        <SectionHeading title="ຂັ້ນຕອນການເຊົ່າ" subtitle="ງ່າຍໆ ພຽງ 3 ຂັ້ນຕອນ" />
        {isMobile ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            {STEPS.map((step, i) => (
              <div key={step.title} style={{ display: "flex", gap: 16 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
                  <div style={stepNodeStyle(40)}>{i + 1}</div>
                  {i < STEPS.length - 1 && <div style={{ width: 2, flex: 1, minHeight: 28, background: "#EEE1D1" }} />}
                </div>
                <div style={{ paddingBottom: 28 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span style={{ color: "#C2410C", fontSize: 15 }}>{step.icon}</span>
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{step.title}</span>
                  </div>
                  <div style={{ fontSize: 14, color: "#57534E" }}>{step.description}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ position: "relative" }}>
            <div
              style={{
                position: "absolute",
                top: 24,
                left: `${100 / (STEPS.length * 2)}%`,
                right: `${100 / (STEPS.length * 2)}%`,
                height: 2,
                background: "#EEE1D1",
              }}
            />
            <div style={{ display: "flex", position: "relative" }}>
              {STEPS.map((step, i) => (
                <div key={step.title} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
                  <div style={stepNodeStyle(48)}>{i + 1}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, margin: "16px 0 6px" }}>
                    <span style={{ color: "#C2410C", fontSize: 16 }}>{step.icon}</span>
                    <span style={{ fontSize: 16, fontWeight: 700 }}>{step.title}</span>
                  </div>
                  <div style={{ fontSize: 14, color: "#57534E", maxWidth: 220 }}>{step.description}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "56px 20px 0" }}>
        <SectionHeading title="ຫ້ອງທີ່ຫວ່າງຕອນນີ້" subtitle="ເລືອກຫ້ອງທີ່ທ່ານສົນໃຈ ແລ້ວກົດຕິດຕໍ່ສອບຖາມ" />
        {rooms.isLoading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 24 }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ background: "#fff", borderRadius: 16, padding: 16 }}>
                <Skeleton.Image active style={{ width: "100%", height: 160 }} />
                <Skeleton active paragraph={{ rows: 2 }} />
              </div>
            ))}
          </div>
        ) : rooms.isError ? (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#78716C" }}>
            <ExclamationCircleOutlined style={{ fontSize: 28, color: "#C2410C", marginBottom: 12, display: "block" }} />
            <p style={{ fontSize: 16, margin: "0 0 16px" }}>ບໍ່ສາມາດໂຫຼດຂໍ້ມູນຫ້ອງໄດ້ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ</p>
            <Button onClick={() => rooms.refetch()}>ລອງໃໝ່</Button>
          </div>
        ) : rooms.data && rooms.data.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 24 }}>
            {rooms.data.map((room) => {
              const images = parseImages(room.Images);
              return (
                <div
                  key={room.RoomID}
                  onClick={() => openDetail(room)}
                  style={{
                    background: "#fff",
                    borderRadius: 16,
                    overflow: "hidden",
                    boxShadow: "0 2px 10px rgba(41,37,36,0.06)",
                    display: "flex",
                    flexDirection: "column",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      height: 170,
                      background: images[0] ? `#EEE1D1 url(${images[0]}) center/cover no-repeat` : "#EEE1D1",
                      display: images[0] ? undefined : "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#A8A29E",
                      fontSize: 13,
                    }}
                  >
                    {!images[0] && "ບໍ່ມີຮູບພາບ"}
                  </div>
                  <div style={{ padding: 18, display: "flex", flexDirection: "column", flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
                      <span style={{ fontSize: 18, fontWeight: 700 }}>ຫ້ອງ {room.RoomNo}</span>
                      {room.Type && <span style={{ fontSize: 12, color: "#A8A29E" }}>{room.Type}</span>}
                    </div>
                    <span style={{ fontSize: 12, color: "#C2410C", fontWeight: 600 }}>ເບິ່ງລາຍລະອຽດ ແລະ ຮູບພາບ →</span>
                    {room.Description && (
                      <p
                        style={{
                          fontSize: 14,
                          color: "#57534E",
                          margin: "4px 0 12px",
                          flex: 1,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {room.Description}
                      </p>
                    )}
                    <div style={{ marginTop: "auto" }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#C2410C" }}>
                        {formatKip(room.MonthlyPrice)} <span style={{ fontSize: 13, fontWeight: 500, color: "#78716C" }}>/ ເດືອນ</span>
                      </div>
                      {room.YearlyPrice ? (
                        <div style={{ fontSize: 13, color: "#A8A29E", marginBottom: 12 }}>
                          {formatKip(room.YearlyPrice)} / ປີ
                        </div>
                      ) : (
                        <div style={{ marginBottom: 12 }} />
                      )}
                      <Button
                        block
                        size="large"
                        href={roomWhatsAppUrl(room)}
                        target="_blank"
                        rel="noopener noreferrer"
                        disabled={!whatsAppNumber}
                        icon={<WhatsAppOutlined />}
                        onClick={(e) => e.stopPropagation()}
                        style={{ background: "#C2410C", color: "#fff", border: "none", fontWeight: 600 }}
                      >
                        ຕິດຕໍ່ສອບຖາມ
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "#78716C" }}>
            <p style={{ fontSize: 16 }}>ບໍ່ມີຫ້ອງຫວ່າງໃນຂະນະນີ້, ຕິດຕໍ່ WhatsApp ເພື່ອສອບຖາມ ຫຼື ຈອງລ່ວງໜ້າ</p>
          </div>
        )}
      </main>

      <section style={{ maxWidth: 720, margin: "0 auto", padding: "56px 20px 0" }}>
        <SectionHeading title="ຄຳຖາມທີ່ພົບເລື້ອຍ" />
        <Collapse
          bordered={false}
          style={{ background: "transparent" }}
          items={FAQ_ITEMS.map((item, i) => ({
            key: i,
            label: <span style={{ fontWeight: 600 }}>{item.question}</span>,
            children: <span style={{ color: "#57534E" }}>{item.answer}</span>,
            style: { background: "#fff", borderRadius: 12, marginBottom: 12, border: "none" },
          }))}
        />
      </section>

      <section style={{ maxWidth: 1080, margin: "0 auto", padding: "56px 20px 80px" }}>
        <h2 style={{ fontSize: "clamp(22px, 3.5vw, 30px)", fontWeight: 800, margin: "0 0 24px" }}>
          ຫາພວກເຮົາໄດ້ຢູ່ໃສ
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 1fr)",
            gap: 24,
          }}
          className="landing-location-grid"
        >
          <iframe
            title="ແຜນທີ່"
            src={mapUrls.embed}
            style={{ width: "100%", height: 320, border: 0, borderRadius: 16 }}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              padding: 24,
              boxShadow: "0 2px 10px rgba(41,37,36,0.06)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <EnvironmentOutlined style={{ fontSize: 18, color: "#C2410C", marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 13, color: "#A8A29E" }}>ທີ່ຢູ່</div>
                <div style={{ fontSize: 15 }}>{locationAddress}</div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <ClockCircleOutlined style={{ fontSize: 18, color: "#C2410C", marginTop: 2 }} />
              <div>
                <div style={{ fontSize: 13, color: "#A8A29E" }}>ເວລາເປີດ</div>
                <div style={{ fontSize: 15 }}>{locationHours}</div>
              </div>
            </div>
            {whatsAppNumber && (
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                <PhoneOutlined style={{ fontSize: 18, color: "#C2410C", marginTop: 2 }} />
                <div>
                  <div style={{ fontSize: 13, color: "#A8A29E" }}>ເບີໂທ / WhatsApp</div>
                  <div style={{ fontSize: 15 }}>{whatsAppNumber}</div>
                </div>
              </div>
            )}
            <a
              href={mapUrls.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginTop: 8,
                padding: "10px 22px",
                borderRadius: 999,
                fontWeight: 600,
                textDecoration: "none",
                color: "#C2410C",
                border: "1.5px solid #C2410C",
              }}
            >
              ນຳທາງໄປຫາຫ້ອງແຖວ
            </a>
          </div>
        </div>
      </section>

      {showFab && generalWhatsAppUrl && (
        <a
          href={generalWhatsAppUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="ຕິດຕໍ່ຜ່ານ WhatsApp"
          style={{
            position: "fixed",
            right: 20,
            bottom: `calc(20px + env(safe-area-inset-bottom, 0px) + ${fabViewportOffset}px)`,
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "#25D366",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 26,
            boxShadow: "0 4px 14px rgba(37,211,102,0.45)",
            zIndex: 30,
            transform: "translateZ(0)",
          }}
        >
          <WhatsAppOutlined />
        </a>
      )}

      <Modal
        title={isMobile ? undefined : detailRoom ? `ຫ້ອງ ${detailRoom.RoomNo}` : ""}
        open={!!detailRoom}
        onCancel={() => setDetailRoom(null)}
        footer={null}
        width={isMobile ? "100vw" : "min(560px, 92vw)"}
        centered={!isMobile}
        closeIcon={isMobile ? false : undefined}
        style={
          isMobile
            ? { top: 0, padding: 0, margin: 0, maxWidth: "100vw" }
            : undefined
        }
        styles={
          isMobile
            ? {
                container: { borderRadius: 0, height: "100dvh", padding: 0, display: "flex", flexDirection: "column" },
                body: { flex: 1, minHeight: 0, display: "flex", flexDirection: "column", padding: 0 },
              }
            : undefined
        }
      >
        {detailRoom && (
          <div
            style={
              isMobile
                ? { flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }
                : undefined
            }
          >
            <div
              style={
                isMobile
                  ? { position: "relative", flex: "0 0 38vh" }
                  : undefined
              }
            >
              {detailImages.length > 0 ? (
                <div
                  style={{
                    height: isMobile ? "100%" : 280,
                    borderRadius: isMobile ? 0 : 12,
                    marginBottom: isMobile ? 0 : 8,
                    background: `#EEE1D1 url(${detailImages[activeImage]}) center/cover no-repeat`,
                  }}
                />
              ) : (
                <div
                  style={{
                    height: isMobile ? "100%" : 200,
                    borderRadius: isMobile ? 0 : 12,
                    marginBottom: isMobile ? 0 : 16,
                    background: "#EEE1D1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#A8A29E",
                  }}
                >
                  ບໍ່ມີຮູບພາບ
                </div>
              )}
              {isMobile && (
                <button
                  onClick={() => setDetailRoom(null)}
                  aria-label="ປິດ"
                  style={{
                    position: "absolute",
                    top: 12,
                    right: 12,
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    border: "none",
                    background: "rgba(0,0,0,0.45)",
                    color: "#fff",
                    fontSize: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              )}
              {isMobile && (
                <div
                  style={{
                    position: "absolute",
                    left: 12,
                    bottom: 12,
                    background: "rgba(0,0,0,0.55)",
                    color: "#fff",
                    fontSize: 16,
                    fontWeight: 700,
                    padding: "4px 12px",
                    borderRadius: 999,
                  }}
                >
                  ຫ້ອງ {detailRoom.RoomNo}
                </div>
              )}
            </div>

            {detailImages.length > 1 && (
              <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: isMobile ? "8px 16px" : 0, marginBottom: isMobile ? 0 : 16 }}>
                {detailImages.map((url, i) => (
                  <button
                    key={url}
                    onClick={() => setActiveImage(i)}
                    style={{
                      width: 48,
                      height: 48,
                      flexShrink: 0,
                      borderRadius: 8,
                      border: i === activeImage ? "2px solid #C2410C" : "2px solid transparent",
                      padding: 0,
                      cursor: "pointer",
                      background: `#EEE1D1 url(${url}) center/cover no-repeat`,
                    }}
                  />
                ))}
              </div>
            )}

            <div
              style={
                isMobile
                  ? { flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 16px" }
                  : undefined
              }
            >
              {detailRoom.Type && <div style={{ color: "#A8A29E", fontSize: 13, marginBottom: 4 }}>{detailRoom.Type}</div>}
              {detailRoom.Description && (
                <p style={{ fontSize: 15, color: "#57534E", marginBottom: isMobile ? 0 : 16 }}>{detailRoom.Description}</p>
              )}
            </div>

            <div style={{ padding: isMobile ? "12px 16px" : 0, flexShrink: 0 }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#C2410C" }}>
                {formatKip(detailRoom.MonthlyPrice)} <span style={{ fontSize: 14, fontWeight: 500, color: "#78716C" }}>/ ເດືອນ</span>
              </div>
              {detailRoom.YearlyPrice && (
                <div style={{ fontSize: 14, color: "#A8A29E", marginBottom: 12 }}>{formatKip(detailRoom.YearlyPrice)} / ປີ</div>
              )}

              <Button
                block
                size="large"
                href={roomWhatsAppUrl(detailRoom)}
                target="_blank"
                rel="noopener noreferrer"
                disabled={!whatsAppNumber}
                icon={<WhatsAppOutlined />}
                style={{ background: "#C2410C", color: "#fff", border: "none", fontWeight: 600, marginTop: 8 }}
              >
                ຕິດຕໍ່ສອບຖາມ
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
