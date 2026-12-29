export type ExerciseType = 'pushups' | 'squats' | 'situps' | 'planks' | 'pullups';
export type MatchFormat = 'sprint_60' | 'endurance_120' | 'target_30';
export type WorkoutModeId = 'standard' | 'endurance' | 'form_accuracy' | 'timed_sprint';
export type LeagueTier =
  | 'Bronze'
  | 'Silver'
  | 'Gold'
  | 'Platinum'
  | 'Diamond'
  | 'Master'
  | 'Legend';

export const EXERCISE_ORDER: ExerciseType[] = [
  'pushups',
  'squats',
  'planks',
  'situps',
  'pullups',
];

export const XP_PER_UNIT: Record<ExerciseType, number> = {
  pushups: 12,
  squats: 10,
  planks: 3,
  situps: 10,
  pullups: 25,
};

export const LEAGUE_TIERS: { tier: LeagueTier; minRating: number; maxRating: number | null }[] = [
  { tier: 'Bronze', minRating: 0, maxRating: 1199 },
  { tier: 'Silver', minRating: 1200, maxRating: 1399 },
  { tier: 'Gold', minRating: 1400, maxRating: 1599 },
  { tier: 'Platinum', minRating: 1600, maxRating: 1799 },
  { tier: 'Diamond', minRating: 1800, maxRating: 1999 },
  { tier: 'Master', minRating: 2000, maxRating: 2249 },
  { tier: 'Legend', minRating: 2250, maxRating: null },
];

export const MATCH_FORMATS: Record<MatchFormat, { durationSec: number; targetReps: number | null }> = {
  sprint_60: { durationSec: 60, targetReps: null },
  endurance_120: { durationSec: 120, targetReps: null },
  target_30: { durationSec: 180, targetReps: 30 },
};

export const WORKOUT_MODES: {
  id: WorkoutModeId;
  targetSec?: number;
  minFormScore?: number;
  xpMultiplier: number;
}[] = [
  { id: 'standard', xpMultiplier: 1.0 },
  { id: 'timed_sprint', targetSec: 60, xpMultiplier: 1.15 },
  { id: 'endurance', targetSec: 120, xpMultiplier: 1.25 },
  { id: 'form_accuracy', minFormScore: 90, xpMultiplier: 1.35 },
];

export interface FreeWorkoutCatalogItem {
  id: string;
  category: 'variation' | 'program';
  baseExercise: ExerciseType;
  durationWeeks?: number;
  sessionsPerWeek?: number;
}

export const WORKOUT_CATALOG: FreeWorkoutCatalogItem[] = [
  {
    id: 'diamond_pushups',
    category: 'variation',
    baseExercise: 'pushups',
  },
  {
    id: 'decline_pushups',
    category: 'variation',
    baseExercise: 'pushups',
  },
  {
    id: 'program_4wk_foundation',
    category: 'program',
    baseExercise: 'pushups',
    durationWeeks: 4,
    sessionsPerWeek: 4,
  },
  {
    id: 'program_6wk_calisthenics',
    category: 'program',
    baseExercise: 'pullups',
    durationWeeks: 6,
    sessionsPerWeek: 5,
  },
  {
    id: 'program_8wk_legend',
    category: 'program',
    baseExercise: 'squats',
    durationWeeks: 8,
    sessionsPerWeek: 5,
  },
];

export interface ChallengeDefinition {
  id: string;
  scope: 'daily' | 'weekly' | 'community' | 'team';
  exercise: ExerciseType;
  targetReps: number;
  dailySafeCap: number;
  xpReward: number;
}

