import React from 'react';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { setAppLanguage } from '../../i18n';

export interface LanguageToggleProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = 'light',
  className = '',
}) => {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language === 'ar';

  const handleToggle = () => {
    setAppLanguage(isAr ? 'en' : 'ar');
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={t('common.switchLangAria')}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
        variant === 'dark'
          ? 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
          : 'bg-[#F4F5F9] text-[#202648] hover:bg-[#E8EBF4] border border-[#E5E7EB]'
      } ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-[#F49A38] shrink-0" />
      <span className="font-num">{t('common.switchLang')}</span>
    </button>
  );
};
