import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  CalendarPlus,
  QrCode,
  Star,
  Clock,
  Crown,
  CalendarCheck,
  IdCard,
  Check,
  CreditCard,
  XCircle,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { BookingStatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { EntryTicketQr } from '../components/booking/EntryTicketQr';
import { RatingModal } from '../components/member/RatingModal';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import type { BookingRecord, SubscriptionPlan, SubscriptionTier } from '../types/models';
import { bookingService } from '../services/bookingService';
import { isSafePaymobCheckoutUrl, paymentService } from '../services/paymentService';
import { subscriptionService } from '../services/subscriptionService';
import { adminService } from '../services/adminService';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const MemberDashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const { user, refreshUser, changeSubscription } = useAuth();
  const { showToast } = useToast();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');
  const [qrBooking, setQrBooking] = useState<BookingRecord | null>(null);
  const [ratingBooking, setRatingBooking] = useState<BookingRecord | null>(null);
  const [planBusy, setPlanBusy] = useState<SubscriptionTier | null>(null);
  const [paymobEnabled, setPaymobEnabled] = useState(false);
  const [whatsappLink, setWhatsappLink] = useState<{ url: string; available: boolean } | null>(null);

  const loadBookings = async () => {
    if (!user) return;
    try {
      const list = await bookingService.listByUser(user.userId);
      setBookings(list);
    } catch {
      setBookings([]);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [user?.userId]);

  useEffect(() => {
    let active = true;
    subscriptionService
      .listPlans()
      .then((list) => {
        if (active) setPlans(list);
      })
      .catch(() => {
        if (active) setPlans([]);
      });
    paymentService
      .getPaymobConfig()
      .then((cfg) => {
        if (active) setPaymobEnabled(cfg.enabled);
      })
      .catch(() => {
        if (active) setPaymobEnabled(false);
      });
    adminService
      .getWhatsappLink()
      .then((res) => {
        if (active) setWhatsappLink(res);
      })
      .catch(() => {
        if (active) setWhatsappLink(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBooking = useMemo(
    () =>
      bookings.find(
        (b) => b.bookingStatus === 'CHECKED_IN' || b.bookingStatus === 'CONFIRMED',
      ) ?? null,
    [bookings],
  );

  const filteredBookings = useMemo(() => {
    if (filter === 'all') return bookings;
    if (filter === 'upcoming') {
      return bookings.filter(
        (b) =>
          b.bookingStatus === 'CONFIRMED' ||
          b.bookingStatus === 'CHECKED_IN' ||
          b.bookingStatus === 'PENDING_PAYMENT',
      );
    }
    if (filter === 'completed') {
      return bookings.filter((b) => b.bookingStatus === 'COMPLETED');
    }
    return bookings.filter((b) => b.bookingStatus === 'CANCELLED');
  }, [bookings, filter]);

  const handleCancel = async (bookingId: string) => {
    try {
      await bookingService.updateStatus(bookingId, 'CANCELLED');
      await refreshUser();
      await loadBookings();
      showToast(isAr ? 'تم إلغاء الحجز بنجاح' : 'Booking cancelled', 'info');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Cancellation failed', 'error');
    }
  };

  const handleCompletePayment = async (bookingId: string) => {
    try {
      if (paymobEnabled) {
        const checkout = await paymentService.initiateBookingCheckout(bookingId);
        if (!isSafePaymobCheckoutUrl(checkout.checkoutUrl)) {
          throw new Error(isAr ? 'رابط الدفع غير صالح.' : 'Invalid payment redirect URL.');
        }
        window.location.assign(checkout.checkoutUrl);
        return;
      }
      await bookingService.completePayment(bookingId);
      await loadBookings();
      showToast(
        isAr ? 'تم تأكيد الدفع وإصدار رمز QR!' : 'Payment confirmed and QR active!',
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Payment failed', 'error');
    }
  };

  const handleRate = async (bookingId: string, stars: number, comment: string) => {
    try {
      await bookingService.submitRating(bookingId, stars, comment);
      await loadBookings();
      showToast(isAr ? 'شكراً لتقييمك!' : 'Thank you for your rating!', 'success');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Rating failed', 'error');
    }
  };

  const handleSwitchPlan = async (tier: SubscriptionTier, name: string) => {
    setPlanBusy(tier);
    try {
      if (paymobEnabled) {
        const checkout = await paymentService.initiateSubscriptionCheckout(tier);
        if (!isSafePaymobCheckoutUrl(checkout.checkoutUrl)) {
          throw new Error(isAr ? 'رابط الدفع غير صالح.' : 'Invalid payment redirect URL.');
        }
        window.location.assign(checkout.checkoutUrl);
        return;
      }
      await changeSubscription(tier);
      showToast(
        isAr ? `تم تحديث اشتراكك إلى باقة ${name}` : `Subscription updated to ${name}`,
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Subscription update failed', 'error');
    } finally {
      setPlanBusy(null);
    }
  };

  if (!user) {
    return (
      <div className="py-20 text-center text-sm font-bold text-[#64748B]">
        {t('common.loading')}
      </div>
    );
  }

  const displayName = isAr ? user.fullName : user.fullNameEn;
  const hoursPct = Math.min(
    100,
    Math.round((user.includedSeatHoursRemaining / Math.max(1, user.includedSeatHoursTotal)) * 100),
  );

  return (
    <>
      <div className="space-y-8">
        {/* Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
              {t('member.greeting', { name: displayName.split(' ')[0] })}
            </h1>
            <p className="text-sm text-[#64748B] mt-1">{t('member.overviewSubtitle')}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {whatsappLink?.available && whatsappLink.url && (
              <a
                href={whatsappLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#16A34A] text-white text-xs sm:text-sm font-bold hover:bg-[#15803D] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{isAr ? 'مجتمع واتساب للأعضاء' : 'WhatsApp Community'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <Link
              to="/member/special-id"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E5E7EB] text-sm font-bold text-[#202648] hover:border-[#F49A38]"
            >
              <IdCard className="w-4 h-4 text-[#F49A38]" />
              <span>{t('member.specialId')}</span>
            </Link>
            <Link
              to="/booking"
              className="btn-shimmer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{t('member.bookNew')}</span>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#64748B]">{t('member.currentPlan')}</span>
              <div className="w-9 h-9 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center">
                <Crown className="w-4 h-4" />
              </div>
            </div>
            <p className="font-num text-2xl font-extrabold text-[#202648]">
              {user.subscriptionTier}
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              {t('member.activeUntil', { date: user.subscriptionValidUntil })}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#64748B]">{t('member.remainingHours')}</span>
              <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#202648] flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="font-num text-2xl font-extrabold text-[#F49A38]">
              <AnimatedCounter value={user.includedSeatHoursRemaining} />{' '}
              <span className="text-sm font-bold text-[#64748B]">
                / {user.includedSeatHoursTotal} {t('common.hours')}
              </span>
            </p>
            <div className="w-full h-2 rounded-full bg-[#E5E7EB] mt-2.5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${hoursPct}%` }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="h-full rounded-full bg-[#F49A38]"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-[#64748B]">{t('member.totalBookings')}</span>
              <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                <CalendarCheck className="w-4 h-4" />
              </div>
            </div>
            <p className="font-num text-2xl font-extrabold text-[#202648]">
              <AnimatedCounter value={bookings.length} />
            </p>
            <p className="text-xs text-[#64748B] mt-1 font-num">{user.memberCode}</p>
          </div>
        </div>

        {/* Active Upcoming Booking Banner */}
        {activeBooking && (
          <div className="bg-[#202648] text-white rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#F49A38] text-white text-xs font-bold">
                  {t('member.upcomingBooking')}
                </span>
                <span className="font-num text-xs font-bold text-white/75">
                  {activeBooking.bookingRef}
                </span>
              </div>
              <h2 className="text-xl font-extrabold">
                {activeBooking.unitLabel} ·{' '}
                {formatShortDate(activeBooking.bookingDate, isAr ? 'ar' : 'en')}
              </h2>
              <p className="text-sm text-white/80 font-num">
                {activeBooking.startTime} – {activeBooking.endTime} ·{' '}
                {activeBooking.subscriptionHoursUsed > 0
                  ? `${activeBooking.subscriptionHoursUsed}h Sub`
                  : formatCurrency(activeBooking.totalPrice, isAr ? 'ar' : 'en')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setQrBooking(activeBooking)}
              className="btn-shimmer inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow shrink-0 cursor-pointer"
            >
              <QrCode className="w-5 h-5" />
              <span>{t('member.showQr')}</span>
            </button>
          </div>
        )}

        {/* My Bookings List */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-[#202648]">{t('member.myBookings')}</h2>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: t('common.all') },
                  { id: 'upcoming', label: t('member.filterUpcoming') },
                  { id: 'completed', label: t('member.filterCompleted') },
                  { id: 'cancelled', label: t('member.filterCancelled') },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#1A1E36]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="member-bk-filter"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#202648] -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredBookings.length === 0 ? (
            <EmptyState
              title={t('member.noBookingsTitle')}
              description={t('member.noBookingsDesc')}
              actionLabel={t('member.bookNew')}
              onAction={() => navigate('/booking')}
            />
          ) : (
            <div className="space-y-3">
              {filteredBookings.map((bk) => (
                <div
                  key={bk.bookingId}
                  className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow flex flex-col md:flex-row md:items-center justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-num text-xs font-extrabold text-[#202648] bg-[#F4F5F9] px-2.5 py-0.5 rounded-md">
                        {bk.bookingRef}
                      </span>
                      <BookingStatusBadge status={bk.bookingStatus} />
                    </div>
                    <h3 className="text-base font-extrabold text-[#1A1E36]">
                      {bk.unitLabel} ·{' '}
                      <span className="text-sm font-semibold text-[#64748B]">
                        {formatShortDate(bk.bookingDate, isAr ? 'ar' : 'en')}
                      </span>
                    </h3>
                    <p className="text-xs font-semibold text-[#64748B] font-num">
                      {bk.startTime} – {bk.endTime} ·{' '}
                      {bk.subscriptionHoursUsed > 0
                        ? `${bk.subscriptionHoursUsed}h Sub`
                        : formatCurrency(bk.totalPrice, isAr ? 'ar' : 'en')}{' '}
                      · {bk.paymentMethod}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(bk.bookingStatus === 'CONFIRMED' || bk.bookingStatus === 'CHECKED_IN') && (
                      <button
                        type="button"
                        onClick={() => setQrBooking(bk)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#202648] text-white text-xs font-bold hover:bg-[#171B36] cursor-pointer"
                      >
                        <QrCode className="w-3.5 h-3.5 text-[#F49A38]" />
                        <span>{t('member.showQr')}</span>
                      </button>
                    )}

                    {bk.bookingStatus === 'PENDING_PAYMENT' && (
                      <button
                        type="button"
                        onClick={() => handleCompletePayment(bk.bookingId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F49A38] text-white text-xs font-bold hover:bg-[#E58A28] cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{t('member.completePayment')}</span>
                      </button>
                    )}

                    {(bk.bookingStatus === 'CONFIRMED' || bk.bookingStatus === 'PENDING_PAYMENT') && (
                      <button
                        type="button"
                        onClick={() => handleCancel(bk.bookingId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FECACA] text-[#DC2626] text-xs font-bold hover:bg-[#FEE2E2]/60 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{t('member.cancelBooking')}</span>
                      </button>
                    )}

                    {bk.bookingStatus === 'COMPLETED' && (
                      <button
                        type="button"
                        onClick={() => setRatingBooking(bk)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                          bk.rating
                            ? 'bg-[#FEEDDA] text-[#B45309]'
                            : 'bg-[#F4F5F9] text-[#202648] hover:bg-[#FEEDDA]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${bk.rating ? 'fill-[#F49A38] text-[#F49A38]' : ''}`} />
                        <span>
                          {bk.rating ? `${t('member.rated')} (${bk.rating}/5)` : t('member.rateExperience')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Subscription Plans Management */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-[#202648]">{t('member.mySubscription')}</h2>
            <p className="text-xs font-bold text-[#64748B]">
              {t('member.hoursLeft', {
                hours: user.includedSeatHoursRemaining,
                total: user.includedSeatHoursTotal,
              })}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plans.map((plan) => {
              const isCurrent = user.subscriptionTier === plan.planId;
              const perks = isAr ? plan.perksAr : plan.perksEn;
              return (
                <div
                  key={plan.planId}
                  className={`rounded-2xl p-5 border flex flex-col ${
                    isCurrent
                      ? 'bg-[#202648] text-white border-[#F49A38] shadow-lg'
                      : 'bg-white text-[#1A1E36] border-[#E5E7EB] card-shadow'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-extrabold font-num">{plan.name}</h3>
                    {isCurrent && (
                      <span className="px-2.5 py-0.5 rounded-md bg-[#F49A38] text-white text-[11px] font-bold">
                        {t('member.currentTier')}
                      </span>
                    )}
                  </div>
                  <p className="font-num text-2xl font-extrabold mb-4">
                    {plan.monthlyPrice}{' '}
                    <span className={`text-xs font-bold ${isCurrent ? 'text-white/70' : 'text-[#64748B]'}`}>
                      {t('common.perMonth')}
                    </span>
                  </p>
                  <ul className="space-y-1.5 mb-5 flex-1">
                    {perks.slice(0, 3).map((p) => (
                      <li key={p} className="flex items-start gap-2 text-xs">
                        <Check
                          className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                            isCurrent ? 'text-[#F49A38]' : 'text-[#16A34A]'
                          }`}
                        />
                        <span className={isCurrent ? 'text-white/85' : 'text-[#64748B]'}>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    disabled={planBusy !== null}
                    onClick={() => handleSwitchPlan(plan.planId as SubscriptionTier, plan.name)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                      isCurrent
                        ? 'bg-[#F49A38] text-white hover:bg-[#E58A28]'
                        : 'bg-[#F4F5F9] text-[#202648] hover:bg-[#202648] hover:text-white'
                    }`}
                  >
                    {planBusy === plan.planId
                      ? t('common.loading')
                      : isCurrent
                        ? t('member.renewPlan')
                        : t('member.upgradePlan')}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* QR Ticket Modal */}
      <Modal
        open={!!qrBooking}
        onClose={() => setQrBooking(null)}
        title={t('member.showQr')}
        maxWidthClass="max-w-md"
      >
        {qrBooking && <EntryTicketQr booking={qrBooking} compact />}
      </Modal>

      {/* Rating Modal */}
      <RatingModal
        booking={ratingBooking}
        onClose={() => setRatingBooking(null)}
        onSubmit={handleRate}
      />
    </>
  );
};
