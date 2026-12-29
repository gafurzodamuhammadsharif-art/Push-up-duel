import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateJointAngle,
  createInitialPoseEngineState,
  evaluateExerciseFrame,
  type PoseLandmarkPoint,
} from './poseEngine';

function buildBaseLandmarks(): PoseLandmarkPoint[] {
  return Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
}

function makePushupTop(): PoseLandmarkPoint[] {
  const lm = buildBaseLandmarks();
  lm[11] = { x: 0.25, y: 0.42, visibility: 0.95 }; // shoulder
  lm[13] = { x: 0.25, y: 0.62, visibility: 0.95 }; // elbow
  lm[15] = { x: 0.25, y: 0.82, visibility: 0.95 }; // wrist
  lm[23] = { x: 0.55, y: 0.42, visibility: 0.95 }; // hip
  lm[25] = { x: 0.72, y: 0.42, visibility: 0.95 }; // knee
  lm[27] = { x: 0.88, y: 0.42, visibility: 0.95 }; // ankle
  return lm;
}

function makePushupHalf(): PoseLandmarkPoint[] {
  const lm = buildBaseLandmarks();
  lm[11] = { x: 0.25, y: 0.52, visibility: 0.95 };
  lm[13] = { x: 0.34, y: 0.65, visibility: 0.95 }; // ~125 deg elbow (partial)
  lm[15] = { x: 0.25, y: 0.82, visibility: 0.95 };
  lm[23] = { x: 0.55, y: 0.52, visibility: 0.95 };
  lm[25] = { x: 0.72, y: 0.52, visibility: 0.95 };
  lm[27] = { x: 0.88, y: 0.52, visibility: 0.95 };
  return lm;
}

function makePushupBottom(): PoseLandmarkPoint[] {
  const lm = buildBaseLandmarks();
  lm[11] = { x: 0.25, y: 0.66, visibility: 0.95 }; // shoulder dropped clearly
  lm[13] = { x: 0.40, y: 0.66, visibility: 0.95 }; // elbow ~90 deg
  lm[15] = { x: 0.40, y: 0.83, visibility: 0.95 }; // wrist on floor
  lm[23] = { x: 0.55, y: 0.66, visibility: 0.95 }; // straight body line
  lm[25] = { x: 0.72, y: 0.66, visibility: 0.95 };
  lm[27] = { x: 0.88, y: 0.66, visibility: 0.95 };
  return lm;
}

function makeStandingArmBend(): PoseLandmarkPoint[] {
  const lm = buildBaseLandmarks();
  lm[11] = { x: 0.5, y: 0.25, visibility: 0.95 }; // upright shoulder
  lm[13] = { x: 0.62, y: 0.38, visibility: 0.95 };
  lm[15] = { x: 0.50, y: 0.38, visibility: 0.95 }; // bent arm in air
  lm[23] = { x: 0.5, y: 0.55, visibility: 0.95 }; // hip directly below shoulder
  lm[25] = { x: 0.5, y: 0.75, visibility: 0.95 };
  lm[27] = { x: 0.5, y: 0.92, visibility: 0.95 };
  return lm;
}

test('calculateJointAngle returns 90 and 180 degrees accurately including portrait aspect ratio', () => {
  assert.equal(calculateJointAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }), 90);
  assert.equal(calculateJointAngle({ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }), 180);
  // In a 9:16 portrait video (aspect = 0.5625), equal pixel distances correspond to dx = dy / aspect
  assert.equal(
    calculateJointAngle({ x: 0, y: 0.5 }, { x: 0, y: 0 }, { x: 0.5 / 0.5625, y: 0 }, 0.5625),
    90
  );
});

test('missing landmarks returns formScore=0 (never fake 100%) and triggers standInFrame', () => {
  const res = evaluateExerciseFrame({
    exercise: 'squats',
    landmarks: null,
    state: createInitialPoseEngineState(),
    nowMs: 1000,
  });
  assert.equal(res.bodyDetected, false);
  assert.equal(res.formScore, 0);
  assert.equal(res.feedbackKey, 'standInFrame');
});

