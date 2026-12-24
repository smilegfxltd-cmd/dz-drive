import ar from '../locales/ar.json';
import fr from '../locales/fr.json';
import en from '../locales/en.json';
import type { Language } from './types';

export type Dictionary = typeof ar;

const DICTS: Record<Language, Dictionary> = { ar, fr, en };

let currentLang: Language = 'ar';

export function setLanguage(lang: Language): void {
  currentLang = lang;
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function getLanguage(): Language {
  return currentLang;
}

export function t(): Dictionary {
  return DICTS[currentLang];
}
