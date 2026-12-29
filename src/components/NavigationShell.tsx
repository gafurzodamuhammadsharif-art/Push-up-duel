import React from 'react';
import {
  Award,
  Home,
  Swords,
  User,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NavSection } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeBackdrop, ThemeHeaderGarland } from './ThemeDecorations';
import { THEME_META } from '../lib/themes';

export const NavigationShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    t,
    theme,
    activeNav,
    setActiveNav,
    offlineMode,
    exitOfflineMode,
    notifications,
    incomingInvites,
    friendRequestsIncoming,
  } = useApp();
  const themeMeta = THEME_META[theme];

  const alertCount =
    notifications.filter((n) => !n.read).length +
    incomingInvites.length +
    friendRequestsIncoming.length;

  // Strictly 4 primary navigation sections: Home, Duels, Ranking, Profile
  const navItems: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'arena', label: t.nav.arena, icon: Swords },
    { id: 'rankings', label: t.nav.rankings, icon: Award },
    { id: 'profile', label: t.nav.profile, icon: User },
  ];

  const isNavActive = (id: NavSection) => {
    if (id === 'home' && (activeNav === 'training' || activeNav === 'quest')) return true;
    if (id === 'profile' && activeNav === 'friends') return true;
    return activeNav === id;
  };

  return (
    <div
      className="relative min-h-screen text-[#F3F5F8] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: themeMeta.canvasBg }}
    >
      <ThemeBackdrop theme={theme} active={activeNav !== 'training'} />

      {/* Minimal Top Header */}
      <header
        className="sticky top-0 z-30 border-b border-white/[0.08] backdrop-blur-md transition-colors duration-300"
        style={{ backgroundColor: themeMeta.headerBg }}
      >
        <ThemeHeaderGarland theme={theme} />
        <div className="mx-auto flex h-13 max-w-6xl items-center justify-between gap-3 px-4 sm:h-15 sm:gap-6 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveNav('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0 text-left"
          >
            {t.brand}
          </button>

          {/* Desktop 4-tab Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveNav(item.id)}
                  className={`relative pb-1 pt-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-[#10B981] text-white'
                      : 'border-transparent text-[#8F96A8] hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.id === 'profile' && alertCount > 0 && (
                    <span
                      aria-label="Unread alerts"
                      className="absolute -right-2.5 top-0.5 h-2 w-2 rounded-full bg-[#F59E0B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Only contextual utility actions (language, notifications & settings live inside Profile) */}
          <div className="flex items-center gap-2 shrink-0">
            {offlineMode !== 'none' && (
              <button
                type="button"
                onClick={exitOfflineMode}
                aria-label={t.offline.exitOfflineBtn}
                title={t.offline.notSyncedStatus}
                className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-[#1A140B] px-2.5 text-xs font-semibold text-amber-200 hover:border-amber-400 whitespace-nowrap shrink-0"
              >
                <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                <span className="hidden sm:inline">{t.offline.exitOfflineBtn}</span>
              </button>
            )}

            <div className="hidden sm:block">
              <PWAInstallButton t={t} compact />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Viewport (no z-index so fixed z-50 modals & fullscreen camera sit above header/bottom nav) */}
      <main className="relative z-auto mx-auto w-full max-w-6xl flex-1 px-3.5 py-4 pb-24 sm:px-6 sm:py-5 md:pb-10">
        {children}
      </main>

      {/* Mobile 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0D111A]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="grid h-16 grid-cols-4 items-center px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors"
              >
                <span
                  className={`relative flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#10B981]/20 text-[#34D399]' : 'text-[#8F96A8]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.id === 'profile' && alertCount > 0 && (
                    <span
                      aria-label="Unread alerts"
                      className="absolute right-2.5 top-1 h-2 w-2 rounded-full bg-[#F59E0B]"
                    />
                  )}
                </span>
                <span
                  className={`max-w-full truncate text-[10px] font-semibold leading-tight whitespace-nowrap ${
                    active ? 'text-[#34D399]' : 'text-[#8F96A8]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
