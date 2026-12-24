import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Clock, Phone, MessageCircle } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { WHATSAPP_COMMUNITY_URL } from '../../config/siteConfig';

export const Footer: React.FC = () => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  return (
    <footer className="bg-[#202648] text-white mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="space-y-4">
            <Link to="/" aria-label="WIN Hub Home" className="inline-flex">
              <BrandLogo size="md" variant="light" />
            </Link>
            <p className="text-sm text-white/75 leading-relaxed max-w-xs">
              {isAr
                ? 'مساحة عمل مشتركة ودراسة ذكية في قلب مدينة السادات — بيئة ملهمة للطلاب والمستقلين والفرق الصغيرة.'
                : 'A smart coworking and study hub in Sadat City built for students, freelancers, and growing teams.'}
            </p>
            <a
              href={WHATSAPP_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold text-white transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#F49A38]" />
              <span>{t('landing.joinWhatsapp')}</span>
            </a>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#F49A38] mb-4">
              {isAr ? 'روابط سريعة' : 'Quick Links'}
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/booking" className="hover:text-white transition-colors">
                  {t('nav.bookSpace')}
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  {t('nav.events')}
                </Link>
              </li>
              <li>
                <Link to="/member" className="hover:text-white transition-colors">
                  {t('nav.memberPortal')}
                </Link>
              </li>
              <li>
                <Link to="/member/special-id" className="hover:text-white transition-colors">
                  {t('nav.specialId')}
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  {t('nav.adminPortal')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-[#F49A38] mb-4">
              {isAr ? 'المساحات والباقات' : 'Spaces & Plans'}
            </h4>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <Link to="/booking?space=SHARED_SEAT" className="hover:text-white transition-colors">
                  {isAr ? 'مقعد مشترك (15 ج / ساعة)' : 'Shared Seat (15 EGP/h)'}
                </Link>
              </li>
              <li>
                <Link to="/booking?space=PRIVACY_POD" className="hover:text-white transition-colors">
                  {isAr ? 'كابينة خاصة (30 ج / ساعة)' : 'Privacy Pod (30 EGP/h)'}
                </Link>
              </li>
              <li>
                <Link to="/booking?space=MEETING_ROOM" className="hover:text-white transition-colors">
                  {isAr ? 'قاعة اجتماعات (90 ج / ساعة)' : 'Meeting Room (90 EGP/h)'}
                </Link>
              </li>
              <li>
                <Link to="/#pricing" className="hover:text-white transition-colors">
                  {isAr ? 'باقات Bronze · Silver · Gold' : 'Bronze · Silver · Gold Plans'}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-bold text-[#F49A38] mb-4">
              {isAr ? 'تواصل معنا' : 'Visit & Contact'}
            </h4>
            <div className="flex items-start gap-2.5 text-sm text-white/80">
              <MapPin className="w-4 h-4 text-[#F49A38] mt-0.5 shrink-0" />
              <span>{t('landing.infoAddressDesc')}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-white/80">
              <Clock className="w-4 h-4 text-[#F49A38] mt-0.5 shrink-0" />
              <span>{t('landing.infoHoursDesc')}</span>
            </div>
            <div className="flex items-start gap-2.5 text-sm text-white/80">
              <Phone className="w-4 h-4 text-[#F49A38] mt-0.5 shrink-0" />
              <span dir="ltr" className="font-num">+20 101 234 5678</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
          <p>{t('landing.footerCopy')}</p>
          <div className="flex items-center gap-6">
            <Link to="/#contact" className="hover:text-white transition-colors">
              {t('landing.footerPrivacy')}
            </Link>
            <Link to="/#contact" className="hover:text-white transition-colors">
              {t('landing.footerTerms')}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
