import { useEffect, useState, type ReactNode } from 'react';
import { LanguageCtx, type Language } from './useLanguage';

const KEY = 'aplus-revision-language';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLang] = useState<Language>(() => (localStorage.getItem(KEY) === 'en' ? 'en' : 'da'));
  const setLanguage = (l: Language) => {
    setLang(l);
    localStorage.setItem(KEY, l);
  };
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return <LanguageCtx.Provider value={{ language, setLanguage }}>{children}</LanguageCtx.Provider>;
}