test('push-up FSM counts full verified cycle only, requires multi-frame confirmation, and prevents double counting', () => {
  let state = createInitialPoseEngineState();
  const top = makePushupTop();
  const down = makePushupBottom();

  // Single top frame does not arm cycle yet
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1000 }).nextState;
  assert.equal(state.cycleArmedFromStart, false);

  // Second top frame confirms ready_top
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1050 }).nextState;
  assert.equal(state.pushupStage, 'ready_top');
  assert.equal(state.cycleArmedFromStart, true);

  // Single noisy bottom spike does NOT confirm bottom
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state, nowMs: 1300 }).nextState;
  assert.notEqual(state.pushupStage, 'bottom');

  // Second bottom frame confirms bottom
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state, nowMs: 1350 }).nextState;
  assert.equal(state.pushupStage, 'bottom');
  assert.equal(state.reachedDepthInCurrentCycle, true);

  // Returning to top before min interval (750ms) does not count premature rep
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1700 }).nextState;
  const tooEarly = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1760 });
  state = tooEarly.nextState;
  assert.equal(tooEarly.repIncremented, false);
  assert.equal(state.reps, 0);

  // Full valid cycle with proper timing (>= 750ms) counts EXACTLY 1 rep
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state, nowMs: 2000 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state, nowMs: 2080 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 2550 }).nextState;
  const counted = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 2620 });
  state = counted.nextState;
  assert.equal(counted.repIncremented, true);
  assert.equal(state.reps, 1);

  // Holding top afterwards never double-counts
  for (let i = 1; i <= 5; i++) {
    const stay = evaluateExerciseFrame({
      exercise: 'pushups',
      landmarks: top,
      state,
      nowMs: 2620 + i * 200,
    });
    state = stay.nextState;
    assert.equal(stay.repIncremented, false);
    assert.equal(state.reps, 1);
  }
});

test('push-up rejects partial reps, standing arm bends, starting from bottom, and missing lower body', () => {
  const top = makePushupTop();
  const half = makePushupHalf();
  const down = makePushupBottom();
  const standing = makeStandingArmBend();

  // 1. Standing arm bends
  let s1 = createInitialPoseEngineState();
  for (let i = 0; i < 6; i++) {
    s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: standing, state: s1, nowMs: 1000 + i * 150 }).nextState;
  }
  assert.equal(s1.reps, 0);

  // 2. Partial half push-up (never reaches bottom threshold)
  let s2 = createInitialPoseEngineState();
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 1000 }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 1060 }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: half, state: s2, nowMs: 1400 }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: half, state: s2, nowMs: 1460 }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 2000 }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 2060 }).nextState;
  assert.equal(s2.reps, 0);

  // 3. Starting already at bottom -> standing up must not count
  let s3 = createInitialPoseEngineState();
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state: s3, nowMs: 1000 }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: down, state: s3, nowMs: 1060 }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s3, nowMs: 2000 }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s3, nowMs: 2060 }).nextState;
  assert.equal(s3.reps, 0);

  // 4. Lower body missing (cannot verify body alignment -> reject instead of assuming straight!)
  const upperOnly = makePushupTop();
  upperOnly[23] = { x: 0.55, y: 0.42, visibility: 0.1 };
  upperOnly[25] = { x: 0.72, y: 0.42, visibility: 0.1 };
  upperOnly[27] = { x: 0.88, y: 0.42, visibility: 0.1 };
  const missingBody = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: upperOnly,
    state: createInitialPoseEngineState(),
    nowMs: 1000,
  });
  assert.equal(missingBody.bodyDetected, false);
  assert.equal(missingBody.feedbackKey, 'standInFrame');
});

test('plank state machine accrues seconds only while horizontal and straight', () => {
  let state = createInitialPoseEngineState();
  const straightPlank = buildBaseLandmarks();
  straightPlank[11] = { x: 0.2, y: 0.5, visibility: 0.95 };
  straightPlank[23] = { x: 0.5, y: 0.5, visibility: 0.95 };
  straightPlank[27] = { x: 0.8, y: 0.5, visibility: 0.95 };

  state = evaluateExerciseFrame({ exercise: 'planks', landmarks: straightPlank, state, nowMs: 1000 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'planks', landmarks: straightPlank, state, nowMs: 1450 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'planks', landmarks: straightPlank, state, nowMs: 1900 }).nextState;
  const secFrame = evaluateExerciseFrame({ exercise: 'planks', landmarks: straightPlank, state, nowMs: 2300 });
  assert.equal(secFrame.repIncremented, true);
  assert.equal(secFrame.nextState.reps, 1);
});

