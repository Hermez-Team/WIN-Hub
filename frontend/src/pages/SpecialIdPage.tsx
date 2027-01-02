import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Save,
  Linkedin,
  Github,
  Instagram,
  Camera,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { SpecialIdCard } from '../components/member/SpecialIdCard';
import { Modal } from '../components/common/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { cropAndCompressImage } from '../utils/imageUtils';

const HOBBY_OPTIONS = [
  'برمجة',
  'UI/UX',
  'قراءة',
  'ذكاء اصطناعي',
  'ريادة أعمال',
  'تصوير',
  'تسويق',
  'ألعاب طاولة',
];

export const SpecialIdPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const navigate = useNavigate();
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [instagram, setInstagram] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(isAr ? user.fullName : user.fullNameEn);
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setAffiliation(isAr ? user.affiliation : user.affiliationEn);
    setBio(isAr ? user.bio : user.bioEn);
    setAvatarUrl(user.avatarUrl ?? '');
    setIsPublic(Boolean(user.isPublic));
    setHobbies(user.hobbies ?? []);
    setLinkedin(user.socialLinks?.linkedin ?? '');
    setGithub(user.socialLinks?.github ?? '');
    setInstagram(user.socialLinks?.instagram ?? '');
  }, [user, isAr]);

  const toggleHobby = (hobby: string) => {
    setHobbies((prev) =>
      prev.includes(hobby) ? prev.filter((h) => h !== hobby) : [...prev, hobby],
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const cropped = await cropAndCompressImage(file, { width: 400, height: 400, quality: 0.85 });
      setAvatarUrl(cropped);
      if (user) {
        await updateProfile({ avatarUrl: cropped, profilePhotoUrl: cropped });
        showToast(
          isAr ? 'تم تحديث صورة البطاقة بنجاح' : 'Card photo updated successfully',
          'success',
        );
      }
    } catch {
      showToast(
        isAr ? 'تعذر معالجة الصورة المختارة' : 'Could not process the selected image',
        'error',
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (newPassword && !currentPassword) {
      showToast(
        isAr ? 'أدخل كلمة المرور الحالية لتغيير كلمة المرور' : 'Enter your current password to change it',
        'error',
      );
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        fullName: isAr ? fullName : user.fullName,
        fullNameEn: isAr ? user.fullNameEn : fullName,
        email: email.trim(),
        phone: phone.trim(),
        affiliation: isAr ? affiliation : user.affiliation,
        affiliationEn: isAr ? user.affiliationEn : affiliation,
        bio: isAr ? bio : user.bio,
        bioEn: isAr ? user.bioEn : bio,
        avatarUrl: avatarUrl || undefined,
        profilePhotoUrl: avatarUrl || undefined,
        isPublic,
        hobbies,
        socialLinks: {
          linkedin: linkedin.trim() || undefined,
          github: github.trim() || undefined,
          instagram: instagram.trim() || undefined,
        },
        ...(newPassword
          ? { currentPassword, newPassword }
          : {}),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast(t('member.saveSuccess'), 'success');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await authService.deleteMyAccount();
      await logout();
      showToast(
        isAr ? 'تم حذف الحساب وإخفاء بياناته بنجاح' : 'Account deleted and anonymized safely',
        'info',
      );
      navigate('/', { replace: true });
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to delete account', 'error');
    } finally {
      setDeletingAccount(false);
    }
  };

  if (!user) {
    return (
      <div className="py-20 text-center text-sm font-bold text-[#64748B]">
        {t('common.loading')}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202648]">
          {t('member.specialId')}
        </h1>
        <p className="text-sm text-[#64748B] mt-1">{t('member.profileFormSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* Live Digital Special ID Card + Photo Upload */}
        <div className="xl:col-span-6 space-y-4">
          <SpecialIdCard
            user={{
              ...user,
              fullName: isAr ? fullName : user.fullName,
              fullNameEn: isAr ? user.fullNameEn : fullName,
              affiliation: isAr ? affiliation : user.affiliation,
              affiliationEn: isAr ? user.affiliationEn : affiliation,
              bio: isAr ? bio : user.bio,
              bioEn: isAr ? user.bioEn : bio,
              avatarUrl: avatarUrl || undefined,
              hobbies,
              socialLinks: {
                linkedin: linkedin.trim() || undefined,
                github: github.trim() || undefined,
                instagram: instagram.trim() || undefined,
              },
            }}
          />

          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 flex flex-wrap items-center justify-between gap-3 card-shadow">
            <div>
              <p className="text-xs font-extrabold text-[#202648]">
                {isAr ? 'صورة بطاقة Special ID (قص وتناسب تلقائي)' : 'Special ID Card Photo (Auto-Fit 1:1)'}
              </p>
              <p className="text-[11px] text-[#64748B]">
                {isAr
                  ? 'متاحة لجميع الأدوار — يتم قص الصورة تلقائياً لتناسب إطار البطاقة بدون تشويه'
                  : 'Available for all roles — automatically cropped & fitted to the card frame'}
              </p>
            </div>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhotoUpload(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#202648] text-white text-xs font-bold hover:bg-[#2d3561] cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#F49A38]" />
              <span>{isAr ? 'رفع صورة من الجهاز' : 'Upload Card Photo'}</span>
            </button>
          </div>
        </div>

        {/* Live Edit Profile Form */}
        <div className="xl:col-span-6 space-y-6">
          <form
            onSubmit={handleSave}
            className="bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5"
          >
            <h2 className="text-lg font-extrabold text-[#202648] pb-3 border-b border-[#E5E7EB]">
              {t('member.profileFormTitle')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {t('auth.fullName')}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {isAr ? 'البريد الإلكتروني' : 'Email'}
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-num focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {t('auth.phone')}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm font-num focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                  {t('auth.affiliation')}
                </label>
                <input
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-1.5">
                {t('member.bio')}
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-xl border border-[#E5E7EB] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#F49A38]/40 focus:border-[#F49A38]"
              />
            </div>

            {/* PDPL FR-104 Visibility Toggle */}
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F8F9FC] border border-[#E5E7EB]">
              <div className="flex items-center gap-2.5">
                {isPublic ? (
                  <Eye className="w-4 h-4 text-[#16A34A] shrink-0" />
                ) : (
                  <EyeOff className="w-4 h-4 text-[#64748B] shrink-0" />
                )}
                <div>
                  <p className="text-xs font-extrabold text-[#202648]">
                    {isAr ? 'البطاقة العامة (PDPL FR-104)' : 'Public Special ID Card (PDPL FR-104)'}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {isAr
                      ? 'السماح بعرض الاسم والنبذة عند مسح بطاقتك من خارج البوابة'
                      : 'Allow public lookup of your name & affiliation via Special ID link'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isPublic}
                onClick={() => setIsPublic((v) => !v)}
                className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                  isPublic ? 'bg-[#16A34A]' : 'bg-[#CBD5E1]'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    isPublic ? (isAr ? '-translate-x-5' : 'translate-x-5') : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1A1E36] mb-2">
                {t('member.hobbies')}
              </label>
              <div className="flex flex-wrap gap-2">
                {HOBBY_OPTIONS.map((hobby) => {
                  const active = hobbies.includes(hobby);
                  return (
                    <button
                      key={hobby}
                      type="button"
                      onClick={() => toggleHobby(hobby)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#202648] text-white'
                          : 'bg-[#F4F5F9] text-[#64748B] hover:text-[#1A1E36]'
                      }`}
                    >
                      {hobby}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-bold text-[#1A1E36]">
                {t('member.socialLinks')}
              </label>
              <div className="relative">
                <Linkedin className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="url"
                  dir="ltr"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full rounded-xl border border-[#E5E7EB] ps-10 pe-4 py-2.5 text-xs font-num"
                />
              </div>
              <div className="relative">
                <Github className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="url"
                  dir="ltr"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-xl border border-[#E5E7EB] ps-10 pe-4 py-2.5 text-xs font-num"
                />
              </div>
              <div className="relative">
                <Instagram className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="url"
                  dir="ltr"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="https://instagram.com/..."
                  className="w-full rounded-xl border border-[#E5E7EB] ps-10 pe-4 py-2.5 text-xs font-num"
                />
              </div>
            </div>

            {/* Password Change */}
            <div className="pt-3 border-t border-[#E5E7EB] space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#202648]">
                <Lock className="w-3.5 h-3.5 text-[#F49A38]" />
                <span>{isAr ? 'تغيير كلمة المرور (اختياري)' : 'Change Password (Optional)'}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder={isAr ? 'كلمة المرور الحالية' : 'Current password'}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={isAr ? 'كلمة المرور الجديدة' : 'New password'}
                  className="w-full rounded-xl border border-[#E5E7EB] px-3.5 py-2.5 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('common.loading') : t('common.save')}</span>
            </button>
          </form>

          {/* Danger Zone: Delete Account */}
          <div className="bg-white rounded-2xl border border-[#FECACA] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-extrabold text-[#B91C1C]">
                {isAr ? 'حذف الحساب نهائياً' : 'Delete Account'}
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                {isAr
                  ? 'يتم إخفاء بياناتك الشخصية فوراً وفقاً لقانون حماية البيانات الشخصية (PDPL)'
                  : 'Safely anonymizes your personal data in compliance with PDPL'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] text-xs font-extrabold hover:bg-[#FECACA] shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{isAr ? 'حذف حسابي' : 'Delete My Account'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Delete Account Confirmation Modal */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={isAr ? 'تأكيد حذف الحساب' : 'Confirm Account Deletion'}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#FEE2E2] text-[#B91C1C] text-xs font-semibold">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              {isAr
                ? 'هل أنت متأكد من رغبتك في حذف حسابك؟ سيتم إخفاء جميع بياناتك الشخصية ولن تتمكن من تسجيل الدخول بهذا الحساب مرة أخرى.'
                : 'Are you sure you want to delete your account? All personal data will be permanently anonymized and you will be signed out.'}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#E5E7EB] text-sm font-bold text-[#64748B]"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              disabled={deletingAccount}
              onClick={() => void handleDeleteAccount()}
              className="px-5 py-2 rounded-xl bg-[#DC2626] text-white text-sm font-bold hover:bg-[#B91C1C] disabled:opacity-60"
            >
              {deletingAccount
                ? t('common.loading')
                : isAr
                  ? 'نعم، احذف الحساب'
                  : 'Yes, Delete Account'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
