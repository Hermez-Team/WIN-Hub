import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageCircle,
  Search,
  Calendar,
  Clock,
  MapPin,
  Users,
  ChevronDown,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SmartImage } from '../components/common/SmartImage';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { EventModal } from '../components/events/EventModal';
import { StaggerGrid, StaggerItem } from '../components/motion/RevealOnScroll';
import { FAQ_ITEMS, WHATSAPP_COMMUNITY_URL } from '../config/siteConfig';
import type { CommunityEvent, EventCategory } from '../types/models';
import { eventService } from '../services/eventService';
import { contactService } from '../services/contactService';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export const EventsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | EventCategory>('all');
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestText, setSuggestText] = useState('');

  const loadEvents = async () => {
    try {
      const list = await eventService.listAll();
      setEvents(list);
    } catch {
      setEvents([]);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const currentUserId = user?.userId ?? '';

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((evt) => {
      if (category !== 'all' && evt.category !== category) return false;
      if (!q) return true;
      return (
        evt.titleAr.toLowerCase().includes(q) ||
        evt.titleEn.toLowerCase().includes(q) ||
        evt.speakerNameAr.toLowerCase().includes(q) ||
        evt.speakerNameEn.toLowerCase().includes(q)
      );
    });
  }, [events, search, category]);

  const handleToggleRegister = async (evt: CommunityEvent) => {
    if (!user) {
      showToast(
        isAr
          ? 'يرجى تسجيل الدخول لحجز مقعدك في الفعالية'
          : 'Please sign in to reserve your seat',
        'info',
      );
      setSelectedEvent(null);
      navigate('/auth?redirect=/events');
      return;
    }
    try {
      const updated = await eventService.toggleRegistration(evt.eventId, user.userId);
      setEvents((prev) => prev.map((e) => (e.eventId === updated.eventId ? updated : e)));
      setSelectedEvent(updated);
      const isNowRegistered = updated.registeredUserIds.includes(user.userId);
      showToast(
        isNowRegistered
          ? isAr
            ? 'تم تسجيلك في الفعالية بنجاح!'
            : 'Seat reserved successfully!'
          : isAr
            ? 'تم إلغاء تسجيلك في الفعالية.'
            : 'Registration cancelled.',
        isNowRegistered ? 'success' : 'info',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Error', 'error');
    }
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suggestText.trim()) return;
    try {
      await contactService.submitInquiry({
        name: user?.fullName || 'Member',
        phone: user?.phone || '01000000000',
        serviceType: 'EVENT_SUGGESTION',
        message: suggestText.trim(),
      });
      setSuggestText('');
      setSuggestOpen(false);
      showToast(
        isAr ? 'تم إرسال اقتراحك لفريق المجتمع!' : 'Suggestion sent to our community team!',
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to send suggestion', 'error');
    }
  };

  const isPortal = Boolean(user);

  const content = (
    <>
        {/* Community & WhatsApp Hero Banner */}
        <section
          className={`bg-[#202648] text-white relative overflow-hidden ${
            isPortal ? 'rounded-3xl' : ''
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -end-24 w-80 h-80 rounded-full bg-[#F49A38]/20 blur-3xl animate-orb-drift"
          />
          <div
            className={
              isPortal
                ? 'px-6 sm:px-10 py-10 sm:py-12 relative z-10'
                : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10'
            }
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <span className="inline-block px-3 py-1 rounded-md bg-white/10 text-[#F49A38] text-xs font-bold">
                  {t('events.kicker')}
                </span>
                <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  {t('events.title')}
                </h1>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  {t('events.subtitle')}
                </p>
              </div>

              <div className="bg-white/10 border border-white/15 rounded-2xl p-6 backdrop-blur shrink-0 lg:w-80 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
                    <MessageCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold">{isAr ? 'مجتمع واتساب' : 'WhatsApp Hub'}</p>
                    <p className="text-xs text-white/75">{t('events.membersCount')}</p>
                  </div>
                </div>
                <a
                  href={WHATSAPP_COMMUNITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-shimmer w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t('events.whatsappCta')}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Search & Filters + Grid */}
        <section
          className={
            isPortal ? 'py-8' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12'
          }
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('events.searchPlaceholder')}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white ps-10 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {(['all', 'workshop', 'webinar', 'study', 'networking'] as const).map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`relative z-10 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#64748B] hover:text-[#1A1E36]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="events-cat-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#202648] -z-10"
                      />
                    )}
                    {t(`events.categories.${cat}`)}
                  </button>
                );
              })}
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <EmptyState
              title={t('events.emptyTitle')}
              description={t('events.emptyDesc')}
              actionLabel={t('common.resetFilters')}
              onAction={() => {
                setSearch('');
                setCategory('all');
              }}
            />
          ) : (
            <StaggerGrid key={category} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((evt) => {
                const title = isAr ? evt.titleAr : evt.titleEn;
                const timeRange = isAr ? evt.timeRangeAr : evt.timeRangeEn;
                const location = isAr ? evt.locationAr : evt.locationEn;
                const remaining = Math.max(0, evt.capacity - evt.registeredCount);
                const pct = Math.min(100, Math.round((evt.registeredCount / evt.capacity) * 100));
                const isRegistered = Boolean(
                  currentUserId && evt.registeredUserIds.includes(currentUserId),
                );
                const isFull = remaining === 0 && !isRegistered;

                return (
                  <StaggerItem key={evt.eventId} className="flex">
                  <article
                    className="w-full bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow flex flex-col transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[16/10] bg-[#202648]">
                      <SmartImage src={evt.imageUrl} alt={title} />
                      <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-[#202648]/90 text-white text-xs font-bold">
                        {t(`events.categories.${evt.category}`)}
                      </span>
                      <span
                        className={`absolute top-3 end-3 px-2.5 py-1 rounded-md text-xs font-extrabold ${
                          evt.priceEgp === 0
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-white text-[#202648]'
                        }`}
                      >
                        {evt.priceEgp === 0
                          ? t('common.freeForMembers')
                          : formatCurrency(evt.priceEgp, isAr ? 'ar' : 'en')}
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <h3 className="text-base font-extrabold text-[#1A1E36]">{title}</h3>

                      <div className="space-y-1.5 text-xs font-semibold text-[#64748B]">
                        <p className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
                          <span>{formatShortDate(evt.eventDate, isAr ? 'ar' : 'en')}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
                          <span>{timeRange}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
                          <span className="truncate">{location}</span>
                        </p>
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <span className="flex items-center gap-1 text-[#1A1E36]">
                            <Users className="w-3.5 h-3.5 text-[#F49A38]" />
                            {isFull
                              ? t('events.full')
                              : t('events.remainingSeats', { remaining, capacity: evt.capacity })}
                          </span>
                          <span className="font-num text-[#64748B]">{pct}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#E5E7EB] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isFull ? 'bg-[#EC6856]' : pct >= 75 ? 'bg-[#F49A38]' : 'bg-[#16A34A]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-auto pt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedEvent(evt)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                            isRegistered
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : isFull
                                ? 'bg-[#F4F5F9] text-[#64748B]'
                                : 'bg-[#F49A38] text-white hover:bg-[#E58A28]'
                          }`}
                        >
                          {isRegistered && <CheckCircle2 className="w-4 h-4" />}
                          <span>
                            {isRegistered
                              ? t('events.registered')
                              : isFull
                                ? t('common.viewDetails')
                                : t('events.reserveSeat')}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                  </StaggerItem>
                );
              })}
            </StaggerGrid>
          )}
        </section>

        {/* Community Q&A Accordion */}
        <section
          className={
            isPortal
              ? 'max-w-4xl pb-6 space-y-5'
              : 'max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-5'
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-2xl font-extrabold text-[#202648]">{t('events.faqTitle')}</h2>
            <button
              type="button"
              onClick={() => setSuggestOpen(true)}
              className="px-4 py-2 rounded-xl bg-white border border-[#E5E7EB] text-xs font-bold text-[#202648] hover:border-[#F49A38] cursor-pointer"
            >
              {t('events.askSuggestion')}
            </button>
          </div>

          <div className="space-y-2.5">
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
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-start text-sm font-bold text-[#1A1E36] cursor-pointer"
                  >
                    <span>{isAr ? item.questionAr : item.questionEn}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#F49A38] shrink-0 transition-transform ${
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
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-4 text-sm text-[#64748B] leading-relaxed border-t border-[#E5E7EB]/60 pt-3">
                        {isAr ? item.answerAr : item.answerEn}
                      </div>
                    </motion.div>
                  )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>
      <EventModal
        event={selectedEvent}
        isRegistered={
          Boolean(selectedEvent && currentUserId && selectedEvent.registeredUserIds.includes(currentUserId))
        }
        onClose={() => setSelectedEvent(null)}
        onToggleRegister={handleToggleRegister}
      />

      <Modal
        open={suggestOpen}
        onClose={() => setSuggestOpen(false)}
        title={t('events.askSuggestion')}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSuggestSubmit} className="space-y-4">
          <textarea
            rows={4}
            required
            value={suggestText}
            onChange={(e) => setSuggestText(e.target.value)}
            placeholder={
              isAr
                ? 'اقترح ورشة عمل أو جلسة مذاكرة تود حضورها في WIN Hub...'
                : 'Suggest a workshop or meetup topic for WIN Hub...'
            }
            className="w-full rounded-xl border border-[#E5E7EB] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
          />
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{t('landing.contactSubmit')}</span>
          </button>
        </form>
      </Modal>
    </>
  );

  if (isPortal) {
    return content;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBFD] text-[#1A1E36]">
      <Navbar />
      <main className="flex-1">{content}</main>
      <Footer />
    </div>
  );
};
