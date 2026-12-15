import { createContext, useContext } from 'react';

export type Language = 'da' | 'en';

export const LanguageCtx = createContext<{ language: Language; setLanguage: (l: Language) => void } | null>(null);

export function useLanguage() {
  const c = useContext(LanguageCtx);
  if (!c) throw new Error('useLanguage must be used within a LanguageProvider');
  return c;
}
