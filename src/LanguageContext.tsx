import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Language = 'da' | 'en';
const KEY = 'aplus-revision-language';

const Ctx = createContext<{ language: Language; setLanguage: (l: Language) => void } | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLang] = useState<Language>(() => (localStorage.getItem(KEY) === 'en' ? 'en' : 'da'));
  const setLanguage = (l: Language) => {
    setLang(l);
    localStorage.setItem(KEY, l);
  };
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  return <Ctx.Provider value={{ language, setLanguage }}>{children}</Ctx.Provider>;
}

export function useLanguage() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useLanguage must be used within a LanguageProvider');
  return c;
}
