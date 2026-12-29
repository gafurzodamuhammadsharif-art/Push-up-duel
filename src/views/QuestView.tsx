import React, { useMemo, useState } from 'react';
import { Check, Flame, Lock, Mountain, Shield, Trophy, Zap } from 'lucide-react';
import { QuestStageEmblem } from '../components/ExerciseIcons';
import { useApp } from '../context/AppContext';
import { resolveMediaUrl } from '../lib/mediaAssets';
import {
  calculateStreakAndWeekCalendar,
  calculateXpFromRecords,
  computeQuestProgress,
  type ExerciseType,
  type QuestStageStatus,
} from '../lib/competition';

export const QuestView: React.FC = () => {
  const {
    t,
    profile,
    athleteRating,
    exerciseRecords,
    trainingSessions,
    startTrainingFor,
  } = useApp();

  const verifiedByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps;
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

  const streak = useMemo(
    () => calculateStreakAndWeekCalendar(trainingSessions.map((s) => s.createdAtMs)),
    [trainingSessions]
  );

  const quest = useMemo(
    () => computeQuestProgress(verifiedByExercise),
    [verifiedByExercise]
  );

  const [selectedStageNum, setSelectedStageNum] = useState<number | null>(null);
  const activeStage =
    quest.stages.find((s) => s.stageNumber === selectedStageNum) ?? quest.currentStage;

  const league = athleteRating?.league ?? 'Bronze';
  const initials = (profile?.displayName || profile?.username || 'A')
    .slice(0, 2)
    .toUpperCase();

  const stageMeta = (num: number, fallbackEx: ExerciseType, fallbackTarget: number) =>
    t.quest.stages[num] ?? {
      title: t.exercises[fallbackEx].name,
      subtitle: `${fallbackTarget} ${t.exercises[fallbackEx].unit}`,
    };

  const baseCampRow1 = quest.stages.slice(0, 3); // 1, 2, 3
  const baseCampRow2 = [quest.stages[5], quest.stages[4], quest.stages[3]]; // 6, 5, 4
  const summitRow = quest.stages.slice(6, 9); // 7, 8, 9

  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - xpSummary.levelProgressPct / 100);

  const renderStageNode = (stage: QuestStageStatus) => {
    const isSelected = activeStage.stageNumber === stage.stageNumber;
    const borderClass = stage.isCurrent
      ? 'border-[#F59E0B] shadow-[0_0_24px_rgba(245,158,11,0.24)] bg-[#1F1A14]'
      : stage.completed
        ? 'border-[#10B981]/80 bg-[#0F261F]'
        : stage.isCheckpoint
          ? 'border-[#FB7185]/70 bg-[#24131C]'
          : 'border-white/15 bg-[#0E131D] opacity-80';

    return (
      <div key={stage.stageNumber} className="relative flex flex-col items-center">
        {stage.isCurrent && (
          <div className="mb-1.5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#38BDF8] bg-[#121722] overflow-hidden shadow-lg">
            {resolveMediaUrl(profile?.photoURL) ? (
              <img
                src={resolveMediaUrl(profile?.photoURL)}
                alt={profile?.displayName || ''}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-white">{initials}</span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={() => setSelectedStageNum(stage.stageNumber)}
          aria-label={stageMeta(stage.stageNumber, stage.exercise, stage.targetReps).title}
          className={`relative flex h-18 w-18 sm:h-20 sm:w-20 items-center justify-center rounded-full border-[3px] transition-transform active:scale-95 ${borderClass} ${
            isSelected ? 'ring-2 ring-white/75 ring-offset-2 ring-offset-[#0E1822]' : ''
          }`}
        >
          <QuestStageEmblem
            exercise={stage.exercise}
            isCheckpoint={stage.isCheckpoint}
            size="md"
          />

          {stage.completed && (
            <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-[#051B14]">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </span>
          )}
          {!stage.unlocked && !stage.completed && (
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0A0D12] border border-white/20 text-[#8F96A8]">
              <Lock className="h-3 w-3" />
            </span>
          )}
        </button>

        {stage.isCheckpoint ? (
          <span className="-mt-2.5 z-10 rounded-md bg-[#FB7185] px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-[#260610]">
            {t.quest.checkpointLabel}
          </span>
        ) : (
          <span className="-mt-2.5 z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-white/20 bg-[#0E131D] px-1.5 font-mono-tabular text-[11px] font-bold text-white">
            {stage.stageNumber}
          </span>
        )}
      </div>
    );
  };

  const selectedMeta = stageMeta(
    activeStage.stageNumber,
    activeStage.exercise,
    activeStage.targetReps
  );

  return (
    <div className="space-y-5">
      {/* Top Athlete Zone & Level Ring Card */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-[#38BDF8] bg-[#0E131D] overflow-hidden">
              {resolveMediaUrl(profile?.photoURL) ? (
                <img
                  src={resolveMediaUrl(profile?.photoURL)}
                  alt={profile?.displayName || ''}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-base font-bold text-white">{initials}</span>
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="text-lg sm:text-xl font-bold text-white truncate flex items-center gap-2">
                <Mountain className="h-4 w-4 text-[#34D399] shrink-0" />
                <span>{t.quest.zones[quest.currentStage.zone]}</span>
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold tabular-nums">
                <span className="inline-flex items-center gap-1 text-[#34D399]">
                  <Zap className="h-3.5 w-3.5" />
                  {xpSummary.totalXp} {t.quest.xpLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-[#38BDF8]">
                  <Shield className="h-3.5 w-3.5" />
                  {t.leagues[league]}
                </span>
                <span className="inline-flex items-center gap-1 text-[#F59E0B]">
                  <Flame className="h-3.5 w-3.5" />
                  {streak.currentStreak}
                </span>
              </div>
            </div>
          </div>

          {/* SVG Level Ring */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="#0E131D"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="#10B981"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-[9px] font-bold tracking-wider text-[#8F96A8]">
                {t.quest.levelShort}
              </span>
              <span className="font-mono-tabular text-base font-bold text-white">
                {xpSummary.level}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Alpine Stadium Elevation Ascent Path (zero cartoon monsters) */}
      <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-[#0E1822] via-[#101C28] to-[#0D111A] p-5 sm:p-8 space-y-8">
        {/* Subtle elevation grid markers */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 h-px border-t border-dashed border-white/[0.05]"
        />

        {/* Zone 1 Banner: Base Camp */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#34D399]">
            {t.quest.zones.meadow}
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Zone 1 Row 1: Stages 1 -> 2 -> 3 */}
        <div className="relative mx-auto max-w-lg">
          <div
            aria-hidden="true"
            className="absolute left-12 right-12 top-1/2 -translate-y-1/2 border-t-[3px] border-dashed border-white/15"
          />
          <div className="relative z-10 grid grid-cols-3 items-end gap-4">
            {baseCampRow1.map(renderStageNode)}
          </div>
        </div>

        {/* Connector down on right side */}
        <div className="mx-auto max-w-lg grid grid-cols-3">
          <div />
          <div />
          <div className="flex justify-center -my-4">
            <div className="h-10 border-l-[3px] border-dashed border-white/15" />
          </div>
        </div>

        {/* Zone 1 Row 2: Stages 6 (Milestone) <- 5 <- 4 */}
        <div className="relative mx-auto max-w-lg">
          <div
            aria-hidden="true"
            className="absolute left-12 right-12 top-1/2 -translate-y-1/2 border-t-[3px] border-dashed border-white/15"
          />
          <div className="relative z-10 grid grid-cols-3 items-end gap-4">
            {baseCampRow2.map(renderStageNode)}
          </div>
        </div>

        {/* Connector down on left side into Summit Arena */}
        <div className="mx-auto max-w-lg grid grid-cols-3">
          <div className="flex justify-center -my-4">
            <div className="h-10 border-l-[3px] border-dashed border-white/15" />
          </div>
          <div />
          <div />
        </div>

        {/* Zone 2 Banner: Summit Arena */}
        <div className="relative z-10 flex items-center gap-3 pt-2">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.22em] text-[#38BDF8]">
            {t.quest.zones.forest}
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Zone 2 Row: Stages 7 -> 8 -> 9 */}
        <div className="relative mx-auto max-w-lg pb-2">
          <div
            aria-hidden="true"
            className="absolute left-12 right-12 top-1/2 -translate-y-1/2 border-t-[3px] border-dashed border-white/15"
          />
          <div className="relative z-10 grid grid-cols-3 items-end gap-4">
            {summitRow.map(renderStageNode)}
          </div>
        </div>
      </section>

      {/* Selected Stage Detail & Primary CTA */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-medium text-[#8F96A8]">
              {t.home.stageLabel} {activeStage.stageNumber} · {t.quest.zones[activeStage.zone]}
            </p>
            <h2 className="text-lg font-bold text-white">{selectedMeta.title}</h2>
            <p className="text-xs text-[#8F96A8]">
              {selectedMeta.subtitle} · +{activeStage.xpBonus} {t.quest.xpLabel}
            </p>
          </div>
          <div className="text-right font-mono-tabular">
            <p className="text-lg font-bold text-[#34D399]">
              {activeStage.stageCurrent} / {activeStage.stageTotal}
            </p>
            <p className="text-[11px] text-[#8F96A8]">
              {activeStage.completed ? t.quest.completedBadge : t.quest.verifiedProgressHint}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => startTrainingFor(activeStage.exercise)}
          className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-6 py-3 text-base font-bold text-[#051B14] shadow-[0_8px_24px_rgba(16,185,129,0.2)] transition-colors hover:bg-[#059669]"
        >
          <Zap className="h-4 w-4 fill-current" />
          <span>
            {t.quest.startStageBtn}: {selectedMeta.title}
          </span>
        </button>

        {!activeStage.unlocked && !activeStage.completed && (
          <p className="flex items-center justify-center gap-1.5 text-xs text-[#8F96A8]">
            <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>{t.quest.lockedBadge}</span>
          </p>
        )}
      </section>
    </div>
  );
};