test('pull-up state machine counts full chin-over-bar to dead-hang cycle with multi-frame confirmation', () => {
  let state = createInitialPoseEngineState();

  const hangPose = buildBaseLandmarks();
  hangPose[0] = { x: 0.5, y: 0.35, visibility: 0.95 };
  hangPose[11] = { x: 0.45, y: 0.42, visibility: 0.95 };
  hangPose[13] = { x: 0.45, y: 0.28, visibility: 0.95 };
  hangPose[15] = { x: 0.45, y: 0.14, visibility: 0.95 };

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hangPose, state, nowMs: 1000 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hangPose, state, nowMs: 1060 }).nextState;
  assert.equal(state.reps, 0);

  const topPullPose = buildBaseLandmarks();
  topPullPose[0] = { x: 0.5, y: 0.15, visibility: 0.95 };
  topPullPose[11] = { x: 0.45, y: 0.22, visibility: 0.95 };
  topPullPose[13] = { x: 0.35, y: 0.30, visibility: 0.95 };
  topPullPose[15] = { x: 0.44, y: 0.16, visibility: 0.95 };

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: topPullPose, state, nowMs: 1500 }).nextState;
  const pulled = evaluateExerciseFrame({ exercise: 'pullups', landmarks: topPullPose, state, nowMs: 1560 });
  state = pulled.nextState;
  assert.equal(pulled.repIncremented, false);
  assert.equal(state.phase, 'up');

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hangPose, state, nowMs: 2150 }).nextState;
  const backToHang = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hangPose, state, nowMs: 2220 });
  assert.equal(backToHang.repIncremented, true);
  assert.equal(backToHang.nextState.reps, 1);
});

function makeFrontPushupPose(opts: {
  noseY: number;
  shoulderY: number;
  shoulderHalfW: number;
  wristsVisible?: boolean;
  legsVisible?: boolean;
  hipY?: number;
  kneeY?: number;
}): PoseLandmarkPoint[] {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  const {
    noseY,
    shoulderY,
    shoulderHalfW,
    wristsVisible = false,
    legsVisible = false,
    hipY = shoulderY + 0.32,
    kneeY = shoulderY + 0.52,
  } = opts;
  lm[0] = { x: 0.5, y: noseY, visibility: 0.95 }; // nose centered
  lm[11] = { x: 0.5 - shoulderHalfW, y: shoulderY, visibility: 0.92 }; // left shoulder
  lm[12] = { x: 0.5 + shoulderHalfW, y: shoulderY, visibility: 0.92 }; // right shoulder
  lm[13] = { x: Math.max(0.02, 0.5 - shoulderHalfW - 0.06), y: shoulderY + 0.25, visibility: 0.85 };
  lm[14] = { x: Math.min(0.98, 0.5 + shoulderHalfW + 0.06), y: shoulderY + 0.25, visibility: 0.85 };
  lm[15] = { x: Math.max(0.02, 0.5 - shoulderHalfW - 0.08), y: 1.05, visibility: wristsVisible ? 0.9 : 0.1 };
  lm[16] = { x: Math.min(0.98, 0.5 + shoulderHalfW + 0.08), y: 1.05, visibility: wristsVisible ? 0.9 : 0.1 };
  lm[23] = { x: 0.36, y: hipY, visibility: 0.65 };
  lm[24] = { x: 0.64, y: hipY, visibility: 0.65 };
  lm[25] = { x: 0.38, y: kneeY, visibility: legsVisible ? 0.85 : 0.08 };
  lm[26] = { x: 0.62, y: kneeY, visibility: legsVisible ? 0.85 : 0.08 };
  lm[27] = { x: 0.4, y: kneeY + 0.2, visibility: legsVisible ? 0.85 : 0.05 };
  lm[28] = { x: 0.6, y: kneeY + 0.2, visibility: legsVisible ? 0.85 : 0.05 };
  return lm;
}

test('front-view push-up counts full rep with cropped wrists and occluded legs (phone on floor)', () => {
  const aspect = 9 / 16; // portrait Android front camera
  const top = makeFrontPushupPose({ noseY: 0.28, shoulderY: 0.45, shoulderHalfW: 0.35 });
  const mid = makeFrontPushupPose({ noseY: 0.35, shoulderY: 0.50, shoulderHalfW: 0.37 });
  const bottom = makeFrontPushupPose({ noseY: 0.44, shoulderY: 0.57, shoulderHalfW: 0.41 });

  let state = createInitialPoseEngineState();
  // Confirm ready_top in front mode
  let res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1000, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(res.trackingMode, 'front');
  assert.equal(res.bodyDetected, true);

  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1060, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(state.pushupStage, 'ready_top');
  assert.equal(state.cycleArmedFromStart, true);

  // Descend smoothly
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: mid, state, nowMs: 1250, aspectRatio: aspect });
  state = res.nextState;
  assert.ok(res.depthRatio > 0.4 && res.depthRatio < 1.0);

  // Single noisy bottom spike does not confirm bottom
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: bottom, state, nowMs: 1450, aspectRatio: aspect });
  state = res.nextState;
  assert.notEqual(state.pushupStage, 'bottom');

  // Second bottom frame confirms verified depth
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: bottom, state, nowMs: 1520, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(state.pushupStage, 'bottom');
  assert.equal(state.reachedDepthInCurrentCycle, true);
  assert.ok(res.depthRatio >= 1.0);

  // Push back up past interval -> counts EXACTLY 1 rep
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1900, aspectRatio: aspect });
  state = res.nextState;
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 1960, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(res.repIncremented, true);
  assert.equal(state.reps, 1);

  // Holding top does not double count
  res = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state, nowMs: 2800, aspectRatio: aspect });
  assert.equal(res.repIncremented, false);
  assert.equal(res.nextState.reps, 1);
});

