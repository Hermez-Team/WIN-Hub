import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { Clock, ExternalLink, MapPin } from 'lucide-react';

export const SADAT_CITY_COORDS: [number, number] = [30.3811, 30.5266];
export const GOOGLE_MAPS_URL = 'https://www.google.com/maps?q=30.3811,30.5266';

export interface LocationMapProps {
  className?: string;
}

export const LocationMap: React.FC<LocationMapProps> = ({ className = '' }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  const brandIcon = useMemo(
    () =>
      L.divIcon({
        className: 'winhub-div-icon',
        html: `
          <div class="winhub-map-pin" aria-hidden="true">
            <span class="winhub-map-pulse"></span>
            <svg width="38" height="46" viewBox="0 0 38 46" fill="none" xmlns="http://www.w3.org/2000/svg" class="winhub-map-svg">
              <path d="M19 1C9.05887 1 1 9.05887 1 19C1 31.5 19 45 19 45C19 45 37 31.5 37 19C37 9.05887 28.9411 1 19 1Z" fill="#202648" stroke="#FFFFFF" stroke-width="2.5"/>
              <circle cx="19" cy="19" r="9.5" fill="#F49A38"/>
              <path d="M13.8 16L15.8 22.2L19 17.6L22.2 22.2L24.2 16" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 48],
        popupAnchor: [0, -44],
      }),
    [],
  );

  const title = isAr ? 'WIN Hub — مدينة السادات' : 'WIN Hub — Sadat City';
  const hours = isAr ? '9:00 ص - 12:00 منتصف الليل' : '9:00 AM – 12:00 Midnight';
  const openMapsLabel = isAr ? 'افتح في خرائط جوجل' : 'Open in Google Maps';

  return (
    <div
      className={`relative isolate z-0 rounded-2xl overflow-hidden border border-gray-200/80 shadow-sm bg-[#F4F5F9] h-[350px] md:h-[420px] ${className}`}
    >
      <MapContainer
        center={SADAT_CITY_COORDS}
        zoom={14}
        scrollWheelZoom={false}
        zoomControl={true}
        className="w-full h-full z-0"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          maxZoom={19}
        />

        <Marker position={SADAT_CITY_COORDS} icon={brandIcon} title={title}>
          <Popup className="winhub-leaflet-popup" maxWidth={260} minWidth={210}>
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              className="space-y-2.5 py-0.5 text-start font-sans"
              style={{ fontFamily: isAr ? '"Cairo", system-ui, sans-serif' : '"Nunito", "Cairo", system-ui, sans-serif' }}
            >
              <div>
                <p className="text-sm font-extrabold text-[#202648] leading-snug !m-0">
                  {title}
                </p>
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] !mt-1 !mb-0">
                  <Clock className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
                  <span>{hours}</span>
                </p>
              </div>

              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#202648] hover:bg-[#F49A38] !text-white text-xs font-bold transition-colors !no-underline"
              >
                <span>{openMapsLabel}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </div>
          </Popup>
        </Marker>
      </MapContainer>

      {/* Bottom address overlay bar inside the isolated map stacking context */}
      <div className="pointer-events-none absolute bottom-6 inset-x-3 z-[400] flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-white/95 backdrop-blur-md border border-[#E5E7EB] px-3.5 py-2 shadow-sm text-xs font-bold text-[#1A1E36] max-w-full">
          <MapPin className="w-4 h-4 text-[#F49A38] shrink-0" />
          <span className="truncate">{t('landing.infoAddressDesc')}</span>
        </div>

        <a
          href={GOOGLE_MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-[#202648]/95 hover:bg-[#F49A38] backdrop-blur-md px-3.5 py-2 shadow-sm text-xs font-bold text-white transition-colors shrink-0"
        >
          <span>{openMapsLabel}</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
        </a>
      </div>
    </div>
  );
};
