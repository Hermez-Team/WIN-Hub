import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Banknote,
  Clock,
  LogIn,
} from 'lucide-react';
import { RealQrScanner } from '../components/admin/RealQrScanner';
import { BookingStatusBadge } from '../components/common/StatusBadge';
import type { BookingRecord } from '../types/models';
import { bookingService } from '../services/bookingService';
import { calculateBookingPrice, type SpaceType } from '../utils/pricing';
import { formatCurrency, getTodayIso } from '../utils/formatters';
import { isValidEgyptPhone } from '../utils/validation';
import { useToast } from '../context/ToastContext';

interface ScanFeedback {
  type: 'success' | 'error';
  message: string;
  booking?: BookingRecord;
  code?: string;
}

export const AdminCheckInPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [lookup, setLookup] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);

  // Walk-In Cash Booking form
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [walkInSpace, setWalkInSpace] = useState<SpaceType>('SHARED_SEAT');
  const [walkInHours, setWalkInHours] = useState(3);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);

  const loadBookings = async () => {
    try {
      const list = await bookingService.listAll();
      setBookings(list);
    } catch {
      setBookings([]);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.bookingStatus === 'CONFIRMED'),
    [bookings],
  );

  const recentCheckIns = useMemo(
    () => bookings.filter((b) => b.bookingStatus === 'CHECKED_IN').slice(0, 6),
    [bookings],
  );

  const walkInPrice = calculateBookingPrice({
    spaceType: walkInSpace,
    durationHours: walkInHours,
  });

  const performCheckIn = async (query: string) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setBusy(true);
    try {
      const updated = await bookingService.lookupAndCheckIn(cleaned);
      const msg = isAr
        ? `تم تسجيل دخول ${updated.memberName} (${updated.bookingRef})`
        : `Checked in ${updated.memberName} (${updated.bookingRef})`;
      setScanFeedback({ type: 'success', message: msg, booking: updated, code: cleaned });
      setLookup('');
      await loadBookings();
      showToast(msg, 'success');
    } catch (err) {
      const msg =
        (err as { message?: string }).message ||
        (isAr ? 'لم يتم العثور على حجز مطابق لهذا الرمز.' : 'No matching booking found for this code.');
      setScanFeedback({ type: 'error', message: msg, code: cleaned });
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDirectCheckIn = async (bookingId: string) => {
    setBusy(true);
    try {
      const updated = await bookingService.updateStatus(bookingId, 'CHECKED_IN');
      const msg = isAr
        ? `تم تسجيل دخول ${updated.memberName} (${updated.bookingRef})`
        : `Checked in ${updated.memberName} (${updated.bookingRef})`;
      setScanFeedback({ type: 'success', message: msg, booking: updated });
      await loadBookings();
      showToast(msg, 'success');
    } catch (err) {
      const msg = (err as { message?: string }).message || 'Check-in failed';
      setScanFeedback({ type: 'error', message: msg });
      showToast(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) {
      showToast(isAr ? 'يرجى إدخال اسم الزائر' : 'Please enter guest name', 'error');
      return;
    }
    if (guestPhone.trim() && !isValidEgyptPhone(guestPhone)) {
      showToast(
        isAr
          ? 'يرجى إدخال رقم هاتف مصري صحيح (مثال: 01012345678)'
          : 'Please enter a valid Egyptian phone number (e.g., 01012345678)',
        'error',
      );
      return;
    }
    setWalkInSubmitting(true);
    try {
      const currentHour = Math.min(22, Math.max(9, new Date().getHours()));
      const safeDuration = Math.min(walkInHours, 24 - currentHour);
      const { booking } = await bookingService.createBooking({
        userId: 'usr-walkin',
        memberName: guestName.trim(),
        memberPhone: guestPhone.trim() || '01000000000',
        spaceType: walkInSpace,
        bookingDate: getTodayIso(),
        startHour: currentHour,
        durationHours: Math.max(1, safeDuration),
        paymentMethod: 'CASH',
        useSubscriptionHours: false,
      });
      const checked = await bookingService.updateStatus(booking.bookingId, 'CHECKED_IN');
      const msg = isAr
        ? `تم إصدار تذكرة فورية (${checked.bookingRef})`
        : `Walk-in pass created (${checked.bookingRef})`;
      setScanFeedback({ type: 'success', message: msg, booking: checked });
      setGuestName('');
      setGuestPhone('');
      await loadBookings();
      showToast(msg, 'success');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Error creating walk-in', 'error');
    } finally {
      setWalkInSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
          {t('admin.scannerTitle')}
        </h1>
        <p className="text-sm text-[#64748B] mt-0.5">{t('admin.scannerSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Real QR Scanner + Manual Lookup + Awaiting List */}
        <div className="xl:col-span-7 space-y-6">
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5">
            <RealQrScanner onScan={performCheckIn} disabled={busy} />

            {/* Inline Scan / Lookup Result Feedback */}
            {scanFeedback && (
              <div
                role="status"
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  scanFeedback.type === 'success'
                    ? 'bg-[#DCFCE7] border-[#BBF7D0]'
                    : 'bg-[#FEE2E2] border-[#FECACA]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {scanFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-[#DC2626] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-extrabold break-words ${
                        scanFeedback.type === 'success' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {scanFeedback.message}
                    </p>
                    {scanFeedback.booking ? (
                      <p className="text-xs text-[#166534] font-num mt-0.5">
                        {scanFeedback.booking.unitLabel} · {scanFeedback.booking.startTime} –{' '}
                        {scanFeedback.booking.endTime}
                      </p>
                    ) : (
                      scanFeedback.code && (
                        <p className="text-xs text-[#991B1B] font-num mt-0.5 truncate">
                          {scanFeedback.code}
                        </p>
                      )
                    )}
                  </div>
                </div>
                {scanFeedback.booking && (
                  <BookingStatusBadge status={scanFeedback.booking.bookingStatus} />
                )}
              </div>
            )}

            {/* Manual Offline Fallback Lookup */}
            <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
              <h2 className="text-sm font-extrabold text-[#202648]">
                {t('admin.manualCheckInTitle')}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void performCheckIn(lookup);
                }}
                className="flex flex-col sm:flex-row gap-2.5"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={lookup}
                    onChange={(e) => setLookup(e.target.value)}
                    placeholder={t('admin.manualPlaceholder')}
                    className="w-full rounded-xl border border-[#E5E7EB] ps-10 pe-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !lookup.trim()}
                  className="px-6 py-3 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#171B36] shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {t('admin.confirmCheckIn')}
                </button>
              </form>
            </div>
          </section>

          {/* Confirmed Bookings Awaiting Check-In */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-[#202648]">
                {t('admin.awaitingCheckIn')}
              </h2>
              <span className="px-2.5 py-0.5 rounded-md bg-[#EEF2FF] text-[#202648] text-xs font-extrabold font-num">
                {confirmedBookings.length}
              </span>
            </div>

            {confirmedBookings.length === 0 ? (
              <p className="text-sm text-[#64748B] py-4 text-center">
                {isAr
                  ? 'لا توجد حجوزات مؤكدة بانتظار تسجيل الدخول حالياً.'
                  : 'No confirmed bookings awaiting check-in right now.'}
              </p>
            ) : (
              <div className="divide-y divide-[#E5E7EB]">
                {confirmedBookings.map((bk) => (
                  <div
                    key={bk.bookingId}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#1A1E36] truncate">{bk.memberName}</p>
                      <p className="text-xs text-[#64748B] font-num">
                        {bk.bookingRef} · {bk.unitLabel} · {bk.startTime} – {bk.endTime}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDirectCheckIn(bk.bookingId)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#202648] text-white text-xs font-bold hover:bg-[#F49A38] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>{t('admin.confirmCheckIn')}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Check-Ins */}
          <section className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-4">
            <h2 className="text-base font-extrabold text-[#202648]">
              {t('admin.recentCheckIns')}
            </h2>
            <div className="divide-y divide-[#E5E7EB]">
              {recentCheckIns.map((bk) => (
                <div
                  key={bk.bookingId}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#1A1E36]">{bk.memberName}</p>
                    <p className="text-xs text-[#64748B] font-num">
                      {bk.bookingRef} · {bk.unitLabel} · {bk.startTime} – {bk.endTime}
                    </p>
                  </div>
                  <BookingStatusBadge status={bk.bookingStatus} />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Walk-In Cash Booking Form */}
        <div className="xl:col-span-5">
          <form
            onSubmit={handleWalkInSubmit}
            className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5 sticky top-24"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-[#E5E7EB]">
              <div className="w-10 h-10 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center shrink-0">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#202648]">
                  {t('admin.walkInTitle')}
                </h2>
                <p className="text-xs text-[#64748B]">{t('admin.walkInSubtitle')}</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                {t('admin.guestName')}
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder={isAr ? 'مثال: محمود حسن' : 'e.g., Mahmoud Hassan'}
                className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                {t('auth.phone')} ({t('common.optional')})
              </label>
              <input
                type="tel"
                dir="ltr"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="01012345678"
                className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                {t('admin.spaceType')}
              </label>
              <select
                value={walkInSpace}
                onChange={(e) => setWalkInSpace(e.target.value as SpaceType)}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm"
              >
                <option value="SHARED_SEAT">
                  {isAr ? 'مقعد مشترك (15 ج / ساعة)' : 'Shared Seat (15 EGP/h)'}
                </option>
                <option value="PRIVACY_POD">
                  {isAr ? 'كابينة خاصة (30 ج / ساعة)' : 'Privacy Pod (30 EGP/h)'}
                </option>
                <option value="MEETING_ROOM">
                  {isAr ? 'قاعة اجتماعات (90 ج / ساعة)' : 'Meeting Room (90 EGP/h)'}
                </option>
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-bold text-[#1A1E36] mb-2">
                <Clock className="w-4 h-4 text-[#F49A38]" />
                <span>{t('booking.duration')}</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 6].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setWalkInHours(h)}
                    className={`py-2 rounded-xl border text-xs font-bold font-num cursor-pointer ${
                      walkInHours === h
                        ? 'bg-[#202648] text-white border-[#202648]'
                        : 'bg-[#FBFBFD] text-[#1A1E36] border-[#E5E7EB]'
                    }`}
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F4F5F9] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#202648]">
                <Banknote className="w-4 h-4 text-[#16A34A]" />
                <span>{t('admin.cashPayment')}</span>
              </div>
              <div className="text-end">
                <p className="font-num text-xl font-extrabold text-[#F49A38]">
                  {formatCurrency(walkInPrice.totalPrice, isAr ? 'ar' : 'en')}
                </p>
                {walkInPrice.bundleSavings > 0 && (
                  <p className="text-[11px] font-bold text-[#15803D] font-num">
                    {t('booking.save')} {walkInPrice.bundleSavings} {t('common.egpShort')}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={walkInSubmitting}
              className="w-full py-3.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-60 cursor-pointer"
            >
              {walkInSubmitting ? t('common.loading') : t('admin.confirmWalkIn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
