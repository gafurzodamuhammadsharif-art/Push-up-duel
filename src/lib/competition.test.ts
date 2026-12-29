import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEloMatchOutcome,
  getLeagueForRating,
  getNextLeagueProgress,
  validateRepSubmission,
} from './competition';

test('league tiers map ratings accurately across all 7 leagues', () => {
  assert.equal(getLeagueForRating(1000), 'Bronze');
  assert.equal(getLeagueForRating(1200), 'Silver');
  assert.equal(getLeagueForRating(1450), 'Gold');
  assert.equal(getLeagueForRating(1600), 'Platinum');
  assert.equal(getLeagueForRating(1950), 'Diamond');
  assert.equal(getLeagueForRating(2100), 'Master');
  assert.equal(getLeagueForRating(2300), 'Legend');
});

test('next league progress calculates points remaining and percentage', () => {
  const prog = getNextLeagueProgress(1100);
  assert.equal(prog.currentTier, 'Bronze');
  assert.equal(prog.nextTier, 'Silver');
  assert.equal(prog.pointsToNext, 100);
  assert.equal(prog.progressPct, 92);

  const legend = getNextLeagueProgress(2400);
  assert.equal(legend.nextTier, null);
  assert.equal(legend.progressPct, 100);
});

test('Elo outcome awards positive delta to winner and handles ties & forfeits', () => {
  const winOutcome = calculateEloMatchOutcome({
    player1Uid: 'u1',
    player2Uid: 'u2',
    player1Rating: 1000,
    player2Rating: 1000,
    player1Matches: 0,
    player2Matches: 0,
    player1Reps: 32,
    player2Reps: 25,
  });
  assert.equal(winOutcome.winnerUid, 'u1');
  assert.equal(winOutcome.isDraw, false);
  assert.equal(winOutcome.p1Delta, 16);
  assert.equal(winOutcome.p2Delta, -16);
  assert.equal(winOutcome.p1NewRating, 1016);
  assert.equal(winOutcome.p2NewRating, 984);

  const drawOutcome = calculateEloMatchOutcome({
    player1Uid: 'u1',
    player2Uid: 'u2',
    player1Rating: 1200,
    player2Rating: 1200,
    player1Matches: 10,
    player2Matches: 10,
    player1Reps: 20,
    player2Reps: 20,
  });
  assert.equal(drawOutcome.isDraw, true);
  assert.equal(drawOutcome.winnerUid, null);
  assert.equal(drawOutcome.p1Delta, 0);

  const forfeitOutcome = calculateEloMatchOutcome({
    player1Uid: 'u1',
    player2Uid: 'u2',
    player1Rating: 1200,
    player2Rating: 1200,
    player1Matches: 5,
    player2Matches: 5,
    player1Reps: 15,
    player2Reps: 10,
    forfeitedUid: 'u1',
  });
  assert.equal(forfeitOutcome.winnerUid, 'u2');
  assert.ok(forfeitOutcome.p1Delta < 0);
});

test('rep plausibility validator rejects impossible cadences and regressions', () => {
  assert.equal(
    validateRepSubmission({ exercise: 'pushups', previousReps: 5, nextReps: 6, elapsedSec: 10 }).valid,
    true
  );
  assert.equal(
    validateRepSubmission({ exercise: 'pushups', previousReps: 10, nextReps: 8, elapsedSec: 10 }).valid,
    false
  );
  assert.equal(
    validateRepSubmission({ exercise: 'pushups', previousReps: 0, nextReps: 95, elapsedSec: 5 }).valid,
    false
  );
  assert.equal(
    validateRepSubmission({ exercise: 'planks', previousReps: 10, nextReps: 11, elapsedSec: 10 }).valid,
    true
  );
  assert.equal(
    validateRepSubmission({ exercise: 'pullups', previousReps: 0, nextReps: 10, elapsedSec: 10 }).valid,
    true
  );
  assert.equal(
    validateRepSubmission({ exercise: 'pullups', previousReps: 0, nextReps: 40, elapsedSec: 5 }).valid,
    false
  );
});

import {
  calculateLevelFromXp,
  calculateStreakAndWeekCalendar,
  calculateXpFromRecords,
  computeQuestProgress,
} from './competition';

test('XP and level progression scales cleanly from verified exercise records', () => {
  const lvl1 = calculateLevelFromXp(0);
  assert.equal(lvl1.level, 1);
  assert.equal(lvl1.levelProgressPct, 0);

  const lvl2 = calculateXpFromRecords({
    records: [
      { exercise: 'pushups', totalVerifiedReps: 20 }, // 240 XP
      { exercise: 'pullups', totalVerifiedReps: 4 },  // 100 XP
    ],
    matchesPlayed: 1, // +60 XP => 400 XP total
  });
  assert.equal(lvl2.totalXp, 400);
  assert.ok(lvl2.level >= 2);
});

test('streak calculator builds 7-day calendar and counts consecutive active days', () => {
  const now = new Date('2026-12-13T12:00:00Z').getTime();
  const oneDay = 86400000;
  const result = calculateStreakAndWeekCalendar(
    [now, now - oneDay, now - 2 * oneDay, now - 5 * oneDay],
    now
  );
  assert.equal(result.currentStreak, 3);
  assert.equal(result.bestStreak, 3);
  assert.equal(result.last7Days.length, 7);
  assert.equal(result.last7Days[6].isToday, true);
  assert.equal(result.last7Days[6].active, true);
});

test('quest milestone progression advances stage by stage from verified reps', () => {
  const emptyQuest = computeQuestProgress({});
  assert.equal(emptyQuest.completedCount, 0);
  assert.equal(emptyQuest.currentStage.stageNumber, 1);

  const afterPushups = computeQuestProgress({ pushups: 25, squats: 10 });
  assert.equal(afterPushups.stages[0].completed, true);
  assert.equal(afterPushups.currentStage.stageNumber, 2);
  assert.equal(afterPushups.currentStage.stageCurrent, 10);
});

import { computeRankingPlacements, getExerciseDisciplineRank } from './competition';

test('discipline ranks scale from real verified reps and ranking placements bucket accurately', () => {
  assert.equal(getExerciseDisciplineRank('pushups', 0), 'Bronze');
  assert.equal(getExerciseDisciplineRank('pushups', 35), 'Silver');
  assert.equal(getExerciseDisciplineRank('pullups', 100), 'Platinum');
  assert.equal(getExerciseDisciplineRank('planks', 6000), 'Legend');

  const placements = computeRankingPlacements([1, 2, 7, 19, 64, 0, -1]);
  assert.equal(placements.firstPlace, 1);
  assert.equal(placements.top3, 2);
  assert.equal(placements.top10, 3);
  assert.equal(placements.top50, 4);
});

