import React, { useEffect, useRef } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Navigation } from "lucide-react";
import type { ProviderSummary } from "../../types/models";
import { useLanguage } from "../../context/LanguageContext";
import { formatRm, getInitials } from "../../lib/format";

interface ServicesMapProps {
  center: [number, number];
  userCoords: [number, number] | null;
  providers: ProviderSummary[];
  selectedProviderId: number | null;
  onSelectProvider: (id: number | null) => void;
  visible: boolean;
}

const MAP_TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL ||
  "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const createProviderPin = (
  initials: string,
  priceText: string,
  selected: boolean,
) =>
  L.divIcon({
    className: "",
    html: `<div style="display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:9999px;background:${
      selected ? "#0D6EFD" : "#0F2942"
    };color:#ffffff;font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;font-weight:700;border:2px solid #ffffff;box-shadow:${
      selected
        ? "0 6px 20px rgba(13,110,253,0.45)"
        : "0 4px 12px rgba(15,41,66,0.28)"
    };white-space:nowrap;transform:${selected ? "scale(1.08)" : "scale(1)"};transition:transform 150ms ease;">
      <span style="width:20px;height:20px;border-radius:9999px;background:rgba(255,255,255,0.2);display:inline-flex;align-items:center;justify-content:center;font-size:10px;">${escapeHtml(initials)}</span>
      <span>${escapeHtml(priceText)}</span>
    </div>`,
    iconSize: [90, 32],
    iconAnchor: [45, 16],
    popupAnchor: [0, -18],
  });

const userLocationPin = L.divIcon({
  className: "",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#0D6EFD;border:3px solid #ffffff;box-shadow:0 0 0 6px rgba(13,110,253,0.22);"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const MapController: React.FC<{
  visible: boolean;
  userCoords: [number, number] | null;
  selectedProvider: ProviderSummary | undefined;
  onMapClick: () => void;
}> = ({ visible, userCoords, selectedProvider, onMapClick }) => {
  const map = useMap();
  const hasCenteredUser = useRef(false);
  useMapEvents({ click: onMapClick });

  useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 150);
    return () => window.clearTimeout(timer);
  }, [visible, map]);

  useEffect(() => {
    if (userCoords && !hasCenteredUser.current && !selectedProvider) {
      hasCenteredUser.current = true;
      map.flyTo(userCoords, 12, { duration: 0.9 });
    }
  }, [userCoords, selectedProvider, map]);

  useEffect(() => {
    if (
      selectedProvider?.latitude !== null &&
      selectedProvider?.latitude !== undefined &&
      selectedProvider?.longitude !== null &&
      selectedProvider?.longitude !== undefined
    ) {
      map.flyTo([selectedProvider.latitude, selectedProvider.longitude], 14, {
        duration: 0.9,
      });
    }
  }, [selectedProvider, map]);

  return null;
};

const RecenterButton: React.FC<{ target: [number, number]; label: string }> = ({
  target,
  label,
}) => {
  const map = useMap();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        map.flyTo(target, 12, { duration: 0.8 });
      }}
      className="absolute bottom-6 right-4 z-[400] min-w-11 min-h-11 rounded-full bg-[#0F2942] hover:bg-[#173A5E] text-white border-2 border-white shadow-[var(--shadow-lg)] flex items-center justify-center cursor-pointer"
    >
      <Navigation size={18} />
    </button>
  );
};

export const ServicesMap: React.FC<ServicesMapProps> = ({
  center,
  userCoords,
  providers,
  selectedProviderId,
  onSelectProvider,
  visible,
}) => {
  const { language, t } = useLanguage();
  const mappable = providers.filter(
    (p) => p.latitude !== null && p.longitude !== null,
  );
  const selectedProvider = mappable.find(
    (p) => p.profile_id === selectedProviderId,
  );

  return (
    <div className="relative w-full h-full">
      <div className="absolute top-4 right-4 z-[400] px-3.5 py-2 rounded-full glass-surface-strong text-xs font-semibold text-[#0F2942] pointer-events-none tabular-nums-strict">
        {t("explorer.prosOnMap", {
          count: mappable.length,
          unit:
            mappable.length === 1
              ? t("categories.proSingular")
              : t("categories.proPlural"),
        })}
      </div>

      <MapContainer
        center={center}
        zoom={11}
        className="w-full h-full z-0"
        zoomControl={false}
      >
        <TileLayer
          url={MAP_TILE_URL}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={19}
          className="brightness-[1.02] saturate-[0.88] contrast-[0.98]"
        />

        <MapController
          visible={visible}
          userCoords={userCoords}
          selectedProvider={selectedProvider}
          onMapClick={() => onSelectProvider(null)}
        />

        <RecenterButton
          target={userCoords || center}
          label={t("explorer.recenterMap")}
        />

        {userCoords && (
          <Marker position={userCoords} icon={userLocationPin}>
            <Popup>
              <span className="text-xs font-bold text-[#0F2942]">
                {t("explorer.yourLocation")}
              </span>
            </Popup>
          </Marker>
        )}

        {mappable.map((provider) => {
          const isSelected = provider.profile_id === selectedProviderId;
          const shortPrice =
            provider.starting_price !== null
              ? `RM ${Math.round(provider.starting_price)}`
              : "Pro";
          return (
            <Marker
              key={provider.profile_id}
              position={[provider.latitude!, provider.longitude!]}
              icon={createProviderPin(
                getInitials(provider.name),
                shortPrice,
                isSelected,
              )}
              zIndexOffset={isSelected ? 1000 : 0}
              eventHandlers={{
                click: (e) => {
                  e.originalEvent.stopPropagation();
                  onSelectProvider(isSelected ? null : provider.profile_id);
                },
              }}
            >
              <Popup>
                <div className="min-w-44 space-y-1">
                  <p className="font-bold text-sm text-[#0F2942] m-0">
                    {provider.name}
                  </p>
                  <p className="text-xs text-[#435970] m-0">
                    {provider.location || t("common.klangValley")}
                  </p>
                  <p className="text-xs font-bold text-[#0B5ED7] m-0">
                    {t("explorer.startsShort", {
                      price: formatRm(provider.starting_price, language),
                    })}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