export const SAFE_CHALLENGES: ChallengeDefinition[] = [
  {
    id: 'daily_pushups_30',
    scope: 'daily',
    exercise: 'pushups',
    targetReps: 30,
    dailySafeCap: 80,
    xpReward: 120,
  },
  {
    id: 'daily_squats_40',
    scope: 'daily',
    exercise: 'squats',
    targetReps: 40,
    dailySafeCap: 100,
    xpReward: 150,
  },
  {
    id: 'daily_pullups_15',
    scope: 'daily',
    exercise: 'pullups',
    targetReps: 15,
    dailySafeCap: 45,
    xpReward: 180,
  },
  {
    id: 'weekly_core_150',
    scope: 'weekly',
    exercise: 'situps',
    targetReps: 150,
    dailySafeCap: 60,
    xpReward: 400,
  },
  {
    id: 'weekly_plank_300',
    scope: 'weekly',
    exercise: 'planks',
    targetReps: 300,
    dailySafeCap: 180,
    xpReward: 420,
  },
  {
    id: 'community_pushups_10000',
    scope: 'community',
    exercise: 'pushups',
    targetReps: 10000,
    dailySafeCap: 100,
    xpReward: 500,
  },
  {
    id: 'team_squats_500',
    scope: 'team',
    exercise: 'squats',
    targetReps: 500,
    dailySafeCap: 100,
    xpReward: 450,
  },
];

export function getLeagueForRating(rating: number): LeagueTier {
  const safeRating = Math.max(0, Math.round(rating));
  for (let i = LEAGUE_TIERS.length - 1; i >= 0; i -= 1) {
    if (safeRating >= LEAGUE_TIERS[i].minRating) {
      return LEAGUE_TIERS[i].tier;
    }
  }
  return 'Bronze';
}

export function getNextLeagueProgress(rating: number): {
  currentTier: LeagueTier;
  nextTier: LeagueTier | null;
  progressPct: number;
  pointsToNext: number;
} {
  const currentTier = getLeagueForRating(rating);
  const idx = LEAGUE_TIERS.findIndex((l) => l.tier === currentTier);
  const current = LEAGUE_TIERS[idx];
  const next = idx < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[idx + 1] : null;
  if (!next) {
    return { currentTier, nextTier: null, progressPct: 100, pointsToNext: 0 };
  }
  const span = next.minRating - current.minRating;
  const gained = Math.max(0, rating - current.minRating);
  const progressPct = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return {
    currentTier,
    nextTier: next.tier,
    progressPct,
    pointsToNext: Math.max(0, next.minRating - rating),
  };
}

export interface EloOutcomeInput {
  player1Uid: string;
  player2Uid: string;
  player1Rating: number;
  player2Rating: number;
  player1Matches: number;
  player2Matches: number;
  player1Reps: number;
  player2Reps: number;
  forfeitedUid?: string | null;
}

export interface EloOutcomeResult {
  winnerUid: string | null;
  isDraw: boolean;
  p1NewRating: number;
  p2NewRating: number;
  p1Delta: number;
  p2Delta: number;
  p1NewLeague: LeagueTier;
  p2NewLeague: LeagueTier;
  p1LeagueChanged: boolean;
  p2LeagueChanged: boolean;
}

export function calculateEloMatchOutcome(input: EloOutcomeInput): EloOutcomeResult {
  const {
    player1Uid,
    player2Uid,
    player1Rating,
    player2Rating,
    player1Matches,
    player2Matches,
    player1Reps,
    player2Reps,
    forfeitedUid,
  } = input;

  let score1 = 0.5;
  let winnerUid: string | null = null;
  let isDraw = false;

  if (forfeitedUid === player1Uid) {
    score1 = 0;
    winnerUid = player2Uid;
  } else if (forfeitedUid === player2Uid) {
    score1 = 1;
    winnerUid = player1Uid;
  } else if (player1Reps > player2Reps) {
    score1 = 1;
    winnerUid = player1Uid;
  } else if (player2Reps > player1Reps) {
    score1 = 0;
    winnerUid = player2Uid;
  } else {
    score1 = 0.5;
    isDraw = true;
  }

  const score2 = 1 - score1;
  const expected1 = 1 / (1 + Math.pow(10, (player2Rating - player1Rating) / 400));
  const expected2 = 1 - expected1;

  const k1 = player1Matches < 30 ? 32 : 24;
  const k2 = player2Matches < 30 ? 32 : 24;

  const rawDelta1 = Math.round(k1 * (score1 - expected1));
  const rawDelta2 = Math.round(k2 * (score2 - expected2));

  const p1NewRating = Math.max(100, player1Rating + rawDelta1);
  const p2NewRating = Math.max(100, player2Rating + rawDelta2);

  const p1OldLeague = getLeagueForRating(player1Rating);
  const p2OldLeague = getLeagueForRating(player2Rating);
  const p1NewLeague = getLeagueForRating(p1NewRating);
  const p2NewLeague = getLeagueForRating(p2NewRating);

  return {
    winnerUid,
    isDraw,
    p1NewRating,
    p2NewRating,
    p1Delta: p1NewRating - player1Rating,
    p2Delta: p2NewRating - player2Rating,
    p1NewLeague,
    p2NewLeague,
    p1LeagueChanged: p1OldLeague !== p1NewLeague,
    p2LeagueChanged: p2OldLeague !== p2NewLeague,
  };
}

