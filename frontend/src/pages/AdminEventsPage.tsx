import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit3, Trash2, Calendar, Users, Upload, Check, X } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { SmartImage } from '../components/common/SmartImage';
import type { CommunityEvent, EventCategory } from '../types/models';
import { eventService } from '../services/eventService';
import { formatCurrency, formatShortDate } from '../utils/formatters';
import { cropAndCompressImage } from '../utils/imageUtils';
import { useToast } from '../context/ToastContext';

interface EventFormState {
  titleAr: string;
  titleEn: string;
  category: EventCategory;
  descriptionAr: string;
  descriptionEn: string;
  speakerNameAr: string;
  speakerNameEn: string;
  speakerRole: string;
  eventDate: string;
  timeRangeAr: string;
  timeRangeEn: string;
  locationAr: string;
  locationEn: string;
  priceEgp: number;
  capacity: number;
  imageUrl: string;
  highlightsAr: string[];
  highlightsEn: string[];
}

const DEFAULT_FORM: EventFormState = {
  titleAr: '',
  titleEn: '',
  category: 'workshop',
  descriptionAr: '',
  descriptionEn: '',
  speakerNameAr: '',
  speakerNameEn: '',
  speakerRole: 'Mentor',
  eventDate: '2027-01-15',
  timeRangeAr: '6:00 م – 8:00 م',
  timeRangeEn: '6:00 PM – 8:00 PM',
  locationAr: 'قاعة التدريب 1',
  locationEn: 'Training Room 1',
  priceEgp: 0,
  capacity: 30,
  imageUrl: '',
  highlightsAr: [],
  highlightsEn: [],
};

