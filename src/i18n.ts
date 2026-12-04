/** Interface languages. English is the default; Indonesian can be picked in Settings. */
export type Lang = 'en' | 'id';

export const LANGUAGES: readonly [Lang, string][] = [
  ['en', 'English'],
  ['id', 'Bahasa Indonesia'],
];

export const DEFAULT_LANG: Lang = 'en';

let current: Lang = DEFAULT_LANG;

export const isLang = (value: unknown): value is Lang => value === 'en' || value === 'id';

export function getLanguage(): Lang {
  return current;
}

export function setLanguage(lang: Lang): void {
  current = lang;
}

/**
 * Picks the text for the active language. Both languages sit next to each other at the call
 * site, so neither can be forgotten. Call it when the text is shown, not at module load.
 */
export function tr<T = string>(en: T, id: T): T {
  return current === 'id' ? id : en;
}
