import { create } from 'zustand';
import { DEFAULT_LANG, isLang, setLanguage } from '../i18n';
import type { Lang } from '../i18n';

export type Theme = 'auto' | 'dark' | 'light';
/** Easy shows presets and plain choices; advanced adds the manual controls. */
export type Mode = 'easy' | 'advanced';

interface Settings {
  lang: Lang;
  theme: Theme;
  mode: Mode;
  macLabels: boolean;
  showCoords: boolean;
  devMode: boolean;
  update(patch: Partial<Omit<Settings, 'update'>>): void;
}

const KEY = 'gen75-studio:settings';

const defaults = { lang: DEFAULT_LANG, theme: 'auto' as Theme, mode: 'easy' as Mode, macLabels: false, showCoords: false, devMode: false };

function load(): typeof defaults {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<typeof defaults>;
    return {
      lang: isLang(p.lang) ? p.lang : defaults.lang,
      theme: p.theme === 'dark' || p.theme === 'light' || p.theme === 'auto' ? p.theme : defaults.theme,
      mode: p.mode === 'advanced' ? 'advanced' : 'easy',
      macLabels: p.macLabels === true,
      showCoords: p.showCoords === true,
      devMode: p.devMode === true,
    };
  } catch {
    return defaults;
  }
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'auto') root.removeAttribute('data-theme');
  else root.dataset.theme = theme;
}

const initial = load();
// set before anything renders, so the first frame is already in the chosen language
setLanguage(initial.lang);

export const useSettings = create<Settings>((set, get) => ({
  ...initial,
  update(patch) {
    // before set(): the re-render it triggers must already read the new language
    if (patch.lang) setLanguage(patch.lang);
    set(patch);
    const { lang, theme, mode, macLabels, showCoords, devMode } = get();
    try {
      localStorage.setItem(KEY, JSON.stringify({ lang, theme, mode, macLabels, showCoords, devMode }));
    } catch {
      /* storage is unavailable; settings only last for this session */
    }
  },
}));
