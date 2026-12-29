import type { AppThemeId } from './themes';
import { isValidAppTheme } from './themes';

export interface RecentAccountEntry {
  uid: string;
  email: string;
  displayName: string;
  username: string;
  photoURL?: string;
  provider: 'google' | 'email';
  preferredTheme?: AppThemeId;
  lastUsedAtMs: number;
}

export interface AccountSwitchHint {
  email?: string;
  provider: 'google' | 'email' | 'any';
  preferredTheme?: AppThemeId;
}

const RECENT_ACCOUNTS_KEY = 'pushup_duel_recent_accounts_v1';
const SWITCH_HINT_KEY = 'pushup_duel_switch_hint_v1';
const MAX_RECENT_ACCOUNTS = 6;

export function readRecentAccounts(): RecentAccountEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is RecentAccountEntry =>
          Boolean(item) &&
          typeof item.uid === 'string' &&
          typeof item.email === 'string' &&
          typeof item.displayName === 'string' &&
          typeof item.username === 'string' &&
          (item.provider === 'google' || item.provider === 'email')
      )
      .map((item) => ({
        ...item,
        preferredTheme: isValidAppTheme(item.preferredTheme) ? item.preferredTheme : undefined,
      }))
      .sort((a, b) => (b.lastUsedAtMs || 0) - (a.lastUsedAtMs || 0))
      .slice(0, MAX_RECENT_ACCOUNTS);
  } catch {
    return [];
  }
}

export function upsertRecentAccount(entry: RecentAccountEntry): RecentAccountEntry[] {
  if (typeof window === 'undefined') return [];
  const current = readRecentAccounts();
  const next = [
    entry,
    ...current.filter((a) => a.uid !== entry.uid),
  ].slice(0, MAX_RECENT_ACCOUNTS);
  try {
    window.localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeRecentAccount(uid: string): RecentAccountEntry[] {
  if (typeof window === 'undefined') return [];
  const next = readRecentAccounts().filter((a) => a.uid !== uid);
  try {
    window.localStorage.setItem(RECENT_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function saveAccountSwitchHint(hint: AccountSwitchHint): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SWITCH_HINT_KEY, JSON.stringify(hint));
  } catch {
    // ignore storage errors
  }
}

export function consumeAccountSwitchHint(): AccountSwitchHint | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(SWITCH_HINT_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(SWITCH_HINT_KEY);
    const parsed = JSON.parse(raw) as AccountSwitchHint;
    if (!parsed || (parsed.provider !== 'google' && parsed.provider !== 'email' && parsed.provider !== 'any')) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
