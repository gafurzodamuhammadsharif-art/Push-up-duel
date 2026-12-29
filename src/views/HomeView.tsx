import React, { useMemo, useState } from 'react';
import { Award, ChevronRight, Flame, Lock, Map, Play, Shield, Snowflake, Target, Users, WifiOff, Zap } from 'lucide-react';
import { AthleteProfileModal } from '../components/AthleteProfileModal';
import { CollectibleArtwork } from '../components/CollectibleArtwork';
import {
  DuelEmblem,
  EXERCISE_PALETTE,
  ExerciseSilhouetteIcon,
  QuestStageEmblem,
} from '../components/ExerciseIcons';
import { ThemeCardAccent, ThemeSeasonAccent } from '../components/ThemeDecorations';
import { THEME_META } from '../lib/themes';
import { useApp } from '../context/AppContext';
import {
  COLLECTIBLE_CATALOG,
  getCollectibleProgress,
  RARITY_STYLE,
  type AthleteUnlockStats,
} from '../lib/collectibles';
import {
  calculateStreakAndWeekCalendar,
  calculateXpFromRecords,
  computeAthleteMissions,
  computeQuestProgress,
  EXERCISE_ORDER,
  getLevelTierStyle,
  getLocalDateKey,
  XP_PER_UNIT,
  type ExerciseType,
} from '../lib/competition';

