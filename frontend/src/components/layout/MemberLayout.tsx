import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  CalendarPlus,
  IdCard,
  Sparkles,
  LogOut,
  ShieldCheck,
  Home,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { LanguageToggle } from '../common/LanguageToggle';
import { useAuth } from '../../context/AuthContext';

export const MemberLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { to: '/member', label: t('member.overview'), Icon: LayoutDashboard },
    { to: '/booking', label: t('nav.bookSpace'), Icon: CalendarPlus },
    { to: '/member/special-id', label: t('member.specialId'), Icon: IdCard },
    { to: '/events', label: t('member.events'), Icon: Sparkles },
  ];

  const isStaffOrAdmin = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const displayName = user ? (isAr ? user.fullName : user.fullNameEn) : '';

  return (
    <div className="min-h-screen bg-[#FBFBFD] flex flex-col lg:flex-row">
      {/* Persistent Desktop Sidebar — never unmounts on route switch */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-white border-e border-[#E5E7EB] shrink-0 sticky top-0 h-screen z-30">
        <div className="h-[72px] px-6 flex items-center border-b border-[#E5E7EB]">
          <Link to="/" aria-label="WIN Hub Home">
            <BrandLogo size="md" variant="dark" />
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {navItems.map(({ to, label, Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-colors ${
                  active
                    ? 'text-white'
                    : 'text-[#64748B] hover:text-[#1A1E36] hover:bg-[#F4F5F9]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="member-sidebar-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[#202648]"
                  />
                )}
                <Icon className={`relative z-10 w-5 h-5 shrink-0 ${active ? 'text-[#F49A38]' : ''}`} />
                <span className="relative z-10">{label}</span>
              </Link>
            );
          })}

          {isStaffOrAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-[#202648] bg-[#EEF2FF] hover:bg-[#E0E7FF] transition-colors mt-4"
            >
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <span>{t('nav.adminPortal')}</span>
            </Link>
          )}
        </nav>

        <div className="p-4 border-t border-[#E5E7EB] space-y-3">
          {user && (
            <div className="flex items-center gap-3 px-2">
              <div className="w-10 h-10 rounded-full bg-[#202648] text-white font-bold flex items-center justify-center shrink-0">
                {displayName.trim().charAt(0) || 'W'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#1A1E36] truncate">{displayName}</p>
                <p className="text-xs text-[#64748B] font-num">
                  {user.subscriptionTier} · {user.memberCode}
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#E5E7EB] text-xs font-bold text-[#64748B] hover:text-[#1A1E36] hover:bg-[#F4F5F9]"
            >
              <Home className="w-3.5 h-3.5" />
              <span>{t('nav.home')}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-[#FECACA] text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]/60 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('common.logout')}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content — only inner panel transitions smoothly */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        <header className="sticky top-0 z-40 h-16 bg-white/95 backdrop-blur border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" className="lg:hidden shrink-0" aria-label="WIN Hub Home">
              <BrandLogo size="sm" variant="dark" />
            </Link>
            <span className="hidden lg:inline text-sm font-bold text-[#64748B]">
              {t('nav.memberPortal')}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <LanguageToggle variant="light" />
            {location.pathname !== '/booking' && (
              <Link
                to="/booking"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F49A38] text-white text-xs sm:text-sm font-bold hover:bg-[#E58A28] cta-shadow btn-shimmer whitespace-nowrap"
              >
                <CalendarPlus className="w-4 h-4 shrink-0" />
                <span>{t('member.bookNew')}</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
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

      {/* Persistent Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] grid grid-cols-4 h-16">
        {navItems.map(({ to, label, Icon }) => {
          const active = location.pathname === to;
          return (
            <Link
              key={to}
              to={to}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                active ? 'text-[#F49A38]' : 'text-[#64748B]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="member-mobile-indicator"
                  className="absolute top-0 inset-x-4 h-[3px] rounded-b-full bg-[#F49A38]"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[80px]">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};
