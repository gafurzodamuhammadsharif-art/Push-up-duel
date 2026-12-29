import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Loader2,
  Play,
  ShieldCheck,
  Shuffle,
  SwitchCamera,
  Swords,
  Trophy,
  Users,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import arenaBannerImg from '../assets/images/arena_competition_banner_1797143805286.jpg';
import tournamentTrophyImg from '../assets/images/tournament_trophy_dark_1797705921568.jpg';
import eventsSprintImg from '../assets/images/events_sprint_dark_1797705920869.jpg';
import { AthleteProfileModal } from '../components/AthleteProfileModal';
import {
  EXERCISE_PALETTE,
  ExerciseSilhouetteIcon,
} from '../components/ExerciseIcons';
import { PoseTrackerCamera } from '../components/PoseTrackerCamera';
import { useApp } from '../context/AppContext';
import {
  EXERCISE_ORDER,
  WORKOUT_CATALOG,
  WORKOUT_MODES,
  XP_PER_UNIT,
  type ExerciseType,
  type MatchFormat,
} from '../lib/competition';
import { resolveMediaUrl } from '../lib/mediaAssets';
import { playMatchStartCue, playRepCue, playSessionCompleteCue } from '../lib/soundEffects';
import type { CompetitionEventOverview } from '../types/app';

const EXERCISES: ExerciseType[] = EXERCISE_ORDER;
const FORMATS: MatchFormat[] = ['sprint_60', 'endurance_120', 'target_30'];

type ArenaTab = 'duels' | 'tournaments' | 'events';

function AvatarCircle({
  name,
  photoURL,
  size = 'md',
}: {
  name: string;
  photoURL?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveMediaUrl(photoURL);
  const initials = (name || '?').trim().slice(0, 2).toUpperCase();
  const sizeCls =
    size === 'lg' ? 'h-14 w-14 text-base' : size === 'sm' ? 'h-8 w-8 text-[11px]' : 'h-10 w-10 text-xs';

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeCls} shrink-0 rounded-full object-cover border border-white/15 bg-[#0E131D]`}
      />
    );
  }
  return (
    <div
      className={`${sizeCls} shrink-0 rounded-full border border-white/15 bg-[#192231] flex items-center justify-center font-bold text-[#CBD5E1]`}
    >
      {initials}
    </div>
  );
}