test('front-view push-up rejects pure head nods, partial dips, bottom starts, and standing upright', () => {
  const aspect = 9 / 16;
  const top = makeFrontPushupPose({ noseY: 0.28, shoulderY: 0.45, shoulderHalfW: 0.35 });
  const headNod = makeFrontPushupPose({ noseY: 0.46, shoulderY: 0.45, shoulderHalfW: 0.35 });
  const shallow = makeFrontPushupPose({ noseY: 0.32, shoulderY: 0.48, shoulderHalfW: 0.36 });
  const bottom = makeFrontPushupPose({ noseY: 0.44, shoulderY: 0.57, shoulderHalfW: 0.41 });

  // 1. Pure head nod (shoulders stay still)
  let s1 = createInitialPoseEngineState();
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s1, nowMs: 1000, aspectRatio: aspect }).nextState;
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s1, nowMs: 1060, aspectRatio: aspect }).nextState;
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: headNod, state: s1, nowMs: 1450, aspectRatio: aspect }).nextState;
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: headNod, state: s1, nowMs: 1520, aspectRatio: aspect }).nextState;
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s1, nowMs: 2100, aspectRatio: aspect }).nextState;
  s1 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s1, nowMs: 2160, aspectRatio: aspect }).nextState;
  assert.equal(s1.reps, 0);

  // 2. Partial shallow dip
  let s2 = createInitialPoseEngineState();
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 1000, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 1060, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: shallow, state: s2, nowMs: 1450, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: shallow, state: s2, nowMs: 1520, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 2100, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s2, nowMs: 2160, aspectRatio: aspect }).nextState;
  assert.equal(s2.reps, 0);

  // 3. Starting from bottom and pushing up must calibrate baseline instead of counting fake rep
  let s3 = createInitialPoseEngineState();
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: bottom, state: s3, nowMs: 1000, aspectRatio: aspect }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: bottom, state: s3, nowMs: 1060, aspectRatio: aspect }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s3, nowMs: 2000, aspectRatio: aspect }).nextState;
  s3 = evaluateExerciseFrame({ exercise: 'pushups', landmarks: top, state: s3, nowMs: 2060, aspectRatio: aspect }).nextState;
  assert.equal(s3.reps, 0);

  // 4. Upright full-body standing far from camera with visible legs is rejected
  const standingFront = makeFrontPushupPose({
    noseY: 0.16,
    shoulderY: 0.28,
    shoulderHalfW: 0.16,
    legsVisible: true,
    hipY: 0.52,
    kneeY: 0.74,
  });
  const standingRes = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: standingFront,
    state: createInitialPoseEngineState(),
    nowMs: 1000,
    aspectRatio: aspect,
  });
  assert.equal(standingRes.trackingMode, 'none');
  assert.equal(standingRes.bodyDetected, false);
});

function makeSideSquatPose(opts: {
  shoulder: [number, number];
  hip: [number, number];
  knee: [number, number];
  ankle: [number, number];
}): PoseLandmarkPoint[] {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  lm[11] = { x: opts.shoulder[0], y: opts.shoulder[1], visibility: 0.95 };
  lm[23] = { x: opts.hip[0], y: opts.hip[1], visibility: 0.95 };
  lm[25] = { x: opts.knee[0], y: opts.knee[1], visibility: 0.95 };
  lm[27] = { x: opts.ankle[0], y: opts.ankle[1], visibility: 0.95 };
  return lm;
}

function makeFrontSquatPose(opts: {
  shoulderY: number;
  hipY: number;
  kneeY: number;
  anklesVisible?: boolean;
}): PoseLandmarkPoint[] {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  const { shoulderY, hipY, kneeY, anklesVisible = false } = opts;
  lm[11] = { x: 0.36, y: shoulderY, visibility: 0.92 };
  lm[12] = { x: 0.64, y: shoulderY, visibility: 0.92 };
  lm[23] = { x: 0.39, y: hipY, visibility: 0.92 };
  lm[24] = { x: 0.61, y: hipY, visibility: 0.92 };
  lm[25] = { x: 0.37, y: kneeY, visibility: 0.88 };
  lm[26] = { x: 0.63, y: kneeY, visibility: 0.88 };
  lm[27] = { x: 0.39, y: kneeY + 0.18, visibility: anklesVisible ? 0.85 : 0.1 };
  lm[28] = { x: 0.61, y: kneeY + 0.18, visibility: anklesVisible ? 0.85 : 0.1 };
  return lm;
}