export interface RepValidationResult {
  valid: boolean;
  reason?: 'negative_or_zero' | 'cadence_too_fast' | 'exceeds_duration_cap' | 'no_regression_allowed';
}

const MAX_REPS_PER_SEC: Record<ExerciseType, number> = {
  pushups: 2.2,
  squats: 1.8,
  situps: 1.8,
  planks: 1.05,
  pullups: 1.4,
};

export function validateRepSubmission(params: {
  exercise: ExerciseType;
  previousReps: number;
  nextReps: number;
  elapsedSec: number;
}): RepValidationResult {
  const { exercise, previousReps, nextReps, elapsedSec } = params;
  if (!Number.isFinite(nextReps) || nextReps < 0) {
    return { valid: false, reason: 'negative_or_zero' };
  }
  if (nextReps < previousReps) {
    return { valid: false, reason: 'no_regression_allowed' };
  }
  if (nextReps === previousReps) {
    return { valid: true };
  }
  const safeElapsed = Math.max(1, elapsedSec);
  const maxAllowedForDuration = Math.ceil(safeElapsed * MAX_REPS_PER_SEC[exercise]) + 2;
  if (nextReps > maxAllowedForDuration) {
    return { valid: false, reason: 'cadence_too_fast' };
  }
  if (nextReps > 1000) {
    return { valid: false, reason: 'exceeds_duration_cap' };
  }
  return { valid: true };
}

export function getIsoWeekKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getLocalDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentSeasonKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return `${year}-S${quarter}`;
}

export interface XpLevelResult {
  totalXp: number;
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgressPct: number;
  tierKey: 'novice' | 'contender' | 'vanguard' | 'titan' | 'champion' | 'legend';
  accentHex: string;
}

/**
 * Exact non-linear level curve:
 * L1->2: 200, L2->3: 300, L3->4: 500, L4->5: 750, L5->6: 1100,
 * L6->7: 1550, L7->8: 2100, L8->9: 2800, L9->10: 3650, L10->11: 4650
 * L11+: accelerating non-linear progression.
 */
const NONLINEAR_LEVEL_REQUIREMENTS = [
  200, // L1 -> L2
  300, // L2 -> L3
  500, // L3 -> L4
  750, // L4 -> L5
  1100, // L5 -> L6
  1550, // L6 -> L7
  2100, // L7 -> L8
  2800, // L8 -> L9
  3650, // L9 -> L10
  4650, // L10 -> L11
];

export function xpRequiredForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel <= NONLINEAR_LEVEL_REQUIREMENTS.length) {
    return NONLINEAR_LEVEL_REQUIREMENTS[safeLevel - 1];
  }
  // Accelerating non-linear progression beyond Level 10:
  // delta grows by +200 per level from the L10 step (1000) -> 4650 + sum
  let req = 4650;
  for (let lv = 11; lv <= safeLevel; lv += 1) {
    req += 1000 + (lv - 10) * 200;
  }
  return req;
}

