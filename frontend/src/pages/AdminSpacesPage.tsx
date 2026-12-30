import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit3, Trash2, Building2, Upload, Check, X } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { SmartImage } from '../components/common/SmartImage';
import { adminService } from '../services/adminService';
import { spaceService } from '../services/spaceService';
import type { SpaceResource } from '../types/models';
import { formatCurrency } from '../utils/formatters';
import { cropAndCompressImage } from '../utils/imageUtils';
import { useToast } from '../context/ToastContext';

interface SpaceFormState {
  spaceName: string;
  spaceType: 'SHARED_SEAT' | 'PRIVACY_POD' | 'MEETING_ROOM';
  capacity: number;
  hourlyRate: number;
  bundle3hrRate: string;
  bundle6hrRate: string;
  status: 'available' | 'maintenance';
  imageUrl: string;
  perksAr: string[];
  perksEn: string[];
}

const DEFAULT_FORM: SpaceFormState = {
  spaceName: '',
  spaceType: 'SHARED_SEAT',
  capacity: 10,
  hourlyRate: 15,
  bundle3hrRate: '',
  bundle6hrRate: '',
  status: 'available',
  imageUrl: '',
  perksAr: [],
  perksEn: [],
};

export const AdminSpacesPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [spaces, setSpaces] = useState<SpaceResource[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SpaceResource | null>(null);
  const [form, setForm] = useState<SpaceFormState>(DEFAULT_FORM);
  const [newPerkAr, setNewPerkAr] = useState('');
  const [newPerkEn, setNewPerkEn] = useState('');
  const [saving, setSaving] = useState(false);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const loadSpaces = async () => {
    try {
      const list = await spaceService.listAll();
      setSpaces(list);
    } catch {
      setSpaces([]);
    }
  };

  useEffect(() => {
    void loadSpaces();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(DEFAULT_FORM);
    setNewPerkAr('');
    setNewPerkEn('');
    setModalOpen(true);
  };

  const openEdit = (sp: SpaceResource) => {
    setEditing(sp);
    setForm({
      spaceName: sp.nameEn || sp.nameAr,
      spaceType: sp.spaceType,
      capacity: sp.capacity,
      hourlyRate: sp.hourlyRate,
      bundle3hrRate: sp.bundle3h !== undefined && sp.bundle3h !== null ? String(sp.bundle3h) : '',
      bundle6hrRate: sp.bundle6h !== undefined && sp.bundle6h !== null ? String(sp.bundle6h) : '',
      status: sp.availableNow > 0 ? 'available' : 'available',
      imageUrl: sp.imageUrl || '',
      perksAr: [...(sp.perksAr ?? [])],
      perksEn: [...(sp.perksEn ?? [])],
    });
    setNewPerkAr('');
    setNewPerkEn('');
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleAddPerk = () => {
    const ar = newPerkAr.trim();
    const en = newPerkEn.trim();
    if (!ar && !en) return;
    setForm((prev) => ({
      ...prev,
      perksAr: [...prev.perksAr, ar || en],
      perksEn: [...prev.perksEn, en || ar],
    }));
    setNewPerkAr('');
    setNewPerkEn('');
  };

  const handleRemovePerk = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      perksAr: prev.perksAr.filter((_, i) => i !== idx),
      perksEn: prev.perksEn.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        spaceName: form.spaceName.trim(),
        spaceType: form.spaceType,
        capacity: Number(form.capacity),
        hourlyRate: Number(form.hourlyRate),
        bundle3hrRate: form.bundle3hrRate ? Number(form.bundle3hrRate) : null,
        bundle6hrRate: form.bundle6hrRate ? Number(form.bundle6hrRate) : null,
        status: form.status,
        imageUrl: form.imageUrl || undefined,
        perksAr: form.perksAr,
        perksEn: form.perksEn,
      };
      if (editing) {
        await adminService.updateSpace(editing.resourceId, payload);
        showToast(isAr ? 'تم تحديث المساحة بنجاح' : 'Space updated', 'success');
      } else {
        await adminService.createSpace(payload);
        showToast(isAr ? 'تم إضافة المساحة بنجاح' : 'Space created', 'success');
      }
      setModalOpen(false);
      await loadSpaces();
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save space', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sp: SpaceResource) => {
    try {
      await adminService.deleteSpace(sp.resourceId);
      showToast(isAr ? 'تم حذف المساحة' : 'Space deleted', 'success');
      await loadSpaces();
    } catch (err) {
      showToast(
        (err as { message?: string }).message ||
          (isAr ? 'لا يمكن حذف مساحة مرتبطة بحجوزات' : 'Cannot delete a space with existing bookings'),
        'error',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
            {isAr ? 'إدارة المساحات والأسعار' : 'Spaces & Pricing Management'}
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {isAr
              ? 'إضافة وتعديل وحذف المساحات، الصور، المميزات، السعة الاستيعابية، وأسعار الساعة والباقات'
              : 'Create, edit, and remove spaces, cover images, feature highlights, capacities, and rates'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة مساحة' : 'Add Space'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {spaces.map((sp) => {
          const perks = isAr ? sp.perksAr : sp.perksEn;
          return (
            <div
              key={sp.resourceId}
              className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden card-shadow flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[16/9] bg-[#F4F5F9] overflow-hidden">
                  <SmartImage src={sp.imageUrl} alt={isAr ? sp.nameAr : sp.nameEn} />
                </div>
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FEEDDA] text-[#C26A0D] text-xs font-extrabold">
                      <Building2 className="w-3.5 h-3.5" />
                      {sp.spaceType}
                    </span>
                    <span className="text-xs font-bold text-[#64748B] font-num">
                      {isAr ? `السعة: ${sp.capacity}` : `Capacity: ${sp.capacity}`}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-[#202648]">
                    {isAr ? sp.nameAr : sp.nameEn}
                  </h3>
                  <div className="text-sm text-[#1A1E36] space-y-1 font-num">
                    <p>
                      {isAr ? 'سعر الساعة:' : 'Hourly:'}{' '}
                      <strong>{formatCurrency(sp.hourlyRate, isAr ? 'ar' : 'en')}</strong>
                    </p>
                    {sp.bundle3h && (
                      <p className="text-xs text-[#64748B]">
                        {isAr ? 'باقة 3 ساعات:' : '3h Bundle:'}{' '}
                        {formatCurrency(sp.bundle3h, isAr ? 'ar' : 'en')}
                      </p>
                    )}
                    {sp.bundle6h && (
                      <p className="text-xs text-[#64748B]">
                        {isAr ? 'باقة 6 ساعات:' : '6h Bundle:'}{' '}
                        {formatCurrency(sp.bundle6h, isAr ? 'ar' : 'en')}
                      </p>
                    )}
                  </div>

                  {perks.length > 0 && (
                    <ul className="space-y-1.5 pt-2 border-t border-[#F1F5F9]">
                      {perks.map((perk, idx) => (
                        <li
                          key={`${sp.resourceId}-perk-${idx}`}
                          className="flex items-center gap-2 text-xs font-semibold text-[#475569]"
                        >
                          <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 px-5 py-3.5 border-t border-[#E5E7EB]">
                <button
                  type="button"
                  onClick={() => openEdit(sp)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#E5E7EB] text-xs font-bold text-[#202648] hover:border-[#F49A38]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تعديل' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(sp)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#FECACA] text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حذف' : 'Delete'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? (isAr ? 'تعديل المساحة' : 'Edit Space') : isAr ? 'إضافة مساحة جديدة' : 'Add Space'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'اسم المساحة' : 'Space Name'}
              </label>
              <input
                required
                value={form.spaceName}
                onChange={(e) => setForm({ ...form, spaceName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'نوع المساحة' : 'Space Type'}
              </label>
              <select
                value={form.spaceType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    spaceType: e.target.value as SpaceFormState['spaceType'],
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm bg-white"
              >
                <option value="SHARED_SEAT">SHARED_SEAT</option>
                <option value="PRIVACY_POD">PRIVACY_POD</option>
                <option value="MEETING_ROOM">MEETING_ROOM</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'السعة' : 'Capacity'}
              </label>
              <input
                required
                min={1}
                type="number"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'سعر الساعة' : 'Hourly (EGP)'}
              </label>
              <input
                required
                min={0}
                step="0.01"
                type="number"
                value={form.hourlyRate}
                onChange={(e) => setForm({ ...form, hourlyRate: Number(e.target.value) })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'باقة 3 ساعات' : '3h Bundle'}
              </label>
              <input
                min={0}
                step="0.01"
                type="number"
                value={form.bundle3hrRate}
                onChange={(e) => setForm({ ...form, bundle3hrRate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'باقة 6 ساعات' : '6h Bundle'}
              </label>
              <input
                min={0}
                step="0.01"
                type="number"
                value={form.bundle6hrRate}
                onChange={(e) => setForm({ ...form, bundle6hrRate: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
          </div>

          {/* Space Cover Image Upload */}
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
              {isAr ? 'صورة المساحة (قص تلقائي 16:9)' : 'Space Cover Image (Auto-fit 16:9)'}
            </label>
            <div className="flex items-center gap-3">
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Space preview"
                  className="w-28 h-16 rounded-xl object-cover border border-[#E5E7EB] shrink-0"
                />
              )}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleImageUpload(e)}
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

          {/* Space Perks / Checkmark Details */}
          <div className="p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB] space-y-3">
            <label className="block text-xs font-extrabold text-[#202648]">
              {isAr ? 'مميزات وتفاصيل الكارت (علامة الصح ✓)' : 'Card Features & Perks (Checkmarks ✓)'}
            </label>

            {form.perksAr.length > 0 && (
              <div className="space-y-1.5">
                {form.perksAr.map((perkAr, idx) => (
                  <div
                    key={`perk-row-${idx}`}
                    className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Check className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      <span className="font-bold text-[#1A1E36] truncate">{perkAr}</span>
                      <span className="text-[#94A3B8]">/</span>
                      <span className="text-[#64748B] truncate" dir="ltr">
                        {form.perksEn[idx] || perkAr}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemovePerk(idx)}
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
                value={newPerkAr}
                onChange={(e) => setNewPerkAr(e.target.value)}
                placeholder={isAr ? 'ميزة (عربي) مثال: واي فاي سريع' : 'Feature (Arabic)'}
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs bg-white"
              />
              <input
                type="text"
                dir="ltr"
                value={newPerkEn}
                onChange={(e) => setNewPerkEn(e.target.value)}
                placeholder="Feature (English) e.g. High-speed Wi-Fi"
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#E5E7EB] text-xs bg-white"
              />
              <button
                type="button"
                onClick={handleAddPerk}
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-[#202648] text-white text-xs font-bold hover:bg-[#2d3561]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B]"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] disabled:opacity-60"
            >
              {saving ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
