import { create } from 'zustand';

export const useI18nStore = create((set, get) => ({
  lang: 'en', // 'en' | 'ur'
  toggleLang: () => {
    const next = get().lang === 'en' ? 'ur' : 'en';
    document.documentElement.setAttribute('dir', next === 'ur' ? 'rtl' : 'ltr');
    set({ lang: next });
  },
  setLang: (lang) => {
    document.documentElement.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
    set({ lang });
  },
  t: (en, ur) => {
    return get().lang === 'ur' ? (ur || en) : en;
  },
}));

export function useTranslation() {
  const { lang, toggleLang, setLang, t } = useI18nStore();
  return { lang, toggleLang, setLang, t };
}
