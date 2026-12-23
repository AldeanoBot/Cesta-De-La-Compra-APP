export type AccentColorName = 'Verde' | 'Azul' | 'Morado' | 'Rojo' | 'Naranja';
export type ThemeMode = 'Claro' | 'Oscuro';
export type FontStyleName = 'Original' | 'Elegante' | 'Redonda' | 'Máquina';
export type FontSizeName = 'Pequeña' | 'Mediana' | 'Grande';
export type ProductSortOrder = 'added' | 'name' | 'price';

export interface AppearancePreferences {
  color: AccentColorName;
  theme: ThemeMode;
  font: FontStyleName;
  size: FontSizeName;
  sort: ProductSortOrder;
}

export const APPEARANCE_STORAGE_KEY = 'micesta_style';

export const ACCENT_COLORS: Record<
  AccentColorName,
  { main: string; dark: string; soft: string; lightOnDark: string }
> = {
  Verde: { main: '#059669', dark: '#047857', soft: '#ECFDF5', lightOnDark: '#34D399' },
  Azul: { main: '#2563EB', dark: '#1D4ED8', soft: '#EFF6FF', lightOnDark: '#60A5FA' },
  Morado: { main: '#7C3AED', dark: '#6D28D9', soft: '#F5F3FF', lightOnDark: '#A78BFA' },
  Rojo: { main: '#E11D48', dark: '#BE123C', soft: '#FFF1F2', lightOnDark: '#FB7185' },
  Naranja: { main: '#EA580C', dark: '#C2410C', soft: '#FFF7ED', lightOnDark: '#FB923C' },
};

export const FONT_STYLES: Record<FontStyleName, { sans: string; display: string }> = {
  Original: {
    sans: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
    display: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
  },
  Elegante: {
    sans: 'Georgia, Cambria, serif',
    display: "'Fraunces', Georgia, serif",
  },
  Redonda: {
    sans: "ui-rounded, 'Plus Jakarta Sans', system-ui, sans-serif",
    display: "ui-rounded, 'Plus Jakarta Sans', system-ui, sans-serif",
  },
  Máquina: {
    sans: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    display: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  },
};

export const FONT_SIZE_PX: Record<FontSizeName, string> = {
  Pequeña: '14px',
  Mediana: '16px',
  Grande: '18px',
};

export const DEFAULT_APPEARANCE: AppearancePreferences = {
  color: 'Verde',
  theme: 'Claro',
  font: 'Original',
  size: 'Mediana',
  sort: 'added',
};

export function loadAppearancePreferences(): AppearancePreferences {
  if (typeof localStorage === 'undefined') return DEFAULT_APPEARANCE;
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearancePreferences>;
    return {
      color: parsed.color && parsed.color in ACCENT_COLORS ? parsed.color : DEFAULT_APPEARANCE.color,
      theme: parsed.theme === 'Oscuro' ? 'Oscuro' : 'Claro',
      font: parsed.font && parsed.font in FONT_STYLES ? parsed.font : DEFAULT_APPEARANCE.font,
      size: parsed.size && parsed.size in FONT_SIZE_PX ? parsed.size : DEFAULT_APPEARANCE.size,
      sort:
        parsed.sort === 'name' || parsed.sort === 'price' || parsed.sort === 'added'
          ? parsed.sort
          : DEFAULT_APPEARANCE.sort,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function applyAppearancePreferences(prefs: AppearancePreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const accent = ACCENT_COLORS[prefs.color] || ACCENT_COLORS.Verde;
  const fonts = FONT_STYLES[prefs.font] || FONT_STYLES.Original;

  root.style.setProperty('--accent-main', accent.main);
  root.style.setProperty('--accent-dark', accent.dark);
  root.style.setProperty('--accent-soft', accent.soft);
  root.style.setProperty('--accent-on-dark', accent.lightOnDark);
  root.style.setProperty('--color-emerald-50', accent.soft);
  root.style.setProperty('--color-emerald-900', accent.main);
  root.style.setProperty('--color-emerald-950', accent.dark);
  root.style.setProperty('--color-emerald-800', accent.main);
  root.style.setProperty('--color-emerald-400', accent.lightOnDark);
  root.style.setProperty('--font-sans', fonts.sans);
  root.style.setProperty('--font-display', fonts.display);
  root.style.fontSize = FONT_SIZE_PX[prefs.size] || '16px';
  root.classList.toggle('dark', prefs.theme === 'Oscuro');
}