export const ArenaView: React.FC = () => {
  const {
    t,
    profile,
    athleteRating,
    exerciseRecords,
    matchHistory,
    wsConnected,
    onlineCount,
    onlineUids,
    friendships,
    queueWaiting,
    activeMatch,
    completedMatch,
    incomingInvites,
    outgoingInvite,
    inviteOutcome,
    validationWarning,
    joinMatchmaking,
    leaveMatchmaking,
    sendMatchInvite,
    respondMatchInvite,
    cancelMatchInvite,
    clearInviteOutcome,
    confirmMatchReady,
    sendMatchRep,
    forfeitMatch,
    clearCompletedMatch,
    isOnline,
    offlineMode,
    exitOfflineMode,
    openFriendsSection,
    setActiveNav,
    competitionEvents,
    teams,
    startTrainingFor,
  } = useApp();

  const [tab, setTab] = useState<ArenaTab>('duels');
  const [arenaStep, setArenaStep] = useState<'exercises' | 'modes'>('exercises');
  const [exercise, setExercise] = useState<ExerciseType>('pushups');
  const [format, setFormat] = useState<MatchFormat>('sprint_60');
  const [selectedTournamentId, setSelectedTournamentId] = useState<string>('weekly_elo_cup');
  const [sentInviteUids, setSentInviteUids] = useState<Record<string, boolean>>({});
  const [nowMs, setNowMs] = useState(Date.now());
  const [bannerError, setBannerError] = useState(false);
  const [trophyError, setTrophyError] = useState(false);
  const [eventsError, setEventsError] = useState(false);
  const [inspectUid, setInspectUid] = useState<string | null>(null);
  const [duelFlipSignal, setDuelFlipSignal] = useState(0);

  const prevStatusRef = useRef<string | null>(null);
  const prevCompletedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (activeMatch?.status === 'active' && prevStatusRef.current !== 'active') {
      playMatchStartCue();
    }
    prevStatusRef.current = activeMatch?.status ?? null;
  }, [activeMatch?.status]);

  useEffect(() => {
    if (completedMatch && prevCompletedIdRef.current !== completedMatch.matchId) {
      playSessionCompleteCue();
      prevCompletedIdRef.current = completedMatch.matchId;
    }
  }, [completedMatch]);

  useEffect(() => {
    const intervalMs = queueWaiting || activeMatch ? 250 : 30000;
    const id = window.setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [queueWaiting, activeMatch]);

  const tournaments = useMemo(
    () =>
      competitionEvents.filter(
        (ev) => ev.category === 'tournament' || ev.scope === 'seasonal' || ev.scope === 'team'
      ),
    [competitionEvents]
  );

  const eventsList = useMemo(
    () =>
      competitionEvents.filter(
        (ev) => ev.category === 'event' || (ev.category === undefined && (ev.scope === 'daily' || ev.scope === 'weekly'))
      ),
    [competitionEvents]
  );

  const activeTournament: CompetitionEventOverview | undefined = useMemo(() => {
    if (tournaments.length === 0) return undefined;
    return tournaments.find((ev) => ev.id === selectedTournamentId) ?? tournaments[0];
  }, [tournaments, selectedTournamentId]);

  const getEventTitle = (ev: CompetitionEventOverview): string => {
    if (ev.id === 'weekly_elo_cup') return t.competitions.eloCupEvent;
    if (ev.id === 'daily_squat_blitz') return t.competitions.squatBlitzEvent;
    if (ev.scope === 'daily') return t.competitions.dailyEvent;
    if (ev.scope === 'weekly') return t.competitions.weeklyEvent;
    if (ev.scope === 'seasonal') return t.competitions.seasonalEvent;
    return t.competitions.teamCupEvent;
  };

  const formatCountdown = (endsAtMs?: number): string => {
    const target = endsAtMs ?? Date.now() + 3600_000;
    const diff = Math.max(0, target - nowMs);
    const totalMin = Math.floor(diff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return `${days}${t.competitions.daysShort} ${hours}${t.competitions.hoursShort}`;
    return `${hours}${t.competitions.hoursShort} ${mins}${t.competitions.minsShort}`;
  };

  const handleSelectExercise = (ex: ExerciseType) => {
    setExercise(ex);
    setArenaStep('modes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRandomMode = () => {
    const randEx = EXERCISES[Math.floor(Math.random() * EXERCISES.length)];
    const randFmt = FORMATS[Math.floor(Math.random() * FORMATS.length)];
    setExercise(randEx);
    setFormat(randFmt);
    setArenaStep('modes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const totalByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps + r.totalManualReps;
    }
    return map;
  }, [exerciseRecords]);

  const exerciseVariations = useMemo(
    () =>
      WORKOUT_CATALOG.filter(
        (item) => item.category === 'variation' && item.baseExercise === exercise
      ),
    [exercise]
  );

  const getMyScoreForEvent = (ev: CompetitionEventOverview): number => {
    if (!athleteRating) return 0;
    if (ev.metric === 'rating') return athleteRating.rating;
    if (ev.scope === 'daily') return athleteRating.todayReps?.[ev.exercise] ?? 0;
    if (ev.scope === 'weekly') return athleteRating.weeklyReps ?? 0;
    if (ev.scope === 'seasonal') return athleteRating.seasonReps ?? 0;
    return 0;
  };

  if (!profile) return null;

  if (offlineMode !== 'none' || !isOnline) {
    return (
      <div className="mx-auto max-w-xl">
        <section className="rounded-3xl border border-amber-500/35 bg-[#121722] p-6 sm:p-8 space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-amber-500/40 bg-[#1A140B]">
            <WifiOff className="h-6 w-6 text-amber-400" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {t.offline.arenaOfflineTitle}
            </h1>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{t.offline.arenaOfflineBody}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => setActiveNav('training')}
              className="min-h-[44px] rounded-full bg-[#10B981] px-5 py-2.5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
            >
              {t.nav.training}
            </button>
            {offlineMode !== 'none' && (
              <button
                type="button"
                onClick={exitOfflineMode}
                className="min-h-[44px] rounded-full border border-white/15 bg-[#0E131D] px-5 py-2.5 text-sm font-semibold text-white hover:border-white/30"
              >
                {t.offline.exitOfflineBtn}
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // 1. Match Results Screen
  if (completedMatch) {
    const isP1 = completedMatch.player1.uid === profile.uid;
    const me = isP1 ? completedMatch.player1 : completedMatch.player2;
    const opp = isP1 ? completedMatch.player2 : completedMatch.player1;
    const won = completedMatch.winnerUid === profile.uid;
    const headline = completedMatch.isDraw
      ? t.arena.draw
      : won
        ? t.arena.victory
        : t.arena.defeat;

    return (
      <div className="mx-auto max-w-xl space-y-6">
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-6 sm:p-8 space-y-6">
          <div className="space-y-1 text-center">
            <p className="text-xs font-medium text-[#8F96A8]">
              {t.exercises[completedMatch.exercise].name} · {t.arena.formats[completedMatch.format]}
            </p>
            <h1
              className={`font-display text-4xl font-bold ${
                completedMatch.isDraw ? 'text-white' : won ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {headline}
            </h1>
          </div>

          <div className="grid grid-cols-2 items-center gap-4 border-y border-white/[0.08] py-6">
            <div className="space-y-1.5">
              <p className="text-xs text-[#8F96A8] truncate">
                {t.arena.youLabel} · @{me.username}
              </p>
              <div className="font-mono-tabular text-5xl font-bold text-[#34D399]">
                {me.verifiedReps}
              </div>
              <p className="font-mono-tabular text-xs text-[#CBD5E1]">
                <span className={me.ratingDelta >= 0 ? 'text-[#34D399]' : 'text-[#FB7185]'}>
                  {me.ratingDelta >= 0 ? `+${me.ratingDelta}` : me.ratingDelta}
                </span>{' '}
                · {me.ratingAfter}
              </p>
            </div>

            <div className="space-y-1.5 text-right">
              <p className="text-xs text-[#8F96A8] truncate">
                @{opp.username}
              </p>
              <div className="font-mono-tabular text-5xl font-bold text-white">
                {opp.verifiedReps}
              </div>
              <p className="font-mono-tabular text-xs text-[#8F96A8]">
                {opp.ratingDelta >= 0 ? `+${opp.ratingDelta}` : opp.ratingDelta} · {opp.ratingAfter}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 text-xs text-[#8F96A8]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#34D399]" />
              {t.arena.serverVerifiedLabel}
            </span>
            <span className="font-mono text-[#64748B]">
              {completedMatch.serverSignature.slice(0, 10)}
            </span>
          </div>

          <button
            type="button"
            onClick={clearCompletedMatch}
            className="min-h-[48px] w-full rounded-full bg-[#10B981] px-5 py-3 text-sm font-bold text-[#051B14] hover:bg-[#059669] transition-colors"
          >
            {t.arena.backToArena}
          </button>
        </section>
      </div>
    );
  }

  // 2. Active Match Screen (Ready Check / Countdown / Live Match)
  if (activeMatch) {
    const isP1 = activeMatch.player1.uid === profile.uid;
    const me = isP1 ? activeMatch.player1 : activeMatch.player2;
    const opp = isP1 ? activeMatch.player2 : activeMatch.player1;
    const countdownSec =
      activeMatch.startAt !== null
        ? Math.max(0, Math.ceil((activeMatch.startAt - nowMs) / 1000))
        : 0;
    const remainingSec =
      activeMatch.endsAt !== null
        ? Math.max(0, Math.ceil((activeMatch.endsAt - nowMs) / 1000))
        : activeMatch.durationSec;

    const formatClock = (sec: number) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    };

    const totalReps = Math.max(1, me.verifiedReps + opp.verifiedReps);
    const mySharePct = Math.round((me.verifiedReps / totalReps) * 100);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="text-xs text-[#8F96A8]">
              {t.exercises[activeMatch.exercise].name} · {t.arena.formats[activeMatch.format]}
            </p>
            <h1 className="font-display text-3xl font-bold text-white">
              {activeMatch.status === 'ready_check'
                ? t.arena.waitingRoomTitle
                : activeMatch.status === 'countdown'
                  ? t.arena.countdownTitle
                  : t.arena.liveMatchTitle}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="font-mono-tabular text-2xl font-bold text-white">
                {activeMatch.status === 'countdown' ? `00:0${countdownSec}` : formatClock(remainingSec)}
              </div>
              <span className="text-[11px] text-[#8F96A8]">{t.arena.timeRemaining}</span>
            </div>
            <button
              type="button"
              onClick={() => forfeitMatch(activeMatch.matchId)}
              className="min-h-[40px] rounded-full border border-white/15 bg-[#0E131D] px-4 py-2 text-xs font-semibold text-[#CBD5E1] hover:border-red-500/60 hover:text-red-300"
            >
              {activeMatch.status === 'active' ? t.arena.forfeitBtn : t.common.cancel}
            </button>
          </div>
        </div>

        {!opp.connected && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/35 bg-[#1B1715] px-4 py-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>{t.arena.opponentReconnecting}</span>
          </div>
        )}

        {validationWarning && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-red-500/35 bg-red-950/30 px-4 py-3 text-xs text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
            <span>{validationWarning}</span>
          </div>
        )}

        {/* Minimal Tug-of-War Live Scoreboard */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-4">
          <div className="grid grid-cols-2 items-end gap-4">
            <div className="space-y-1">
              <p className="text-xs text-[#8F96A8] truncate">
                {t.arena.youLabel} · @{me.username} · {me.ratingBefore}
              </p>
              <div className="font-mono-tabular text-5xl font-bold text-[#34D399]">
                {me.verifiedReps}
              </div>
              {me.ready && (
                <p className="text-[11px] text-[#34D399]">{t.arena.readyConfirmed}</p>
              )}
            </div>

            <div className="space-y-1 text-right">
              <p className="text-xs text-[#8F96A8] truncate">
                @{opp.username} · {opp.ratingBefore}
              </p>
              <div className="font-mono-tabular text-5xl font-bold text-white">
                {opp.verifiedReps}
              </div>
              <p className="text-[11px] text-[#8F96A8]">
                {opp.ready ? t.arena.readyConfirmed : t.arena.waitingForOpponentReady}
              </p>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#10B981] transition-[width] duration-200"
              style={{ width: `${me.verifiedReps === 0 && opp.verifiedReps === 0 ? 50 : mySharePct}%` }}
            />
          </div>
        </section>

        {activeMatch.status === 'ready_check' && (
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-6 text-center space-y-4">
            {!me.ready ? (
              <button
                type="button"
                onClick={() => confirmMatchReady(activeMatch.matchId)}
                className="min-h-[48px] rounded-full bg-[#10B981] px-8 py-3 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
              >
                {t.arena.confirmReady}
              </button>
            ) : (
              <p className="text-sm text-[#CBD5E1]">{t.arena.waitingForOpponentReady}</p>
            )}
          </div>
        )}

        {activeMatch.status === 'countdown' && (
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-8 text-center">
            <div className="font-mono-tabular text-6xl font-bold text-[#F59E0B]">
              {countdownSec}
            </div>
          </div>
        )}

        {(activeMatch.status === 'active' || activeMatch.status === 'countdown') && (
          <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-[#8F96A8]">{t.arena.useCameraVerify}</p>
              <button
                type="button"
                onClick={() => setDuelFlipSignal((n) => n + 1)}
                aria-label={t.training.flipCamera}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-white hover:border-[#10B981]/60 active:scale-95"
              >
                <SwitchCamera className="h-4 w-4" />
              </button>
            </div>
            <PoseTrackerCamera
              exercise={activeMatch.exercise}
              t={t}
              active={activeMatch.status === 'active'}
              paused={false}
              autoStart
              hideControls
              flipSignal={duelFlipSignal}
              onRepUpdate={(reps, formScore) => {
                if (activeMatch.status === 'active') {
                  if (reps > me.verifiedReps) playRepCue();
                  sendMatchRep(activeMatch.matchId, reps, formScore);
                }
              }}
            />
          </section>
        )}
      </div>
    );
  }

  // 3. Searching Queue Waiting State
  if (queueWaiting) {
    const waitedSec = Math.max(0, Math.floor((nowMs - queueWaiting.joinedAt) / 1000));
    return (
      <div className="mx-auto max-w-lg">
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#0E131D]">
            <Loader2 className="h-6 w-6 animate-spin text-[#10B981]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold text-white">
              {t.arena.searchingTitle}
            </h1>
            <p className="text-sm text-[#8F96A8]">
              {t.exercises[queueWaiting.exercise].name} · {t.arena.formats[queueWaiting.format]} ·{' '}
              <span className="font-mono-tabular text-[#CBD5E1]">
                {waitedSec}{t.common.secondsShort}
              </span>
            </p>
          </div>
          <p className="text-xs text-[#8F96A8]">{t.arena.noBotsNotice}</p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={leaveMatchmaking}
              className="min-h-[44px] rounded-full border border-white/15 bg-[#0E131D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/5"
            >
              {t.arena.cancelSearch}
            </button>
            <button
              type="button"
              onClick={() => {
                leaveMatchmaking();
                startTrainingFor(queueWaiting.exercise);
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{t.arena.soloWarmup}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // 3b. Outgoing Duel Invite Waiting State (never counts as a loss)
  if (outgoingInvite) {
    const remainingSec = outgoingInvite.expiresAt
      ? Math.max(0, Math.ceil((outgoingInvite.expiresAt - nowMs) / 1000))
      : 60;
    const targetLabel =
      outgoingInvite.toDisplayName || outgoingInvite.toUsername || '';
    return (
      <div className="mx-auto max-w-lg">
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-8 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#0E131D]">
            <Loader2 className="h-6 w-6 animate-spin text-[#F59E0B]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold text-white">
              {t.arena.inviteWaitingTitle}
            </h1>
            <p className="text-sm text-[#8F96A8]">
              {targetLabel ? `@${targetLabel.replace(/^@+/, '')} · ` : ''}
              {t.exercises[outgoingInvite.exercise].name} · {t.arena.formats[outgoingInvite.format]} ·{' '}
              <span className="font-mono-tabular text-[#CBD5E1]">
                {remainingSec}{t.common.secondsShort}
              </span>
            </p>
          </div>
          <p className="text-xs text-[#8F96A8]">{t.arena.inviteWaitingBody}</p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => cancelMatchInvite(outgoingInvite.inviteId)}
              className="min-h-[44px] rounded-full border border-white/15 bg-[#0E131D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/5"
            >
              {t.arena.cancelInviteBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                cancelMatchInvite(outgoingInvite.inviteId);
                joinMatchmaking(outgoingInvite.exercise, outgoingInvite.format);
              }}
              className="min-h-[44px] rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
            >
              {t.arena.findAnotherPlayer}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // 3c. Declined / Expired / Cancelled Invite Outcome (zero Elo change)
  if (inviteOutcome) {
    const title =
      inviteOutcome.status === 'rejected'
        ? t.arena.inviteRejectedTitle
        : inviteOutcome.status === 'expired'
          ? t.arena.inviteExpiredTitle
          : t.arena.matchCancelledTitle;
    return (
      <div className="mx-auto max-w-lg">
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-8 text-center space-y-5">
          <div className="space-y-1.5">
            <h1 className="font-display text-3xl font-bold text-white">{title}</h1>
            <p className="text-sm text-[#8F96A8]">
              {inviteOutcome.targetName ? `@${inviteOutcome.targetName.replace(/^@+/, '')} · ` : ''}
              {t.exercises[inviteOutcome.exercise].name} · {t.arena.formats[inviteOutcome.format]}
            </p>
          </div>
          <p className="text-xs text-[#34D399] font-medium">{t.arena.noRatingChangeNote}</p>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={clearInviteOutcome}
              className="min-h-[44px] rounded-full border border-white/15 bg-[#0E131D] px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/5"
            >
              {t.common.close}
            </button>
            <button
              type="button"
              onClick={() => {
                const ex = inviteOutcome.exercise;
                const fmt = inviteOutcome.format;
                clearInviteOutcome();
                joinMatchmaking(ex, fmt);
              }}
              className="min-h-[44px] rounded-full bg-[#10B981] px-6 py-2.5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
            >
              {t.arena.findAnotherPlayer}
            </button>
          </div>
        </section>
      </div>
    );
  }

  const wins = athleteRating?.wins ?? 0;
  const losses = athleteRating?.losses ?? 0;
  const draws = athleteRating?.draws ?? 0;
  const currentElo = athleteRating?.rating ?? 1000;
  const leagueLabel = athleteRating?.league ? t.leagues[athleteRating.league] : t.leagues.Bronze;

  // Featured event for Events tab hero
  const featuredEvent = eventsList[0] ?? competitionEvents[0];

  // 4. Minimal 3-Tab Arena Hub
  return (
    <div className="space-y-6">
      {/* Compact Page Title & Segmented Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {t.nav.arena}
          </h1>
          <p className="mt-0.5 text-xs text-[#8F96A8]">
            {onlineCount} {t.common.onlineAthletes} · {currentElo} {t.competitions.eloUnit} · {leagueLabel}
            {!wsConnected && ` · ${t.arena.reconnectingNotice}`}
          </p>
        </div>

        <div className="inline-flex w-full sm:w-auto items-center gap-1 rounded-2xl bg-[#121722] p-1 border border-white/[0.08]">
          {(
            [
              { id: 'duels', label: t.arena.duelsTab },
              { id: 'tournaments', label: t.arena.tournamentsTab },
              { id: 'events', label: t.arena.eventsTab },
            ] as { id: ArenaTab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                if (item.id === 'duels') setArenaStep('exercises');
              }}
              className={`min-h-[40px] flex-1 sm:flex-none whitespace-nowrap rounded-xl px-4 text-xs font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-[#10B981] text-[#051B14]'
                  : 'text-[#8F96A8] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: DUELS — Step 1 (Exercise Picker matching Home) & Step 2 (Mode/Format Selection) */}
      {tab === 'duels' && arenaStep === 'exercises' && (
        <div className="space-y-6">
          {/* Minimal Hero */}
          <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#121722] min-h-[168px] sm:min-h-[190px] flex items-end">
            {!bannerError ? (
              <img
                src={arenaBannerImg}
                alt={t.arena.title}
                referrerPolicy="no-referrer"
                onError={() => setBannerError(true)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#0F261F] to-[#0A0D12]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D12] via-[#0A0D12]/65 to-transparent" />
            <div className="relative z-10 flex w-full items-end justify-between gap-4 p-5 sm:p-6">
              <div className="space-y-1 max-w-lg">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance">
                  {t.arena.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#CBD5E1]">{t.arena.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={handleRandomMode}
                title={t.arena.randomMode}
                className="hidden sm:inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-white/20 bg-black/50 px-4 text-xs font-semibold text-white backdrop-blur-md hover:border-[#10B981]/60 hover:text-[#34D399] transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{t.arena.randomMode}</span>
              </button>
            </div>
          </section>

          {/* Compact 3-Column Personal Duel Strip */}
          <div className="grid grid-cols-3 divide-x divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#121722] py-3.5">
            <div className="px-3 text-center">
              <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-white">
                {currentElo}
              </p>
              <p className="text-[11px] text-[#8F96A8]">{t.arena.eloLabel}</p>
            </div>
            <div className="px-3 text-center">
              <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#34D399]">
                {wins}/{losses}
                {draws > 0 ? `/${draws}` : ''}
              </p>
              <p className="text-[11px] text-[#8F96A8]">{t.arena.recordLabel}</p>
            </div>
            <div className="px-3 text-center">
              <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-white">
                {onlineCount}
              </p>
              <p className="text-[11px] text-[#8F96A8]">{t.common.onlineAthletes}</p>
            </div>
          </div>

          {incomingInvites.length > 0 && (
            <section className="rounded-3xl border border-[#10B981]/35 bg-[#0F261F]/40 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#34D399]" />
                <h3 className="text-sm font-bold text-white">{t.arena.pendingInvites}</h3>
              </div>
              <div className="divide-y divide-white/[0.08]">
                {incomingInvites.map((inv) => (
                  <div key={inv.inviteId} className="flex items-center justify-between py-2.5 gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">@{inv.fromUsername}</p>
                      <p className="text-xs text-[#CBD5E1] truncate">
                        {t.exercises[inv.exercise].name} · {t.arena.formats[inv.format]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => respondMatchInvite(inv.inviteId, true)}
                        aria-label={t.arena.acceptInvite}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-[#10B981] text-[#051B14] hover:bg-[#059669]"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => respondMatchInvite(inv.inviteId, false)}
                        aria-label={t.arena.rejectInvite}
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* 5 Exercise Launcher Cards Matching HomeView */}
            <section className="space-y-3 lg:col-span-7">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                  {t.arena.selectExercise}
                </h3>
                <button
                  type="button"
                  onClick={handleRandomMode}
                  className="sm:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>{t.arena.randomMode}</span>
                </button>
              </div>

              <div className="space-y-3">
                {EXERCISES.map((ex) => {
                  const palette = EXERCISE_PALETTE[ex];
                  const totalCount = totalByExercise[ex] ?? 0;
                  const xpRate = XP_PER_UNIT[ex];
                  const xpSuffix = ex === 'planks' ? t.home.xpPerSec : t.home.xpPerRep;
                  return (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => handleSelectExercise(ex)}
                      className="flex w-full items-center justify-between gap-3.5 rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-left transition-colors hover:border-white/25 active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${palette.tileBg}`}
                        >
                          <ExerciseSilhouetteIcon exercise={ex} className="h-7 w-7" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-base font-bold text-white leading-snug truncate">
                            {t.exercises[ex].name}
                          </h4>
                          <p className="text-xs text-[#8F96A8] tabular-nums">
                            {totalCount} {t.home.totalWord} · +{xpRate} {xpSuffix}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${palette.playBg} ${palette.playText}`}
                      >
                        <ChevronRight className="h-5 w-5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Right Column: Recent Duels */}
            <div className="space-y-5 lg:col-span-5">
              <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">{t.arena.recentDuels}</h3>
                {matchHistory.length === 0 ? (
                  <p className="text-xs text-[#8F96A8]">{t.arena.noRecentDuels}</p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {matchHistory.slice(0, 5).map((m) => {
                      const isP1 = m.player1.uid === profile.uid;
                      const me = isP1 ? m.player1 : m.player2;
                      const opp = isP1 ? m.player2 : m.player1;
                      const won = m.winnerUid === profile.uid;
                      return (
                        <button
                          key={m.matchId}
                          type="button"
                          onClick={() => setInspectUid(opp.uid)}
                          className="flex w-full items-center justify-between py-2.5 gap-3 text-left hover:opacity-90 transition-opacity"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              @{opp.username}
                            </p>
                            <p className="text-[11px] text-[#8F96A8]">
                              {t.exercises[m.exercise].name} ·{' '}
                              <span
                                className={
                                  m.isDraw
                                    ? 'text-[#CBD5E1]'
                                    : won
                                      ? 'text-[#34D399]'
                                      : 'text-[#FB7185]'
                                }
                              >
                                {m.isDraw ? t.arena.draw : won ? t.arena.victory : t.arena.defeat}
                              </span>
                            </p>
                          </div>
                          <div className="text-right shrink-0 font-mono-tabular">
                            <p className="text-sm font-bold text-white">
                              {me.verifiedReps} : {opp.verifiedReps}
                            </p>
                            <p
                              className={`text-[11px] ${
                                me.ratingDelta >= 0 ? 'text-[#34D399]' : 'text-[#FB7185]'
                              }`}
                            >
                              {me.ratingDelta >= 0 ? `+${me.ratingDelta}` : me.ratingDelta}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      {tab === 'duels' && arenaStep === 'modes' && (() => {
        const palette = EXERCISE_PALETTE[exercise];
        const totalCount = totalByExercise[exercise] ?? 0;
        const xpRate = XP_PER_UNIT[exercise];
        const xpSuffix = exercise === 'planks' ? t.home.xpPerSec : t.home.xpPerRep;

        return (
          <div className="space-y-6">
            {/* Back Navigation & Selected Exercise Header */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setArenaStep('exercises')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-[#121722] px-4 text-xs font-semibold text-white hover:border-white/30 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t.common.back}</span>
              </button>
              <button
                type="button"
                onClick={handleRandomMode}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 bg-[#121722] px-3.5 text-xs font-semibold text-[#34D399] hover:border-[#10B981]/50 transition-colors"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>{t.arena.randomMode}</span>
              </button>
            </div>

            <section className="flex items-center gap-4 rounded-3xl border border-white/[0.08] bg-[#121722] p-5">
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${palette.tileBg}`}
              >
                <ExerciseSilhouetteIcon exercise={exercise} className="h-8 w-8" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#8F96A8]">
                  {t.arena.chooseModeTitle}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
                  {t.exercises[exercise].name}
                </h2>
                <p className="text-xs text-[#8F96A8] tabular-nums">
                  {totalCount} {t.home.totalWord} · +{xpRate} {xpSuffix}
                </p>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
              {/* Left: 1v1 Duel Formats + Solo Modes */}
              <div className="space-y-6 lg:col-span-7">
                {/* 1v1 Duel Format Picker */}
                <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                      {t.arena.duelModesTitle}
                    </h3>
                    <span className="text-xs font-mono-tabular text-[#34D399]">
                      {onlineCount} {t.common.onlineAthletes}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {FORMATS.map((fmt) => {
                      const active = format === fmt;
                      return (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => setFormat(fmt)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                            active
                              ? 'border-[#10B981] bg-[#0F261F]/80'
                              : 'border-white/[0.08] bg-[#0E131D] hover:border-white/25'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className={`text-sm font-bold ${active ? 'text-[#34D399]' : 'text-white'}`}>
                              {t.arena.formats[fmt]}
                            </p>
                            <p className="text-xs text-[#8F96A8]">{t.arena.formatDescs[fmt]}</p>
                          </div>
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? 'border-[#10B981] bg-[#10B981] text-[#051B14]'
                                : 'border-white/15 bg-transparent text-[#8F96A8]'
                            }`}
                          >
                            {active ? <Check className="h-4 w-4" /> : <Swords className="h-4 w-4" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={!wsConnected}
                    onClick={() => joinMatchmaking(exercise, format)}
                    className="min-h-[52px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#F59E0B] px-5 py-3 text-base font-bold text-[#1A1205] shadow-[0_8px_24px_rgba(245,158,11,0.18)] hover:bg-[#D97706] transition-colors disabled:opacity-50"
                  >
                    <Zap className="h-4 w-4 fill-current" />
                    <span>{t.arena.findOpponent}</span>
                  </button>
                </section>

                {/* Solo Modes matching TrainingView */}
                <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6 space-y-3.5">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                    {t.arena.soloModesTitle}
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {WORKOUT_MODES.map((wm) => {
                      const copy = t.training.modes[wm.id];
                      return (
                        <button
                          key={wm.id}
                          type="button"
                          onClick={() => startTrainingFor(exercise, exercise, wm.id)}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0E131D] p-3.5 text-left transition-colors hover:border-[#10B981]/60 active:scale-[0.99]"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-bold text-white truncate">{copy.name}</p>
                            <p className="text-[11px] text-[#8F96A8] line-clamp-2">{copy.desc}</p>
                          </div>
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#10B981]/15 text-[#34D399]">
                            <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Exercise Variations (if available, e.g. diamond/decline push-ups) */}
                {exerciseVariations.length > 0 && (
                  <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6 space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                      {t.arena.variationsTitle}
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {exerciseVariations.map((item) => {
                        const copy = t.catalog.items[item.id as keyof typeof t.catalog.items];
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => startTrainingFor(item.baseExercise, item.id)}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#0E131D] px-4 py-3.5 text-left transition-colors hover:border-[#38BDF8]/60"
                          >
                            <span className="text-sm font-bold text-white truncate">{copy.name}</span>
                            <Play className="h-4 w-4 shrink-0 fill-current text-[#38BDF8]" />
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Challenge Friend for Selected Exercise + Format */}
              <div className="space-y-5 lg:col-span-5">
                <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white">{t.arena.inviteFriend}</h3>
                      <p className="text-[11px] text-[#8F96A8] truncate">
                        {t.exercises[exercise].name} · {t.arena.formats[format]}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openFriendsSection('find', { returnTo: 'arena' })}
                      className="text-xs font-medium text-[#34D399] hover:underline shrink-0"
                    >
                      {t.friends.tabFind}
                    </button>
                  </div>

                  {friendships.length === 0 ? (
                    <p className="text-xs text-[#8F96A8]">{t.arena.noFriendsToInvite}</p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {friendships.slice(0, 6).map((f) => {
                        const isOnlineFriend = onlineUids.includes(f.friendUid);
                        const sent = sentInviteUids[f.friendUid];
                        return (
                          <div key={f.id} className="flex items-center justify-between py-2.5 gap-3">
                            <button
                              type="button"
                              onClick={() => setInspectUid(f.friendUid)}
                              className="flex items-center gap-2.5 min-w-0 text-left"
                            >
                              <AvatarCircle name={f.friendUsername} size="sm" />
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  @{f.friendUsername}
                                </p>
                                <p className="text-[11px] text-[#8F96A8]">
                                  {isOnlineFriend ? t.common.onlineAthletes : '—'}
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              disabled={!wsConnected || sent}
                              onClick={() => {
                                sendMatchInvite(f.friendUid, exercise, format, {
                                  username: f.friendUsername,
                                });
                                setSentInviteUids((prev) => ({ ...prev, [f.friendUid]: true }));
                              }}
                              className="min-h-[36px] shrink-0 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-white hover:border-[#10B981] hover:text-[#34D399] disabled:opacity-50"
                            >
                              {sent ? t.arena.inviteSent : t.arena.sendInviteToFriend}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 2: TOURNAMENTS */}
      {tab === 'tournaments' && (
        <div className="space-y-6">
          {/* Tournament Banner */}
          <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#121722] min-h-[168px] sm:min-h-[190px] flex items-end">
            {!trophyError ? (
              <img
                src={tournamentTrophyImg}
                alt={t.arena.tournamentsTab}
                referrerPolicy="no-referrer"
                onError={() => setTrophyError(true)}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#1C1810] to-[#0A0D12]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D12] via-[#0A0D12]/65 to-transparent" />
            <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-[#F59E0B]">
                  {activeTournament
                    ? `${t.competitions.endsInLabel}: ${formatCountdown(activeTournament.endsAtMs)}`
                    : t.competitions.seasonLabel}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  {activeTournament ? getEventTitle(activeTournament) : t.arena.tournamentsTab}
                </h2>
              </div>

              {activeTournament && (
                <button
                  type="button"
                  onClick={() =>
                    activeTournament.metric === 'rating'
                      ? setTab('duels')
                      : startTrainingFor(activeTournament.exercise)
                  }
                  className="min-h-[42px] shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 text-xs font-bold text-[#051B14] hover:bg-[#059669]"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  <span>
                    {activeTournament.metric === 'rating'
                      ? t.arena.duelsTab
                      : t.competitions.joinChallenge}
                  </span>
                </button>
              )}
            </div>
          </section>

          {/* Tournament Switcher */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {tournaments.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedTournamentId(ev.id)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-semibold transition-colors ${
                  activeTournament?.id === ev.id
                    ? 'border-[#10B981] bg-[#0F261F] text-[#34D399]'
                    : 'border-white/[0.08] bg-[#121722] text-[#8F96A8] hover:text-white'
                }`}
              >
                {getEventTitle(ev)}
              </button>
            ))}
          </div>

          {activeTournament && (() => {
            const isTeam = activeTournament.scope === 'team';
            const unit =
              activeTournament.metric === 'rating'
                ? t.competitions.eloUnit
                : t.common.repsShort;

            if (isTeam) {
              const teamRows = activeTournament.teamLeaders ?? [];
              return (
                <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{t.competitions.podiumTitle}</h3>
                    <span className="text-xs text-[#8F96A8] font-mono-tabular">
                      {teamRows.length} {t.competitions.participantsLabel}
                    </span>
                  </div>

                  {teamRows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#8F96A8]">
                      {t.competitions.noEventLeaders}
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {teamRows.map((tl, idx) => {
                        const teamDoc = teams.find((tm) => tm.id === tl.teamId);
                        return (
                          <div
                            key={tl.teamId}
                            className="flex items-center justify-between gap-3 py-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-6 text-center font-mono-tabular text-sm font-bold ${
                                  idx === 0
                                    ? 'text-[#F59E0B]'
                                    : idx === 1
                                      ? 'text-[#CBD5E1]'
                                      : idx === 2
                                        ? 'text-[#D97706]'
                                        : 'text-[#64748B]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <AvatarCircle
                                name={teamDoc?.tag || teamDoc?.name || tl.teamId}
                                photoURL={teamDoc?.photoURL}
                                size="md"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-white truncate">
                                  {teamDoc ? `${teamDoc.name}` : tl.teamId}
                                </p>
                                <p className="text-xs text-[#8F96A8]">
                                  {teamDoc?.tag ? `[${teamDoc.tag}] · ` : ''}
                                  {tl.memberCount} {t.friends.membersCount}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono-tabular text-sm font-bold text-[#34D399] shrink-0">
                              {tl.seasonReps} {t.common.repsShort}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            }

            const rows = activeTournament.leaders;
            const myIndex = rows.findIndex((r) => r.uid === profile.uid);
            const myRow = myIndex >= 0 ? rows[myIndex] : null;
            const aboveRow = myIndex > 0 ? rows[myIndex - 1] : null;
            const gapToAbove = aboveRow && myRow ? Math.max(0, aboveRow.score - myRow.score + 1) : null;
            const top3 = rows.slice(0, 3);

            return (
              <div className="space-y-5">
                {/* Personal Standing Strip */}
                <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#121722] px-5 py-4">
                  <div>
                    <p className="text-xs text-[#8F96A8]">{t.competitions.yourStanding}</p>
                    {myRow ? (
                      <p className="mt-0.5 font-mono-tabular text-lg font-bold text-white">
                        #{myIndex + 1} ·{' '}
                        <span className="text-[#34D399]">
                          {myRow.score} {unit}
                        </span>
                      </p>
                    ) : (
                      <p className="mt-0.5 text-sm text-[#CBD5E1]">{t.competitions.noPositionYet}</p>
                    )}
                  </div>
                  {gapToAbove !== null && (
                    <p className="font-mono-tabular text-xs text-[#CBD5E1]">
                      +{gapToAbove} {unit} {t.competitions.toNextRank}
                    </p>
                  )}
                </section>

                {/* Top-3 Podium */}
                {top3.length > 0 && (
                  <section className="grid grid-cols-3 gap-3 items-end">
                    {[top3[1], top3[0], top3[2]].map((entry, slot) => {
                      const place = slot === 0 ? 2 : slot === 1 ? 1 : 3;
                      if (!entry) return <div key={`empty-${place}`} />;
                      return (
                        <button
                          key={entry.uid}
                          type="button"
                          onClick={() => setInspectUid(entry.uid)}
                          className={`flex flex-col items-center rounded-3xl border bg-[#121722] px-3 text-center transition-colors hover:border-white/25 ${
                            place === 1
                              ? 'border-[#F59E0B]/45 py-6'
                              : 'border-white/[0.08] py-4'
                          }`}
                        >
                          <span
                            className={`font-mono-tabular text-xs font-bold mb-2 ${
                              place === 1 ? 'text-[#F59E0B]' : 'text-[#8F96A8]'
                            }`}
                          >
                            #{place}
                          </span>
                          <AvatarCircle
                            name={entry.displayName || entry.username}
                            photoURL={entry.photoURL}
                            size={place === 1 ? 'lg' : 'md'}
                          />
                          <p className="mt-2 w-full truncate text-xs sm:text-sm font-semibold text-white">
                            {entry.displayName}
                          </p>
                          <p className="font-mono-tabular text-xs font-bold text-[#34D399] mt-0.5">
                            {entry.score} {unit}
                          </p>
                        </button>
                      );
                    })}
                  </section>
                )}

                {/* Full Rankings List */}
                <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{t.competitions.podiumTitle}</h3>
                    <span className="text-xs text-[#8F96A8] font-mono-tabular">
                      {rows.length} {t.competitions.participantsLabel}
                    </span>
                  </div>

                  {rows.length === 0 ? (
                    <p className="py-6 text-center text-sm text-[#8F96A8]">
                      {t.competitions.noEventLeaders}
                    </p>
                  ) : (
                    <div className="divide-y divide-white/[0.06]">
                      {rows.map((row, idx) => (
                        <button
                          key={row.uid}
                          type="button"
                          onClick={() => setInspectUid(row.uid)}
                          className={`flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:opacity-90 ${
                            row.uid === profile.uid ? 'text-[#34D399]' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 text-center font-mono-tabular text-sm font-bold text-[#8F96A8]">
                              {idx + 1}
                            </span>
                            <AvatarCircle
                              name={row.displayName || row.username}
                              photoURL={row.photoURL}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">
                                {row.displayName}
                              </p>
                              <p className="text-xs text-[#8F96A8] truncate">
                                @{row.username}
                                {typeof row.wins === 'number' ? ` · ${row.wins}W` : ''}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="font-mono-tabular text-sm font-bold text-[#34D399]">
                              {row.score} {unit}
                            </span>
                            <ChevronRight className="h-4 w-4 text-[#64748B]" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 3: EVENTS */}
      {tab === 'events' && (
        <div className="space-y-6">
          {/* Featured Live Event Banner */}
          {featuredEvent && (
            <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#121722] min-h-[190px] sm:min-h-[210px] flex items-end">
              {!eventsError ? (
                <img
                  src={eventsSprintImg}
                  alt={getEventTitle(featuredEvent)}
                  referrerPolicy="no-referrer"
                  onError={() => setEventsError(true)}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#0F261F] to-[#0A0D12]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D12] via-[#0A0D12]/65 to-transparent" />
              <div className="relative z-10 w-full p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="space-y-1.5 max-w-lg">
                  <p className="text-xs font-medium text-[#34D399]">
                    {t.exercises[featuredEvent.exercise].name} · {t.competitions.endsInLabel}{' '}
                    {formatCountdown(featuredEvent.endsAtMs)}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                    {getEventTitle(featuredEvent)}
                  </h2>
                  {featuredEvent.targetReps && (
                    <p className="text-xs text-[#CBD5E1] font-mono-tabular">
                      {getMyScoreForEvent(featuredEvent)} / {featuredEvent.targetReps}{' '}
                      {t.common.repsShort}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => startTrainingFor(featuredEvent.exercise)}
                  className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-6 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
                >
                  <Flame className="h-4 w-4" />
                  <span>{t.competitions.joinChallenge}</span>
                </button>
              </div>
            </section>
          )}

          {/* Event Cards Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 items-stretch">
            {eventsList.map((ev) => {
              const myScore = getMyScoreForEvent(ev);
              const target = ev.targetReps ?? 50;
              const progressPct = Math.min(100, Math.round((myScore / Math.max(1, target)) * 100));

              return (
                <section
                  key={ev.id}
                  className="flex flex-col justify-between rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#8F96A8]">
                          {t.exercises[ev.exercise].name} · {formatCountdown(ev.endsAtMs)}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-bold text-white">
                          {getEventTitle(ev)}
                        </h3>
                      </div>
                      <span className="font-mono-tabular text-xs font-semibold text-[#34D399] shrink-0">
                        {progressPct}%
                      </span>
                    </div>

                    {/* Personal progress bar toward real event target */}
                    <div className="space-y-1.5">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#10B981] transition-[width] duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <p className="font-mono-tabular text-xs text-[#8F96A8]">
                        {myScore} / {target} {t.common.repsShort} · {ev.leaders.length}{' '}
                        {t.competitions.participantsLabel}
                      </p>
                    </div>

                    {/* Compact Top-3 leaders */}
                    {ev.leaders.length > 0 ? (
                      <div className="divide-y divide-white/[0.06] pt-1">
                        {ev.leaders.slice(0, 3).map((leader, idx) => (
                          <button
                            key={leader.uid}
                            type="button"
                            onClick={() => setInspectUid(leader.uid)}
                            className="flex w-full items-center justify-between gap-2 py-2 text-xs text-left hover:opacity-85"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="w-4 font-mono-tabular text-[#8F96A8]">
                                {idx + 1}
                              </span>
                              <span className="truncate font-medium text-white">
                                {leader.displayName}
                              </span>
                            </span>
                            <span className="font-mono-tabular font-bold text-[#34D399] shrink-0">
                              {leader.score}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#8F96A8] pt-1">
                        <Users className="inline h-3.5 w-3.5 mr-1 -mt-0.5 text-[#64748B]" />
                        {t.competitions.noEventLeaders}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => startTrainingFor(ev.exercise)}
                    className="min-h-[44px] w-full rounded-full border border-white/15 bg-[#0E131D] px-4 text-xs font-bold text-white hover:border-[#10B981] hover:text-[#34D399] transition-colors"
                  >
                    {t.competitions.joinChallenge}
                  </button>
                </section>
              );
            })}
          </div>
        </div>
      )}

      <AthleteProfileModal uid={inspectUid} onClose={() => setInspectUid(null)} />
    </div>
  );
};