export function getLevelTierStyle(level: number): {
  tierKey: XpLevelResult['tierKey'];
  accentHex: string;
  ringBg: string;
} {
  if (level >= 15) return { tierKey: 'legend', accentHex: '#F43F5E', ringBg: 'from-[#2A101B] to-[#121722]' };
  if (level >= 11) return { tierKey: 'champion', accentHex: '#A855F7', ringBg: 'from-[#1F132E] to-[#121722]' };
  if (level >= 8) return { tierKey: 'titan', accentHex: '#F59E0B', ringBg: 'from-[#261B0D] to-[#121722]' };
  if (level >= 5) return { tierKey: 'vanguard', accentHex: '#38BDF8', ringBg: 'from-[#0E2030] to-[#121722]' };
  if (level >= 3) return { tierKey: 'contender', accentHex: '#10B981', ringBg: 'from-[#0E261F] to-[#121722]' };
  return { tierKey: 'novice', accentHex: '#34D399', ringBg: 'from-[#121722] to-[#0E131D]' };
}

export function calculateLevelFromXp(totalXp: number): XpLevelResult {
  const safeXp = Math.max(0, Math.round(totalXp));
  let level = 1;
  let remaining = safeXp;
  let req = xpRequiredForLevel(level);
  while (remaining >= req && level < 100) {
    remaining -= req;
    level += 1;
    req = xpRequiredForLevel(level);
  }
  const levelProgressPct = Math.min(100, Math.max(0, Math.round((remaining / req) * 100)));
  const style = getLevelTierStyle(level);
  return {
    totalXp: safeXp,
    level,
    xpIntoLevel: remaining,
    xpForNextLevel: req,
    levelProgressPct,
    tierKey: style.tierKey,
    accentHex: style.accentHex,
  };
}

export function calculateXpFromRecords(params: {
  records: { exercise: ExerciseType; totalVerifiedReps: number }[];
  matchesPlayed?: number;
  matchesWon?: number;
  serverXp?: number;
}): XpLevelResult {
  let computed = (params.matchesPlayed ?? 0) * 60 + (params.matchesWon ?? 0) * 40;
  for (const r of params.records) {
    computed += Math.max(0, r.totalVerifiedReps) * (XP_PER_UNIT[r.exercise] ?? 10);
  }
  const effectiveXp =
    typeof params.serverXp === 'number' && Number.isFinite(params.serverXp)
      ? Math.max(computed, Math.round(params.serverXp))
      : computed;
  return calculateLevelFromXp(effectiveXp);
}

export interface StreakCalendarDay {
  dateKey: string;
  dayNumber: number;
  active: boolean;
  isToday: boolean;
}

export interface StreakResult {
  currentStreak: number;
  bestStreak: number;
  last7Days: StreakCalendarDay[];
}