export const AdminEventsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CommunityEvent | null>(null);
  const [form, setForm] = useState<EventFormState>(DEFAULT_FORM);
  const [newHighlightAr, setNewHighlightAr] = useState('');
  const [newHighlightEn, setNewHighlightEn] = useState('');
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddHighlight = () => {
    const ar = newHighlightAr.trim();
    const en = newHighlightEn.trim();
    if (!ar && !en) return;
    setForm((prev) => ({
      ...prev,
      highlightsAr: [...prev.highlightsAr, ar || en],
      highlightsEn: [...prev.highlightsEn, en || ar],
    }));
    setNewHighlightAr('');
    setNewHighlightEn('');
  };

  const handleRemoveHighlight = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      highlightsAr: prev.highlightsAr.filter((_, i) => i !== idx),
      highlightsEn: prev.highlightsEn.filter((_, i) => i !== idx),
    }));
  };

  const handleEventImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const cropped = await cropAndCompressImage(file, { width: 800, height: 450, quality: 0.85 });
      setForm((prev) => ({ ...prev, imageUrl: cropped }));
    } catch {
      showToast(isAr ? 'تعذر معالجة الصورة المختارة' : 'Could not process selected image', 'error');
    }
  };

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

  const openCreate = () => {
    setEditingEvent(null);
    setForm(DEFAULT_FORM);
    setNewHighlightAr('');
    setNewHighlightEn('');
    setModalOpen(true);
  };

  const openEdit = (evt: CommunityEvent) => {
    setEditingEvent(evt);
    setForm({
      titleAr: evt.titleAr,
      titleEn: evt.titleEn,
      category: evt.category,
      descriptionAr: evt.descriptionAr,
      descriptionEn: evt.descriptionEn,
      speakerNameAr: evt.speakerNameAr,
      speakerNameEn: evt.speakerNameEn,
      speakerRole: evt.speakerRole,
      eventDate: evt.eventDate,
      timeRangeAr: evt.timeRangeAr,
      timeRangeEn: evt.timeRangeEn,
      locationAr: evt.locationAr,
      locationEn: evt.locationEn,
      priceEgp: evt.priceEgp,
      capacity: evt.capacity,
      imageUrl: evt.imageUrl || '',
      highlightsAr: [...(evt.highlightsAr ?? [])],
      highlightsEn: [...(evt.highlightsEn ?? [])],
    });
    setNewHighlightAr('');
    setNewHighlightEn('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.titleAr.trim() && !form.titleEn.trim()) return;

    const payload = {
      ...form,
      titleAr: form.titleAr.trim() || form.titleEn.trim(),
      titleEn: form.titleEn.trim() || form.titleAr.trim(),
      descriptionAr: form.descriptionAr.trim() || form.titleAr.trim(),
      descriptionEn: form.descriptionEn.trim() || form.titleEn.trim(),
      speakerNameAr: form.speakerNameAr.trim() || 'فريق WIN Hub',
      speakerNameEn: form.speakerNameEn.trim() || 'WIN Hub Team',
      freeForGold: true,
      freeForAllMembers: form.priceEgp === 0,
    };

    try {
      if (editingEvent) {
        if (payload.capacity < editingEvent.registeredCount) {
          showToast(
            isAr
              ? `لا يمكن تقليل السعة عن عدد المسجلين الحالي (${editingEvent.registeredCount})`
              : `Capacity cannot be lower than current registered count (${editingEvent.registeredCount})`,
            'error',
          );
          return;
        }
        await eventService.updateEvent(editingEvent.eventId, payload);
        showToast(isAr ? 'تم تحديث الفعالية بنجاح' : 'Event updated!', 'success');
      } else {
        await eventService.createEvent(payload);
        showToast(
          isAr ? 'تم إضافة الفعالية ونشرها في المجتمع' : 'Event created and published!',
          'success',
        );
      }
      setModalOpen(false);
      await loadEvents();
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save event', 'error');
    }
  };

  const handleDelete = async (eventId: string) => {
    try {
      await eventService.deleteEvent(eventId);
      await loadEvents();
      showToast(isAr ? 'تم حذف الفعالية' : 'Event deleted', 'info');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to delete event', 'error');
    }
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
              {t('admin.eventsMgmtTitle')}
            </h1>
            <p className="text-sm text-[#64748B] mt-0.5">
              {isAr
                ? 'أضف أو عدّل الورش والفعاليات لتظهر مباشرة في صفحة المجتمع'
                : 'Create, edit, or remove community events synced live to /events'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t('admin.addEvent')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {events.map((evt) => (
            <article
              key={evt.eventId}
              className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow flex flex-col"
            >
              <div className="relative aspect-[16/9] bg-[#202648]">
                <SmartImage src={evt.imageUrl} alt={isAr ? evt.titleAr : evt.titleEn} />
                <span className="absolute top-3 start-3 px-2.5 py-1 rounded-md bg-[#202648]/90 text-white text-xs font-bold">
                  {t(`events.categories.${evt.category}`)}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col gap-3">
                <h3 className="text-base font-extrabold text-[#1A1E36]">
                  {isAr ? evt.titleAr : evt.titleEn}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#F49A38]" />
                    {formatShortDate(evt.eventDate, isAr ? 'ar' : 'en')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-num">
                    <Users className="w-3.5 h-3.5 text-[#F49A38]" />
                    {evt.registeredCount} / {evt.capacity}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#15803D]">
                  {evt.priceEgp === 0
                    ? t('common.freeForMembers')
                    : formatCurrency(evt.priceEgp, isAr ? 'ar' : 'en')}
                </p>
                <div className="mt-auto pt-3 border-t border-[#E5E7EB] flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(evt)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[#F4F5F9] hover:bg-[#202648] hover:text-white text-xs font-bold text-[#202648] transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t('common.edit')}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Delete event"
                    onClick={() => handleDelete(evt.eventId)}
                    className="px-3 py-2 rounded-xl border border-[#FECACA] text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Create/Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? t('admin.editEvent') : t('admin.addEvent')}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'العنوان (عربي)' : 'Title (Arabic)'}
              </label>
              <input
                type="text"
                required
                value={form.titleAr}
                onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'العنوان (إنجليزي)' : 'Title (English)'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {t('admin.colCategory')}
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as EventCategory })}
                className="w-full rounded-xl border border-[#E5E7EB] bg-white px-3 py-2.5 text-sm"
              >
                <option value="workshop">{t('events.categories.workshop')}</option>
                <option value="webinar">{t('events.categories.webinar')}</option>
                <option value="study">{t('events.categories.study')}</option>
                <option value="networking">{t('events.categories.networking')}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {t('booking.date')}
              </label>
              <input
                type="date"
                dir="ltr"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm font-num"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'السعة (مقعد)' : 'Capacity'}
              </label>
              <input
                type="number"
                min={5}
                max={200}
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3 py-2.5 text-sm font-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {t('events.speaker')}
              </label>
              <input
                type="text"
                value={form.speakerNameAr}
                onChange={(e) =>
                  setForm({ ...form, speakerNameAr: e.target.value, speakerNameEn: e.target.value })
                }
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {t('events.price')} ({t('common.egpShort')})
              </label>
              <input
                type="number"
                min={0}
                value={form.priceEgp}
                onChange={(e) => setForm({ ...form, priceEgp: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm font-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {t('events.aboutEvent')}
            </label>
            <textarea
              rows={3}
              value={form.descriptionAr}
              onChange={(e) =>
                setForm({ ...form, descriptionAr: e.target.value, descriptionEn: e.target.value })
              }
              className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
              {isAr ? 'صورة الفعالية (قص تلقائي 16:9)' : 'Event Cover Image (Auto-fit 16:9)'}
            </label>
            <div className="flex items-center gap-3">
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  className="w-28 h-16 rounded-xl object-cover border border-[#E5E7EB] shrink-0"
                />
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleEventImageUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E5E7EB] text-xs font-bold text-[#202648] hover:border-[#F49A38] cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#F49A38]" />
                <span>{isAr ? 'رفع صورة من الجهاز' : 'Upload from device'}</span>
              </button>
            </div>
          </div>

          {/* Event Highlights / Checkmark Details */}
          <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-3">
            <label className="block text-xs font-extrabold text-[#202648]">
              {isAr ? 'تفاصيل ومميزات الفعالية (علامة الصح ✓)' : 'Event Highlights & Details (Checkmarks ✓)'}
            </label>

            {form.highlightsAr.length > 0 && (
              <div className="space-y-1.5">
                {form.highlightsAr.map((itemAr, idx) => (
                  <div
                    key={`evt-hl-${idx}`}
                    className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      <span className="font-bold text-[#1A1E36] truncate">{itemAr}</span>
                      <span className="text-[#94A3B8]">/</span>
                      <span className="text-[#64748B] truncate" dir="ltr">
                        {form.highlightsEn[idx] || itemAr}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveHighlight(idx)}
                      className="text-[#DC2626] hover:bg-[#FEE2E2] p-1 rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newHighlightAr}
                onChange={(e) => setNewHighlightAr(e.target.value)}
                placeholder={isAr ? 'تفصيل (عربي) مثال: شهادة حضور' : 'Detail (Arabic)'}
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs bg-white"
              />
              <input
                type="text"
                dir="ltr"
                value={newHighlightEn}
                onChange={(e) => setNewHighlightEn(e.target.value)}
                placeholder="Detail (English) e.g. Certificate included"
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs bg-white"
              />
              <button
                type="button"
                onClick={handleAddHighlight}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#202648] text-white text-xs font-bold hover:bg-[#2d3561]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cursor-pointer"
            >
              {t('common.save')}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
};
