import React, { useMemo, useState } from "react";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CheckCircle2, Clock, Navigation, Radio } from "lucide-react";
import type { BookingDetail } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";

const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const AREA_COORDS: Array<{ match: string; coords: [number, number] }> = [
  { match: "subang", coords: [3.0567, 101.5851] },
  { match: "usj", coords: [3.0462, 101.5865] },
  { match: "sunway", coords: [3.0733, 101.6075] },
  { match: "petaling", coords: [3.1073, 101.6067] },
  { match: "damansara", coords: [3.1578, 101.6134] },
  { match: "bangsar", coords: [3.1292, 101.6717] },
  { match: "mont kiara", coords: [3.1709, 101.6524] },
  { match: "cheras", coords: [3.1068, 101.7259] },
  { match: "ampang", coords: [3.1478, 101.7621] },
  { match: "shah alam", coords: [3.0738, 101.5183] },
  { match: "puchong", coords: [3.0226, 101.6169] },
  { match: "cyberjaya", coords: [2.9213, 101.6559] },
  { match: "klang", coords: [3.0449, 101.4456] },
];

const resolveDestinationCoords = (
  address: string,
  origin: [number, number],
): [number, number] => {
  const lower = address.toLowerCase();
  for (const area of AREA_COORDS) {
    if (lower.includes(area.match)) {
      // Ensure visually distinct route if base and destination match same suburb
      if (
        Math.abs(area.coords[0] - origin[0]) < 0.01 &&
        Math.abs(area.coords[1] - origin[1]) < 0.01
      ) {
        return [area.coords[0] + 0.022, area.coords[1] + 0.028];
      }
      return area.coords;
    }
  }
  return [origin[0] + 0.028, origin[1] + 0.036];
};

const createBadgeIcon = (bg: string, label: string) =>
  L.divIcon({
    className: "",
    html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:9999px;background:${bg};color:#fff;font-family:'Plus Jakarta Sans',sans-serif;font-size:11px;font-weight:700;border:2px solid #fff;box-shadow:0 4px 14px rgba(15,41,66,0.35);white-space:nowrap;">${label}</div>`,
    iconSize: [90, 28],
    iconAnchor: [45, 14],
  });