test('side squat counts full rep and rejects shallow squat and forward bend', () => {
  const top = makeSideSquatPose({
    shoulder: [0.5, 0.2],
    hip: [0.5, 0.48],
    knee: [0.51, 0.7],
    ankle: [0.5, 0.92],
  });
  const bottom = makeSideSquatPose({
    shoulder: [0.43, 0.36],
    hip: [0.62, 0.68],
    knee: [0.42, 0.7],
    ankle: [0.5, 0.92],
  });
  const shallow = makeSideSquatPose({
    shoulder: [0.47, 0.28],
    hip: [0.55, 0.56],
    knee: [0.46, 0.7],
    ankle: [0.5, 0.92],
  });
  const forwardBend = makeSideSquatPose({
    shoulder: [0.18, 0.49],
    hip: [0.55, 0.48],
    knee: [0.54, 0.7],
    ankle: [0.54, 0.92],
  });

  // Valid full rep
  let state = createInitialPoseEngineState();
  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 1000 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 1060 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: bottom, state, nowMs: 1500 }).nextState;
  const atBottom = evaluateExerciseFrame({ exercise: 'squats', landmarks: bottom, state, nowMs: 1560 });
  state = atBottom.nextState;
  assert.equal(state.phase, 'down');
  assert.ok(atBottom.depthRatio >= 1.0);
  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 2100 }).nextState;
  const counted = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 2160 });
  assert.equal(counted.repIncremented, true);
  assert.equal(counted.nextState.reps, 1);

  // Reject shallow squat
  let sShallow = createInitialPoseEngineState();
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sShallow, nowMs: 1000 }).nextState;
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sShallow, nowMs: 1060 }).nextState;
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: shallow, state: sShallow, nowMs: 1500 }).nextState;
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: shallow, state: sShallow, nowMs: 1560 }).nextState;
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sShallow, nowMs: 2100 }).nextState;
  sShallow = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sShallow, nowMs: 2160 }).nextState;
  assert.equal(sShallow.reps, 0);

  // Reject forward bend with straight knees
  let sBend = createInitialPoseEngineState();
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sBend, nowMs: 1000 }).nextState;
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sBend, nowMs: 1060 }).nextState;
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: forwardBend, state: sBend, nowMs: 1500 }).nextState;
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: forwardBend, state: sBend, nowMs: 1560 }).nextState;
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sBend, nowMs: 2100 }).nextState;
  sBend = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: sBend, nowMs: 2160 }).nextState;
  assert.equal(sBend.reps, 0);
});

test('front-view squat with cropped ankles counts full rep via thigh compression and hip drop', () => {
  const aspect = 9 / 16;
  const top = makeFrontSquatPose({ shoulderY: 0.22, hipY: 0.50, kneeY: 0.74, anklesVisible: false });
  const bottom = makeFrontSquatPose({ shoulderY: 0.36, hipY: 0.64, kneeY: 0.74, anklesVisible: false });
  const shallow = makeFrontSquatPose({ shoulderY: 0.25, hipY: 0.53, kneeY: 0.74, anklesVisible: false });

  let state = createInitialPoseEngineState();
  let res = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 1000, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(res.trackingMode, 'front');
  assert.equal(res.bodyDetected, true);

  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 1060, aspectRatio: aspect }).nextState;
  assert.equal(state.cycleArmedFromStart, true);

  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: bottom, state, nowMs: 1500, aspectRatio: aspect }).nextState;
  res = evaluateExerciseFrame({ exercise: 'squats', landmarks: bottom, state, nowMs: 1560, aspectRatio: aspect });
  state = res.nextState;
  assert.equal(state.phase, 'down');
  assert.ok(res.depthRatio >= 1.0);

  state = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 2050, aspectRatio: aspect }).nextState;
  res = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state, nowMs: 2120, aspectRatio: aspect });
  assert.equal(res.repIncremented, true);
  assert.equal(res.nextState.reps, 1);

  // Reject shallow dip
  let s2 = createInitialPoseEngineState();
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: s2, nowMs: 1000, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: s2, nowMs: 1060, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: shallow, state: s2, nowMs: 1500, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: shallow, state: s2, nowMs: 1560, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: s2, nowMs: 2050, aspectRatio: aspect }).nextState;
  s2 = evaluateExerciseFrame({ exercise: 'squats', landmarks: top, state: s2, nowMs: 2120, aspectRatio: aspect }).nextState;
  assert.equal(s2.reps, 0);
});

