import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COLLECTIBLE_CATALOG,
  evaluateUnlockedCollectibles,
  getCollectibleProgress,
} from './collectibles';
import {
  calculateLevelFromXp,
  calculateXpFromRecords,
  computeAthleteMissions,
  xpRequiredForLevel,
} from './competition';
import {
  createInitialPoseEngineState,
  evaluateExerciseFrame,
  smoothLandmarks,
  type PoseLandmarkPoint,
} from './poseEngine';

test('non-linear level curve enforces exact thresholds and progressive scaling', () => {
  const expected = [200, 300, 500, 750, 1100, 1550, 2100, 2800, 3650, 4650];
  for (let i = 0; i < expected.length; i += 1) {
    assert.equal(xpRequiredForLevel(i + 1), expected[i]);
  }
  assert.ok(xpRequiredForLevel(11) > xpRequiredForLevel(10));
  assert.ok(xpRequiredForLevel(12) > xpRequiredForLevel(11));

  assert.equal(calculateLevelFromXp(0).level, 1);
  assert.equal(calculateLevelFromXp(199).level, 1);
  assert.equal(calculateLevelFromXp(200).level, 2);
  assert.equal(calculateLevelFromXp(500).level, 3);
  assert.equal(calculateLevelFromXp(1000).level, 4);

  const fromServer = calculateXpFromRecords({
    records: [{ exercise: 'pushups', totalVerifiedReps: 10 }],
    matchesPlayed: 1,
    matchesWon: 1,
    serverXp: 1100,
  });
  assert.equal(fromServer.totalXp, 1100);
  assert.equal(fromServer.level, 4);
});

test('collectibles are strictly non-purchasable and unlock solely from athletic milestones', () => {
  assert.equal(COLLECTIBLE_CATALOG.length, 16);
  const winterItems = COLLECTIBLE_CATALOG.filter((item) => item.season === 'winter');
  assert.equal(winterItems.length, 6);
  for (const item of COLLECTIBLE_CATALOG) {
    assert.equal(item.purchasable, false);
  }

  const novice = evaluateUnlockedCollectibles({
    verifiedSessions: 0,
    verifiedReps: 0,
    bestStreak: 0,
    highFormSessions: 0,
    wins: 0,
    level: 1,
    questStages: 0,
    league: 'Bronze',
  });
  assert.deepEqual(novice, []);

  const veteran = evaluateUnlockedCollectibles({
    verifiedSessions: 12,
    verifiedReps: 600,
    bestStreak: 5,
    highFormSessions: 4,
    wins: 2,
    level: 5,
    questStages: 5,
    league: 'Gold',
  });
  assert.ok(veteran.includes('iron_knuckles'));
  assert.ok(veteran.includes('precision_visor'));
  assert.ok(veteran.includes('carbon_katana'));
  assert.ok(veteran.includes('vanguard_shield'));
  assert.ok(!veteran.includes('apex_aegis_blade'));
  for (const w of winterItems) {
    assert.ok(!veteran.includes(w.id), `winter artifact ${w.id} should require harder trials`);
  }

  const blade = COLLECTIBLE_CATALOG.find((c) => c.id === 'apex_aegis_blade')!;
  assert.equal(
    getCollectibleProgress(blade, {
      verifiedSessions: 50,
      verifiedReps: 2000,
      bestStreak: 14,
      highFormSessions: 10,
      wins: 10,
      level: 10,
      questStages: 9,
      league: 'Legend',
    }).unlocked,
    true
  );
});

test('athlete missions compute progress deterministically', () => {
  const list = computeAthleteMissions({
    todayVerifiedReps: 40,
    dailyGoalReps: 40,
    weeklyVerifiedReps: 120,
    highFormSessionsCount: 2,
    streakDays: 3,
    wins: 1,
    completedQuestStages: 2,
    verifiedByExercise: { pushups: 260 },
  });
  const daily = list.find((m) => m.id === 'daily_goal')!;
  const pushups = list.find((m) => m.id === 'pushup_mastery')!;
  const trial = list.find((m) => m.id === 'form_trial')!;
  assert.equal(daily.completed, true);
  assert.equal(pushups.completed, true);
  assert.equal(trial.completed, false);
});

function blankLandmarks(): PoseLandmarkPoint[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0.95 }));
}

function makePushupFrame(elbowBent: boolean, straightBack = true): PoseLandmarkPoint[] {
  const lm = blankLandmarks();
  // Left side 11 (shoulder), 13 (elbow), 15 (wrist), 23 (hip), 27 (ankle)
  lm[11] = { x: 0.3, y: elbowBent ? 0.65 : 0.4, visibility: 0.99 };
  lm[13] = { x: elbowBent ? 0.22 : 0.3, y: 0.62, visibility: 0.99 };
  lm[15] = { x: 0.3, y: 0.85, visibility: 0.99 };
  lm[23] = { x: 0.55, y: straightBack ? (elbowBent ? 0.66 : 0.52) : 0.88, visibility: 0.99 };
  lm[27] = { x: 0.8, y: elbowBent ? 0.67 : 0.64, visibility: 0.99 };
  return lm;
}

test('poseEngine filters bad pushup form, applies EMA smoothing, and enforces rep cooldown', () => {
  let state = createInitialPoseEngineState();

  const s1 = smoothLandmarks(null, makePushupFrame(false));
  assert.ok(s1 && s1.length === 33);

  // Arm cycle from confirmed straight-arm top position
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 1000,
  }).nextState;
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 1060,
  }).nextState;
  assert.equal(state.reps, 0);

  // Full depth with collapsed hip for 6 frames invalidates cycle
  for (let i = 0; i < 6; i += 1) {
    const collapsed = evaluateExerciseFrame({
      exercise: 'pushups',
      landmarks: makePushupFrame(true, false),
      state,
      nowMs: 1200 + i * 100,
    });
    state = collapsed.nextState;
  }
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 1950,
  }).nextState;
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 2020,
  }).nextState;
  assert.equal(state.reps, 0);

  // Proper depth (2 frames) then full extension (2 frames) after cooldown -> rep counted!
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(true, true),
    state,
    nowMs: 2300,
  }).nextState;
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(true, true),
    state,
    nowMs: 2360,
  }).nextState;
  state = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 2850,
  }).nextState;
  const goodUp = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: makePushupFrame(false, true),
    state,
    nowMs: 2920,
  });
  state = goodUp.nextState;
  assert.equal(state.reps, 1);
  assert.equal(goodUp.repIncremented, true);
});