const proMarkerIcon = L.divIcon({
  className: "",
  html: `<div style="width:24px;height:24px;border-radius:9999px;background:#0D6EFD;border:3px solid #fff;box-shadow:0 0 0 8px rgba(13,110,253,0.28);display:flex;align-items:center;justify-content:center;"><span style="width:7px;height:7px;border-radius:9999px;background:#fff;"></span></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

interface LiveDispatchTrackerProps {
  booking: BookingDetail;
  realtimeConnected: boolean;
}

export const LiveDispatchTracker: React.FC<LiveDispatchTrackerProps> = ({
  booking,
  realtimeConnected,
}) => {
  const { t } = useLanguage();
  const initialStage = booking.status === "in_progress" ? 2 : 1;
  const [stageIndex, setStageIndex] = useState(initialStage);

  const origin: [number, number] = useMemo(() => {
    const lat = Number(booking.provider_lat);
    const lng = Number(booking.provider_lng);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
      return [lat, lng];
    }
    return [3.112, 101.638];
  }, [booking.provider_lat, booking.provider_lng]);

  const destination: [number, number] = useMemo(
    () => resolveDestinationCoords(booking.service_address, origin),
    [booking.service_address, origin],
  );

  const progressFraction = [0.12, 0.58, 0.96, 1][stageIndex] ?? 0.58;
  const currentPos: [number, number] = [
    origin[0] + (destination[0] - origin[0]) * progressFraction,
    origin[1] + (destination[1] - origin[1]) * progressFraction,
  ];

  const center: [number, number] = [
    (origin[0] + destination[0]) / 2,
    (origin[1] + destination[1]) / 2,
  ];

  const etaMins = stageIndex === 0 ? 22 : stageIndex === 1 ? 11 : 0;

  const stages = [
    t("dispatch.stageDispatched"),
    t("dispatch.stageEnRoute"),
    t("dispatch.stageArrived"),
    t("dispatch.stageWorking"),
  ];

  const baseIcon = useMemo(
    () => createBadgeIcon("#0F2942", t("dispatch.providerBase")),
    [t],
  );
  const destIcon = useMemo(
    () => createBadgeIcon("#0F766E", t("dispatch.serviceDestination")),
    [t],
  );

  return (
    <section className="rounded-3xl glass-surface-strong overflow-hidden">
      <div className="px-6 py-4 border-b border-[#D8E2EC]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#E6F7F5] border border-[#0F766E]/30 text-[11px] font-bold text-[#0F766E]">
              <Radio size={12} className="animate-pulse" />
              {t("dispatch.liveBadge")}
            </span>
            {realtimeConnected && (
              <span className="text-xs font-medium text-[#62778C]">
                {t("dispatch.connected")}
              </span>
            )}
          </div>
          <h2 className="text-lg font-extrabold text-[#0F2942] mt-1">
            {t("dispatch.title")}
          </h2>
          <p className="text-xs text-[#435970] mt-0.5">
            {t("dispatch.subtitle")}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="rounded-2xl bg-[#EBF3FF] border border-[#0D6EFD]/25 px-4 py-2 text-right">
            <span className="block text-[11px] font-semibold text-[#435970]">
              {t("dispatch.etaLabel")}
            </span>
            <span className="inline-flex items-center gap-1 text-base font-extrabold text-[#0B5ED7] tabular-nums-strict">
              <Clock size={14} />
              {etaMins > 0
                ? t("dispatch.etaMins", { mins: etaMins })
                : t("dispatch.etaArrived")}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Live Leaflet Dispatch Map */}
      <div className="relative h-64 sm:h-72 w-full bg-[#EEF3F8]">
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom={false}
          zoomControl={false}
          className="w-full h-full z-0"
        >
          <TileLayer
            url={MAP_TILE_URL}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            maxZoom={19}
          />
          <Polyline
            positions={[origin, destination]}
            pathOptions={{
              color: "#0D6EFD",
              weight: 4,
              dashArray: "8 8",
              opacity: 0.85,
            }}
          />
          <Marker position={origin} icon={baseIcon}>
            <Popup>{booking.provider_location || booking.provider_name}</Popup>
          </Marker>
          <Marker position={destination} icon={destIcon}>
            <Popup>{booking.service_address}</Popup>
          </Marker>
          <Marker position={currentPos} icon={proMarkerIcon}>
            <Popup>
              <strong>{booking.provider_name}</strong> · {stages[stageIndex]}
            </Popup>
          </Marker>
        </MapContainer>

        <button
          type="button"
          onClick={() => setStageIndex((prev) => (prev + 1) % stages.length)}
          className="absolute bottom-3 right-3 z-[400] min-h-10 px-3.5 rounded-xl glass-surface-strong text-xs font-bold text-[#0F2942] hover:border-[#0D6EFD] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Navigation size={13} className="text-[#0D6EFD]" />
          {t("dispatch.simulateStep")}
        </button>
      </div>

      {/* Milestone Strip */}
      <div className="p-4 sm:p-5">
        <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 list-none p-0 m-0">
          {stages.map((label, idx) => {
            const done = idx <= stageIndex;
            const current = idx === stageIndex;
            return (
              <li
                key={label}
                className={`rounded-xl border px-3 py-2.5 flex items-center gap-2 text-xs font-semibold transition-colors ${
                  current
                    ? "bg-[#EBF3FF] border-[#0D6EFD] text-[#0B5ED7]"
                    : done
                      ? "bg-[#E6F7F5] border-[#0F766E]/30 text-[#0F766E]"
                      : "bg-[#F7F9FC] border-[#D8E2EC] text-[#62778C]"
                }`}
              >
                <CheckCircle2 size={14} className="shrink-0" />
                <span className="truncate">{label}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
