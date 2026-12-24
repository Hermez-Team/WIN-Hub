import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Clock, Calendar, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { BookingRecord } from '../../types/models';
import { formatCurrency, formatShortDate } from '../../utils/formatters';
import { BrandLogo } from '../common/BrandLogo';
import { useToast } from '../../context/ToastContext';

interface EntryTicketQrProps {
  booking: BookingRecord;
  compact?: boolean;
}

export const EntryTicketQr: React.FC<EntryTicketQrProps> = ({ booking, compact = false }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const spaceLabel =
    booking.spaceType === 'SHARED_SEAT'
      ? isAr
        ? 'مقعد مشترك'
        : 'Shared Seat'
      : booking.spaceType === 'PRIVACY_POD'
        ? isAr
          ? 'كابينة خاصة'
          : 'Privacy Pod'
        : isAr
          ? 'قاعة اجتماعات'
          : 'Meeting Room';

  const handleDownloadPng = async () => {
    try {
      const svgEl = qrWrapperRef.current?.querySelector('svg');
      if (!svgEl) return;

      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 820;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Card background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Navy header banner
      ctx.fillStyle = '#202648';
      ctx.fillRect(0, 0, canvas.width, 140);

      // Amber bottom accent strip on header
      ctx.fillStyle = '#F49A38';
      ctx.fillRect(0, 134, canvas.width, 6);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('WINHUB ENTRY PASS', canvas.width / 2, 72);

      ctx.fillStyle = '#FEEDDA';
      ctx.font = '600 18px Nunito, sans-serif';
      ctx.fillText('Sadat City · Menoufia', canvas.width / 2, 108);

      // Draw QR SVG onto canvas
      const serializer = new XMLSerializer();
      const svgStr = serializer.serializeToString(svgEl);
      const img = new Image();
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR image load failed'));
        img.src = url;
      });

      // QR frame
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 3;
      ctx.strokeRect(150, 185, 340, 340);
      ctx.drawImage(img, 175, 210, 290, 290);
      URL.revokeObjectURL(url);

      // Booking details
      ctx.fillStyle = '#1A1E36';
      ctx.font = 'bold 36px Nunito, sans-serif';
      ctx.fillText(booking.bookingRef, canvas.width / 2, 580);

      ctx.fillStyle = '#64748B';
      ctx.font = '600 22px Nunito, sans-serif';
      ctx.fillText(`${booking.unitLabel} · ${booking.bookingDate}`, canvas.width / 2, 628);
      ctx.fillText(`${booking.startTime} – ${booking.endTime}`, canvas.width / 2, 666);

      ctx.fillStyle = '#F49A38';
      ctx.font = 'bold 24px Nunito, sans-serif';
      ctx.fillText(
        booking.subscriptionHoursUsed > 0
          ? `Subscription (${booking.subscriptionHoursUsed}h)`
          : `${booking.totalPrice} EGP · ${booking.paymentMethod}`,
        canvas.width / 2,
        718,
      );

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 16px Nunito, sans-serif';
      ctx.fillText('Valid 15 minutes before start time', canvas.width / 2, 770);

      const link = document.createElement('a');
      link.download = `WINHub-Pass-${booking.bookingRef}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      showToast(
        isAr ? 'تم تحميل تذكرة الدخول (PNG)' : 'Entry pass downloaded as PNG',
        'success',
      );
    } catch {
      showToast(isAr ? 'تعذر تحميل التذكرة' : 'Could not download ticket', 'error');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow">
      <div className="bg-[#202648] px-6 py-4 flex items-center justify-between gap-4 border-b-4 border-[#F49A38]">
        <BrandLogo size="sm" variant="light" />
        <span className="font-num text-xs font-extrabold tracking-wider text-[#FEEDDA] bg-white/10 px-3 py-1 rounded-md">
          {booking.bookingRef}
        </span>
      </div>

      <div className={`${compact ? 'p-5' : 'p-6 sm:p-8'} flex flex-col items-center text-center`}>
        <div
          ref={qrWrapperRef}
          className="p-4 bg-white rounded-2xl border border-[#E5E7EB] shadow-sm mb-4"
        >
          <QRCodeSVG
            value={booking.qrToken}
            size={compact ? 156 : 188}
            bgColor="#FFFFFF"
            fgColor="#202648"
            level="M"
          />
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FEEDDA] text-[#B45309] text-xs font-bold mb-5">
          <Clock className="w-3.5 h-3.5" />
          <span>{t('booking.validityBadge')}</span>
        </span>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-start bg-[#FBFBFD] border border-[#E5E7EB] rounded-xl p-4 mb-5">
          <div className="flex items-center gap-2.5 text-sm">
            <MapPin className="w-4 h-4 text-[#F49A38] shrink-0" />
            <div>
              <p className="text-[11px] text-[#64748B] font-semibold">{t('booking.space')}</p>
              <p className="font-bold text-[#1A1E36]">
                {spaceLabel} · <span className="font-num">{booking.unitLabel}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-sm">
            <Calendar className="w-4 h-4 text-[#F49A38] shrink-0" />
            <div>
              <p className="text-[11px] text-[#64748B] font-semibold">{t('booking.date')}</p>
              <p className="font-bold text-[#1A1E36]">
                {formatShortDate(booking.bookingDate, isAr ? 'ar' : 'en')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-sm">
            <Clock className="w-4 h-4 text-[#F49A38] shrink-0" />
            <div>
              <p className="text-[11px] text-[#64748B] font-semibold">{t('booking.timeRange')}</p>
              <p className="font-bold text-[#1A1E36] font-num">
                {booking.startTime} – {booking.endTime}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-sm">
            <div className="w-4 h-4 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center text-[10px] font-black shrink-0">
              ✓
            </div>
            <div>
              <p className="text-[11px] text-[#64748B] font-semibold">{t('booking.total')}</p>
              <p className="font-extrabold text-[#1A1E36] font-num">
                {booking.subscriptionHoursUsed > 0
                  ? `${booking.subscriptionHoursUsed}h ${isAr ? 'من الباقة' : 'Sub'}`
                  : formatCurrency(booking.totalPrice, isAr ? 'ar' : 'en')}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadPng}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#171B36] transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#F49A38]" />
          <span>{t('booking.downloadTicket')}</span>
        </button>
      </div>
    </div>
  );
};