test('sit-up counts realistic ~82deg crunch/situp and rejects standing upright pose', () => {
  const emptyPose = () => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  const down = emptyPose();
  down[11] = { x: 0.2, y: 0.72, visibility: 0.9 };
  down[23] = { x: 0.48, y: 0.72, visibility: 0.9 };
  down[25] = { x: 0.68, y: 0.52, visibility: 0.85 }; // ~135deg hip angle lying down

  const standing = emptyPose();
  standing[11] = { x: 0.5, y: 0.22, visibility: 0.95 };
  standing[23] = { x: 0.5, y: 0.50, visibility: 0.95 };
  standing[25] = { x: 0.5, y: 0.72, visibility: 0.95 };
  standing[27] = { x: 0.5, y: 0.92, visibility: 0.95 };

  // Standing upright must be rejected with positionSide feedback
  const standRes = evaluateExerciseFrame({
    exercise: 'situps',
    landmarks: standing,
    state: createInitialPoseEngineState(),
    nowMs: 1000,
  });
  assert.equal(standRes.feedbackKey, 'positionSide');
  assert.equal(standRes.nextState.cycleArmedFromStart, false);

  // Full sit-up rep with realistic hipAngle (~74-82deg at top)
  const up82 = emptyPose();
  up82[11] = { x: 0.4, y: 0.54, visibility: 0.9 };
  up82[23] = { x: 0.48, y: 0.72, visibility: 0.9 };
  up82[25] = { x: 0.68, y: 0.55, visibility: 0.85 };

  let state = createInitialPoseEngineState();
  state = evaluateExerciseFrame({ exercise: 'situps', landmarks: down, state, nowMs: 1000 }).nextState;
  state = evaluateExerciseFrame({ exercise: 'situps', landmarks: down, state, nowMs: 1060 }).nextState;
  assert.equal(state.cycleArmedFromStart, true);

  state = evaluateExerciseFrame({ exercise: 'situps', landmarks: up82, state, nowMs: 1500 }).nextState;
  const topRes = evaluateExerciseFrame({ exercise: 'situps', landmarks: up82, state, nowMs: 1560 });
  state = topRes.nextState;
  assert.equal(state.phase, 'up');
  assert.ok(topRes.depthRatio >= 1.0);

  state = evaluateExerciseFrame({ exercise: 'situps', landmarks: down, state, nowMs: 2100 }).nextState;
  const counted = evaluateExerciseFrame({ exercise: 'situps', landmarks: down, state, nowMs: 2160 });
  assert.equal(counted.repIncremented, true);
  assert.equal(counted.nextState.reps, 1);
});

test('plank supports knee-line fallback, front-view plank, and rejects sagging hips', () => {
  // 1. Knee-line fallback (ankles occluded)
  const kneePlank = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  kneePlank[11] = { x: 0.22, y: 0.55, visibility: 0.9 };
  kneePlank[23] = { x: 0.52, y: 0.55, visibility: 0.9 };
  kneePlank[25] = { x: 0.8, y: 0.55, visibility: 0.9 };

  let sKnee = createInitialPoseEngineState();
  sKnee = evaluateExerciseFrame({ exercise: 'planks', landmarks: kneePlank, state: sKnee, nowMs: 1000 }).nextState;
  sKnee = evaluateExerciseFrame({ exercise: 'planks', landmarks: kneePlank, state: sKnee, nowMs: 1550 }).nextState;
  const kneeDone = evaluateExerciseFrame({ exercise: 'planks', landmarks: kneePlank, state: sKnee, nowMs: 2100 });
  assert.equal(kneeDone.nextState.phase, 'hold');
  assert.equal(kneeDone.trackingMode, 'side');
  assert.equal(kneeDone.nextState.reps, 1);

  // 2. Front-view plank (phone facing athlete, legs occluded)
  const frontPlank = makeFrontPushupPose({ noseY: 0.34, shoulderY: 0.48, shoulderHalfW: 0.32 });
  let sFront = createInitialPoseEngineState();
  sFront = evaluateExerciseFrame({ exercise: 'planks', landmarks: frontPlank, state: sFront, nowMs: 1000, aspectRatio: 9 / 16 }).nextState;
  sFront = evaluateExerciseFrame({ exercise: 'planks', landmarks: frontPlank, state: sFront, nowMs: 1550, aspectRatio: 9 / 16 }).nextState;
  const frontDone = evaluateExerciseFrame({ exercise: 'planks', landmarks: frontPlank, state: sFront, nowMs: 2100, aspectRatio: 9 / 16 });
  assert.equal(frontDone.trackingMode, 'front');
  assert.equal(frontDone.nextState.phase, 'hold');
  assert.equal(frontDone.nextState.reps, 1);

  // 3. Reject severe hip sag (< 142deg)
  const sagPlank = buildBaseLandmarks();
  sagPlank[11] = { x: 0.2, y: 0.45, visibility: 0.95 };
  sagPlank[23] = { x: 0.5, y: 0.72, visibility: 0.95 };
  sagPlank[27] = { x: 0.8, y: 0.45, visibility: 0.95 };
  const sagRes = evaluateExerciseFrame({
    exercise: 'planks',
    landmarks: sagPlank,
    state: createInitialPoseEngineState(),
    nowMs: 1000,
  });
  assert.equal(sagRes.nextState.phase, 'neutral');
  assert.equal(sagRes.nextState.reps, 0);
});

