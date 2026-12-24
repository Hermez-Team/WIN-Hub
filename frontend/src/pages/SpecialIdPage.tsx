import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Save, Linkedin, Github, Instagram } from 'lucide-react';
import { SpecialIdCard } from '../components/member/SpecialIdCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [affiliation, setAffiliation] = useState('');
  const [bio, setBio] = useState('');
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [instagram, setInstagram] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(isAr ? user.fullName : user.fullNameEn);
    setPhone(user.phone);
    setAffiliation(isAr ? user.affiliation : user.affiliationEn);
    setBio(isAr ? user.bio : user.bioEn);
    setHobbies(user.hobbies);
    setLinkedin(user.socialLinks.linkedin ?? '');
    setGithub(user.socialLinks.github ?? '');
    setInstagram(user.socialLinks.instagram ?? '');
  }, [user, isAr]);

  const toggleHobby = (hobby: string) => {
    setHobbies((prev) =>
      prev.includes(hobby) ? prev.filter((h) => h !== hobby) : [...prev, hobby],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile({
        fullName: isAr ? fullName : user.fullName,
        fullNameEn: isAr ? user.fullNameEn : fullName,
        phone,
        affiliation: isAr ? affiliation : user.affiliation,
        affiliationEn: isAr ? user.affiliationEn : affiliation,
        bio: isAr ? bio : user.bio,
        bioEn: isAr ? user.bioEn : bio,
        hobbies,
        socialLinks: {
          linkedin: linkedin.trim() || undefined,
          github: github.trim() || undefined,
          instagram: instagram.trim() || undefined,
        },
      });
      showToast(t('member.saveSuccess'), 'success');
    } catch (err) {
      showToast((err as { message?: string }).message || 'Failed to save profile', 'error');
    } finally {
      setSaving(false);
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
          {/* Live Digital Special ID Card */}
          <div className="xl:col-span-6">
            <SpecialIdCard
              user={{
                ...user,
                fullName: isAr ? fullName : user.fullName,
                fullNameEn: isAr ? user.fullNameEn : fullName,
                affiliation: isAr ? affiliation : user.affiliation,
                affiliationEn: isAr ? user.affiliationEn : affiliation,
                bio: isAr ? bio : user.bio,
                bioEn: isAr ? user.bioEn : bio,
                hobbies,
                socialLinks: {
                  linkedin: linkedin.trim() || undefined,
                  github: github.trim() || undefined,
                  instagram: instagram.trim() || undefined,
                },
              }}
            />
          </div>

          {/* Live Edit Profile Form */}
          <form
            onSubmit={handleSave}
            className="xl:col-span-6 bg-white rounded-2xl border border-[#E5E7EB] p-6 card-shadow space-y-5"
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

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#F49A38] text-white text-sm font-bold hover:bg-[#E58A28] cta-shadow disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t('common.loading') : t('common.save')}</span>
            </button>
          </form>
        </div>
      </div>
  );
};
