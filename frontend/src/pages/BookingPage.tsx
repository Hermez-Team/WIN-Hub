import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Clock,
  Calendar,
  Smartphone,
  Landmark,
  Receipt,
  Banknote,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  CreditCard,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SmartImage } from '../components/common/SmartImage';
import { EntryTicketQr } from '../components/booking/EntryTicketQr';
import { CelebrationBurst } from '../components/motion/CelebrationBurst';
import type { BookingRecord, PaymentMethod, SpaceResource } from '../types/models';
import {
  calculateBookingPrice,
  formatHour24,
  formatHourDisplay,
  hasSlotConflict,
  OPERATING_HOURS,
  type SpaceType,
} from '../utils/pricing';
import { formatCurrency, formatShortDate, getUpcomingDates } from '../utils/formatters';
import { isValidEgyptPhone } from '../utils/validation';
import { bookingService } from '../services/bookingService';
import { isSafePaymobCheckoutUrl, paymentService } from '../services/paymentService';
import { spaceService } from '../services/spaceService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DURATION_OPTIONS = [1, 2, 3, 4, 6];
export const BOOKING_DRAFT_KEY = 'winhub_booking_draft';

interface BookingDraft {
  spaceType: SpaceType;
  bookingDate: string;
  startHour: number;
  durationHours: number;
  useSubHours: boolean;
}

