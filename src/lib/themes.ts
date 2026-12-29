export type AppThemeId = 'winter' | 'sakura' | 'sunset' | 'light' | 'classic';

export const APP_THEMES: readonly AppThemeId[] = [
  'winter',
  'sakura',
  'sunset',
  'light',
  'classic',
] as const;

export const DEFAULT_APP_THEME: AppThemeId = 'winter';

export function isValidAppTheme(value: unknown): value is AppThemeId {
  return (
    value === 'winter' ||
    value === 'sakura' ||
    value === 'sunset' ||
    value === 'light' ||
    value === 'classic'
  );
}

export interface AppThemeMeta {
  id: AppThemeId;
  isLight: boolean;
  accentHex: string;
  secondaryHex: string;
  canvasBg: string;
  headerBg: string;
  cardBorderClass: string;
  cardBgClass: string;
  swatchGradient: string;
  accentTextClass: string;
  hasDecorations: boolean;
}

export const THEME_META: Record<AppThemeId, AppThemeMeta> = {
  winter: {
    id: 'winter',
    isLight: false,
    accentHex: '#38BDF8',
    secondaryHex: '#BAE6FD',
    canvasBg: '#070B12',
    headerBg: 'rgba(7, 11, 18, 0.94)',
    cardBorderClass: 'border-[#38BDF8]/30',
    cardBgClass: 'bg-gradient-to-br from-[#131B29] via-[#101622] to-[#0E131D]',
    swatchGradient: 'linear-gradient(135deg, #070B12 0%, #0C233A 55%, #38BDF8 100%)',
    accentTextClass: 'text-[#BAE6FD]',
    hasDecorations: true,
  },
  sakura: {
    id: 'sakura',
    isLight: false,
    accentHex: '#F472B6',
    secondaryHex: '#FBCFE8',
    canvasBg: '#0D0910',
    headerBg: 'rgba(13, 9, 16, 0.94)',
    cardBorderClass: 'border-[#F472B6]/30',
    cardBgClass: 'bg-gradient-to-br from-[#201322] via-[#17111C] to-[#120E16]',
    swatchGradient: 'linear-gradient(135deg, #0D0910 0%, #3A142D 55%, #F472B6 100%)',
    accentTextClass: 'text-[#FBCFE8]',
    hasDecorations: true,
  },
  sunset: {
    id: 'sunset',
    isLight: false,
    accentHex: '#F59E0B',
    secondaryHex: '#FB7185',
    canvasBg: '#0E0A08',
    headerBg: 'rgba(14, 10, 8, 0.94)',
    cardBorderClass: 'border-[#F59E0B]/30',
    cardBgClass: 'bg-gradient-to-br from-[#241610] via-[#191210] to-[#130E0C]',
    swatchGradient: 'linear-gradient(135deg, #0E0A08 0%, #451A0A 52%, #F59E0B 100%)',
    accentTextClass: 'text-[#FDE68A]',
    hasDecorations: true,
  },
  light: {
    id: 'light',
    isLight: true,
    accentHex: '#059669',
    secondaryHex: '#0284C7',
    canvasBg: '#F2F5F9',
    headerBg: 'rgba(255, 255, 255, 0.92)',
    cardBorderClass: 'border-slate-200',
    cardBgClass: 'bg-white shadow-sm',
    swatchGradient: 'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 55%, #38BDF8 100%)',
    accentTextClass: 'text-[#0284C7]',
    hasDecorations: true,
  },
  classic: {
    id: 'classic',
    isLight: false,
    accentHex: '#10B981',
    secondaryHex: '#34D399',
    canvasBg: '#0A0D12',
    headerBg: 'rgba(10, 13, 18, 0.95)',
    cardBorderClass: 'border-[#F59E0B]/25',
    cardBgClass: 'bg-gradient-to-br from-[#1B1715] via-[#141822] to-[#121722]',
    swatchGradient: 'linear-gradient(135deg, #0A0D12 0%, #0D2922 55%, #10B981 100%)',
    accentTextClass: 'text-[#6EE7B7]',
    hasDecorations: false,
  },
};

const LAST_THEME_KEY = 'pushup_duel_theme_last_v1';
const LEGACY_WINTER_KEY = 'pushup_duel_winter_theme_v1';

function accountThemeKey(uid: string): string {
  return `pushup_duel_theme_user_${uid}_v1`;
}

export function readStoredTheme(uid?: string | null): AppThemeId {
  if (typeof window === 'undefined') return DEFAULT_APP_THEME;
  try {
    if (uid) {
      const userVal = window.localStorage.getItem(accountThemeKey(uid));
      if (isValidAppTheme(userVal)) return userVal;
    }
    const lastVal = window.localStorage.getItem(LAST_THEME_KEY);
    if (isValidAppTheme(lastVal)) return lastVal;

    const legacyWinter = window.localStorage.getItem(LEGACY_WINTER_KEY);
    if (legacyWinter === '0' || legacyWinter === 'false') return 'classic';
  } catch {
    // ignore storage errors
  }
  return DEFAULT_APP_THEME;
}

export function writeStoredTheme(theme: AppThemeId, uid?: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LAST_THEME_KEY, theme);
    if (uid) {
      window.localStorage.setItem(accountThemeKey(uid), theme);
    }
    window.localStorage.setItem(LEGACY_WINTER_KEY, theme === 'winter' ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export function applyThemeToDocument(theme: AppThemeId): void {
  if (typeof document === 'undefined') return;
  const meta = THEME_META[theme];
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle('light', meta.isLight);
  root.classList.toggle('dark', !meta.isLight);
  root.style.colorScheme = meta.isLight ? 'light' : 'dark';
  root.style.backgroundColor = meta.canvasBg;
}
