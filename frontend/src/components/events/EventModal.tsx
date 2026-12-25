import React from 'react';
import { Calendar, Clock, MapPin, Users, CheckCircle2, CalendarPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../common/Modal';
import { SmartImage } from '../common/SmartImage';
import type { CommunityEvent } from '../../types/models';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

interface EventModalProps {
  event: CommunityEvent | null;
  isRegistered: boolean;
  onClose: () => void;
  onToggleRegister: (event: CommunityEvent) => Promise<void>;
}

export const EventModal: React.FC<EventModalProps> = ({
  event,
  isRegistered,
  onClose,
  onToggleRegister,
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  if (!event) return null;

  const title = isAr ? event.titleAr : event.titleEn;
  const description = isAr ? event.descriptionAr : event.descriptionEn;
  const speakerName = isAr ? event.speakerNameAr : event.speakerNameEn;
  const timeRange = isAr ? event.timeRangeAr : event.timeRangeEn;
  const location = isAr ? event.locationAr : event.locationEn;
  const remaining = Math.max(0, event.capacity - event.registeredCount);
  const pct = Math.min(100, Math.round((event.registeredCount / event.capacity) * 100));
  const isFull = remaining === 0 && !isRegistered;

  const handleDownloadIcs = () => {
    const dtCompact = event.eventDate.replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//WIN Hub//Events//EN',
      'BEGIN:VEVENT',
      `SUMMARY:${event.titleEn}`,
      `DTSTART:${dtCompact}T180000`,
      `DTEND:${dtCompact}T200000`,
      `LOCATION:${event.locationEn}, WIN Hub Sadat City`,
      `DESCRIPTION:${event.descriptionEn}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WINHub-${event.eventId}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal open={!!event} onClose={onClose} maxWidthClass="max-w-2xl">
      <div>
        <div className="relative aspect-[16/9] w-full bg-[#202648] overflow-hidden rounded-t-2xl">
          <SmartImage src={event.imageUrl} alt={title} />
          <div className="absolute inset-0 bg-gradient-to-t from-[#202648]/85 via-[#202648]/20 to-transparent" />
          <div className="absolute bottom-4 inset-x-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="inline-block px-2.5 py-1 rounded-md bg-[#F49A38] text-white text-xs font-bold mb-2">
                {t(`events.categories.${event.category}`)}
              </span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-white">{title}</h3>
            </div>
            <span className="px-3 py-1 rounded-lg bg-white text-[#202648] text-xs font-extrabold">
              {event.priceEgp === 0
                ? t('common.freeForMembers')
                : formatCurrency(event.priceEgp, isAr ? 'ar' : 'en')}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FBFBFD] border border-[#E5E7EB]">
              <Calendar className="w-4 h-4 text-[#F49A38] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B] font-semibold">{t('events.dateTime')}</p>
                <p className="text-xs font-bold text-[#1A1E36] truncate">
                  {formatShortDate(event.eventDate, isAr ? 'ar' : 'en')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FBFBFD] border border-[#E5E7EB]">
              <Clock className="w-4 h-4 text-[#F49A38] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B] font-semibold">{isAr ? 'الوقت' : 'Time'}</p>
                <p className="text-xs font-bold text-[#1A1E36] truncate">{timeRange}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FBFBFD] border border-[#E5E7EB]">
              <MapPin className="w-4 h-4 text-[#F49A38] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] text-[#64748B] font-semibold">{t('events.location')}</p>
                <p className="text-xs font-bold text-[#1A1E36] truncate">{location}</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#1A1E36] mb-1.5">{t('events.aboutEvent')}</h4>
            <p className="text-sm text-[#64748B] leading-relaxed">{description}</p>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F4F5F9]">
            <div className="w-11 h-11 rounded-full overflow-hidden border border-white shrink-0 bg-[#202648] text-white flex items-center justify-center font-extrabold text-sm">
              {event.speakerAvatar ? (
                <SmartImage src={event.speakerAvatar} alt={speakerName} />
              ) : (
                <span>{speakerName.trim().charAt(0).toUpperCase() || 'W'}</span>
              )}
            </div>
            <div>
              <p className="text-[11px] text-[#64748B] font-semibold">{t('events.speaker')}</p>
              <p className="text-sm font-bold text-[#1A1E36]">{speakerName}</p>
              <p className="text-xs text-[#64748B]">{event.speakerRole}</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[#1A1E36]">
                <Users className="w-4 h-4 text-[#F49A38]" />
                {isFull
                  ? t('events.full')
                  : t('events.remainingSeats', { remaining, capacity: event.capacity })}
              </span>
              <span className="font-num text-[#64748B]">{pct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#E5E7EB] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isFull ? 'bg-[#EC6856]' : pct >= 75 ? 'bg-[#F49A38]' : 'bg-[#16A34A]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              disabled={isFull}
              onClick={() => onToggleRegister(event)}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isRegistered
                  ? 'bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                  : 'bg-[#F49A38] text-white hover:bg-[#E58A28] cta-shadow'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isRegistered
                  ? t('events.cancelSeat')
                  : isFull
                    ? t('events.full')
                    : t('events.confirmRegistration')}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDownloadIcs}
              className="inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#1A1E36] hover:bg-[#F4F5F9] cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4 text-[#F49A38]" />
              <span>{isAr ? 'أضف للتقويم' : 'Add to Calendar'}</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
