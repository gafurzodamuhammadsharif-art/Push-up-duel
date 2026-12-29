/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Award, RefreshCw, Sparkles, Swords, X } from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CollectibleArtwork } from './components/CollectibleArtwork';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NavigationShell } from './components/NavigationShell';
import { OfflineBanner } from './components/OfflineBanner';
import { AppProvider, useApp } from './context/AppContext';
import { COLLECTIBLE_CATALOG } from './lib/collectibles';
import { ArenaView } from './views/ArenaView';
import { FriendsView } from './views/FriendsView';
import { HomeView } from './views/HomeView';
import { ProfileView } from './views/ProfileView';
import { QuestView } from './views/QuestView';
import { RankingsView } from './views/RankingsView';
import { TrainingView } from './views/TrainingView';

const AppRouter: React.FC = () => {
  const { authReady, firebaseUser, profile, profileLoading, offlineMode, activeNav, t } = useApp();

  if (!authReady && offlineMode === 'none') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0A0D12] text-[#F3F5F8]">
        <span className="font-display text-2xl font-bold tracking-wider text-white">
          {t.brand}
        </span>
        <div className="flex items-center gap-2.5 text-xs text-[#8F96A8]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#34D399]" />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  const canEnterOffline = offlineMode !== 'none' && Boolean(profile);
  const canEnterOnline = Boolean(firebaseUser && firebaseUser.emailVerified && !profileLoading && profile);

  if (!canEnterOffline && !canEnterOnline) {
    return <AuthGate />;
  }

  return (
    <NavigationShell>
      {activeNav === 'home' && <HomeView />}
      {activeNav === 'quest' && <QuestView />}
      {activeNav === 'training' && <TrainingView />}
      {activeNav === 'arena' && <ArenaView />}
      {activeNav === 'rankings' && <RankingsView />}
      {activeNav === 'friends' && <FriendsView />}
      {activeNav === 'profile' && <ProfileView />}
    </NavigationShell>
  );
};

const GlobalCelebrationToast: React.FC = () => {
  const {
    t,
    activeNav,
    setActiveNav,
    levelUpEvent,
    dismissLevelUpEvent,
    newCollectibles,
    dismissNewCollectibles,
    incomingInvites,
    respondMatchInvite,
    inviteOutcome,
    clearInviteOutcome,
    joinMatchmaking,
  } = useApp();

  const topInvite = activeNav !== 'arena' ? incomingInvites[0] : undefined;
  const showOutcome = activeNav !== 'arena' ? inviteOutcome : null;

  if (!levelUpEvent && newCollectibles.length === 0 && !topInvite && !showOutcome) return null;

  return (
    <div className="fixed bottom-24 right-4 left-4 sm:left-auto sm:w-96 z-50 space-y-2.5 pointer-events-none">
      {topInvite && (
        <div className="pointer-events-auto rounded-2xl border border-[#F59E0B]/50 bg-[#1B1712] p-4 shadow-2xl space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#FBBF24]">
              <Swords className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FBBF24]">
                {t.arena.incomingDuelToast}
              </p>
              <p className="text-sm font-bold text-white truncate mt-0.5">
                @{topInvite.fromUsername} · {t.exercises[topInvite.exercise].name}
              </p>
              <p className="text-xs text-[#CBD5E1]">
                {t.arena.formats[topInvite.format]}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                respondMatchInvite(topInvite.inviteId, true);
                setActiveNav('arena');
              }}
              className="flex-1 min-h-[38px] rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#059669]"
            >
              {t.arena.acceptInvite}
            </button>
            <button
              type="button"
              onClick={() => respondMatchInvite(topInvite.inviteId, false)}
              className="flex-1 min-h-[38px] rounded-full border border-white/15 bg-[#0E131D] px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white"
            >
              {t.arena.rejectInvite}
            </button>
          </div>
        </div>
      )}

      {showOutcome && (
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-[#121722] p-4 shadow-2xl space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">
                {showOutcome.status === 'rejected'
                  ? t.arena.inviteRejectedTitle
                  : showOutcome.status === 'expired'
                    ? t.arena.inviteExpiredTitle
                    : t.arena.matchCancelledTitle}
              </p>
              <p className="text-xs text-[#34D399] mt-0.5">{t.arena.noRatingChangeNote}</p>
            </div>
            <button
              type="button"
              onClick={clearInviteOutcome}
              aria-label={t.common.close}
              className="text-[#8F96A8] hover:text-white p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const ex = showOutcome.exercise;
              const fmt = showOutcome.format;
              clearInviteOutcome();
              setActiveNav('arena');
              joinMatchmaking(ex, fmt);
            }}
            className="w-full min-h-[38px] rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#059669]"
          >
            {t.arena.findAnotherPlayer}
          </button>
        </div>
      )}

      {levelUpEvent && (
        <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#F59E0B]/50 bg-[#1B1712] p-4 shadow-2xl">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/20 text-[#FBBF24]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FBBF24]">
              {t.levels.levelUpTitle}
            </p>
            <p className="text-sm font-bold text-white mt-0.5">
              {t.quest.levelShort} {levelUpEvent.from} → {t.quest.levelShort} {levelUpEvent.to}
            </p>
            <p className="text-xs text-[#CBD5E1] mt-0.5">{t.levels.levelUpBody}</p>
          </div>
          <button
            type="button"
            onClick={dismissLevelUpEvent}
            aria-label={t.common.close}
            className="text-[#8F96A8] hover:text-white p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {newCollectibles.length > 0 && (
        <div className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-[#10B981]/50 bg-[#0E241C] p-4 shadow-2xl">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981]/20 text-[#34D399]">
            <Award className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#34D399]">
              {t.collectibles.unlockedBanner}
            </p>
            <div className="flex flex-wrap gap-2">
              {newCollectibles.map((cid) => {
                const def = COLLECTIBLE_CATALOG.find((c) => c.id === cid);
                if (!def) return null;
                return (
                  <div key={cid} className="flex items-center gap-2">
                    <CollectibleArtwork id={def.id} rarity={def.rarity} className="h-7 w-7" />
                    <span className="text-xs font-bold text-white">
                      {t.collectibles.items[cid]?.name || cid}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={dismissNewCollectibles}
            aria-label={t.common.close}
            className="text-[#8F96A8] hover:text-white p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
        <GlobalCelebrationToast />
        <OfflineBannerWrapper />
      </AppProvider>
    </ErrorBoundary>
  );
}

const OfflineBannerWrapper: React.FC = () => {
  return <OfflineBanner />;
};