export const HomeView: React.FC = () => {
  const {
    t,
    theme,
    profile,
    athleteRating,
    exerciseRecords,
    trainingSessions,
    friendships,
    friendsLeaderboard,
    dailyGoalReps,
    setActiveNav,
    openFriendsSection,
    openProfileSection,
    startTrainingFor,
    startQuickMatch,
    offlineMode,
    pendingSyncCount,
    exitOfflineMode,
  } = useApp();
  const [inspectUid, setInspectUid] = useState<string | null>(null);

  const rating = athleteRating?.rating ?? 1000;
  const league = athleteRating?.league ?? 'Bronze';
  const wins = athleteRating?.wins ?? 0;
  const losses = athleteRating?.losses ?? 0;

  const streak = useMemo(
    () => calculateStreakAndWeekCalendar(trainingSessions.map((s) => s.createdAtMs)),
    [trainingSessions]
  );

  const todayTotalReps = useMemo(() => {
    const todayKey = getLocalDateKey(Date.now());
    return trainingSessions
      .filter((s) => s.verified && getLocalDateKey(s.createdAtMs) === todayKey)
      .reduce((acc, s) => acc + s.reps, 0);
  }, [trainingSessions]);

  const dailyGoalPct = Math.min(100, Math.round((todayTotalReps / Math.max(1, dailyGoalReps)) * 100));

  const verifiedByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps;
    }
    return map;
  }, [exerciseRecords]);

  const totalByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps + r.totalManualReps;
    }
    return map;
  }, [exerciseRecords]);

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

  const levelStyle = getLevelTierStyle(xpSummary.level);
  const equippedDef = useMemo(() => {
    const eqId = athleteRating?.equippedCollectible ?? profile?.equippedCollectible;
    return eqId ? COLLECTIBLE_CATALOG.find((c) => c.id === eqId) || null : null;
  }, [athleteRating?.equippedCollectible, profile?.equippedCollectible]);

  const questSummary = useMemo(
    () => computeQuestProgress(verifiedByExercise),
    [verifiedByExercise]
  );

  const missions = useMemo(() => {
    const highFormCount = trainingSessions.filter(
      (s) => s.verified && s.avgFormScore >= 90
    ).length;
    const weeklyReps = athleteRating?.weeklyReps ?? todayTotalReps;
    return computeAthleteMissions({
      todayVerifiedReps: todayTotalReps,
      dailyGoalReps,
      weeklyVerifiedReps: weeklyReps,
      highFormSessionsCount: highFormCount,
      streakDays: streak.bestStreak,
      wins,
      completedQuestStages: questSummary.completedCount,
      verifiedByExercise,
    });
  }, [
    trainingSessions,
    athleteRating?.weeklyReps,
    todayTotalReps,
    dailyGoalReps,
    streak.bestStreak,
    wins,
    questSummary.completedCount,
    verifiedByExercise,
  ]);

  const currentStage = questSummary.currentStage;
  const stageMeta = t.quest.stages[currentStage.stageNumber] ?? {
    title: t.exercises[currentStage.exercise].name,
    subtitle: `${currentStage.targetReps} ${t.exercises[currentStage.exercise].unit}`,
  };

  const featuredWinterArtifacts = useMemo(() => {
    const verifiedSessions = trainingSessions.filter((s) => s.verified).length;
    const highFormSessions = trainingSessions.filter(
      (s) => s.verified && s.avgFormScore >= 90
    ).length;
    const totalVerifiedReps = EXERCISE_ORDER.reduce(
      (sum, ex) => sum + (verifiedByExercise[ex] ?? 0),
      0
    );
    const unlockStats: AthleteUnlockStats = {
      verifiedSessions: Math.max(verifiedSessions, athleteRating?.verifiedSessions ?? 0),
      verifiedReps: Math.max(totalVerifiedReps, profile?.verifiedReps ?? 0),
      bestStreak: Math.max(streak.bestStreak, athleteRating?.bestStreak ?? 0),
      highFormSessions: Math.max(highFormSessions, athleteRating?.highFormSessions ?? 0),
      wins,
      level: xpSummary.level,
      questStages: questSummary.completedCount,
      league,
    };
    const ids = ['frostfang_dagger', 'glacial_battleaxe', 'cryo_crown_emblem'];
    return ids
      .map((id) => COLLECTIBLE_CATALOG.find((c) => c.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .map((item) => {
        const prog = getCollectibleProgress(item, unlockStats);
        const unlocked = prog.unlocked || (athleteRating?.collectibles || []).includes(item.id);
        return { item, prog, unlocked };
      });
  }, [
    trainingSessions,
    exerciseRecords,
    verifiedByExercise,
    athleteRating,
    profile?.verifiedReps,
    streak.bestStreak,
    wins,
    xpSummary.level,
    questSummary.completedCount,
    league,
  ]);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {equippedDef && (
            <CollectibleArtwork
              id={equippedDef.id}
              rarity={equippedDef.rarity}
              className="h-12 w-12 shrink-0"
            />
          )}
          <div className="space-y-1 min-w-0">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white truncate">
              {t.home.greetingPrefix}, {profile?.displayName}
            </h1>
            <p className="text-sm sm:text-base text-[#8F96A8]">{t.home.greetingSub}</p>
            <ThemeSeasonAccent theme={theme} label={t.profile.themes[theme].badge} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3.5 text-xs sm:text-sm text-[#8F96A8] font-mono-tabular">
          <span
            className="rounded-full border px-2.5 py-0.5 text-xs font-bold"
            style={{
              borderColor: `${levelStyle.accentHex}55`,
              color: levelStyle.accentHex,
            }}
          >
            {t.quest.levelShort} {xpSummary.level} · {t.levels.tiers[xpSummary.tierKey]}
          </span>
          <span>
            {t.home.ratingPoints} <strong className="text-white">{rating}</strong>
          </span>
          <span className="text-[#38BDF8] font-semibold">{t.leagues[league]}</span>
          <button
            type="button"
            onClick={() => openProfileSection('hero')}
            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 text-xs font-bold text-[#38BDF8] transition-colors hover:bg-[#38BDF8]/20 whitespace-nowrap"
          >
            <span>{t.hero3d.shortTitle}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Offline / Sync Notice */}
      {(offlineMode !== 'none' || pendingSyncCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-[#1A140B] px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              {offlineMode !== 'none' ? t.offline.notSyncedStatus : t.offline.pendingSyncBadge}
              {pendingSyncCount > 0 ? ` · ${t.offline.pendingSyncCount}: ${pendingSyncCount}` : ''}
            </span>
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

      {/* Responsive 2-Column Layout on Desktop, Natural Single Scroll Stack on Mobile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Streak + Daily Goal + Duel + Quest */}
        <div className="space-y-6 lg:col-span-7">
          {/* Streak, 7-Day Calendar & Today's Daily Goal */}
          <section
            className={`relative rounded-3xl border p-5 space-y-4 transition-colors duration-300 ${THEME_META[theme].cardBorderClass} ${THEME_META[theme].cardBgClass}`}
          >
            <ThemeCardAccent theme={theme} />
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#F59E0B]/25 bg-[#0E131D]">
                  <Flame
                    className={`h-6 w-6 ${
                      streak.currentStreak > 0 ? 'text-[#F59E0B]' : 'text-[#64748B]'
                    }`}
                  />
                </div>
                <p className="text-2xl font-bold text-white tabular-nums">
                  {streak.currentStreak} {t.home.daysStreak}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono-tabular text-xl font-bold text-[#F59E0B]">
                  {streak.bestStreak}
                </p>
                <p className="text-[11px] font-medium text-[#8F96A8]">{t.home.bestRecord}</p>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {streak.last7Days.map((day) => (
                <div key={day.dateKey} className="flex justify-center">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-full font-mono-tabular text-sm font-bold transition-colors ${
                      day.isToday && day.active
                        ? 'border-2 border-white bg-[#F59E0B] text-[#1A1205]'
                        : day.isToday
                          ? 'border-2 border-white/80 bg-[#0E131D] text-white'
                          : day.active
                            ? 'border border-[#F59E0B]/70 bg-[#F59E0B]/20 text-[#FBBF24]'
                            : 'bg-white/[0.04] text-[#8F96A8]'
                    }`}
                  >
                    {day.dayNumber}
                  </span>
                </div>
              ))}
            </div>

            {/* Today's Verified Daily Goal Bar */}
            <div className="border-t border-white/[0.08] pt-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#CBD5E1]">
                  <Target className="h-3.5 w-3.5 text-[#34D399]" />
                  <span>{t.profile.dailyGoalReps}</span>
                </span>
                <span className="font-mono-tabular font-bold text-[#34D399]">
                  {todayTotalReps} / {dailyGoalReps}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E131D]">
                <div
                  className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                  style={{ width: `${Math.max(todayTotalReps > 0 ? 6 : 0, dailyGoalPct)}%` }}
                />
              </div>
            </div>
          </section>

          {/* ДУЭЛЬ Card */}
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
              {t.home.duelSection}
            </h2>
            <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#171B26] via-[#121722] to-[#0E131D] p-5 space-y-4">
              <div className="flex items-center gap-4">
                <DuelEmblem />
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-white leading-tight">
                    {t.home.duelTitle}
                  </h3>
                  <p className="mt-1 text-sm text-[#8F96A8]">{t.home.duelSubtitle}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startQuickMatch('pushups', 'sprint_60')}
                className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-5 py-3 text-base font-bold text-[#1A1205] shadow-[0_8px_24px_rgba(245,158,11,0.18)] transition-colors hover:bg-[#D97706]"
              >
                <Zap className="h-4 w-4 fill-current" />
                <span>{t.home.findOpponentBtn}</span>
              </button>

              <div className="flex items-center justify-between gap-3 pt-1 text-xs">
                <div className="flex items-center gap-2 text-[#8F96A8]">
                  <ExerciseSilhouetteIcon exercise="pushups" className="h-4 w-4" color="#8F96A8" />
                  <span>
                    {t.exercises.pushups.name} · {t.leagues[league]}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNav('arena')}
                  className="inline-flex items-center gap-0.5 font-semibold text-[#F59E0B] hover:text-[#FBBF24] whitespace-nowrap"
                >
                  <span>{t.home.allModes}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

          {/* НАЧНИ СВОЙ ПУТЬ / Quest Card */}
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
              {t.home.questSection}
            </h2>
            <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0E131D]">
                  <QuestStageEmblem
                    exercise={currentStage.exercise}
                    isCheckpoint={currentStage.isCheckpoint}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p className="text-xs font-medium text-[#8F96A8]">
                    {t.home.stageLabel} {currentStage.stageNumber} · {t.quest.zones[currentStage.zone]}
                  </p>
                  <h3 className="text-xl font-bold text-white leading-tight truncate">
                    {stageMeta.title}
                  </h3>
                  <div className="relative h-5 w-full overflow-hidden rounded-full bg-[#0E131D]">
                    <div
                      className="h-full rounded-full bg-[#10B981] transition-all duration-300"
                      style={{ width: `${Math.max(8, currentStage.progressPct)}%` }}
                    />
                    <span className="absolute inset-0 flex items-center justify-center font-mono-tabular text-[11px] font-bold text-white">
                      {currentStage.stageCurrent} / {currentStage.stageTotal}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveNav('quest')}
                  className="min-h-[46px] flex items-center justify-center gap-2 rounded-full border border-white/15 bg-[#0E131D] px-4 text-sm font-semibold text-white hover:border-white/30"
                >
                  <Map className="h-4 w-4 text-[#34D399]" />
                  <span>{t.home.toQuestBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startTrainingFor(currentStage.exercise)}
                  className="min-h-[46px] flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
                >
                  <Zap className="h-4 w-4 fill-current" />
                  <span>{t.home.intoActionBtn}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Featured Winter Artifacts Strip (hard trials only, no coins) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                <Snowflake className="h-3.5 w-3.5 shrink-0" />
                <span>{t.collectibles.winterSectionTitle}</span>
              </h2>
              <button
                type="button"
                onClick={() => openProfileSection('gear')}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#34D399] hover:underline whitespace-nowrap"
              >
                <span>{t.collectibles.winterViewAll}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="rounded-3xl border border-[#38BDF8]/25 bg-[#121722] p-4 space-y-3">
              <p className="text-xs text-[#8F96A8] leading-relaxed">
                {t.collectibles.winterSectionSub}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {featuredWinterArtifacts.map(({ item, prog, unlocked }) => {
                  const copy = t.collectibles.items[item.id];
                  const style = RARITY_STYLE[item.rarity];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openProfileSection('gear')}
                      className="flex flex-col text-left rounded-2xl border border-white/[0.08] bg-[#0E131D] p-2 transition-colors hover:border-[#38BDF8]/50 space-y-2"
                    >
                      <div className="theme-preserve-dark relative">
                        <CollectibleArtwork
                          id={item.id}
                          rarity={item.rarity}
                          alt={copy?.name || item.id}
                          variant="tile"
                          className={`aspect-square w-full ${unlocked ? '' : 'opacity-75'}`}
                        />
                        {!unlocked && (
                          <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#070B12]/85 text-[#CBD5E1]">
                            <Lock className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <p className="text-[11px] font-bold text-white leading-tight truncate">
                          {copy?.name || item.id}
                        </p>
                        <p className={`text-[10px] font-semibold truncate ${style.badgeText}`}>
                          {copy?.unlockHint}
                        </p>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#121722]">
                          <div
                            className={`h-full rounded-full ${unlocked ? 'bg-[#10B981]' : 'bg-[#38BDF8]'}`}
                            style={{ width: `${Math.max(4, prog.pct)}%` }}
                          />
                        </div>
                        <p className="font-mono-tabular text-[10px] text-[#8F96A8]">
                          {prog.current}/{prog.target}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: ТРЕНИРОВКА 5 Exercise Launchers + Social Activity */}
        <div className="space-y-6 lg:col-span-5">
          <section className="space-y-2.5">
            <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
              {t.home.trainingSection}
            </h2>
            <div className="space-y-3">
              {EXERCISE_ORDER.map((ex) => {
                const palette = EXERCISE_PALETTE[ex];
                const totalCount = totalByExercise[ex] ?? 0;
                const xpRate = XP_PER_UNIT[ex];
                const xpSuffix = ex === 'planks' ? t.home.xpPerSec : t.home.xpPerRep;
                return (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => startTrainingFor(ex)}
                    aria-label={`${t.home.startTrainingCta}: ${t.exercises[ex].name}`}
                    className="flex w-full items-center justify-between gap-3.5 rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-left transition-colors hover:border-white/25 active:scale-[0.99]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${palette.tileBg}`}
                      >
                        <ExerciseSilhouetteIcon exercise={ex} className="h-7 w-7" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-white leading-snug truncate">
                          {t.exercises[ex].name}
                        </h3>
                        <p className="text-xs text-[#8F96A8] tabular-nums">
                          {totalCount} {t.home.totalWord} · +{xpRate} {xpSuffix}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${palette.playBg} ${palette.playText}`}
                    >
                      <Play className="h-4 w-4 fill-current ml-0.5" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Compact Verified Stats & Friend Activity Card */}
          <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono-tabular text-lg font-bold text-white">
                  {profile?.verifiedReps ?? 0}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.home.verifiedReps}</p>
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-[#34D399]">
                  {profile?.totalSessions ?? 0}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.home.trainingSessions}</p>
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-[#38BDF8]">
                  {wins}/{losses}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.home.winLossRecord}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8F96A8] flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{t.home.friendActivity}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => openFriendsSection('friends', { returnTo: 'home' })}
                  className="text-xs font-semibold text-[#34D399] hover:underline"
                >
                  {t.nav.friends}
                </button>
              </div>

              {friendships.length === 0 ? (
                <p className="text-xs text-[#8F96A8]">{t.home.noFriendActivity}</p>
              ) : (
                <div className="space-y-2">
                  {friendships.slice(0, 3).map((f) => {
                    const stat = friendsLeaderboard.find((e) => e.uid === f.friendUid);
                    return (
                      <button
                        type="button"
                        key={f.id}
                        onClick={() => setInspectUid(f.friendUid)}
                        className="flex w-full items-center justify-between rounded-xl bg-[#0E131D] px-3 py-2 text-xs hover:border-white/20 border border-transparent text-left transition-colors"
                      >
                        <span className="font-semibold text-white">@{f.friendUsername}</span>
                        {stat ? (
                          <span className="font-mono-tabular text-[#38BDF8]">
                            {stat.rating} · {stat.weeklyReps} {t.common.repsShort}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[#8F96A8]">
                            <Lock className="h-3 w-3" />
                            {t.home.privacyLimited}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Missions Preview */}
            <div className="border-t border-white/[0.08] pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8F96A8] flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>{t.missions.title}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => openProfileSection('achievements')}
                  className="text-xs font-semibold text-[#34D399] hover:underline"
                >
                  {t.home.allModes}
                </button>
              </div>
              <div className="space-y-2">
                {missions.slice(0, 3).map((m) => {
                  const pct = Math.min(100, Math.round((m.current / m.target) * 100));
                  const copy = t.missions.items[m.id];
                  return (
                    <div key={m.id} className="rounded-xl bg-[#0E131D] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white truncate">{copy?.name || m.id}</span>
                        <span
                          className={`font-mono-tabular font-bold shrink-0 ${
                            m.completed ? 'text-[#34D399]' : 'text-[#CBD5E1]'
                          }`}
                        >
                          {m.current}/{m.target}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#121722]">
                        <div
                          className={`h-full rounded-full ${m.completed ? 'bg-[#34D399]' : 'bg-[#38BDF8]'}`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {profile?.ageGroup === 'youth' && (
              <div className="flex items-center gap-2 rounded-xl bg-[#0E131D] px-3 py-2 text-[11px] text-[#8F96A8]">
                <Shield className="h-3.5 w-3.5 text-[#34D399] shrink-0" />
                <span>{t.auth.youthSafetyNote}</span>
              </div>
            )}
          </section>
        </div>
      </div>

      <AthleteProfileModal uid={inspectUid} onClose={() => setInspectUid(null)} />
    </div>
  );
};