test('pull-up counts dual-arm front view with low wrist visibility (~0.35) and rejects non-overhead bend', () => {
  // Hang with both arms visible and wrists slightly faded near bar edge
  const hang = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  hang[0] = { x: 0.5, y: 0.36, visibility: 0.9 };
  hang[11] = { x: 0.38, y: 0.44, visibility: 0.9 };
  hang[13] = { x: 0.36, y: 0.28, visibility: 0.88 };
  hang[15] = { x: 0.34, y: 0.12, visibility: 0.35 };
  hang[12] = { x: 0.62, y: 0.44, visibility: 0.9 };
  hang[14] = { x: 0.64, y: 0.28, visibility: 0.88 };
  hang[16] = { x: 0.66, y: 0.12, visibility: 0.35 };

  // Top pull (~92-96deg elbows, nose near bar line)
  const top = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.05 }));
  top[0] = { x: 0.5, y: 0.14, visibility: 0.9 };
  top[11] = { x: 0.38, y: 0.23, visibility: 0.9 };
  top[13] = { x: 0.22, y: 0.28, visibility: 0.88 };
  top[15] = { x: 0.34, y: 0.13, visibility: 0.35 };
  top[12] = { x: 0.62, y: 0.23, visibility: 0.9 };
  top[14] = { x: 0.78, y: 0.28, visibility: 0.88 };
  top[16] = { x: 0.66, y: 0.13, visibility: 0.35 };

  let state = createInitialPoseEngineState();
  let res = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hang, state, nowMs: 1000 });
  state = res.nextState;
  assert.equal(res.trackingMode, 'front');
  assert.equal(res.bodyDetected, true);

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hang, state, nowMs: 1060 }).nextState;
  assert.equal(state.cycleArmedFromStart, true);

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: top, state, nowMs: 1500 }).nextState;
  res = evaluateExerciseFrame({ exercise: 'pullups', landmarks: top, state, nowMs: 1560 });
  state = res.nextState;
  assert.equal(state.phase, 'up');
  assert.ok(res.depthRatio >= 1.0);

  state = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hang, state, nowMs: 2100 }).nextState;
  res = evaluateExerciseFrame({ exercise: 'pullups', landmarks: hang, state, nowMs: 2160 });
  assert.equal(res.repIncremented, true);
  assert.equal(res.nextState.reps, 1);

  // Standing arm bend below shoulder level must NOT arm or count
  const curls = makeStandingArmBend();
  curls[12] = { x: 0.62, y: 0.25, visibility: 0.95 };
  curls[14] = { x: 0.72, y: 0.38, visibility: 0.95 };
  curls[16] = { x: 0.62, y: 0.38, visibility: 0.95 };
  let sCurl = createInitialPoseEngineState();
  for (let i = 0; i < 6; i++) {
    sCurl = evaluateExerciseFrame({ exercise: 'pullups', landmarks: curls, state: sCurl, nowMs: 1000 + i * 150 }).nextState;
  }
  assert.equal(sCurl.reps, 0);
  assert.equal(sCurl.cycleArmedFromStart, false);
});

