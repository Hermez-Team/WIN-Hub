import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Globe, MessageCircle, Save } from 'lucide-react';
import { adminService } from '../services/adminService';
import type { LandingContentConfig } from '../types/models';
import { useToast } from '../context/ToastContext';

export const AdminCmsPage: React.FC = () => {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const { showToast } = useToast();

  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [content, setContent] = useState<LandingContentConfig>({
    hoursOpenDaily: 15,
  });
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [savingLanding, setSavingLanding] = useState(false);

  useEffect(() => {
    Promise.allSettled([adminService.getWhatsappLink(), adminService.getLandingContent()]).then(
      ([waRes, landRes]) => {
        if (waRes.status === 'fulfilled') {
          setWhatsappUrl(waRes.value.url || '');
        }
        if (landRes.status === 'fulfilled' && landRes.value) {
          setContent({ hoursOpenDaily: 15, ...landRes.value });
        }
      },
    );
  }, []);

  const handleSaveWhatsapp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWhatsapp(true);
    try {
      await adminService.updateWhatsappLink(whatsappUrl.trim());
      showToast(
        isAr ? 'تم تحديث رابط مجتمع واتساب للأعضاء' : 'WhatsApp community link updated',
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to update WhatsApp link', 'error');
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const handleSaveLanding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLanding(true);
    try {
      await adminService.updateLandingContent(content);
      showToast(
        isAr ? 'تم حفظ محتوى الصفحة الرئيسية بنجاح' : 'Landing page content saved',
        'success',
      );
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save landing content', 'error');
    } finally {
      setSavingLanding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
          {isAr ? 'إدارة الصفحة الرئيسية ومجتمع واتساب' : 'Landing Page CMS & WhatsApp Community'}
        </h1>
        <p className="text-sm text-[#64748B] mt-0.5">
          {isAr
            ? 'تحكم في نصوص الصفحة الرئيسية وساعات العمل ورابط مجتمع واتساب المخصص للأعضاء المسجلين فقط'
            : 'Edit landing page sections, daily operating hours, and the member-only WhatsApp Community link'}
        </p>
      </div>

      {/* WhatsApp Community Link (FR-502) */}
      <form
        onSubmit={handleSaveWhatsapp}
        className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#202648]">
              {isAr ? 'رابط مجتمع واتساب (FR-502)' : 'WhatsApp Community Invite Link (FR-502)'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isAr
                ? 'يظهر هذا الرابط للأعضاء المسجلين فقط داخل لوحة العضو ولا يتم كشفه للزوار'
                : 'Visible only to authenticated members in Member Dashboard — never exposed to guests'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="url"
            value={whatsappUrl}
            onChange={(e) => setWhatsappUrl(e.target.value)}
            placeholder="https://chat.whatsapp.com/..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-num"
          />
          <button
            type="submit"
            disabled={savingWhatsapp}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#16A34A] text-white text-sm font-bold hover:bg-[#15803D] disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingWhatsapp ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ الرابط' : 'Save Link'}</span>
          </button>
        </div>
      </form>

      {/* Landing Page Editable Sections */}
      <form
        onSubmit={handleSaveLanding}
        className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#FEEDDA] text-[#F49A38] flex items-center justify-center">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-[#202648]">
              {isAr ? 'محتوى الصفحة الرئيسية' : 'Landing Page Sections'}
            </h2>
            <p className="text-xs text-[#64748B]">
              {isAr ? 'اترك الحقل فارغاً للاحتفاظ بالنص الافتراضي' : 'Leave any field blank to use the default translation'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'العنوان الرئيسي (عربي)' : 'Hero Title (Arabic)'}
            </label>
            <input
              value={content.heroTitleAr ?? ''}
              onChange={(e) => setContent({ ...content, heroTitleAr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'العنوان الرئيسي (إنجليزي)' : 'Hero Title (English)'}
            </label>
            <input
              value={content.heroTitleEn ?? ''}
              onChange={(e) => setContent({ ...content, heroTitleEn: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'الوصف الفرعي (عربي)' : 'Hero Subtitle (Arabic)'}
            </label>
            <textarea
              rows={2}
              value={content.heroSubtitleAr ?? ''}
              onChange={(e) => setContent({ ...content, heroSubtitleAr: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'الوصف الفرعي (إنجليزي)' : 'Hero Subtitle (English)'}
            </label>
            <textarea
              rows={2}
              value={content.heroSubtitleEn ?? ''}
              onChange={(e) => setContent({ ...content, heroSubtitleEn: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'ساعات العمل اليومية (شريط الإحصائيات)' : 'Hours Open Daily (Stats Strip)'}
            </label>
            <input
              type="number"
              min={1}
              max={24}
              value={content.hoursOpenDaily ?? 15}
              onChange={(e) => setContent({ ...content, hoursOpenDaily: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-num"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#1A1E36] mb-1">
              {isAr ? 'رقم التواصل' : 'Contact Phone'}
            </label>
            <input
              value={content.contactPhone ?? ''}
              onChange={(e) => setContent({ ...content, contactPhone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-num"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingLanding}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{savingLanding ? (isAr ? 'جاري الحفظ...' : 'Saving...') : isAr ? 'حفظ التغييرات' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
