import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { Search, LogIn, CheckCircle2, XCircle } from 'lucide-react';
import { BookingStatusBadge } from '../components/common/StatusBadge';
import type { BookingRecord, BookingStatus } from '../types/models';
import { bookingService } from '../services/bookingService';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export const AdminBookingsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.bookingStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingRef.toLowerCase().includes(q) ||
        b.memberName.toLowerCase().includes(q) ||
        b.memberPhone.includes(q) ||
        b.unitLabel.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    try {
      await bookingService.updateStatus(bookingId, status);
      await loadBookings();
      showToast(
        isAr
          ? `تم تحديث حالة الحجز إلى ${t(`status.${status}`)}`
          : `Status updated to ${t(`status.${status}`)}`,
        status === 'CANCELLED' ? 'info' : 'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Status update failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
            {t('admin.bookingsMgmtTitle')}
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {isAr ? 'إدارة كل حجوزات المقاعد والكبائن وقاعات الاجتماعات' : 'Search, filter, check in, check out, or cancel bookings'}
          </p>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث برقم الحجز أو الاسم أو الهاتف...' : 'Search by ref, name, phone...'}
              className="w-full rounded-xl border border-[#E5E7EB] bg-white ps-10 pe-4 py-2.5 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                'ALL',
                'CONFIRMED',
                'CHECKED_IN',
                'PENDING_PAYMENT',
                'COMPLETED',
                'CANCELLED',
              ] as const
            ).map((s) => {
              const active = statusFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter(s)}
                  className={`relative z-10 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#1A1E36]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-bk-status"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#202648] -z-10"
                    />
                  )}
                  {s === 'ALL' ? t('common.all') : t(`status.${s}`)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#FBFBFD] border-b border-[#E5E7EB] text-xs font-bold text-[#64748B]">
                <tr>
                  <th className="px-5 py-3.5 text-start">#</th>
                  <th className="px-5 py-3.5 text-start">{isAr ? 'العضو' : 'Member'}</th>
                  <th className="px-5 py-3.5 text-start">{t('booking.space')}</th>
                  <th className="px-5 py-3.5 text-start">{t('booking.date')}</th>
                  <th className="px-5 py-3.5 text-start">{t('booking.timeRange')}</th>
                  <th className="px-5 py-3.5 text-start">{t('booking.total')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colStatus')}</th>
                  <th className="px-5 py-3.5 text-start">{t('admin.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {filtered.map((bk) => (
                  <tr key={bk.bookingId} className="hover:bg-[#FBFBFD]">
                    <td className="px-5 py-3.5 font-num font-bold text-[#202648] whitespace-nowrap">
                      {bk.bookingRef}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-bold text-[#1A1E36]">{bk.memberName}</p>
                      <p className="text-xs text-[#64748B] font-num">{bk.memberPhone}</p>
                    </td>
                    <td className="px-5 py-3.5 font-num text-[#64748B] whitespace-nowrap">
                      {bk.unitLabel}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-[#64748B] whitespace-nowrap">
                      {formatShortDate(bk.bookingDate, isAr ? 'ar' : 'en')}
                    </td>
                    <td className="px-5 py-3.5 font-num text-[#64748B] whitespace-nowrap">
                      {bk.startTime} – {bk.endTime}
                    </td>
                    <td className="px-5 py-3.5 font-num font-bold text-[#1A1E36] whitespace-nowrap">
                      {bk.subscriptionHoursUsed > 0
                        ? `${bk.subscriptionHoursUsed}h Sub`
                        : formatCurrency(bk.totalPrice, isAr ? 'ar' : 'en')}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <BookingStatusBadge status={bk.bookingStatus} />
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {bk.bookingStatus === 'CONFIRMED' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(bk.bookingId, 'CHECKED_IN')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#202648] text-white text-xs font-bold hover:bg-[#F49A38] cursor-pointer"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>{t('admin.confirmCheckIn')}</span>
                          </button>
                        )}
                        {bk.bookingStatus === 'CHECKED_IN' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(bk.bookingId, 'COMPLETED')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-bold hover:bg-[#BBF7D0] cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{t('admin.checkOut')}</span>
                          </button>
                        )}
                        {(bk.bookingStatus === 'CONFIRMED' ||
                          bk.bookingStatus === 'PENDING_PAYMENT') && (
                          <button
                            type="button"
                            aria-label="Cancel booking"
                            onClick={() => handleStatusChange(bk.bookingId, 'CANCELLED')}
                            className="p-1.5 rounded-lg border border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
  );
};
