import { useEffect, useRef, useState, type MutableRefObject } from "react";
import { Button, Input, Space, Typography } from "antd";
import { AimOutlined } from "@ant-design/icons";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L, { type Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

const { Text } = Typography;

// ແກ້ bug ມາດຕະຖານຂອງ Leaflet+bundler: default marker icon ຫາໄຟລ໌ບໍ່ພົບຖ້າບໍ່ set path ດ້ວຍມື
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DEFAULT_CENTER: [number, number] = [17.9757, 102.6331]; // ນະຄອນຫຼວງວຽງຈັນ

function parseLatLng(value?: string): [number, number] | null {
  if (!value) return null;
  const parts = value.split(",").map((s) => Number(s.trim()));
  if (parts.length === 2 && parts.every((n) => !Number.isNaN(n))) {
    return [parts[0], parts[1]];
  }
  return null;
}

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// ບໍ່ render ຫຍັງ — ມີໜ້າທີ່ພຽງແຕ່ຈັບ instance ຂອງແຜນທີ່ໄວ້ໃນ ref ເພື່ອໃຫ້ປຸ່ມນອກ MapContainer ສັ່ງ flyTo ໄດ້
function MapRefCapture({ mapRef }: { mapRef: MutableRefObject<LeafletMap | null> }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);
  return null;
}

interface LocationPickerProps {
  value?: string;
  onChange?: (value: string) => void;
}

export function LocationPicker({ value, onChange }: LocationPickerProps) {
  const parsed = parseLatLng(value);
  const mapRef = useRef<LeafletMap | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);

  const handlePick = (lat: number, lng: number) => {
    onChange?.(`${lat.toFixed(6)},${lng.toFixed(6)}`);
  };

  const handleUseCurrentLocation = () => {
    setLocateError(null);
    if (!navigator.geolocation) {
      setLocateError("ບຣາວເຊີນີ້ບໍ່ຮອງຮັບການຫາຕຳແໜ່ງ");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        handlePick(latitude, longitude);
        mapRef.current?.flyTo([latitude, longitude], 16);
        setLocating(false);
      },
      () => {
        setLocateError("ຫາຕຳແໜ່ງບໍ່ໄດ້ — ກະລຸນາອະນຸຍາດການເຂົ້າເຖິງຕຳແໜ່ງ ຫຼື ເລືອກຈຸດເອງໃນແຜນທີ່");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div>
      <Space.Compact block style={{ marginBottom: 8 }}>
        <Input
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="ເຊັ່ນ Vientiane, Laos ຫຼື ກົດເລືອກຈຸດໃນແຜນທີ່ລຸ່ມນີ້"
        />
        <Button icon={<AimOutlined />} loading={locating} onClick={handleUseCurrentLocation}>
          ຕຳແໜ່ງປະຈຸບັນ
        </Button>
      </Space.Compact>
      {locateError && (
        <Text type="danger" style={{ display: "block", fontSize: 12, marginBottom: 8 }}>
          {locateError}
        </Text>
      )}
      <div style={{ borderRadius: 8, overflow: "hidden", border: "1px solid #d9d9d9" }}>
        <MapContainer center={parsed ?? DEFAULT_CENTER} zoom={parsed ? 15 : 12} style={{ height: 280, width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {parsed && <Marker position={parsed} />}
          <ClickHandler onPick={handlePick} />
          <MapRefCapture mapRef={mapRef} />
        </MapContainer>
      </div>
      <div style={{ fontSize: 12, color: "#78716C", marginTop: 4 }}>
        ກົດ "ຕຳແໜ່ງປະຈຸບັນ" ເພື່ອຫາຕຳແໜ່ງໂດຍປະມານກ່ອນ ແລ້ວກົດຢູ່ຈຸດທີ່ຖືກຕ້ອງແທ້ຈິງໃນແຜນທີ່ອີກເທື່ອໜຶ່ງເພື່ອຢືນຢັນ
      </div>
    </div>
  );
}
