import type { TranslationKey } from "./i18n";

// Color themes. The palettes live in src/styles/_themes.scss; the chosen one is
// set as `data-theme` on the app's root element.
export type Theme = "dracula" | "original" | "violet" | "graphite";

export const DEFAULT_THEME: Theme = "dracula";

export const THEME_STORAGE_KEY = "iu_theme";

// Order used by the theme list in Settings.
export const THEMES: ReadonlyArray<{ readonly id: Theme; readonly labelKey: TranslationKey }> = [
  { id: "dracula", labelKey: "themeDracula" },
  { id: "original", labelKey: "themeOriginal" },
  { id: "violet", labelKey: "themeViolet" },
  { id: "graphite", labelKey: "themeGraphite" },
];

const isTheme = (value: string | null): value is Theme => THEMES.some(theme => theme.id === value);

export function loadTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (isTheme(saved)) {
      return saved;
    }
  } catch {
    // fallback
  }
  return DEFAULT_THEME;
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}