test('anti-cheat blocks phone-tilt attacks across push-ups, squats, and planks', () => {
  const aspect = 9 / 16;

  // 1. cameraStable=false freezes counting and resets active cycle while preserving earned reps
  const topPush = makeFrontPushupPose({ noseY: 0.28, shoulderY: 0.45, shoulderHalfW: 0.35 });
  const botPush = makeFrontPushupPose({ noseY: 0.44, shoulderY: 0.57, shoulderHalfW: 0.41 });
  let sLock = createInitialPoseEngineState();
  sLock = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sLock, nowMs: 1000, aspectRatio: aspect }).nextState;
  sLock = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sLock, nowMs: 1060, aspectRatio: aspect }).nextState;
  // User tilts phone midway
  const locked = evaluateExerciseFrame({
    exercise: 'pushups',
    landmarks: botPush,
    state: sLock,
    nowMs: 1400,
    aspectRatio: aspect,
    cameraStable: false,
  });
  assert.equal(locked.feedbackKey, 'holdPhoneStill');
  assert.equal(locked.repIncremented, false);
  assert.equal(locked.nextState.cycleArmedFromStart, false);
  assert.equal(locked.nextState.frontTopRefY, null);

  // Returning back to top after tilt must NOT score a rep
  sLock = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: locked.nextState, nowMs: 2200, aspectRatio: aspect }).nextState;
  const afterReturn = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sLock, nowMs: 2260, aspectRatio: aspect });
  assert.equal(afterReturn.repIncremented, false);
  assert.equal(afterReturn.nextState.reps, 0);

  // 2. Front push-up pure vertical shift (tilting phone down/up, shoulderWidth unchanged!) -> 0 reps
  const shiftedDownPush = makeFrontPushupPose({ noseY: 0.44, shoulderY: 0.58, shoulderHalfW: 0.35 });
  let sTiltPush = createInitialPoseEngineState();
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sTiltPush, nowMs: 1000, aspectRatio: aspect }).nextState;
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sTiltPush, nowMs: 1060, aspectRatio: aspect }).nextState;
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: shiftedDownPush, state: sTiltPush, nowMs: 1500, aspectRatio: aspect }).nextState;
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: shiftedDownPush, state: sTiltPush, nowMs: 1560, aspectRatio: aspect }).nextState;
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sTiltPush, nowMs: 2200, aspectRatio: aspect }).nextState;
  sTiltPush = evaluateExerciseFrame({ exercise: 'pushups', landmarks: topPush, state: sTiltPush, nowMs: 2260, aspectRatio: aspect }).nextState;
  assert.equal(sTiltPush.reps, 0);

  // 3. Front squat pure vertical shift (tilting phone down/up, thigh/torso unchanged!) -> 0 reps
  const topSq = makeFrontSquatPose({ shoulderY: 0.22, hipY: 0.5, kneeY: 0.74, anklesVisible: false });
  const tiltedSq = makeFrontSquatPose({ shoulderY: 0.36, hipY: 0.64, kneeY: 0.88, anklesVisible: false });
  let sTiltSq = createInitialPoseEngineState();
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: topSq, state: sTiltSq, nowMs: 1000, aspectRatio: aspect }).nextState;
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: topSq, state: sTiltSq, nowMs: 1060, aspectRatio: aspect }).nextState;
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: tiltedSq, state: sTiltSq, nowMs: 1500, aspectRatio: aspect }).nextState;
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: tiltedSq, state: sTiltSq, nowMs: 1560, aspectRatio: aspect }).nextState;
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: topSq, state: sTiltSq, nowMs: 2200, aspectRatio: aspect }).nextState;
  sTiltSq = evaluateExerciseFrame({ exercise: 'squats', landmarks: topSq, state: sTiltSq, nowMs: 2260, aspectRatio: aspect }).nextState;
  assert.equal(sTiltSq.reps, 0);

  // 4. Holding phone straight-armed in front of face must NOT count fake plank seconds
  const selfiePlank = makeFrontPushupPose({
    noseY: 0.3,
    shoulderY: 0.45,
    shoulderHalfW: 0.32,
    wristsVisible: true,
  });
  selfiePlank[13] = { x: 0.18, y: 0.66, visibility: 0.9 };
  selfiePlank[15] = { x: 0.18, y: 0.88, visibility: 0.9 };
  let sSelfie = createInitialPoseEngineState();
  sSelfie = evaluateExerciseFrame({ exercise: 'planks', landmarks: selfiePlank, state: sSelfie, nowMs: 1000, aspectRatio: aspect }).nextState;
  sSelfie = evaluateExerciseFrame({ exercise: 'planks', landmarks: selfiePlank, state: sSelfie, nowMs: 1550, aspectRatio: aspect }).nextState;
  const selfieDone = evaluateExerciseFrame({ exercise: 'planks', landmarks: selfiePlank, state: sSelfie, nowMs: 2200, aspectRatio: aspect });
  assert.equal(selfieDone.nextState.reps, 0);
});


