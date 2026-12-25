import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './ar.json';
import en from './en.json';

const STORAGE_KEY = 'winhub_lang';

const getInitialLang = (): 'ar' | 'en' => {
  if (typeof window === 'undefined') return 'ar';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'en' ? 'en' : 'ar';
};

export const applyDocumentDirection = (lang: 'ar' | 'en') => {
  if (typeof document === 'undefined') return;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = lang;
  document.documentElement.dir = dir;
  document.title =
    lang === 'ar'
      ? 'WIN Hub — مساحة عمل مشتركة ودراسة ذكية في مدينة السادات'
      : 'WIN Hub — Smart Coworking & Study Hub in Sadat City';
};

const initialLang = getInitialLang();
applyDocumentDirection(initialLang);

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    en: { translation: en },
  },
  lng: initialLang,
  fallbackLng: 'ar',
  interpolation: {
    escapeValue: false,
  },
});

export const setAppLanguage = (lang: 'ar' | 'en') => {
  i18n.changeLanguage(lang);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, lang);
  }
  applyDocumentDirection(lang);
};

export default i18n;
