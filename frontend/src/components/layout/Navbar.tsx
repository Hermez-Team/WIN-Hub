import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import {
  Menu,
  X,
  ChevronDown,
  LayoutDashboard,
  IdCard,
  ShieldCheck,
  LogOut,
  CalendarPlus,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { LanguageToggle } from '../common/LanguageToggle';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const lastScrollYRef = useRef(0);
  const mobileOpenRef = useRef(false);
  const menuOpenRef = useRef(false);

  useEffect(() => {
    mobileOpenRef.current = mobileOpen;
    if (mobileOpen) setIsHidden(false);
  }, [mobileOpen]);

  useEffect(() => {
    menuOpenRef.current = menuOpen;
    if (menuOpen) setIsHidden(false);
  }, [menuOpen]);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
    setIsHidden(false);
    lastScrollYRef.current = window.scrollY;
  }, [location.pathname, location.hash]);

  useEffect(() => {
    let ticking = false;

    const updateOnScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      const lastY = lastScrollYRef.current;
      const delta = currentY - lastY;

      setIsScrolled(currentY > 16);

      if (currentY <= 80 || mobileOpenRef.current || menuOpenRef.current) {
        setIsHidden(false);
        lastScrollYRef.current = currentY;
      } else if (delta > 6 && currentY > 100) {
        setIsHidden(true);
        lastScrollYRef.current = currentY;
      } else if (delta < -6) {
        setIsHidden(false);
        lastScrollYRef.current = currentY;
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateOnScroll);
      }
    };

    lastScrollYRef.current = Math.max(0, window.scrollY);
    setIsScrolled(lastScrollYRef.current > 16);

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const navLinks = [
    { label: t('nav.about'), to: '/#about' },
    { label: t('nav.spaces'), to: '/#spaces' },
    { label: t('nav.pricing'), to: '/#pricing' },
    { label: t('nav.events'), to: '/events' },
    { label: t('nav.contact'), to: '/#contact' },
  ];

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to.startsWith('/#')) {
      const hash = to.slice(1);
      if (location.pathname !== '/') {
        navigate('/' + hash);
        setTimeout(() => {
          document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
      }
    } else {
      navigate(to);
    }
  };

  const displayName = user ? (isAr ? user.fullName : user.fullNameEn) : '';
  const isStaffOrAdmin = user?.role === 'STAFF' || user?.role === 'ADMIN';

  return (
    <motion.header
      initial={false}
      animate={{
        y: isHidden ? '-100%' : '0%',
        opacity: isHidden ? 0 : 1,
      }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      style={{ willChange: 'transform, opacity' }}
      className={`sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] transition-shadow duration-300 ${
        isScrolled && !isHidden ? 'shadow-sm' : 'shadow-none'
      } ${isHidden ? 'pointer-events-none' : ''}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between gap-4">
        <Link to="/" aria-label="WIN Hub Home" className="flex items-center shrink-0">
          <BrandLogo size="md" variant="dark" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((item) => {
            const active = item.to === '/events' && location.pathname === '/events';
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => handleNavClick(item.to)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#F49A38] bg-[#FEEDDA]/60'
                    : 'text-[#1A1E36] hover:text-[#F49A38] hover:bg-[#F4F5F9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <LanguageToggle variant="light" />

          {user ? (
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F4F5F9] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <span className="w-7 h-7 rounded-full bg-[#202648] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {displayName.charAt(0)}
                </span>
                <span className="text-sm font-bold text-[#1A1E36] max-w-[110px] truncate">
                  {displayName.split(' ')[0]}
                </span>
                <ChevronDown className="w-4 h-4 text-[#64748B]" />
              </button>

              {menuOpen && (
                <div className="absolute end-0 mt-2 w-56 bg-white rounded-2xl border border-[#E5E7EB] shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#E5E7EB] mb-1">
                    <p className="text-sm font-bold text-[#1A1E36] truncate">{displayName}</p>
                    <p className="text-xs text-[#64748B] font-num">{user.memberCode}</p>
                  </div>
                  <Link
                    to="/member"
                    className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#1A1E36] hover:bg-[#F4F5F9]"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#F49A38]" />
                    <span>{t('nav.memberPortal')}</span>
                  </Link>
                  <Link
                    to="/member/special-id"
                    className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#1A1E36] hover:bg-[#F4F5F9]"
                  >
                    <IdCard className="w-4 h-4 text-[#F49A38]" />
                    <span>{t('nav.specialId')}</span>
                  </Link>
                  {isStaffOrAdmin && (
                    <Link
                      to="/admin"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#202648] hover:bg-[#EEF2FF]"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#202648]" />
                      <span>{t('nav.adminPortal')}</span>
                    </Link>
                  )}
                  <div className="border-t border-[#E5E7EB] mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-[#DC2626] hover:bg-[#FEE2E2]/60 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>{t('common.logout')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-xl border border-[#202648] text-[#202648] text-sm font-bold hover:bg-[#202648] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {t('common.login')}
            </Link>
          )}

          <Link
            to="/booking"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow btn-shimmer whitespace-nowrap shrink-0"
          >
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span>{t('common.bookNow')}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t('common.closeMenu') : t('common.openMenu')}
            className="lg:hidden w-10 h-10 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#1A1E36] hover:bg-[#F4F5F9] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E5E7EB] bg-white px-4 pt-3 pb-5 space-y-1 shadow-lg">
          {navLinks.map((item) => (
            <button
              key={item.to}
              type="button"
              onClick={() => handleNavClick(item.to)}
              className="w-full text-start px-3 py-2.5 rounded-xl text-sm font-semibold text-[#1A1E36] hover:bg-[#F4F5F9] cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-[#E5E7EB] mt-3 space-y-2">
            {user ? (
              <>
                <Link
                  to="/member"
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#F4F5F9] text-sm font-bold text-[#1A1E36]"
                >
                  <LayoutDashboard className="w-4 h-4 text-[#F49A38]" />
                  <span>{t('nav.memberPortal')}</span>
                </Link>
                {isStaffOrAdmin && (
                  <Link
                    to="/admin"
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#EEF2FF] text-sm font-bold text-[#202648]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t('nav.adminPortal')}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold text-[#DC2626] hover:bg-[#FEE2E2]/60 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('common.logout')}</span>
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                className="flex items-center justify-center w-full py-2.5 rounded-xl border border-[#202648] text-[#202648] text-sm font-bold"
              >
                {t('common.login')}
              </Link>
            )}
            <Link
              to="/booking"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold cta-shadow"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{t('common.bookNow')}</span>
            </Link>
          </div>
        </div>
      )}
    </motion.header>
  );
};
