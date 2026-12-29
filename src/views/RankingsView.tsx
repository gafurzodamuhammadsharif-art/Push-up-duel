import React, { useEffect, useMemo, useState } from 'react';
import { Award, Medal, Shield, Users, WifiOff } from 'lucide-react';
import { AthleteProfileModal } from '../components/AthleteProfileModal';
import { CollectibleArtwork } from '../components/CollectibleArtwork';
import { useApp } from '../context/AppContext';
import { COLLECTIBLE_CATALOG } from '../lib/collectibles';
import { resolveMediaUrl } from '../lib/mediaAssets';
import { auth } from '../lib/firebase';
import {
  calculateXpFromRecords,
  EXERCISE_ORDER,
  getLocalDateKey,
  LEAGUE_TIERS,
  type ExerciseType,
} from '../lib/competition';
import type { AthleteRating } from '../types/app';

export const RankingsView: React.FC = () => {
  const {
    t,
    profile,
    athleteRating,
    exerciseRecords,
    trainingSessions,
    globalLeaderboard,
    friendsLeaderboard,
    weeklyLeaderboard,
    teams,
    teamStats,
    rankingsNavIntent,
    openFriendsSection,
    refreshServerData,
    isOnline,
    offlineMode,
    exitOfflineMode,
  } = useApp();

  const [mainTab, setMainTab] = useState<'rank' | 'reps' | 'guilds'>(
    () => rankingsNavIntent?.tab ?? 'rank'
  );
  const lastRankingsIntentRef = React.useRef<number>(0);

  useEffect(() => {
    if (!rankingsNavIntent || rankingsNavIntent.seq === lastRankingsIntentRef.current) return;
    lastRankingsIntentRef.current = rankingsNavIntent.seq;
    setMainTab(rankingsNavIntent.tab);
  }, [rankingsNavIntent]);
  const [rankScope, setRankScope] = useState<'global' | 'friends' | 'weekly'>('global');
  const [repsFilter, setRepsFilter] = useState<ExerciseType | 'level'>('pushups');
  const [repsPeriod, setRepsPeriod] = useState<'today' | 'all'>('today');
  const [serverRepsRows, setServerRepsRows] = useState<AthleteRating[]>([]);
  const [repsLoading, setRepsLoading] = useState(false);
  const [inspectUid, setInspectUid] = useState<string | null>(null);

  useEffect(() => {
    if (mainTab !== 'reps') return;
    if (!isOnline || offlineMode !== 'none') {
      setRepsLoading(false);
      return;
    }
    let cancelled = false;
    setRepsLoading(true);
    const load = async () => {
      try {
        const headers = new Headers();
        if (auth.currentUser) {
          const token = await auth.currentUser.getIdToken();
          headers.set('Authorization', `Bearer ${token}`);
        }
        const url =
          repsFilter === 'level'
            ? '/api/leaderboards?scope=level'
            : `/api/leaderboards?scope=reps&exercise=${encodeURIComponent(repsFilter)}&period=${repsPeriod}`;
        const res = await fetch(url, { headers });
        if (!res.ok) return;
        const data = (await res.json()) as { entries: AthleteRating[] };
        if (!cancelled) {
          setServerRepsRows(data.entries || []);
        }
      } catch {
        // offline fallback handled gracefully
      } finally {
        if (!cancelled) setRepsLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [mainTab, repsFilter, repsPeriod, isOnline, offlineMode]);

  const repsRows = useMemo(() => {
    if (repsFilter !== 'level') return serverRepsRows;
    const merged = new Map<string, AthleteRating>();
    for (const e of serverRepsRows) {
      merged.set(e.uid, e);
    }
    for (const g of globalLeaderboard) {
      const prev = merged.get(g.uid);
      if (!prev) {
        merged.set(g.uid, g);
      } else {
        const bestXp = Math.max(Number(prev.xp ?? 0), Number(g.xp ?? 0));
        const bestLevel = Math.max(Number(prev.level ?? 1), Number(g.level ?? 1));
        merged.set(g.uid, {
          ...prev,
          xp: bestXp,
          level: bestLevel,
          photoURL: prev.photoURL || g.photoURL,
          displayName: prev.displayName || g.displayName,
        });
      }
    }
    return Array.from(merged.values()).sort(
      (a, b) => (b.xp ?? 0) - (a.xp ?? 0) || (b.level ?? 1) - (a.level ?? 1) || b.rating - a.rating
    );
  }, [repsFilter, serverRepsRows, globalLeaderboard]);

  const xpSummary = useMemo(
    () =>
      calculateXpFromRecords({
        records: exerciseRecords.map((r) => ({
          exercise: r.exercise,
          totalVerifiedReps: r.totalVerifiedReps,
        })),
        matchesPlayed: athleteRating?.matchesPlayed ?? 0,
        matchesWon: athleteRating?.wins ?? 0,
        serverXp: athleteRating?.xp,
      }),
    [exerciseRecords, athleteRating?.matchesPlayed, athleteRating?.wins, athleteRating?.xp]
  );

  const myTodayRepsForExercise = useMemo(() => {
    if (repsFilter === 'level') return 0;
    const todayKey = getLocalDateKey(Date.now());
    return trainingSessions
      .filter(
        (s) =>
          s.verified &&
          s.exercise === repsFilter &&
          getLocalDateKey(s.createdAtMs) === todayKey
      )
      .reduce((acc, s) => acc + s.reps, 0);
  }, [trainingSessions, repsFilter]);

  const myTotalRepsForExercise = useMemo(() => {
    if (repsFilter === 'level') return 0;
    const rec = exerciseRecords.find((r) => r.exercise === repsFilter);
    return rec?.totalVerifiedReps ?? 0;
  }, [exerciseRecords, repsFilter]);

  const rankEntries =
    rankScope === 'friends'
      ? friendsLeaderboard
      : rankScope === 'weekly'
        ? weeklyLeaderboard
        : globalLeaderboard;

  const myRankIndex = rankEntries.findIndex((e) => e.uid === profile?.uid);
  const myRepsRankIndex = repsRows.findIndex((e) => e.uid === profile?.uid);

  const myPinnedMetric =
    mainTab === 'rank'
      ? rankScope === 'weekly'
        ? athleteRating?.weeklyReps ?? 0
        : athleteRating?.rating ?? 1000
      : repsFilter === 'level'
        ? xpSummary.level
        : repsPeriod === 'today'
          ? myTodayRepsForExercise
          : myTotalRepsForExercise;

  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
      const sa = teamStats[a.id]?.totalRating ?? 0;
      const sb = teamStats[b.id]?.totalRating ?? 0;
      return sb - sa;
    });
  }, [teams, teamStats]);

  const renderAvatar = (entry: { displayName: string; username: string; photoURL?: string }) => {
    const initials = (entry.displayName || entry.username || 'A').slice(0, 2).toUpperCase();
    const resolved = resolveMediaUrl(entry.photoURL);
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] overflow-hidden">
        {resolved ? (
          <img
            src={resolved}
            alt={entry.displayName}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-xs font-bold text-white">{initials}</span>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">{t.rankings.title}</h1>
          <p className="mt-1 text-xs sm:text-sm text-[#8F96A8]">{t.rankings.subtitle}</p>
        </div>
      </div>

      {(offlineMode !== 'none' || !isOnline) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-[#1A140B] px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{t.offline.rankingsOfflineNotice}</span>
          </div>
          {offlineMode !== 'none' && (
            <button
              type="button"
              onClick={exitOfflineMode}
              className="min-h-[34px] rounded-full border border-amber-400/50 bg-[#0A0D12]/60 px-3.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/15 whitespace-nowrap"
            >
              {t.offline.exitOfflineBtn}
            </button>
          )}
        </div>
      )}

      {/* 3-Tab Segmented Control (Guaranteed single line with whitespace-nowrap) */}
      <div className="grid grid-cols-3 rounded-2xl border border-white/[0.08] bg-[#0E131D] p-1 gap-1">
        <button
          type="button"
          onClick={() => setMainTab('rank')}
          className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
            mainTab === 'rank'
              ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/35'
              : 'text-[#8F96A8] hover:text-white border border-transparent'
          }`}
        >
          <Medal className="h-4 w-4 shrink-0" />
          <span>{t.rankings.rankTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('reps')}
          className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
            mainTab === 'reps'
              ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/35'
              : 'text-[#8F96A8] hover:text-white border border-transparent'
          }`}
        >
          <Award className="h-4 w-4 shrink-0" />
          <span>{t.rankings.repsTab}</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('guilds')}
          className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl px-2 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
            mainTab === 'guilds'
              ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/35'
              : 'text-[#8F96A8] hover:text-white border border-transparent'
          }`}
        >
          <Shield className="h-4 w-4 shrink-0" />
          <span>{t.rankings.guildsTab}</span>
        </button>
      </div>

      {/* Horizontal Filter Chips */}
      {mainTab === 'rank' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: 'global', label: t.rankings.globalTab },
              { id: 'friends', label: t.rankings.friendsTab },
              { id: 'weekly', label: t.rankings.weeklyTab },
            ] as const
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setRankScope(chip.id);
                if (isOnline && offlineMode === 'none') void refreshServerData();
              }}
              className={`min-h-[40px] rounded-full border px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                rankScope === chip.id
                  ? 'border-[#38BDF8] bg-[#112433] text-[#38BDF8]'
                  : 'border-white/10 bg-[#121722] text-[#CBD5E1] hover:border-white/25'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      )}

      {mainTab === 'reps' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {EXERCISE_ORDER.map((ex) => {
              const active = repsFilter === ex;
              return (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setRepsFilter(ex)}
                  className={`min-h-[40px] rounded-full border px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-[#38BDF8] bg-[#112433] text-[#38BDF8]'
                      : 'border-white/10 bg-[#121722] text-[#CBD5E1] hover:border-white/25'
                  }`}
                >
                  {t.exercises[ex].name}
                  {active && repsPeriod === 'today' ? ` · ${t.rankings.todayTag}` : ''}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setRepsFilter('level');
                if (isOnline && offlineMode === 'none') void refreshServerData();
              }}
              className={`min-h-[40px] rounded-full border px-4 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                repsFilter === 'level'
                  ? 'border-[#38BDF8] bg-[#112433] text-[#38BDF8]'
                  : 'border-white/10 bg-[#121722] text-[#CBD5E1] hover:border-white/25'
              }`}
            >
              {t.rankings.levelChip}
            </button>
          </div>

          {repsFilter !== 'level' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRepsPeriod('today')}
                className={`min-h-[34px] rounded-full px-3 text-xs font-semibold whitespace-nowrap ${
                  repsPeriod === 'today'
                    ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                    : 'bg-[#121722] text-[#8F96A8]'
                }`}
              >
                {t.rankings.todayTag}
              </button>
              <button
                type="button"
                onClick={() => setRepsPeriod('all')}
                className={`min-h-[34px] rounded-full px-3 text-xs font-semibold whitespace-nowrap ${
                  repsPeriod === 'all'
                    ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                    : 'bg-[#121722] text-[#8F96A8]'
                }`}
              >
                {t.home.totalWord}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Pinned "You" Card */}
      {mainTab !== 'guilds' && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#1A171C] px-4 py-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="min-w-[28px] text-center font-mono-tabular text-sm font-bold text-[#38BDF8] shrink-0">
              {mainTab === 'rank'
                ? myRankIndex >= 0
                  ? myRankIndex + 1
                  : '—'
                : repsFilter === 'level'
                  ? myRepsRankIndex >= 0
                    ? myRepsRankIndex + 1
                    : '—'
                  : myRepsRankIndex >= 0 && myPinnedMetric > 0
                    ? myRepsRankIndex + 1
                    : '—'}
            </span>
            <p className="text-sm text-[#E2E8F0] truncate">
              <strong className="font-bold text-white">{t.rankings.youLabel}</strong>
              {' · '}
              {mainTab === 'reps' && repsFilter === 'level'
                ? `${t.rankings.levelPrefix} ${xpSummary.level}`
                : mainTab === 'reps' && repsPeriod === 'today' && myPinnedMetric === 0
                  ? t.rankings.noRepsToday
                  : `${t.rankings.levelPrefix} ${xpSummary.level} · ${t.leagues[athleteRating?.league ?? 'Bronze']}`}
            </p>
          </div>
          {repsFilter === 'level' && mainTab === 'reps' ? (
            <div className="text-right shrink-0">
              <p className="font-mono-tabular text-lg font-bold text-[#38BDF8] leading-none">
                {xpSummary.level}
              </p>
              <p className="text-[9px] font-bold tracking-wider text-[#8F96A8] mt-1">
                {t.rankings.levelColLabel}
              </p>
            </div>
          ) : myPinnedMetric > 0 || mainTab === 'rank' ? (
            <div className="text-right shrink-0">
              <p className="font-mono-tabular text-lg font-bold text-[#38BDF8] leading-none">
                {myPinnedMetric}
              </p>
              <p className="text-[9px] font-bold tracking-wider text-[#8F96A8] mt-1 uppercase">
                {mainTab === 'rank'
                  ? rankScope === 'weekly'
                    ? t.common.repsShort
                    : t.competitions.eloUnit
                  : t.common.repsShort}
              </p>
            </div>
          ) : null}
        </div>
      )}

      {/* Leaderboard List Cards */}
      {mainTab === 'rank' && (
        <div className="space-y-2.5">
          {rankEntries.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-8 text-center text-sm text-[#8F96A8]">
              {t.rankings.emptyLeaderboard}
            </div>
          ) : (
            rankEntries.map((entry, idx) => {
              const isMe = entry.uid === profile?.uid;
              const val = rankScope === 'weekly' ? entry.weeklyReps : entry.rating;
              const eqDef = entry.equippedCollectible
                ? COLLECTIBLE_CATALOG.find((c) => c.id === entry.equippedCollectible) || null
                : null;
              return (
                <button
                  type="button"
                  key={entry.uid}
                  onClick={() => setInspectUid(entry.uid)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors hover:border-white/25 ${
                    isMe
                      ? 'border-[#F59E0B]/40 bg-[#1A171C]'
                      : 'border-white/[0.08] bg-[#121722]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-7 text-center font-mono-tabular text-sm font-bold text-[#38BDF8] shrink-0">
                      {idx + 1}
                    </span>
                    {renderAvatar(entry)}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm sm:text-base font-bold text-white truncate">
                          {entry.displayName}
                        </p>
                        {eqDef && (
                          <CollectibleArtwork
                            id={eqDef.id}
                            rarity={eqDef.rarity}
                            className="h-5 w-5 rounded-md shrink-0"
                          />
                        )}
                      </div>
                      <p className="text-xs text-[#8F96A8] truncate">
                        {t.rankings.levelPrefix} {entry.level ?? 1} · {t.leagues[entry.league]} ·{' '}
                        <span className="font-mono-tabular">
                          {entry.wins}/{entry.losses}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tabular text-xl font-bold text-[#38BDF8] leading-none">
                      {val}
                    </p>
                    <p className="text-[9px] font-bold tracking-wider text-[#8F96A8] mt-1 uppercase">
                      {rankScope === 'weekly' ? t.common.repsShort : t.competitions.eloUnit}
                    </p>
                  </div>
                </button>
              );
            })
          )}

          {/* Compact League Ladder */}
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 mt-4 space-y-3">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-white">{t.rankings.leagueLadderTitle}</h2>
              <p className="text-xs text-[#8F96A8] leading-relaxed">
                {t.rankings.eloStarterHint}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {LEAGUE_TIERS.map((tier) => {
                const isCurrent = (athleteRating?.league ?? 'Bronze') === tier.tier;
                return (
                  <div
                    key={tier.tier}
                    className={`rounded-2xl border p-3 ${
                      isCurrent
                        ? 'border-[#38BDF8] bg-[#112433]'
                        : 'border-white/[0.08] bg-[#0E131D]'
                    }`}
                  >
                    <p className="text-xs font-bold text-white">{t.leagues[tier.tier]}</p>
                    <p className="mt-1 font-mono-tabular text-[11px] text-[#8F96A8]">
                      {tier.maxRating ? `${tier.minRating}–${tier.maxRating}` : `${tier.minRating}+`}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {mainTab === 'reps' && (
        <div className="space-y-2.5">
          {repsLoading ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-8 text-center text-sm text-[#8F96A8]">
              {t.common.loading}
            </div>
          ) : repsRows.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-8 text-center text-sm text-[#8F96A8]">
              {t.rankings.emptyLeaderboard}
            </div>
          ) : (
            repsRows.map((entry, idx) => {
              const isMe = entry.uid === profile?.uid;
              if (repsFilter === 'level') {
                return (
                  <button
                    type="button"
                    key={entry.uid}
                    onClick={() => setInspectUid(entry.uid)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors hover:border-white/25 ${
                      isMe
                        ? 'border-[#F59E0B]/40 bg-[#1A171C]'
                        : 'border-white/[0.08] bg-[#121722]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-7 text-center font-mono-tabular text-sm font-bold text-[#38BDF8] shrink-0">
                        {idx + 1}
                      </span>
                      {renderAvatar(entry)}
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold text-white truncate">
                          {entry.displayName}
                        </p>
                        <p className="font-mono-tabular text-xs text-[#8F96A8] truncate">
                          {(entry.xp ?? 0).toLocaleString()} {t.quest.xpLabel}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular text-xl font-bold text-[#38BDF8] leading-none">
                        {entry.level ?? 1}
                      </p>
                      <p className="text-[9px] font-bold tracking-wider text-[#8F96A8] mt-1">
                        {t.rankings.levelColLabel}
                      </p>
                    </div>
                  </button>
                );
              }

              const val =
                repsPeriod === 'today'
                  ? entry.todayReps?.[repsFilter] ?? 0
                  : entry.exerciseReps?.[repsFilter] ?? 0;
              return (
                <button
                  type="button"
                  key={entry.uid}
                  onClick={() => setInspectUid(entry.uid)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors hover:border-white/25 ${
                    isMe
                      ? 'border-[#F59E0B]/40 bg-[#1A171C]'
                      : 'border-white/[0.08] bg-[#121722]'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-7 text-center font-mono-tabular text-sm font-bold text-[#38BDF8] shrink-0">
                      {idx + 1}
                    </span>
                    {renderAvatar(entry)}
                    <div className="min-w-0">
                      <p className="text-sm sm:text-base font-bold text-white truncate">
                        {entry.displayName}
                      </p>
                      <p className="text-xs text-[#8F96A8] truncate">
                        {t.rankings.levelPrefix} {entry.level ?? 1} · {t.leagues[entry.league]}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xl font-bold text-[#38BDF8] shrink-0">
                    {val}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {mainTab === 'guilds' && (
        <div className="space-y-3">
          {sortedTeams.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-8 text-center space-y-4">
              <p className="text-sm text-[#8F96A8]">{t.friends.noTeamsYet}</p>
              <button
                type="button"
                onClick={() =>
                  openFriendsSection('teams', {
                    focusCreateTeam: true,
                    standaloneGuilds: true,
                    returnTo: 'rankings',
                  })
                }
                className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#10B981] px-5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
              >
                <Users className="h-4 w-4" />
                <span>{t.rankings.manageTeamsCta}</span>
              </button>
            </div>
          ) : (
            <>
              {sortedTeams.map((team, idx) => {
                const stats = teamStats[team.id];
                return (
                  <div
                    key={team.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121722] px-4 py-3.5"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-7 text-center font-mono-tabular text-sm font-bold text-[#38BDF8] shrink-0">
                        {idx + 1}
                      </span>
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] font-mono-tabular text-xs font-bold text-[#34D399]">
                        [{team.tag}]
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold text-white truncate">
                          {team.name}
                        </p>
                        <p className="text-xs text-[#8F96A8]">
                          {team.memberCount} {t.friends.membersCount} · {stats?.weeklyReps ?? 0}{' '}
                          {t.common.repsShort}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xl font-bold text-[#38BDF8] shrink-0">
                      {stats?.totalRating ?? 0}
                    </span>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  openFriendsSection('teams', {
                    focusCreateTeam: true,
                    standaloneGuilds: true,
                    returnTo: 'rankings',
                  })
                }
                className="min-h-[44px] w-full rounded-full border border-white/15 bg-[#121722] px-4 text-sm font-semibold text-white hover:border-white/30"
              >
                {t.rankings.manageTeamsCta}
              </button>
            </>
          )}
        </div>
      )}

      <AthleteProfileModal uid={inspectUid} onClose={() => setInspectUid(null)} />
    </div>
  );
};
