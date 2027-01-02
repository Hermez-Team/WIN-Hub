import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  Legend,
} from 'recharts';
import {
  Users,
  CalendarCheck,
  Wallet,
  AlertTriangle,
  QrCode,
  ArrowUpRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { BookingStatusBadge } from '../components/common/StatusBadge';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { StaggerGrid, StaggerItem } from '../components/motion/RevealOnScroll';
import type { AdminAnalyticsSnapshot, BookingRecord } from '../types/models';
import { adminService } from '../services/adminService';
import { bookingService } from '../services/bookingService';
import { formatCurrency } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export const AdminDashboardPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [range, setRange] = useState<'today' | 'month'>('month');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [spaceTypeFilter, setSpaceTypeFilter] = useState('ALL');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsSnapshot | null>(null);

  const loadData = async () => {
    try {
      const [bks, snap] = await Promise.all([
        bookingService.listAll(),
        adminService.getAnalyticsSnapshot({
          from: fromDate || undefined,
          to: toDate || undefined,
          spaceType: spaceTypeFilter,
        }),
      ]);
      setBookings(bks);
      setAnalytics(snap);
    } catch {
      setBookings([]);
      setAnalytics(null);
    }
  };

  useEffect(() => {
    void loadData();
  }, [fromDate, toDate, spaceTypeFilter]);

  const handleQuickCheckIn = async (bookingId: string) => {
    try {
      await bookingService.updateStatus(bookingId, 'CHECKED_IN');
      await loadData();
      showToast(isAr ? 'تم تسجيل دخول العضو بنجاح' : 'Member checked in!', 'success');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Action failed', 'error');
    }
  };

  const peakChartData = (analytics?.peakOccupancy ?? []).map((d) => ({
    label: isAr ? d.hourAr : d.hourEn,
    occupancy: range === 'today' ? d.todayOccupancy : d.occupancy,
  }));

  const revenueData = (analytics?.monthlyRevenueSeries ?? []).map((d) => ({
    label: isAr ? d.monthAr : d.monthEn,
    subscriptions: d.subscriptions,
    bookings: d.bookings,
  }));

  const eventChartData = (analytics?.eventAttendance ?? []).map((e) => ({
    label: isAr ? e.nameAr : e.nameEn,
    registered: e.registered,
    capacity: e.capacity,
  }));

  return (
    <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
              {t('admin.overview')}
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              {isAr
                ? 'ملخص الأداء المباشر لإشغال المساحات، الإيرادات، وتنبيهات المخزون'
                : 'Live snapshot of occupancy, revenue, events, and inventory alerts'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex p-1 rounded-xl bg-white border border-[#E5E7EB]">
              {(['today', 'month'] as const).map((r) => {
                const active = range === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRange(r)}
                    className={`relative z-10 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      active ? 'text-white' : 'text-[#64748B] hover:text-[#1A1E36]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-range-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#202648] -z-10"
                      />
                    )}
                    {r === 'today' ? t('admin.rangeToday') : t('admin.rangeMonth')}
                  </button>
                );
              })}
            </div>

            <Link
              to="/admin/check-in"
              className="btn-shimmer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F49A38] text-white text-xs sm:text-sm font-bold hover:bg-[#E58A28] cta-shadow whitespace-nowrap"
            >
              <QrCode className="w-4 h-4" />
              <span>{t('admin.checkIn')}</span>
            </Link>
          </div>
        </div>

        {/* FR-603 Analytics Query Filters */}
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex flex-wrap items-end gap-3 card-shadow">
          <div>
            <label className="block text-[11px] font-bold text-[#64748B] mb-1">
              {isAr ? 'من تاريخ' : 'From'}
            </label>
            <input
              type="date"
              dir="ltr"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs font-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#64748B] mb-1">
              {isAr ? 'إلى تاريخ' : 'To'}
            </label>
            <input
              type="date"
              dir="ltr"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E5E7EB] text-xs font-num"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#64748B] mb-1">
              {isAr ? 'نوع المساحة' : 'Space Type'}
            </label>
            <select
              value={spaceTypeFilter}
              onChange={(e) => setSpaceTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#E5E7EB] bg-white text-xs font-bold"
            >
              <option value="ALL">{isAr ? 'كل المساحات' : 'All Spaces'}</option>
              <option value="SHARED_SEAT">{isAr ? 'المقاعد المشتركة' : 'Shared Seats'}</option>
              <option value="PRIVACY_POD">{isAr ? 'كبسولات التركيز' : 'Privacy Pods'}</option>
              <option value="MEETING_ROOM">{isAr ? 'غرف الاجتماعات' : 'Meeting Rooms'}</option>
            </select>
          </div>
          {(fromDate || toDate || spaceTypeFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setSpaceTypeFilter('ALL');
              }}
              className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs font-bold text-[#64748B] hover:text-[#1A1E36]"
            >
              {isAr ? 'إعادة ضبط' : 'Reset'}
            </button>
          )}
        </div>

        {/* 4 KPI Cards */}
        <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StaggerItem>
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow h-full">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#64748B]">{t('admin.kpiOccupancy')}</span>
                <div className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#202648] flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p dir="ltr" className="font-num text-2xl font-extrabold text-[#202648] text-start">
                {analytics ? (
                  <>
                    <AnimatedCounter value={analytics.activeOccupiedUnits} /> / {analytics.totalUnits}
                  </>
                ) : (
                  '—'
                )}
              </p>
              <p className="text-xs font-bold text-[#15803D] mt-1">
                {analytics
                  ? isAr
                    ? `نسبة الإشغال ${Math.round((analytics.activeOccupiedUnits / analytics.totalUnits) * 100)}%`
                    : `${Math.round((analytics.activeOccupiedUnits / analytics.totalUnits) * 100)}% active`
                  : ''}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow h-full">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#64748B]">{t('admin.kpiTodayBookings')}</span>
                <div className="w-9 h-9 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4" />
                </div>
              </div>
              <p className="font-num text-2xl font-extrabold text-[#202648]">
                {analytics ? <AnimatedCounter value={analytics.totalBookings} /> : '—'}
              </p>
              <p className="text-xs font-semibold text-[#64748B] mt-1">
                {isAr ? 'شامل الحجوزات الفورية' : 'Includes walk-ins'}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow h-full">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#64748B]">{t('admin.kpiMonthlyRevenue')}</span>
                <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
              </div>
              <p className="font-num text-2xl font-extrabold text-[#202648]">
                {analytics ? (
                  <AnimatedCounter
                    value={analytics.monthlyRevenue}
                    formatFn={(v) => formatCurrency(v, isAr ? 'ar' : 'en')}
                  />
                ) : (
                  '—'
                )}
              </p>
              <p className="text-xs font-bold text-[#15803D] mt-1">
                {analytics?.monthlyRevenueGrowthPct !== undefined
                  ? isAr
                    ? `تغيّر ${analytics.monthlyRevenueGrowthPct > 0 ? '+' : ''}${analytics.monthlyRevenueGrowthPct}% عن الشهر الماضي`
                    : `${analytics.monthlyRevenueGrowthPct > 0 ? '+' : ''}${analytics.monthlyRevenueGrowthPct}% vs last month`
                  : '—'}
              </p>
            </div>
          </StaggerItem>

          <StaggerItem>
            <Link
              to="/admin/inventory"
              className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#EC6856] transition-colors p-5 card-shadow block h-full"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#64748B]">
                  {analytics && analytics.lowStockCount > 0 && (
                    <span className="alert-dot-pulse" aria-hidden="true" />
                  )}
                  <span>{t('admin.kpiInventoryAlerts')}</span>
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#FDE5E2] text-[#EC6856] flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </div>
              </div>
              <p className="font-num text-2xl font-extrabold text-[#B91C1C]">
                {analytics ? <AnimatedCounter value={analytics.lowStockCount} /> : '—'}
              </p>
              <p className="text-xs font-semibold text-[#64748B] mt-1">{t('admin.lowItems')}</p>
            </Link>
          </StaggerItem>
        </StaggerGrid>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow">
            <div className="mb-5">
              <h2 className="text-base font-extrabold text-[#202648]">
                {t('admin.peakHoursTitle')}
              </h2>
              <p className="text-xs text-[#64748B]">{t('admin.peakHoursSub')}</p>
            </div>
            <div className="h-[260px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={peakChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} unit="%" domain={[0, 100]} />
                  <Tooltip
                    formatter={(val) => [`${val}%`, isAr ? 'الإشغال' : 'Occupancy']}
                    contentStyle={{ borderRadius: 12, borderColor: '#E5E7EB' }}
                  />
                  <Bar dataKey="occupancy" radius={[8, 8, 0, 0]}>
                    {peakChartData.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={entry.occupancy >= 80 ? '#F49A38' : '#202648'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow flex flex-col">
            <div className="mb-5">
              <h2 className="text-base font-extrabold text-[#202648]">
                {t('admin.resourcesTitle')}
              </h2>
              <p className="text-xs text-[#64748B]">{t('admin.resourcesSub')}</p>
            </div>

            <div className="space-y-5 flex-1 flex flex-col justify-center">
              {(analytics?.resourceUtilization ?? []).map((res) => (
                <div key={res.key} className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[#1A1E36]">{isAr ? res.nameAr : res.nameEn}</span>
                    <span dir="ltr" className="font-num text-[#202648] inline-flex items-center gap-1.5">
                      <span>{res.capacity}</span>
                      <span>·</span>
                      <span className="text-[#F49A38]">{res.pct}%</span>
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-[#F4F5F9] overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${res.pct}%` }}
                      viewport={{ once: true, amount: 'some' }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full bg-gradient-to-r from-[#202648] to-[#F49A38]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow">
            <h2 className="text-base font-extrabold text-[#202648] mb-5">
              {isAr ? 'توزيع الإيرادات الشهرية' : 'Monthly Revenue Breakdown'}
            </h2>
            <div className="h-[240px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E5E7EB' }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="subscriptions"
                    name={isAr ? 'اشتراكات شهرية' : 'Subscriptions'}
                    stackId="a"
                    fill="#202648"
                    radius={[0, 0, 0, 0]}
                  />
                  <Bar
                    dataKey="bookings"
                    name={isAr ? 'حجوزات ساعية' : 'Hourly Bookings'}
                    stackId="a"
                    fill="#F49A38"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow">
            <h2 className="text-base font-extrabold text-[#202648] mb-5">
              {t('admin.eventAttendanceTitle')}
            </h2>
            <div className="h-[240px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={eventChartData} layout="vertical" margin={{ left: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={110}
                    tick={{ fontSize: 11, fill: '#1A1E36' }}
                  />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E5E7EB' }} />
                  <Bar
                    dataKey="registered"
                    name={isAr ? 'المسجلون' : 'Registered'}
                    fill="#EC6856"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Bookings Table */}
        <section className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow">
          <div className="px-6 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
            <h2 className="text-base font-extrabold text-[#202648]">
              {t('admin.todayBookingsTable')}
            </h2>
            <Link
              to="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#F49A38] hover:underline"
            >
              <span>{t('common.all')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-[#FBFBFD] border-b border-[#E5E7EB] text-xs font-bold text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 text-start">#</th>
                  <th className="px-5 py-3 text-start">{isAr ? 'العضو' : 'Member'}</th>
                  <th className="px-5 py-3 text-start">{t('booking.space')}</th>
                  <th className="px-5 py-3 text-start">{t('booking.timeRange')}</th>
                  <th className="px-5 py-3 text-start">{t('booking.total')}</th>
                  <th className="px-5 py-3 text-start">{t('admin.colStatus')}</th>
                  <th className="px-5 py-3 text-start">{t('admin.colAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {bookings.slice(0, 6).map((bk) => (
                  <tr key={bk.bookingId} className="hover:bg-[#FBFBFD]">
                    <td className="px-5 py-3 font-num font-bold text-[#202648] whitespace-nowrap">
                      {bk.bookingRef}
                    </td>
                    <td className="px-5 py-3 font-semibold text-[#1A1E36] whitespace-nowrap">
                      {bk.memberName}
                    </td>
                    <td className="px-5 py-3 text-[#64748B] font-num whitespace-nowrap">
                      {bk.unitLabel}
                    </td>
                    <td className="px-5 py-3 font-num text-[#64748B] whitespace-nowrap">
                      {bk.startTime} – {bk.endTime}
                    </td>
                    <td className="px-5 py-3 font-num font-bold text-[#1A1E36] whitespace-nowrap">
                      {bk.subscriptionHoursUsed > 0
                        ? `${bk.subscriptionHoursUsed}h Sub`
                        : formatCurrency(bk.totalPrice, isAr ? 'ar' : 'en')}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <BookingStatusBadge status={bk.bookingStatus} />
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      {bk.bookingStatus === 'CONFIRMED' ? (
                        <button
                          type="button"
                          onClick={() => handleQuickCheckIn(bk.bookingId)}
                          className="px-3 py-1.5 rounded-lg bg-[#202648] text-white text-xs font-bold hover:bg-[#F49A38] transition-colors cursor-pointer"
                        >
                          {t('admin.confirmCheckIn')}
                        </button>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
  );
};
