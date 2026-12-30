import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
} from 'framer-motion';
import {
  Wifi,
  QrCode,
  Users,
  Headphones,
  Coffee,
  Wallet,
  Calendar,
  Clock,
  MapPin,
  Check,
  MessageCircle,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Send,
  CalendarPlus,
  Expand,
  Zap,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SmartImage } from '../components/common/SmartImage';
import { Modal } from '../components/common/Modal';
import { LocationMap } from '../components/common/LocationMap';
import { ScrollProgressBar } from '../components/motion/ScrollProgressBar';
import { TiltCard3D } from '../components/motion/TiltCard3D';
import { AnimatedCounter } from '../components/motion/AnimatedCounter';
import { RevealOnScroll, StaggerGrid, StaggerItem } from '../components/motion/RevealOnScroll';
import {
  FAQ_ITEMS,
  GALLERY_PHOTOS,
  BRAND_IMAGES as IMAGES,
} from '../config/siteConfig';
import type {
  CommunityEvent,
  GalleryPhoto,
  LandingContentConfig,
  SpaceResource,
  SubscriptionPlan,
} from '../types/models';
import { adminService } from '../services/adminService';
import { eventService } from '../services/eventService';
import { spaceService } from '../services/spaceService';
import { subscriptionService } from '../services/subscriptionService';
import { contactService as contactApi } from '../services/contactService';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { isValidEgyptPhone } from '../utils/validation';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const LandingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const { user, changeSubscription } = useAuth();
  const { showToast } = useToast();
  const reducedMotion = useReducedMotion();

  const [aboutTab, setAboutTab] = useState<'vision' | 'values'>('vision');
  const [galleryFilter, setGalleryFilter] = useState<'all' | GalleryPhoto['category']>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);
  const [teaserEvents, setTeaserEvents] = useState<CommunityEvent[]>([]);
  const [spaces, setSpaces] = useState<SpaceResource[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [landingContent, setLandingContent] = useState<LandingContentConfig>({});

  // Hero 3D mouse-tracking parallax
  const heroRef = useRef<HTMLElement>(null);
  const heroMx = useMotionValue(0);
  const heroMy = useMotionValue(0);
  const springMx = useSpring(heroMx, { stiffness: 120, damping: 20 });
  const springMy = useSpring(heroMy, { stiffness: 120, damping: 20 });

  const badge1X = useTransform(springMx, [-1, 1], [-12, 12]);
  const badge1Y = useTransform(springMy, [-1, 1], [-8, 8]);
  const badge2X = useTransform(springMx, [-1, 1], [14, -14]);
  const badge2Y = useTransform(springMy, [-1, 1], [10, -10]);
  const imgX = useTransform(springMx, [-1, 1], [-6, 6]);
  const imgY = useTransform(springMy, [-1, 1], [-5, 5]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reducedMotion || !heroRef.current) return;
    const rect = heroRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    heroMx.set(nx);
    heroMy.set(ny);
  };

  const handleHeroMouseLeave = () => {
    heroMx.set(0);
    heroMy.set(0);
  };

  // Contact form
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactService, setContactService] = useState('SHARED_SEAT');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);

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
    subscriptionService
      .listPlans()
      .then((list) => {
        if (active) setPlans(list);
      })
      .catch(() => {
        if (active) setPlans([]);
      });
    eventService
      .listAll()
      .then((all) => {
        if (active) setTeaserEvents(all.slice(0, 3));
      })
      .catch(() => {
        if (active) setTeaserEvents([]);
      });
    adminService
      .getLandingContent()
      .then((cfg) => {
        if (active && cfg) setLandingContent(cfg);
      })
      .catch(() => {
        // Use i18n defaults if CMS endpoint not yet seeded
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredGallery =
    galleryFilter === 'all'
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === galleryFilter);

  const features = [
    { Icon: Wifi, title: t('landing.features.wifiTitle'), desc: t('landing.features.wifiDesc') },
    { Icon: QrCode, title: t('landing.features.qrTitle'), desc: t('landing.features.qrDesc') },
    {
      Icon: Users,
      title: t('landing.features.communityTitle'),
      desc: t('landing.features.communityDesc'),
    },
    { Icon: Headphones, title: t('landing.features.podsTitle'), desc: t('landing.features.podsDesc') },
    { Icon: Coffee, title: t('landing.features.cafeTitle'), desc: t('landing.features.cafeDesc') },
    { Icon: Wallet, title: t('landing.features.pricingTitle'), desc: t('landing.features.pricingDesc') },
  ];

  const handleSubscribe = async (planId: 'BRONZE' | 'SILVER' | 'GOLD', planName: string) => {
    if (!user) {
      navigate(`/auth?tab=register&plan=${planId}`);
      return;
    }
    await changeSubscription(planId);
    showToast(
      isAr ? `تم تفعيل باقة ${planName} بنجاح!` : `${planName} plan activated!`,
      'success',
    );
    navigate('/member');
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !isValidEgyptPhone(contactPhone)) {
      setContactError(
        isAr
          ? 'يرجى إدخال الاسم ورقم هاتف مصري صحيح (مثال: 01012345678).'
          : 'Please enter your name and a valid Egyptian phone number (e.g., 01012345678).',
      );
      return;
    }
    setContactError('');
    setContactSubmitting(true);
    try {
      await contactApi.submitInquiry({
        name: contactName.trim(),
        phone: contactPhone.trim(),
        serviceType: contactService,
        message: contactMessage.trim(),
      });
      setContactName('');
      setContactPhone('');
      setContactMessage('');
      showToast(t('landing.contactSuccess'), 'success');
    } catch (err) {
      const msg = (err as { message?: string }).message || 'Failed to send message';
      setContactError(msg);
      showToast(msg, 'error');
    } finally {
      setContactSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#1A1E36] overflow-x-clip">
      <ScrollProgressBar />
      <Navbar />

      <main className="flex-1">
        {/* Hero with 3D Parallax & Ambient Orbs */}
        <section
          ref={heroRef}
          onMouseMove={handleHeroMouseMove}
          onMouseLeave={handleHeroMouseLeave}
          className="relative overflow-hidden bg-white border-b border-[#E5E7EB]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -end-24 w-[460px] h-[460px] rounded-full bg-[#F49A38]/12 blur-3xl animate-orb-drift"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -start-24 w-[400px] h-[400px] rounded-full bg-[#202648]/8 blur-3xl animate-orb-drift"
            style={{ animationDelay: '-6s' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/3 start-1/3 w-[240px] h-[240px] rounded-full bg-[#EC6856]/6 blur-3xl animate-orb-drift"
            style={{ animationDelay: '-3s' }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <motion.span
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#FEEDDA] text-[#B45309] text-xs font-bold"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
                  <span>{t('landing.heroKicker')}</span>
                </motion.span>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold text-[#202648] leading-[1.22] tracking-tight"
                >
                  {(isAr ? landingContent.heroTitleAr : landingContent.heroTitleEn) || t('landing.heroTitle')}
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-xl"
                >
                  {(isAr ? landingContent.heroSubtitleAr : landingContent.heroSubtitleEn) || t('landing.heroSubtitle')}
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap items-center gap-3 pt-1"
                >
                  <Link
                    to="/booking"
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F49A38] text-white text-sm sm:text-base font-bold hover:bg-[#E58A28] cta-shadow btn-shimmer"
                  >
                    <CalendarPlus className="w-5 h-5" />
                    <span>{t('landing.heroCtaPrimary')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('spaces')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white border border-[#202648]/20 text-[#202648] text-sm sm:text-base font-bold hover:bg-[#F4F5F9] hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <span>{t('landing.heroCtaSecondary')}</span>
                  </button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.34 }}
                  className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs sm:text-sm font-semibold text-[#64748B]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#F49A38]" />
                    <span>{t('landing.heroBadgeHours')}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Wifi className="w-4 h-4 text-[#F49A38]" />
                    <span>{isAr ? 'إنترنت فايبر سريع' : 'High-speed Fiber Wi-Fi'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <QrCode className="w-4 h-4 text-[#F49A38]" />
                    <span>{isAr ? 'دخول ذكي بـ QR' : 'Instant QR Entry'}</span>
                  </span>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="lg:col-span-6 relative"
              >
                {/* Floating Ambient Glass Stat Chip (Top) */}
                <motion.div
                  style={reducedMotion ? undefined : { x: badge1X, y: badge1Y }}
                  className="hidden sm:flex items-center gap-2.5 absolute -top-5 -start-4 z-20 bg-white/90 backdrop-blur-md border border-[#E5E7EB] rounded-2xl px-4 py-2.5 shadow-xl animate-float-slow"
                >
                  <span className="w-8 h-8 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center">
                    <Zap className="w-4 h-4" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11px] font-bold text-[#64748B]">
                      {isAr ? 'إنترنت فايبر' : 'Fiber Wi-Fi'}
                    </p>
                    <p dir="ltr" className="font-num text-xs font-extrabold text-[#202648]">
                      200 Mbps
                    </p>
                  </div>
                </motion.div>

                {/* Floating Ambient Glass Stat Chip (Top End) */}
                <motion.div
                  style={reducedMotion ? undefined : { x: badge2X, y: badge2Y }}
                  className="hidden sm:flex items-center gap-2.5 absolute top-8 -end-4 z-20 bg-[#202648]/95 backdrop-blur-md border border-white/15 text-white rounded-2xl px-4 py-2.5 shadow-xl animate-float-slower"
                >
                  <span className="w-8 h-8 rounded-xl bg-[#F49A38]/20 text-[#F49A38] flex items-center justify-center">
                    <QrCode className="w-4 h-4" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11px] font-semibold text-white/70">
                      {isAr ? 'دخول ذكي' : 'Smart Pass'}
                    </p>
                    <p className="text-xs font-extrabold">QR Entry</p>
                  </div>
                </motion.div>

                <TiltCard3D maxTilt={6} glareOpacity={0.18} className="rounded-3xl">
                  <motion.div
                    style={reducedMotion ? undefined : { x: imgX, y: imgY }}
                    className="relative rounded-3xl overflow-hidden border border-[#E5E7EB] shadow-2xl aspect-[4/3] bg-[#202648]"
                  >
                    <SmartImage
                      src={IMAGES.hero}
                      alt={isAr ? 'مساحة العمل المشتركة في WIN Hub' : 'WIN Hub coworking interior'}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#202648]/70 via-transparent to-transparent" />
                    <div className="absolute bottom-4 inset-x-4 bg-white/95 backdrop-blur rounded-2xl p-4 border border-white/60 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-[#15803D] mb-0.5">
                          {t('landing.heroBadgeTitle')}
                        </p>
                        <p className="text-xs sm:text-sm font-bold text-[#1A1E36]">
                          {t('landing.heroBadgeMeta')}
                        </p>
                      </div>
                      <Link
                        to="/booking"
                        className="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-[#202648] text-white text-xs font-bold hover:bg-[#F49A38] transition-colors shrink-0"
                      >
                        {t('common.bookNow')}
                      </Link>
                    </div>
                  </motion.div>
                </TiltCard3D>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Vision & Values + Features */}
        <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RevealOnScroll>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
              <div className="lg:col-span-5 space-y-3">
                <span className="text-xs font-extrabold text-[#F49A38] uppercase tracking-wider">
                  {t('landing.aboutKicker')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202648] leading-tight">
                  {t('landing.aboutTitle')}
                </h2>
              </div>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow">
                <div className="inline-flex p-1 rounded-xl bg-[#F4F5F9] mb-4">
                  {(['vision', 'values'] as const).map((tabKey) => {
                    const active = aboutTab === tabKey;
                    return (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => setAboutTab(tabKey)}
                        className={`relative px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-[#64748B] hover:text-[#1A1E36]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="about-tab-pill"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-lg bg-[#202648]"
                          />
                        )}
                        <span className="relative z-10">
                          {tabKey === 'vision' ? t('landing.tabVision') : t('landing.tabValues')}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={aboutTab}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="text-sm sm:text-base text-[#64748B] leading-relaxed"
                  >
                    {aboutTab === 'vision' ? t('landing.visionText') : t('landing.valuesText')}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
          </RevealOnScroll>

          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ Icon, title, desc }) => (
              <StaggerItem key={title}>
                <div className="h-full bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow hover:card-shadow-hover hover:-translate-y-1 hover:border-[#F49A38]/40 transition-all duration-200">
                  <div className="w-11 h-11 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#1A1E36] mb-2">{title}</h3>
                  <p className="text-sm text-[#64748B] leading-relaxed">{desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </section>

        {/* Navy KPI Strip with Animated Counters */}
        <section className="relative overflow-hidden bg-[#202648] text-white py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 start-1/4 w-72 h-72 rounded-full bg-[#F49A38]/12 blur-3xl"
          />
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
            {[
              {
                value: spaces
                  .filter((s) => s.spaceType === 'SHARED_SEAT')
                  .reduce((acc, s) => acc + (s.capacity || 0), 0),
                suffix: '+',
                label: t('landing.kpi.seats'),
              },
              {
                value: spaces
                  .filter((s) => s.spaceType === 'PRIVACY_POD')
                  .reduce((acc, s) => acc + (s.capacity || 0), 0),
                suffix: '',
                label: t('landing.kpi.pods'),
              },
              {
                value: spaces
                  .filter((s) => s.spaceType === 'MEETING_ROOM')
                  .reduce((acc, s) => acc + (s.capacity || 0), 0),
                suffix: '',
                label: t('landing.kpi.rooms'),
              },
              {
                value: landingContent.hoursOpenDaily ?? 15,
                suffix: '',
                label: t('landing.kpi.hours'),
              },
            ].map((stat) => (
              <div key={stat.label} className="space-y-1">
                <p className="font-num text-3xl sm:text-4xl font-extrabold text-[#F49A38]">
                  <AnimatedCounter value={stat.value} suffix={stat.suffix} />
                </p>
                <p className="text-xs sm:text-sm font-semibold text-white/80">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Spaces & Real Pricing with 3D Tilt Cards */}
        <section id="spaces" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 overflow-x-hidden">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
            <span className="text-xs font-extrabold text-[#F49A38] uppercase tracking-wider">
              {t('landing.spacesKicker')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
              {t('landing.spacesTitle')}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B]">{t('landing.spacesSubtitle')}</p>
          </RevealOnScroll>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {spaces.map((space) => {
              const name = isAr ? space.nameAr : space.nameEn;
              const desc = isAr ? space.shortDescAr : space.shortDescEn;
              const perks = isAr ? space.perksAr : space.perksEn;
              return (
                <StaggerItem key={space.resourceId}>
                  <TiltCard3D maxTilt={6} className="h-full rounded-2xl">
                    <article className="h-full bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow hover:card-shadow-hover transition-shadow flex flex-col">
                      <div className="relative aspect-[16/10] bg-[#202648] overflow-hidden">
                        <SmartImage
                          src={space.imageUrl}
                          alt={name}
                          className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                        <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-white/95 text-[#202648] text-xs font-bold font-num shadow-sm">
                          {isAr
                            ? `متاح ${space.availableNow} من ${space.capacity}`
                            : `${space.availableNow} / ${space.capacity} available`}
                        </span>
                      </div>

                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="text-lg font-extrabold text-[#1A1E36]">{name}</h3>
                          <div className="text-end shrink-0">
                            <span className="font-num text-xl font-extrabold text-[#F49A38]">
                              {space.hourlyRate}
                            </span>
                            <span className="text-xs font-bold text-[#64748B] ms-1">
                              {t('common.perHour')}
                            </span>
                          </div>
                        </div>

                        <p className="text-sm text-[#64748B] leading-relaxed mb-4">{desc}</p>

                        <ul className="space-y-2 mb-6 flex-1">
                          {perks.map((perk) => (
                            <li
                              key={perk}
                              className="flex items-start gap-2 text-xs sm:text-sm font-medium text-[#1A1E36]"
                            >
                              <Check className="w-4 h-4 text-[#16A34A] mt-0.5 shrink-0" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>

                        <Link
                          to={`/booking?space=${space.spaceType}`}
                          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#202648] text-white text-sm font-bold hover:bg-[#F49A38] btn-shimmer transition-colors"
                        >
                          <span>{t('common.bookNow')}</span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </article>
                  </TiltCard3D>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </section>

        {/* Monthly Subscriptions with 3D Tilt + Glowing Border on Popular Tier */}
        <section id="pricing" className="bg-white border-y border-[#E5E7EB] py-16 sm:py-20 overflow-x-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
              <span className="text-xs font-extrabold text-[#F49A38] uppercase tracking-wider">
                {t('landing.pricingKicker')}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
                {t('landing.pricingTitle')}
              </h2>
              <p className="text-sm sm:text-base text-[#64748B]">{t('landing.pricingSubtitle')}</p>
            </RevealOnScroll>

            <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {plans.map((plan) => {
                const perks = isAr ? plan.perksAr : plan.perksEn;
                const isPopular = !!plan.popular;

                const cardInner = (
                  <div
                    className={`relative h-full rounded-[15px] p-6 sm:p-8 flex flex-col ${
                      isPopular
                        ? 'bg-[#202648] text-white shadow-2xl'
                        : 'bg-[#FBFBFD] text-[#1A1E36] border border-[#E5E7EB] card-shadow'
                    }`}
                  >
                    {isPopular && (
                      <span className="absolute -top-3.5 start-6 px-3 py-1 rounded-md bg-[#F49A38] text-white text-xs font-extrabold shadow">
                        {t('landing.popular')}
                      </span>
                    )}

                    <div className="mb-5">
                      <h3 className="text-xl font-extrabold font-num mb-1">{plan.name}</h3>
                      <p
                        className={`text-xs sm:text-sm ${
                          isPopular ? 'text-white/75' : 'text-[#64748B]'
                        }`}
                      >
                        {isAr ? plan.taglineAr : plan.taglineEn}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-1.5 mb-6 pb-5 border-b border-current/10">
                      <span
                        className={`font-num text-4xl font-extrabold ${
                          isPopular ? 'text-[#F49A38]' : 'text-[#202648]'
                        }`}
                      >
                        {plan.monthlyPrice}
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          isPopular ? 'text-white/75' : 'text-[#64748B]'
                        }`}
                      >
                        {t('common.perMonth')}
                      </span>
                    </div>

                    <ul className="space-y-3 mb-8 flex-1">
                      {perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2.5 text-sm">
                          <Check
                            className={`w-4 h-4 mt-0.5 shrink-0 ${
                              isPopular ? 'text-[#F49A38]' : 'text-[#16A34A]'
                            }`}
                          />
                          <span className={isPopular ? 'text-white/90' : 'text-[#1A1E36]'}>
                            {perk}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => handleSubscribe(plan.planId as 'BRONZE' | 'SILVER' | 'GOLD', plan.name)}
                      className={`w-full py-3 rounded-xl text-sm font-bold btn-shimmer cursor-pointer ${
                        isPopular
                          ? 'bg-[#F49A38] text-white hover:bg-[#E58A28] cta-shadow'
                          : 'bg-[#202648] text-white hover:bg-[#F49A38]'
                      }`}
                    >
                      {t('landing.subscribeNow')}
                    </button>
                  </div>
                );

                return (
                  <StaggerItem key={plan.planId}>
                    <TiltCard3D
                      maxTilt={6}
                      glareOpacity={isPopular ? 0.12 : 0.16}
                      className="h-full rounded-2xl"
                    >
                      {isPopular ? (
                        <div className="h-full rounded-2xl popular-glow-ring shadow-2xl">
                          {cardInner}
                        </div>
                      ) : (
                        cardInner
                      )}
                    </TiltCard3D>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          </div>
        </section>

        {/* Events Teaser & WhatsApp Community */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <RevealOnScroll>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-xl">
                <span className="text-xs font-extrabold text-[#F49A38] uppercase tracking-wider">
                  {t('landing.communityKicker')}
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
                  {t('landing.communityTitle')}
                </h2>
                <p className="text-sm sm:text-base text-[#64748B]">
                  {t('landing.communitySubtitle')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/member' : '/auth'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-bold hover:bg-[#15803D] hover:-translate-y-0.5 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t('landing.joinWhatsapp')}</span>
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white text-sm font-bold text-[#202648] hover:bg-[#F4F5F9] hover:-translate-y-0.5 transition-all"
                >
                  <span>{t('landing.allEvents')}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#F49A38]" />
                </Link>
              </div>
            </div>
          </RevealOnScroll>

          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {teaserEvents.map((evt) => {
              const title = isAr ? evt.titleAr : evt.titleEn;
              const remaining = Math.max(0, evt.capacity - evt.registeredCount);
              return (
                <StaggerItem key={evt.eventId}>
                  <Link
                    to="/events"
                    className="group h-full bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow hover:card-shadow-hover hover:-translate-y-1 hover:border-[#F49A38]/50 transition-all flex flex-col"
                  >
                    <div className="relative aspect-[16/10] bg-[#202648] overflow-hidden">
                      <SmartImage
                        src={evt.imageUrl}
                        alt={title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-[#202648]/90 text-white text-xs font-bold">
                        {t(`events.categories.${evt.category}`)}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <h3 className="text-base font-extrabold text-[#1A1E36] group-hover:text-[#F49A38] transition-colors">
                        {title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#64748B]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#F49A38]" />
                          {formatShortDate(evt.eventDate, isAr ? 'ar' : 'en')}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#F49A38]" />
                          {isAr ? evt.timeRangeAr : evt.timeRangeEn}
                        </span>
                      </div>
                      <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex items-center justify-between text-xs font-bold">
                        <span className="text-[#15803D]">
                          {evt.priceEgp === 0
                            ? t('common.freeForMembers')
                            : formatCurrency(evt.priceEgp, isAr ? 'ar' : 'en')}
                        </span>
                        <span dir="ltr" className="text-[#64748B] font-num">
                          {remaining === 0 ? t('events.full') : `${remaining} / ${evt.capacity}`}
                        </span>
                      </div>
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </section>

        {/* Gallery + Shared layoutId Filters + Animated Lightbox */}
        <section className="bg-white border-y border-[#E5E7EB] py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
                {t('landing.galleryTitle')}
              </h2>
              <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#F4F5F9]">
                {(['all', 'shared', 'pods', 'meetings', 'cafe'] as const).map((cat) => {
                  const active = galleryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryFilter(cat)}
                      className={`relative px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        active ? 'text-white' : 'text-[#64748B] hover:text-[#1A1E36]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="gallery-filter-pill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-lg bg-[#202648]"
                        />
                      )}
                      <span className="relative z-10">{t(`landing.galleryFilters.${cat}`)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <motion.div layout className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredGallery.map((photo, idx) => (
                  <motion.button
                    layout
                    key={photo.photoId}
                    type="button"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.28 }}
                    onClick={() => setLightboxIdx(idx)}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#202648] border border-[#E5E7EB] cursor-pointer text-start"
                  >
                    <SmartImage
                      src={photo.imageUrl}
                      alt={isAr ? photo.titleAr : photo.titleEn}
                      className={`w-full h-full object-cover transition-transform duration-300 ${
                        photo.photoId === 'gal-4'
                          ? 'scale-[1.06] group-hover:scale-[1.11]'
                          : 'group-hover:scale-105'
                      }`}
                    />
                    <div className="absolute inset-0 bg-[#202648]/0 group-hover:bg-[#202648]/30 group-focus-visible:bg-[#202648]/30 transition-colors duration-300 flex items-center justify-center">
                      <span className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100 group-focus-visible:opacity-100 group-focus-visible:scale-100 transition-all duration-300">
                        <Expand className="w-5 h-5 text-white" />
                      </span>
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 pt-10 pb-3 px-3.5 bg-gradient-to-t from-[#202648]/92 via-[#202648]/50 to-transparent opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-300">
                      <p className="text-[10px] font-bold text-[#F49A38] leading-tight mb-0.5">
                        {t(`landing.galleryFilters.${photo.category}`)}
                      </p>
                      <p className="text-xs sm:text-sm font-extrabold text-white leading-snug line-clamp-2 drop-shadow-sm">
                        {isAr ? photo.titleAr : photo.titleEn}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* Contact & FAQ */}
        <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            {[
              { Icon: Clock, title: t('landing.infoHoursTitle'), desc: t('landing.infoHoursDesc') },
              {
                Icon: MapPin,
                title: t('landing.infoAddressTitle'),
                desc: t('landing.infoAddressDesc'),
              },
              {
                Icon: QrCode,
                title: t('landing.infoBookingTitle'),
                desc: t('landing.infoBookingDesc'),
              },
            ].map(({ Icon, title, desc }) => (
              <StaggerItem key={title}>
                <div className="flex items-start gap-4 bg-white rounded-2xl border border-[#E5E7EB] p-5 card-shadow hover:-translate-y-0.5 transition-transform">
                  <div className="w-11 h-11 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1A1E36] mb-1">{title}</h3>
                    <p className="text-xs sm:text-sm text-[#64748B]">{desc}</p>
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <RevealOnScroll className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-8 card-shadow">
              <h2 className="text-2xl font-extrabold text-[#202648] mb-1.5">
                {t('landing.contactTitle')}
              </h2>
              <p className="text-sm text-[#64748B] mb-6">{t('landing.contactSubtitle')}</p>

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                      {t('landing.contactName')}
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={isAr ? 'أحمد محمد' : 'Ahmed Mohamed'}
                      className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                      {t('landing.contactPhone')}
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="01012345678"
                      className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm font-num focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                    {t('landing.contactService')}
                  </label>
                  <select
                    value={contactService}
                    onChange={(e) => setContactService(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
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
                    <option value="SUBSCRIPTION">
                      {isAr ? 'استفسار عن الباقات الشهرية' : 'Monthly Subscription Inquiry'}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                    {t('landing.contactMessage')}
                  </label>
                  <textarea
                    rows={3}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={
                      isAr ? 'اكتب تفاصيل استفسارك أو موعدك المفضل...' : 'Share your inquiry details...'
                    }
                    className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                  />
                </div>

                {contactError && (
                  <p className="text-xs font-bold text-[#DC2626]">{contactError}</p>
                )}

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow btn-shimmer disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{contactSubmitting ? t('common.loading') : t('landing.contactSubmit')}</span>
                </button>
              </form>
            </RevealOnScroll>

            <RevealOnScroll delay={0.08} className="lg:col-span-5 space-y-6">
              <LocationMap />

              <div className="space-y-2.5">
                <h3 className="text-lg font-extrabold text-[#202648]">{t('landing.faqTitle')}</h3>
                {FAQ_ITEMS.map((item) => {
                  const open = openFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(open ? '' : item.id)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start text-sm font-bold text-[#1A1E36] cursor-pointer"
                      >
                        <span>{isAr ? item.questionAr : item.questionEn}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#F49A38] shrink-0 transition-transform duration-200 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {open && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 text-xs sm:text-sm text-[#64748B] leading-relaxed border-t border-[#E5E7EB]/60 pt-3">
                              {isAr ? item.answerAr : item.answerEn}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </RevealOnScroll>
          </div>
        </section>
      </main>

      <Footer />

      {/* Animated Lightbox Modal */}
      <Modal
        open={lightboxIdx !== null}
        onClose={() => setLightboxIdx(null)}
        maxWidthClass="max-w-4xl"
      >
        {lightboxIdx !== null && filteredGallery[lightboxIdx] && (
          <div className="relative bg-[#141830] rounded-2xl overflow-hidden">
            <div className="aspect-[16/10] w-full overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={filteredGallery[lightboxIdx].photoId}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  transition={{ duration: 0.22 }}
                  className="w-full h-full"
                >
                  <SmartImage
                    src={filteredGallery[lightboxIdx].imageUrl}
                    alt={
                      isAr
                        ? filteredGallery[lightboxIdx].titleAr
                        : filteredGallery[lightboxIdx].titleEn
                    }
                    className="w-full h-full object-contain bg-[#141830]"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-white bg-[#202648]">
              <p className="text-sm font-bold">
                {isAr
                  ? filteredGallery[lightboxIdx].titleAr
                  : filteredGallery[lightboxIdx].titleEn}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous"
                  onClick={() =>
                    setLightboxIdx(
                      (lightboxIdx - 1 + filteredGallery.length) % filteredGallery.length,
                    )
                  }
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % filteredGallery.length)}
                  className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Floating Quick Book CTA */}
      <Link
        to="/booking"
        className="hidden sm:inline-flex fixed bottom-5 end-5 z-40 items-center gap-2 px-5 py-3 rounded-full bg-[#F49A38] text-white text-sm font-extrabold cta-shadow btn-shimmer"
      >
        <CalendarPlus className="w-4 h-4" />
        <span>{t('common.bookNow')}</span>
      </Link>
    </div>
  );
};
