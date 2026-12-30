import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit3, Trash2, CreditCard } from 'lucide-react';
import { Modal } from '../components/common/Modal';
import { adminService } from '../services/adminService';
import { subscriptionService } from '../services/subscriptionService';
import type { SubscriptionPlan } from '../types/models';
import { formatCurrency } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

export const AdminSubscriptionsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const [form, setForm] = useState({
    planName: '',
    monthlyPrice: 450,
    includedSeatHours: 25,
  });
  const [saving, setSaving] = useState(false);

  const loadPlans = async () => {
    try {
      const list = await subscriptionService.listPlans();
      setPlans(list);
    } catch {
      setPlans([]);
    }
  };

  useEffect(() => {
    void loadPlans();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ planName: '', monthlyPrice: 450, includedSeatHours: 25 });
    setModalOpen(true);
  };

  const openEdit = (plan: SubscriptionPlan) => {
    setEditing(plan);
    setForm({
      planName: plan.planId,
      monthlyPrice: plan.monthlyPrice,
      includedSeatHours: plan.includedSeatHours,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        planName: form.planName.trim().toUpperCase(),
        monthlyPrice: Number(form.monthlyPrice),
        includedSeatHours: Number(form.includedSeatHours),
      };
      if (editing?.id) {
        await adminService.updateSubscriptionPlan(editing.id, payload);
        showToast(isAr ? 'تم تحديث الباقة بنجاح' : 'Plan updated', 'success');
      } else {
        await adminService.createSubscriptionPlan(payload);
        showToast(isAr ? 'تم إنشاء الباقة بنجاح' : 'Plan created', 'success');
      }
      setModalOpen(false);
      await loadPlans();
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save plan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (plan: SubscriptionPlan) => {
    if (!plan.id) return;
    try {
      await adminService.deleteSubscriptionPlan(plan.id);
      showToast(isAr ? 'تم حذف الباقة' : 'Plan deleted', 'success');
      await loadPlans();
    } catch (err) {
      showToast(
        (err as { message?: string }).message ||
          (isAr ? 'لا يمكن حذف باقة مرتبطة باشتراكات' : 'Cannot delete a plan with active subscriptions'),
        'error',
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
            {isAr ? 'إدارة الباقات والاشتراكات' : 'Subscriptions Management'}
          </h1>
          <p className="text-sm text-[#64748B] mt-0.5">
            {isAr
              ? 'إضافة وتعديل وحذف الباقات الشهرية وساعات المقاعد المشمولة'
              : 'Manage monthly subscription plans, pricing, and included seat hours'}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة باقة' : 'Add Plan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {plans.map((plan) => (
          <div
            key={plan.planId}
            className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEEDDA] text-[#C26A0D] text-xs font-extrabold">
                  <CreditCard className="w-3.5 h-3.5" />
                  {plan.name}
                </span>
                {plan.popular && (
                  <span className="text-[11px] font-extrabold text-[#16A34A]">
                    {isAr ? 'الأكثر طلباً' : 'Popular'}
                  </span>
                )}
              </div>
              <p className="text-2xl font-extrabold text-[#202648] font-num">
                {formatCurrency(plan.monthlyPrice, isAr ? 'ar' : 'en')}
                <span className="text-xs font-semibold text-[#64748B]"> / {isAr ? 'شهرياً' : 'mo'}</span>
              </p>
              <p className="text-sm font-bold text-[#1A1E36] font-num">
                {plan.includedSeatHours} {isAr ? 'ساعة مقاعد مشتركة' : 'included seat hours'}
              </p>
              <p className="text-xs text-[#64748B]">{isAr ? plan.taglineAr : plan.taglineEn}</p>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={() => openEdit(plan)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#E5E7EB] text-xs font-bold text-[#202648] hover:border-[#F49A38]"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعديل' : 'Edit'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(plan)}
                disabled={!plan.id}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#FECACA] text-xs font-bold text-[#DC2626] hover:bg-[#FEE2E2] disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'حذف' : 'Delete'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? (isAr ? 'تعديل الباقة' : 'Edit Plan') : isAr ? 'إضافة باقة جديدة' : 'Create Plan'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'اسم الباقة (مثال: BRONZE, PRO)' : 'Plan Name (e.g. BRONZE, PRO)'}
            </label>
            <input
              required
              value={form.planName}
              onChange={(e) => setForm({ ...form, planName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm uppercase"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'السعر الشهري (ج.م)' : 'Monthly Price (EGP)'}
              </label>
              <input
                required
                min={0}
                step="0.01"
                type="number"
                value={form.monthlyPrice}
                onChange={(e) => setForm({ ...form, monthlyPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1">
                {isAr ? 'الساعات المشمولة' : 'Included Seat Hours'}
              </label>
              <input
                required
                min={0}
                type="number"
                value={form.includedSeatHours}
                onChange={(e) => setForm({ ...form, includedSeatHours: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
              />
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