export function calculateStreakAndWeekCalendar(
  sessionTimestampsMs: number[],
  nowMs = Date.now()
): StreakResult {
  const activeDates = new Set<string>();
  for (const ts of sessionTimestampsMs) {
    if (Number.isFinite(ts) && ts > 0) {
      activeDates.add(getLocalDateKey(ts));
    }
  }

  const today = new Date(nowMs);
  today.setHours(0, 0, 0, 0);
  const todayMs = today.getTime();
  const oneDayMs = 86400000;

  const last7Days: StreakCalendarDay[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(todayMs - offset * oneDayMs);
    const key = getLocalDateKey(dayDate.getTime());
    last7Days.push({
      dateKey: key,
      dayNumber: dayDate.getDate(),
      active: activeDates.has(key),
      isToday: offset === 0,
    });
  }

  const todayKey = getLocalDateKey(todayMs);
  const yesterdayKey = getLocalDateKey(todayMs - oneDayMs);
  let currentStreak = 0;
  let cursorMs = activeDates.has(todayKey)
    ? todayMs
    : activeDates.has(yesterdayKey)
      ? todayMs - oneDayMs
      : -1;

  while (cursorMs > 0 && activeDates.has(getLocalDateKey(cursorMs))) {
    currentStreak += 1;
    cursorMs -= oneDayMs;
  }

  const sortedKeys = Array.from(activeDates).sort();
  let bestStreak = 0;
  let run = 0;
  let prevDayEpoch: number | null = null;
  for (const key of sortedKeys) {
    const [y, m, d] = key.split('-').map(Number);
    const epochDays = Math.floor(Date.UTC(y, m - 1, d) / oneDayMs);
    if (prevDayEpoch !== null && epochDays === prevDayEpoch + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevDayEpoch = epochDays;
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    last7Days,
  };
}

export type QuestZoneId = 'meadow' | 'forest';

export interface QuestStageDef {
  stageNumber: number;
  zone: QuestZoneId;
  exercise: ExerciseType;
  targetReps: number;
  cumulativeExerciseReps: number;
  isCheckpoint: boolean;
  xpBonus: number;
}

export const QUEST_STAGES: QuestStageDef[] = [
  { stageNumber: 1, zone: 'meadow', exercise: 'pushups', targetReps: 25, cumulativeExerciseReps: 25, isCheckpoint: false, xpBonus: 150 },
  { stageNumber: 2, zone: 'meadow', exercise: 'squats', targetReps: 35, cumulativeExerciseReps: 35, isCheckpoint: false, xpBonus: 180 },
  { stageNumber: 3, zone: 'meadow', exercise: 'planks', targetReps: 60, cumulativeExerciseReps: 60, isCheckpoint: false, xpBonus: 200 },
  { stageNumber: 4, zone: 'meadow', exercise: 'situps', targetReps: 40, cumulativeExerciseReps: 40, isCheckpoint: false, xpBonus: 220 },
  { stageNumber: 5, zone: 'meadow', exercise: 'pullups', targetReps: 12, cumulativeExerciseReps: 12, isCheckpoint: false, xpBonus: 300 },
  { stageNumber: 6, zone: 'meadow', exercise: 'pushups', targetReps: 75, cumulativeExerciseReps: 100, isCheckpoint: true, xpBonus: 450 },
  { stageNumber: 7, zone: 'forest', exercise: 'squats', targetReps: 85, cumulativeExerciseReps: 120, isCheckpoint: false, xpBonus: 400 },
  { stageNumber: 8, zone: 'forest', exercise: 'situps', targetReps: 80, cumulativeExerciseReps: 120, isCheckpoint: false, xpBonus: 420 },
  { stageNumber: 9, zone: 'forest', exercise: 'pullups', targetReps: 28, cumulativeExerciseReps: 40, isCheckpoint: true, xpBonus: 600 },
];

export interface QuestStageStatus extends QuestStageDef {
  currentValue: number;
  prevThreshold: number;
  stageCurrent: number;
  stageTotal: number;
  progressPct: number;
  completed: boolean;
  unlocked: boolean;
  isCurrent: boolean;
}

export interface QuestProgressSummary {
  stages: QuestStageStatus[];
  currentStage: QuestStageStatus;
  completedCount: number;
}

export function computeQuestProgress(
  verifiedByExercise: Partial<Record<ExerciseType, number>>
): QuestProgressSummary {
  const prevMap: Partial<Record<ExerciseType, number>> = {};
  const rawStages = QUEST_STAGES.map((stage) => {
    const prevThreshold = prevMap[stage.exercise] ?? 0;
    const totalDone = Math.max(0, verifiedByExercise[stage.exercise] ?? 0);
    const stageTotal = Math.max(1, stage.cumulativeExerciseReps - prevThreshold);
    const stageCurrent = Math.min(stageTotal, Math.max(0, totalDone - prevThreshold));
    const completed = totalDone >= stage.cumulativeExerciseReps;
    const progressPct = Math.min(100, Math.round((stageCurrent / stageTotal) * 100));
    prevMap[stage.exercise] = stage.cumulativeExerciseReps;
    return {
      ...stage,
      currentValue: totalDone,
      prevThreshold,
      stageCurrent,
      stageTotal,
      progressPct,
      completed,
      unlocked: false,
      isCurrent: false,
    };
  });

  let foundCurrent = false;
  const stages: QuestStageStatus[] = rawStages.map((s, idx) => {
    const prevCompleted = idx === 0 ? true : rawStages[idx - 1].completed;
    const unlocked = prevCompleted || s.completed;
    let isCurrent = false;
    if (!foundCurrent && !s.completed) {
      isCurrent = true;
      foundCurrent = true;
    }
    return { ...s, unlocked, isCurrent };
  });

  if (!foundCurrent && stages.length > 0) {
    stages[stages.length - 1].isCurrent = true;
  }

  const currentStage = stages.find((s) => s.isCurrent) ?? stages[0];
  const completedCount = stages.filter((s) => s.completed).length;
  return { stages, currentStage, completedCount };
}

export interface AthleteMissionItem {
  id: string;
  category: 'daily' | 'weekly' | 'trial' | 'achievement';
  current: number;
  target: number;
  completed: boolean;
  xpReward: number;
}

export function computeAthleteMissions(params: {
  todayVerifiedReps: number;
  dailyGoalReps: number;
  weeklyVerifiedReps: number;
  highFormSessionsCount: number;
  streakDays: number;
  wins: number;
  completedQuestStages: number;
  verifiedByExercise: Partial<Record<ExerciseType, number>>;
}): AthleteMissionItem[] {
  const pushupsTotal = params.verifiedByExercise.pushups ?? 0;
  return [
    {
      id: 'daily_goal',
      category: 'daily',
      current: Math.min(params.dailyGoalReps, params.todayVerifiedReps),
      target: Math.max(1, params.dailyGoalReps),
      completed: params.todayVerifiedReps >= params.dailyGoalReps,
      xpReward: 120,
    },
    {
      id: 'form_trial',
      category: 'trial',
      current: Math.min(3, params.highFormSessionsCount),
      target: 3,
      completed: params.highFormSessionsCount >= 3,
      xpReward: 220,
    },
    {
      id: 'weekly_volume',
      category: 'weekly',
      current: Math.min(200, params.weeklyVerifiedReps),
      target: 200,
      completed: params.weeklyVerifiedReps >= 200,
      xpReward: 350,
    },
    {
      id: 'streak_7',
      category: 'achievement',
      current: Math.min(7, params.streakDays),
      target: 7,
      completed: params.streakDays >= 7,
      xpReward: 300,
    },
    {
      id: 'pushup_mastery',
      category: 'achievement',
      current: Math.min(250, pushupsTotal),
      target: 250,
      completed: pushupsTotal >= 250,
      xpReward: 400,
    },
    {
      id: 'arena_champion',
      category: 'achievement',
      current: Math.min(5, params.wins),
      target: 5,
      completed: params.wins >= 5,
      xpReward: 450,
    },
    {
      id: 'quest_trailblazer',
      category: 'achievement',
      current: Math.min(5, params.completedQuestStages),
      target: 5,
      completed: params.completedQuestStages >= 5,
      xpReward: 380,
    },
  ];
}

const DISCIPLINE_THRESHOLDS: Record<ExerciseType, [number, number, number, number, number, number]> = {
  pushups: [30, 100, 250, 600, 1200, 2500],
  squats: [40, 140, 320, 750, 1500, 3000],
  situps: [40, 140, 320, 750, 1500, 3000],
  planks: [90, 300, 720, 1600, 3200, 6000],
  pullups: [12, 40, 100, 220, 450, 900],
};

const TIER_SEQUENCE: LeagueTier[] = [
  'Bronze',
  'Silver',
  'Gold',
  'Platinum',
  'Diamond',
  'Master',
  'Legend',
];

export function getExerciseDisciplineRank(exercise: ExerciseType, verifiedTotal: number): LeagueTier {
  const safe = Math.max(0, verifiedTotal);
  const steps = DISCIPLINE_THRESHOLDS[exercise];
  let idx = 0;
  for (let i = 0; i < steps.length; i += 1) {
    if (safe >= steps[i]) idx = i + 1;
  }
  return TIER_SEQUENCE[idx] ?? 'Bronze';
}

export interface RankingPlacementsSummary {
  firstPlace: number;
  top3: number;
  top10: number;
  top50: number;
}

export function computeRankingPlacements(rankPositions: number[]): RankingPlacementsSummary {
  let firstPlace = 0;
  let top3 = 0;
  let top10 = 0;
  let top50 = 0;
  for (const pos of rankPositions) {
    if (!Number.isFinite(pos) || pos <= 0) continue;
    if (pos === 1) firstPlace += 1;
    if (pos <= 3) top3 += 1;
    if (pos <= 10) top10 += 1;
    if (pos <= 50) top50 += 1;
  }
  return { firstPlace, top3, top10, top50 };
}