export const BookingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const initialSpace = (() => {
    const q = searchParams.get('space');
    if (q === 'PRIVACY_POD' || q === 'MEETING_ROOM' || q === 'SHARED_SEAT') return q;
    return 'SHARED_SEAT';
  })();

  const dates = useMemo(() => getUpcomingDates(7), []);
  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = OPERATING_HOURS.openHour; h < OPERATING_HOURS.closeHour; h++) {
      arr.push(h);
    }
    return arr;
  }, []);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [spaceType, setSpaceType] = useState<SpaceType>(initialSpace);
  const [bookingDate, setBookingDate] = useState<string>(dates[0]);
  const [durationHours, setDurationHours] = useState<number>(3);
  const [startHour, setStartHour] = useState<number>(17);
  const [useSubHours, setUseSubHours] = useState<boolean>(false);

  // Payment step state
  const [paymobEnabled, setPaymobEnabled] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('WALLET');
  const [walletPhone, setWalletPhone] = useState(user?.phone || '01012345678');
  const [instaPayHandle, setInstaPayHandle] = useState('member@instapay');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);
  const [spaces, setSpaces] = useState<SpaceResource[]>([]);
  const [bookedHours, setBookedHours] = useState<number[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  // Sync wallet phone once user loads
  useEffect(() => {
    if (user?.phone) {
      setWalletPhone(user.phone);
    }
  }, [user?.phone]);

  // Load live space catalog & Paymob gateway status from API
  useEffect(() => {
    let active = true;
    spaceService
      .listAll()
      .then((list) => {
        if (active) setSpaces(list);
      })
      .catch(() => {
        if (active) setSpaces([]);
      });
    paymentService
      .getPaymobConfig()
      .then((cfg) => {
        if (active && cfg.enabled) {
          setPaymobEnabled(true);
          setPaymentMethod('PAYMOB');
        }
      })
      .catch(() => {
        if (active) setPaymobEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Restore saved guest booking draft after login
  useEffect(() => {
    if (!user || typeof window === 'undefined') return;
    const raw = window.sessionStorage.getItem(BOOKING_DRAFT_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as Partial<BookingDraft>;
      if (
        draft.spaceType === 'SHARED_SEAT' ||
        draft.spaceType === 'PRIVACY_POD' ||
        draft.spaceType === 'MEETING_ROOM'
      ) {
        setSpaceType(draft.spaceType);
      }
      if (draft.bookingDate && dates.includes(draft.bookingDate)) {
        setBookingDate(draft.bookingDate);
      }
      if (typeof draft.durationHours === 'number' && draft.durationHours >= 1) {
        setDurationHours(draft.durationHours);
      }
      if (
        typeof draft.startHour === 'number' &&
        draft.startHour >= OPERATING_HOURS.openHour &&
        draft.startHour < OPERATING_HOURS.closeHour
      ) {
        setStartHour(draft.startHour);
      }
      if (typeof draft.useSubHours === 'boolean') {
        setUseSubHours(draft.useSubHours);
      }
      window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
      showToast(
        isAr
          ? 'تم استعادة تفاصيل حجزك، يمكنك متابعة الدفع الآن'
          : 'Your booking draft has been restored. You can proceed to payment now.',
        'success',
      );
    } catch {
      window.sessionStorage.removeItem(BOOKING_DRAFT_KEY);
    }
  }, [user, dates, isAr, showToast]);

  // Fetch live slot availability from GET /bookings/availability
  useEffect(() => {
    let active = true;
    setAvailabilityLoading(true);
    bookingService
      .getAvailability(spaceType, bookingDate)
      .then((res) => {
        if (active) {
          setBookedHours(Array.isArray(res.bookedHours) ? res.bookedHours : []);
        }
      })
      .catch((err) => {
        if (active) {
          setBookedHours([]);
          const msg = (err as { message?: string }).message;
          if (msg) setErrorMsg(msg);
        }
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [spaceType, bookingDate]);

  // Pick a valid default start hour if current slot conflicts on space/date/duration change
  useEffect(() => {
    if (hasSlotConflict(startHour, durationHours, bookedHours)) {
      const firstValid = hours.find((h) => !hasSlotConflict(h, durationHours, bookedHours));
      if (firstValid !== undefined) {
        setStartHour(firstValid);
      }
    }
  }, [spaceType, bookingDate, durationHours, bookedHours, hours, startHour]);

  const availableSubHours = user?.includedSeatHoursRemaining ?? 0;

  const pricing = useMemo(
    () =>
      calculateBookingPrice({
        spaceType,
        durationHours,
        useSubscriptionHours: useSubHours,
        availableSubscriptionHours: availableSubHours,
      }),
    [spaceType, durationHours, useSubHours, availableSubHours],
  );

  // Turn off subscription toggle if user switches to a space/duration where it can't apply
  useEffect(() => {
    if (!pricing.canUseSubscription && useSubHours) {
      setUseSubHours(false);
    }
  }, [pricing.canUseSubscription, useSubHours]);

  const selectedSpace = spaces.find((s) => s.spaceType === spaceType) ?? null;
  const fallbackSpaceName =
    spaceType === 'PRIVACY_POD'
      ? isAr
        ? 'كابينة خاصة'
        : 'Privacy Pod'
      : spaceType === 'MEETING_ROOM'
        ? isAr
          ? 'قاعة اجتماعات ومشاريع'
          : 'Meeting & Project Room'
        : isAr
          ? 'مقعد مشترك'
          : 'Shared Seat';
  const selectedSpaceName = selectedSpace
    ? isAr
      ? selectedSpace.nameAr
      : selectedSpace.nameEn
    : fallbackSpaceName;
  const slotConflict = hasSlotConflict(startHour, durationHours, bookedHours);

  const saveDraftAndRedirect = () => {
    if (typeof window !== 'undefined') {
      const draft: BookingDraft = {
        spaceType,
        bookingDate,
        startHour,
        durationHours,
        useSubHours,
      };
      window.sessionStorage.setItem(BOOKING_DRAFT_KEY, JSON.stringify(draft));
    }
    showToast(
      isAr
        ? 'تم حفظ اختيارك. سجّل دخولك أو أنشئ حساباً لإتمام الدفع.'
        : 'Selection saved! Please sign in or register to proceed to payment.',
      'info',
    );
    navigate('/auth?redirect=/booking');
  };

  const handleContinueToPayment = () => {
    if (slotConflict) {
      setErrorMsg(t('booking.conflictError'));
      return;
    }
    setErrorMsg('');
    if (!user) {
      saveDraftAndRedirect();
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmBooking = async () => {
    if (!user) {
      saveDraftAndRedirect();
      return;
    }
    if (slotConflict) {
      setErrorMsg(t('booking.conflictError'));
      setStep(1);
      return;
    }
    if (pricing.subscriptionHoursUsed === 0) {
      if (paymentMethod === 'WALLET' && !isValidEgyptPhone(walletPhone)) {
        const msg = isAr
          ? 'يرجى إدخال رقم محفظة إلكترونية مصري صحيح.'
          : 'Please enter a valid Egyptian wallet phone number.';
        setErrorMsg(msg);
        showToast(msg, 'error');
        return;
      }
      if (
        paymentMethod === 'INSTAPAY' &&
        (!instaPayHandle.trim().includes('@') || instaPayHandle.trim().length < 5)
      ) {
        const msg = isAr
          ? 'يرجى إدخال عنوان InstaPay صحيح (مثال: name@instapay).'
          : 'Please enter a valid InstaPay handle (e.g., name@instapay).';
        setErrorMsg(msg);
        showToast(msg, 'error');
        return;
      }
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const { booking } = await bookingService.createBooking({
        userId: user.userId,
        memberName: user.fullName,
        memberPhone: user.phone,
        spaceType,
        bookingDate,
        startHour,
        durationHours,
        paymentMethod: pricing.subscriptionHoursUsed > 0 ? 'SUBSCRIPTION' : paymentMethod,
        useSubscriptionHours: useSubHours && pricing.canUseSubscription,
      });

      if (pricing.subscriptionHoursUsed === 0 && paymentMethod === 'PAYMOB' && paymobEnabled) {
        const checkout = await paymentService.initiateBookingCheckout(booking.bookingId);
        if (!isSafePaymobCheckoutUrl(checkout.checkoutUrl)) {
          throw new Error(
            isAr ? 'رابط الدفع غير صالح.' : 'Invalid payment gateway redirect URL.',
          );
        }
        window.location.assign(checkout.checkoutUrl);
        return;
      }

      await refreshUser();
      setConfirmedBooking(booking);
      setStep(3);
      showToast(t('booking.successTitle'), 'success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = (err as { message?: string }).message || t('booking.conflictError');
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const paymentOptions: Array<{
    id: PaymentMethod;
    title: string;
    desc: string;
    Icon: React.ElementType;
  }> = [
    ...(paymobEnabled
      ? [
          {
            id: 'PAYMOB' as PaymentMethod,
            title: isAr ? 'Paymob (بطاقة بنكية / محفظة)' : 'Paymob Online (Card / Wallet)',
            desc: isAr
              ? 'دفع فوري آمن بالفيزا أو ماستركارد أو فودافون كاش'
              : 'Instant secure checkout via Visa, Mastercard, or Mobile Wallet',
            Icon: CreditCard,
          },
        ]
      : []),
    { id: 'WALLET', title: t('booking.walletTitle'), desc: t('booking.walletDesc'), Icon: Smartphone },
    { id: 'INSTAPAY', title: t('booking.instapayTitle'), desc: t('booking.instapayDesc'), Icon: Landmark },
    { id: 'FAWRY', title: t('booking.fawryTitle'), desc: t('booking.fawryDesc'), Icon: Receipt },
    { id: 'CASH', title: t('booking.cashTitle'), desc: t('booking.cashDesc'), Icon: Banknote },
  ];

  const isHourSelected = (h: number) => h >= startHour && h < startHour + durationHours;

  const isPortal = Boolean(user);

  const pageBody = (
    <>
      <div className={isPortal ? 'pb-24 lg:pb-0' : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 lg:pb-12'}>
        {/* Step Header */}
        <div className="mb-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
                {t('booking.title')}
              </h1>
              <p className="text-sm text-[#64748B] mt-1">{t('booking.chooseSpaceDesc')}</p>
            </div>
            {!user && step < 3 && (
              <Link
                to="/auth?redirect=/booking"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#EEF2FF] text-[#202648] text-xs font-bold hover:bg-[#E0E7FF] transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#F49A38]" />
                <span>
                  {isAr
                    ? 'سجّل الدخول لاستخدام رصيد الباقة الشهرية'
                    : 'Sign in to use subscription hours'}
                </span>
              </Link>
            )}
          </div>

          {/* 3-Step Indicator with sliding active background */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4 bg-white p-2 rounded-2xl border border-[#E5E7EB]">
            {[
              { num: 1, label: t('booking.step1') },
              { num: 2, label: t('booking.step2') },
              { num: 3, label: t('booking.step3') },
            ].map((s) => {
              const done = step > s.num;
              const active = step === s.num;
              return (
                <div
                  key={s.num}
                  className={`relative z-10 flex items-center justify-center sm:justify-start gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                    active
                      ? 'text-white'
                      : done
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'text-[#64748B]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="booking-step-active"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#202648] shadow-md -z-10"
                    />
                  )}
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-extrabold font-num shrink-0 transition-colors ${
                      active
                        ? 'bg-[#F49A38] text-white'
                        : done
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[#E5E7EB] text-[#64748B]'
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </span>
                  <span className="hidden sm:inline truncate">{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="mb-6 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-sm font-bold">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* STEP 3: CONFIRMATION & ENTRY QR */}
        <AnimatePresence mode="wait">
        {step === 3 && confirmedBooking ? (
          <motion.div
            key="booking-step-3"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-xl mx-auto space-y-6"
          >
            <div className="text-center space-y-2 relative">
              <div className="relative w-14 h-14 mx-auto">
                <CelebrationBurst />
                <motion.div
                  initial={{ scale: 0.3, rotate: -20 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.08 }}
                  className="relative z-10 w-14 h-14 rounded-2xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center"
                >
                  <CheckCircle2 className="w-8 h-8" />
                </motion.div>
              </div>
              <h2 className="text-2xl font-extrabold text-[#202648]">{t('booking.successTitle')}</h2>
              <p className="text-sm text-[#64748B]">{t('booking.successSubtitle')}</p>
            </div>

            <EntryTicketQr booking={confirmedBooking} />

            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="text-[#64748B] font-semibold">{t('booking.txReference')}</p>
                <p className="font-num font-extrabold text-[#1A1E36]">{confirmedBooking.paymentRef}</p>
              </div>
              <div>
                <p className="text-[#64748B] font-semibold">{t('booking.referenceId')}</p>
                <p className="font-num font-extrabold text-[#F49A38]">{confirmedBooking.bookingRef}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/member"
                className="btn-shimmer flex-1 py-3.5 px-5 rounded-xl bg-[#F49A38] text-white text-sm font-bold text-center hover:bg-[#E58A28] cta-shadow"
              >
                {t('booking.goToBookings')}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setStep(1);
                }}
                className="flex-1 py-3.5 px-5 rounded-xl bg-white border border-[#E5E7EB] text-[#1A1E36] text-sm font-bold hover:bg-[#F4F5F9] cursor-pointer"
              >
                {t('member.bookNew')}
              </button>
            </div>
          </motion.div>
        ) : (
          /* STEPS 1 & 2 LAYOUT */
          <motion.div
            key="booking-steps-12"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-8 space-y-6">
              {step === 1 ? (
                <>
                  {/* 1. Space Selection */}
                  <section className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 card-shadow">
                    <h2 className="text-lg font-extrabold text-[#202648] mb-4">
                      {t('booking.chooseSpace')}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      {spaces.length === 0 ? (
                        <div className="sm:col-span-3 rounded-2xl border border-dashed border-[#E5E7EB] bg-[#FBFBFD] p-6 text-center text-sm font-semibold text-[#64748B]">
                          {isAr
                            ? 'لا توجد مساحات متاحة حالياً من الخادم.'
                            : 'No spaces are currently available from the server.'}
                        </div>
                      ) : (
                        spaces.map((space) => {
                          const selected = spaceType === space.spaceType;
                          const name = isAr ? space.nameAr : space.nameEn;
                          return (
                            <button
                              key={space.resourceId}
                              type="button"
                              onClick={() => setSpaceType(space.spaceType)}
                              className={`text-start rounded-2xl border-2 overflow-hidden transition-all cursor-pointer ${
                                selected
                                  ? 'border-[#F49A38] bg-[#FEEDDA]/25 shadow-md'
                                  : 'border-[#E5E7EB] bg-white hover:border-[#202648]/30'
                              }`}
                            >
                              <div className="relative aspect-[16/10] bg-[#202648]">
                                <SmartImage src={space.imageUrl} alt={name} />
                                {selected && (
                                  <span className="absolute top-2 end-2 w-6 h-6 rounded-full bg-[#F49A38] text-white flex items-center justify-center shadow">
                                    <Check className="w-4 h-4" />
                                  </span>
                                )}
                              </div>
                              <div className="p-3.5">
                                <h3 className="text-sm font-extrabold text-[#1A1E36] mb-1">{name}</h3>
                                <p className="text-xs font-extrabold text-[#F49A38] font-num">
                                  {space.hourlyRate} {t('common.perHour')}
                                </p>
                                {space.bundle3h && space.bundle6h && (
                                  <p className="text-[11px] font-semibold text-[#15803D] mt-1 font-num">
                                    {isAr
                                      ? `3 ساعات: ${space.bundle3h} · 6 ساعات: ${space.bundle6h} ج`
                                      : `3h: ${space.bundle3h} · 6h: ${space.bundle6h} EGP`}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </section>

                  {/* 2. Date, Duration & Time Slot Grid */}
                  <section className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 card-shadow space-y-6">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#202648]">
                        {t('booking.chooseDateTime')}
                      </h2>
                      <p className="text-xs text-[#64748B] mt-0.5">{t('booking.chooseDateTimeDesc')}</p>
                    </div>

                    {/* Date Picker Strip */}
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#1A1E36] mb-2.5">
                        <Calendar className="w-4 h-4 text-[#F49A38]" />
                        <span>{t('booking.date')}</span>
                      </label>
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                        {dates.map((iso, idx) => {
                          const active = bookingDate === iso;
                          return (
                            <button
                              key={iso}
                              type="button"
                              onClick={() => setBookingDate(iso)}
                              className={`shrink-0 px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#202648] text-white border-[#202648]'
                                  : 'bg-[#FBFBFD] text-[#1A1E36] border-[#E5E7EB] hover:border-[#F49A38]'
                              }`}
                            >
                              {idx === 0
                                ? isAr
                                  ? 'اليوم'
                                  : 'Today'
                                : formatShortDate(iso, isAr ? 'ar' : 'en')}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Duration Quick Pills */}
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#1A1E36] mb-2.5">
                        <Clock className="w-4 h-4 text-[#F49A38]" />
                        <span>{t('booking.duration')}</span>
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                        {DURATION_OPTIONS.map((dur) => {
                          const preview = calculateBookingPrice({
                            spaceType,
                            durationHours: dur,
                          });
                          const active = durationHours === dur;
                          return (
                            <button
                              key={dur}
                              type="button"
                              onClick={() => setDurationHours(dur)}
                              className={`relative z-10 p-3 rounded-xl border text-center transition-colors cursor-pointer ${
                                active
                                  ? 'border-transparent text-[#202648]'
                                  : 'border-[#E5E7EB] bg-[#FBFBFD] text-[#1A1E36] hover:border-[#202648]/30'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="booking-dur-pill"
                                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                                  className="absolute inset-0 rounded-xl border-2 border-[#F49A38] bg-[#FEEDDA] shadow-sm -z-10"
                                />
                              )}
                              <p className="font-num text-sm font-extrabold">
                                {dur} {dur === 1 ? t('common.hour') : t('common.hours')}
                              </p>
                              <p className="font-num text-xs font-bold text-[#64748B] mt-0.5">
                                {preview.effectiveSubtotal} {t('common.egpShort')}
                              </p>
                              {preview.bundleSavings > 0 && (
                                <p className="text-[10px] font-extrabold text-[#15803D] mt-0.5 font-num">
                                  {t('booking.save')} {preview.bundleSavings} {t('common.egpShort')}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Time Slot Grid (09:00 - 24:00) */}
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <label className="text-xs font-bold text-[#1A1E36]">
                          {t('booking.startTime')}
                        </label>
                        <div className="flex items-center gap-3 text-[11px] font-bold">
                          <span className="inline-flex items-center gap-1.5 text-[#64748B]">
                            <span className="w-3 h-3 rounded bg-[#FBFBFD] border border-[#CBD5E1]" />
                            {t('booking.available')}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#202648]">
                            <span className="w-3 h-3 rounded bg-[#F49A38]" />
                            {t('booking.selected')}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#94A3B8]">
                            <span className="w-3 h-3 rounded bg-[#E5E7EB]" />
                            {t('booking.booked')}
                          </span>
                        </div>
                      </div>

                      <div
                        className={`grid grid-cols-3 sm:grid-cols-5 gap-2 transition-opacity ${
                          availabilityLoading ? 'opacity-60' : 'opacity-100'
                        }`}
                      >
                        {hours.map((h) => {
                          const isBooked = bookedHours.includes(h);
                          const selected = !isBooked && isHourSelected(h);
                          const cannotStartHere =
                            !isBooked && hasSlotConflict(h, durationHours, bookedHours);

                          return (
                            <button
                              key={h}
                              type="button"
                              disabled={isBooked}
                              onClick={() => {
                                if (cannotStartHere) {
                                  setErrorMsg(t('booking.conflictError'));
                                  return;
                                }
                                setErrorMsg('');
                                setStartHour(h);
                              }}
                              className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition-colors font-num ${
                                isBooked
                                  ? 'bg-[#E5E7EB] border-[#E5E7EB] text-[#94A3B8] line-through cursor-not-allowed'
                                  : selected
                                    ? 'bg-[#F49A38] border-[#F49A38] text-white cursor-pointer'
                                    : cannotStartHere
                                      ? 'bg-[#FBFBFD] border-[#E5E7EB] text-[#94A3B8] cursor-pointer hover:border-[#EC6856]'
                                      : 'bg-white border-[#E5E7EB] text-[#1A1E36] hover:border-[#F49A38] cursor-pointer'
                              }`}
                            >
                              {formatHourDisplay(h, isAr ? 'ar' : 'en')}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                </>
              ) : (
                /* STEP 2: PAYMENT */
                <section className="bg-white rounded-2xl border border-[#E5E7EB] p-5 sm:p-6 card-shadow space-y-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#202648]">
                        {t('booking.paymentTitle')}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
                        {t('booking.paymentSubtitle')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#202648] hover:text-[#F49A38] cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                      <span>{t('booking.backToSlot')}</span>
                    </button>
                  </div>

                  {pricing.subscriptionHoursUsed > 0 ? (
                    <div className="p-5 rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] flex items-start gap-3">
                      <ShieldCheck className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
                      <div>
                        <h3 className="text-sm font-extrabold text-[#15803D]">
                          {t('booking.subPaidTitle')}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#166534] mt-1">
                          {t('booking.subPaidDesc', { hours: pricing.subscriptionHoursUsed })}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {paymentOptions.map(({ id, title, desc, Icon }) => {
                          const selected = paymentMethod === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setPaymentMethod(id)}
                              className={`text-start p-4 rounded-2xl border-2 flex items-start gap-3 transition-all cursor-pointer ${
                                selected
                                  ? 'border-[#F49A38] bg-[#FEEDDA]/25'
                                  : 'border-[#E5E7EB] bg-white hover:border-[#202648]/30'
                              }`}
                            >
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                  selected
                                    ? 'bg-[#F49A38] text-white'
                                    : 'bg-[#F4F5F9] text-[#202648]'
                                }`}
                              >
                                <Icon className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-sm font-extrabold text-[#1A1E36]">{title}</p>
                                <p className="text-xs text-[#64748B] mt-0.5">{desc}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {paymentMethod === 'WALLET' && (
                        <div>
                          <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                            {t('booking.walletPhone')}
                          </label>
                          <input
                            type="tel"
                            dir="ltr"
                            value={walletPhone}
                            onChange={(e) => setWalletPhone(e.target.value)}
                            className="w-full max-w-sm rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-num"
                          />
                        </div>
                      )}

                      {paymentMethod === 'INSTAPAY' && (
                        <div>
                          <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                            {t('booking.instapayHandle')}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={instaPayHandle}
                            onChange={(e) => setInstaPayHandle(e.target.value)}
                            className="w-full max-w-sm rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-num"
                          />
                        </div>
                      )}
                    </>
                  )}
                </section>
              )}
            </div>

            {/* Sticky Desktop Summary Card */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5">
                <h3 className="text-base font-extrabold text-[#202648] pb-3 border-b border-[#E5E7EB]">
                  {t('booking.summary')}
                </h3>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">{t('booking.space')}</span>
                    <span className="font-bold text-[#1A1E36]">{selectedSpaceName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">{t('booking.date')}</span>
                    <span className="font-bold text-[#1A1E36]">
                      {formatShortDate(bookingDate, isAr ? 'ar' : 'en')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">{t('booking.timeRange')}</span>
                    <span className="font-bold text-[#1A1E36] font-num">
                      {formatHour24(startHour)} – {formatHour24(startHour + durationHours)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">{t('booking.duration')}</span>
                    <span className="font-bold text-[#1A1E36] font-num">
                      {durationHours} {durationHours === 1 ? t('common.hour') : t('common.hours')}
                    </span>
                  </div>
                </div>

                {/* Subscription Hours Deduction Toggle */}
                {user && (
                  <div
                    className={`p-3.5 rounded-xl border ${
                      pricing.canUseSubscription
                        ? 'bg-[#EEF2FF] border-[#C7D2FE]'
                        : 'bg-[#F4F5F9] border-[#E5E7EB] opacity-75'
                    }`}
                  >
                    <label className="flex items-start justify-between gap-3 cursor-pointer">
                      <div>
                        <p className="text-xs font-extrabold text-[#202648]">
                          {t('booking.subToggleTitle')}
                        </p>
                        <p className="text-[11px] text-[#64748B] mt-0.5">
                          {pricing.canUseSubscription
                            ? t('booking.subToggleAvailable', {
                                hours: availableSubHours,
                                plan: user.subscriptionTier,
                              })
                            : t('booking.subToggleDisabled')}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        disabled={!pricing.canUseSubscription}
                        checked={useSubHours}
                        onChange={(e) => setUseSubHours(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded text-[#F49A38] accent-[#F49A38]"
                      />
                    </label>
                  </div>
                )}

                <div className="pt-3 border-t border-[#E5E7EB] space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">{t('booking.subtotal')}</span>
                    <span className="font-bold font-num">
                      {formatCurrency(pricing.baseHourlyTotal, isAr ? 'ar' : 'en')}
                    </span>
                  </div>

                  {pricing.bundleSavings > 0 && (
                    <div className="flex items-center justify-between text-[#15803D]">
                      <span className="font-bold">{t('booking.bundleSavings')}</span>
                      <span className="font-extrabold font-num">
                        − {formatCurrency(pricing.bundleSavings, isAr ? 'ar' : 'en')}
                      </span>
                    </div>
                  )}

                  {pricing.subscriptionDeductionAmount > 0 && (
                    <div className="flex items-center justify-between text-[#202648]">
                      <span className="font-bold">{t('booking.subDiscount')}</span>
                      <span className="font-extrabold font-num">
                        − {formatCurrency(pricing.subscriptionDeductionAmount, isAr ? 'ar' : 'en')}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
                    <span className="font-extrabold text-[#202648]">{t('booking.total')}</span>
                    <motion.span
                      key={pricing.totalPrice}
                      initial={{ scale: 1.18, y: -3, opacity: 0.7 }}
                      animate={{ scale: 1, y: 0, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      className="font-num text-2xl font-extrabold text-[#F49A38] inline-block"
                    >
                      {formatCurrency(pricing.totalPrice, isAr ? 'ar' : 'en')}
                    </motion.span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting || slotConflict}
                  onClick={step === 1 ? handleContinueToPayment : handleConfirmBooking}
                  className="btn-shimmer hidden lg:flex w-full items-center justify-center gap-2 py-3.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span>
                    {submitting
                      ? t('common.loading')
                      : step === 1
                        ? t('booking.continueToPayment')
                        : t('booking.confirmBooking')}
                  </span>
                </button>
              </div>
            </aside>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* Mobile Sticky Bottom Total Bar */}
      {step < 3 && (
        <div
          className={`lg:hidden fixed inset-x-0 z-40 bg-white border-t border-[#E5E7EB] px-4 py-3 flex items-center justify-between gap-4 shadow-2xl ${
            isPortal ? 'bottom-16' : 'bottom-0'
          }`}
        >
          <div>
            <p className="text-[11px] font-bold text-[#64748B]">{t('booking.total')}</p>
            <motion.p
              key={`mob-${pricing.totalPrice}`}
              initial={{ scale: 1.14, y: -2 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className="font-num text-xl font-extrabold text-[#F49A38] inline-block"
            >
              {formatCurrency(pricing.totalPrice, isAr ? 'ar' : 'en')}
            </motion.p>
          </div>
          <button
            type="button"
            disabled={submitting || slotConflict}
            onClick={step === 1 ? handleContinueToPayment : handleConfirmBooking}
            className="btn-shimmer px-6 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-50"
          >
            {submitting
              ? t('common.loading')
              : step === 1
                ? t('booking.continueToPayment')
                : t('booking.confirmBooking')}
          </button>
        </div>
      )}
    </>
  );

  if (isPortal) {
    return pageBody;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#1A1E36]">
      <Navbar />
      <main className="flex-1 flex flex-col">{pageBody}</main>
      <div className="hidden lg:block">
        <Footer />
      </div>
    </div>
  );
};
