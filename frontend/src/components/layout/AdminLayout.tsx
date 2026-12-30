import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  QrCode,
  CalendarCheck,
  Sparkles,
  Package,
  Building2,
  CreditCard,
  Globe,
  Users,
  Menu,
  X,
  ArrowLeftRight,
  LogOut,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { LanguageToggle } from '../common/LanguageToggle';
import { useAuth } from '../../context/AuthContext';
import { inventoryService } from '../../services/inventoryService';

export const AdminLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);

  useEffect(() => {
    let active = true;
    inventoryService
      .getInventory()
      .then((res) => {
        if (!active) return;
        const count = res.items.filter((i) => i.quantity <= i.minThreshold).length;
        setLowStockCount(count);
      })
      .catch(() => {
        if (active) setLowStockCount(0);
      });
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const isAdmin = user?.role === 'ADMIN';
  const permissions = user?.staffPermissions ?? ['checkin', 'bookings', 'inventory'];
  const canAccess = (sectionKey: string) => isAdmin || permissions.includes(sectionKey);

  const navItems = [
    ...(canAccess('overview') ? [{ to: '/admin', label: t('admin.overview'), Icon: LayoutDashboard }] : []),
    ...(canAccess('checkin') ? [{ to: '/admin/check-in', label: t('admin.checkIn'), Icon: QrCode }] : []),
    ...(canAccess('bookings') ? [{ to: '/admin/bookings', label: t('admin.bookings'), Icon: CalendarCheck }] : []),
    ...(canAccess('events')
      ? [{ to: '/admin/events', label: isAr ? 'المجتمع والفعاليات' : 'Community & Events', Icon: Sparkles }]
      : []),
    ...(canAccess('spaces')
      ? [{ to: '/admin/spaces', label: isAr ? 'المساحات والأسعار' : 'Spaces & Pricing', Icon: Building2 }]
      : []),
    ...(canAccess('subscriptions')
      ? [{ to: '/admin/subscriptions', label: isAr ? 'الباقات والاشتراكات' : 'Subscriptions', Icon: CreditCard }]
      : []),
    ...(canAccess('landing')
      ? [{ to: '/admin/cms', label: isAr ? 'الصفحة والواتساب' : 'Landing & WhatsApp', Icon: Globe }]
      : []),
    ...(canAccess('inventory')
      ? [
          {
            to: '/admin/inventory',
            label: t('admin.inventory'),
            Icon: Package,
            badge: lowStockCount > 0 ? lowStockCount : undefined,
          },
        ]
      : []),
    ...(isAdmin
      ? [{ to: '/admin/members', label: isAr ? 'الأعضاء والموظفون' : 'Members & Staff', Icon: Users }]
      : []),
  ];

  const displayName = user
    ? isAr
      ? user.fullName
      : user.fullNameEn
    : isAr
      ? 'فريق الإدارة'
      : 'Admin Team';

  const SidebarContent = (scopeId: string) => (
    <>
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-white/10">
        <Link to="/" aria-label="WIN Hub Home">
          <BrandLogo size="md" variant="light" />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label={t('common.closeMenu')}
          className="lg:hidden text-white/70 hover:text-white p-1"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-4 pt-4 pb-2">
        <span className="px-2.5 py-1 rounded-md bg-white/10 text-[11px] font-bold text-[#F49A38] tracking-wide">
          {t('admin.portalTitle')}
        </span>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, label, Icon, badge }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`relative flex items-center justify-between gap-2 px-3.5 py-3 rounded-xl text-sm font-bold transition-colors ${
                active ? 'text-white' : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`admin-sidebar-active-${scopeId}`}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#F49A38]"
                />
              )}
              <span className="relative z-10 flex items-center gap-3 min-w-0">
                <Icon className="w-5 h-5 shrink-0" />
                <span className="truncate">{label}</span>
              </span>
              {badge !== undefined && (
                <span
                  className={`relative z-10 font-num text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                    active ? 'bg-[#202648] text-white' : 'bg-[#EC6856] text-white'
                  }`}
                >
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-full bg-[#F49A38] text-white text-sm font-extrabold flex items-center justify-center shrink-0">
            {displayName.trim().charAt(0) || 'A'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{displayName}</p>
            <p className="text-[11px] text-white/60 font-num">{user?.role ?? 'ADMIN'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white/10 text-xs font-bold text-white hover:bg-white/20"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{t('admin.backToSite')}</span>
          </Link>
          {user && (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              aria-label={t('common.logout')}
              className="px-3 py-2 rounded-lg bg-[#DC2626]/20 text-xs font-bold text-[#FCA5A5] hover:bg-[#DC2626]/40 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#FBFBFD] flex flex-col lg:flex-row">
      {/* Persistent Desktop Dark Navy Sidebar — never unmounts on route switch */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#202648] text-white shrink-0 sticky top-0 h-screen z-30">
        {SidebarContent('desktop')}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#202648]/60 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[#202648] text-white flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent('drawer')}
          </aside>
        </div>
      )}

      {/* Main Content — only inner panel transitions smoothly */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('common.openMenu')}
              className="lg:hidden w-9 h-9 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#1A1E36]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="lg:hidden">
              <BrandLogo size="sm" variant="dark" />
            </Link>
            <h2 className="hidden lg:block text-sm font-bold text-[#64748B]">
              {t('admin.portalTitle')}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            {lowStockCount > 0 && (
              <Link
                to="/admin/inventory"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#FDE5E2] text-[#B91C1C] text-xs font-bold hover:bg-[#FECACA] transition-colors"
              >
                <span className="alert-dot-pulse" aria-hidden="true" />
                <span className="font-num">{lowStockCount}</span>
                <span>{t('admin.kpiInventoryAlerts')}</span>
              </Link>
            )}
            <LanguageToggle variant="light" />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0.01, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {children ?? <Outlet />}
          </motion.div>
        </main>
      </div>

      {/* Persistent Mobile Bottom Nav */}
      <nav
        className={`lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#202648] text-white grid h-16 border-t border-white/10 ${
          navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
        }`}
      >
        {navItems.map(({ to, label, Icon, badge }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold ${
                active ? 'text-[#F49A38]' : 'text-white/70'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-mobile-indicator"
                  className="absolute top-0 inset-x-2 h-[3px] rounded-b-full bg-[#F49A38]"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[64px]">{label.split(' ')[0]}</span>
              {badge !== undefined && (
                <span className="absolute top-1.5 end-3 w-4 h-4 rounded-full bg-[#EC6856] text-white text-[9px] font-extrabold flex items-center justify-center font-num">
                  {badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
