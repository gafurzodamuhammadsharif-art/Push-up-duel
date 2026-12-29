import type { ExerciseType } from './competition';

export interface PoseLandmarkPoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export type ExercisePhase = 'up' | 'down' | 'hold' | 'neutral';

export type PushupStage = 'idle' | 'ready_top' | 'descending' | 'bottom' | 'ascending';

export type PushupTrackingMode = 'none' | 'side' | 'front';

export type PoseFeedbackKey =
  | 'standInFrame'
  | 'positionSide'
  | 'goodDepth'
  | 'goLower'
  | 'extendArms'
  | 'holdStraight'
  | 'keepTorsoUp'
  | 'chinOverBar'
  | 'curlHigher'
  | 'repCounted'
  | 'holdPhoneStill';

export interface PoseEngineState {
  phase: ExercisePhase;
  reps: number;
  plankAccumMs: number;
  lastTimestampMs: number | null;
  lastValidPoseMs: number | null;
  lastRepTimestampMs: number;
  cycleStartedAtMs: number | null;
  reachedDepthInCurrentCycle: boolean;
  cycleArmedFromStart: boolean;
  cycleStartRefY: number | null;
  pushupStage: PushupStage;
  trackingMode: PushupTrackingMode;
  frontTopRefY: number | null;
  frontTopShoulderY: number | null;
  frontTopShoulderWidth: number | null;
  holdFramesDown: number;
  holdFramesUp: number;
  formSamples: number[];
  badFormFramesInCycle: number;
}

export function createInitialPoseEngineState(): PoseEngineState {
  return {
    phase: 'neutral',
    reps: 0,
    plankAccumMs: 0,
    lastTimestampMs: null,
    lastValidPoseMs: null,
    lastRepTimestampMs: 0,
    cycleStartedAtMs: null,
    reachedDepthInCurrentCycle: false,
    cycleArmedFromStart: false,
    cycleStartRefY: null,
    pushupStage: 'idle',
    trackingMode: 'none',
    frontTopRefY: null,
    frontTopShoulderY: null,
    frontTopShoulderWidth: null,
    holdFramesDown: 0,
    holdFramesUp: 0,
    formSamples: [],
    badFormFramesInCycle: 0,
  };
}

/**
 * Exponential moving average smoothing for MediaPipe landmarks.
 * Prevents single-frame jitter from causing false rep triggers while preserving responsiveness.
 */
export function smoothLandmarks(
  prev: PoseLandmarkPoint[] | null,
  next: PoseLandmarkPoint[] | null,
  alpha = 0.5
): PoseLandmarkPoint[] | null {
  if (!next || next.length === 0) return null;
  if (!prev || prev.length !== next.length) {
    return next.map((p) => ({ ...p }));
  }
  return next.map((pt, i) => {
    const pPrev = prev[i];
    if (!pPrev) return { ...pt };
    const vis = pt.visibility ?? 1;
    // Adapt alpha slightly down for lower-confidence detections to resist jitter
    const effectiveAlpha = vis < 0.7 ? alpha * 0.6 : alpha;
    return {
      x: pPrev.x * (1 - effectiveAlpha) + pt.x * effectiveAlpha,
      y: pPrev.y * (1 - effectiveAlpha) + pt.y * effectiveAlpha,
      z:
        typeof pt.z === 'number' && typeof pPrev.z === 'number'
          ? pPrev.z * (1 - effectiveAlpha) + pt.z * effectiveAlpha
          : pt.z,
      visibility:
        typeof pt.visibility === 'number' && typeof pPrev.visibility === 'number'
          ? pPrev.visibility * (1 - effectiveAlpha) + pt.visibility * effectiveAlpha
          : pt.visibility,
    };
  });
}

/**
 * Computes the angle ABC in degrees (0..180).
 * Pass aspectRatio = videoWidth / videoHeight so normalized portrait coordinates
 * on Android phones do not distort joint angles.
 */
export function calculateJointAngle(
  a: PoseLandmarkPoint,
  b: PoseLandmarkPoint,
  c: PoseLandmarkPoint,
  aspectRatio = 1
): number {
  const sx = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 1;
  const abX = (a.x - b.x) * sx;
  const abY = a.y - b.y;
  const cbX = (c.x - b.x) * sx;
  const cbY = c.y - b.y;

  const dot = abX * cbX + abY * cbY;
  const magAB = Math.hypot(abX, abY);
  const magCB = Math.hypot(cbX, cbY);
  if (magAB < 1e-5 || magCB < 1e-5) return 180;

  const cosine = Math.max(-1, Math.min(1, dot / (magAB * magCB)));
  return Math.round((Math.acos(cosine) * 180) / Math.PI);
}

function pointDistance(a: PoseLandmarkPoint, b: PoseLandmarkPoint, aspectRatio = 1): number {
  const sx = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 1;
  return Math.hypot((a.x - b.x) * sx, a.y - b.y);
}

function avgVisibility(points: (PoseLandmarkPoint | undefined)[]): number {
  if (points.length === 0) return 0;
  let sum = 0;
  for (const p of points) {
    if (!p) return 0;
    sum += p.visibility ?? 0.9;
  }
  return sum / points.length;
}

function minVisibility(points: (PoseLandmarkPoint | undefined)[]): number {
  if (points.length === 0) return 0;
  let minV = 1;
  for (const p of points) {
    if (!p) return 0;
    minV = Math.min(minV, p.visibility ?? 0.9);
  }
  return minV;
}

function pickBestSide(
  landmarks: PoseLandmarkPoint[],
  leftIndices: number[],
  rightIndices: number[]
): { pts: PoseLandmarkPoint[]; visibility: number; minVis: number; isLeft: boolean } {
  const leftPts = leftIndices.map((i) => landmarks[i]);
  const rightPts = rightIndices.map((i) => landmarks[i]);
  const leftVis = avgVisibility(leftPts);
  const rightVis = avgVisibility(rightPts);
  if (leftVis >= rightVis) {
    return {
      pts: leftPts,
      visibility: leftVis,
      minVis: minVisibility(leftPts),
      isLeft: true,
    };
  }
  return {
    pts: rightPts,
    visibility: rightVis,
    minVis: minVisibility(rightPts),
    isLeft: false,
  };
}

export interface FrameEvaluationResult {
  nextState: PoseEngineState;
  repIncremented: boolean;
  formScore: number;
  liveFormScore: number;
  feedbackKey: PoseFeedbackKey;
  primaryAngle: number | null;
  secondaryAngle: number | null;
  bodyDetected: boolean;
  depthRatio: number;
  trackingMode: PushupTrackingMode;
}

// Strict reliability thresholds calibrated to prevent phantom/partial reps
const MIN_AVG_VISIBILITY = 0.56;
const MIN_JOINT_VISIBILITY = 0.4;
const MIN_REP_INTERVAL_MS = 750;
const CONFIRM_HOLD_FRAMES = 2;
const MAX_TRACKING_GAP_MS = 1200;
const MAX_BAD_FORM_FRAMES = 4;

// Push-up biomechanics thresholds (degrees & normalized ratios)
const PUSHUP_TOP_ELBOW_DEG = 155;
const PUSHUP_DESCENDING_ELBOW_DEG = 140;
const PUSHUP_BOTTOM_ELBOW_DEG = 95;
const PUSHUP_ASCENDING_ELBOW_DEG = 115;
const PUSHUP_BODY_LINE_MIN_DEG = 146;
const PUSHUP_MIN_DROP_RATIO = 0.16; // shoulder must drop >= 16% of arm length from top

// Front-view push-up (phone on floor in portrait mode facing athlete) thresholds
const FRONT_SHOULDER_MIN_VIS = 0.42;
const FRONT_NOSE_MIN_VIS = 0.45;
const FRONT_MIN_RAW_SHOULDER_DX = 0.18;
const FRONT_MIN_SHOULDER_WIDTH = 0.12;
const FRONT_MAX_SHOULDER_TILT_RATIO = 0.3;
const FRONT_MAX_NOSE_OFFSET_RATIO = 0.32;
const FRONT_DEPTH_TOP_RATIO = 0.35;
const FRONT_DEPTH_DESCENDING_RATIO = 0.5;
const FRONT_DEPTH_ASCENDING_RATIO = 0.72;
const FRONT_TARGET_BODY_DROP_RATIO = 0.2;
const FRONT_MIN_SHOULDER_DROP_RATIO = 0.12;
const FRONT_TARGET_WIDTH_GROWTH = 0.22;
const FRONT_MIN_WIDTH_GROWTH_FOR_DEPTH = 0.08;

// Squat biomechanics thresholds (supports side, 3/4, and front-facing cameras)
const SQUAT_TOP_KNEE_DEG = 155;
const SQUAT_BOTTOM_KNEE_DEG = 112;
const SQUAT_TORSO_UPRIGHT_DEG = 38;
const SQUAT_FRONT_TOP_RATIO = 0.3;
const SQUAT_FRONT_TARGET_COMPRESS = 0.32;
const SQUAT_FRONT_TARGET_HIP_DROP = 0.34;
const SQUAT_FRONT_MIN_SHOULDER_DROP = 0.18;

// Sit-up biomechanics thresholds
const SITUP_DOWN_HIP_DEG = 112;
const SITUP_UP_HIP_DEG = 88;

// Pull-up biomechanics thresholds
const PULLUP_HANG_ELBOW_DEG = 140;
const PULLUP_TOP_ELBOW_DEG = 100;

// Plank threshold (forearm & high plank)
const PLANK_LINE_MIN_DEG = 142;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function resetCycleKeepReps(state: PoseEngineState, nowMs: number): PoseEngineState {
  return {
    ...state,
    phase: 'neutral',
    lastTimestampMs: nowMs,
    reachedDepthInCurrentCycle: false,
    cycleArmedFromStart: false,
    cycleStartRefY: null,
    cycleStartedAtMs: null,
    pushupStage: 'idle',
    trackingMode: 'none',
    frontTopRefY: null,
    frontTopShoulderY: null,
    frontTopShoulderWidth: null,
    holdFramesDown: 0,
    holdFramesUp: 0,
    badFormFramesInCycle: 0,
  };
}

function handleMissingBody(state: PoseEngineState, nowMs: number): FrameEvaluationResult {
  const lostTooLong =
    state.lastValidPoseMs !== null && nowMs - state.lastValidPoseMs > MAX_TRACKING_GAP_MS;
  const nextState = lostTooLong
    ? resetCycleKeepReps(state, nowMs)
    : { ...state, lastTimestampMs: nowMs };
  return {
    nextState,
    repIncremented: false,
    formScore: averageForm(state.formSamples),
    liveFormScore: 0,
    feedbackKey: 'standInFrame',
    primaryAngle: null,
    secondaryAngle: null,
    bodyDetected: false,
    depthRatio: 0,
    trackingMode: 'none',
  };
}

export function evaluateExerciseFrame(params: {
  exercise: ExerciseType;
  landmarks: PoseLandmarkPoint[] | null;
  state: PoseEngineState;
  nowMs: number;
  aspectRatio?: number;
  cameraStable?: boolean;
}): FrameEvaluationResult {
  const { exercise, landmarks, state, nowMs, aspectRatio = 1, cameraStable = true } = params;

  if (!landmarks || landmarks.length < 29) {
    return handleMissingBody(state, nowMs);
  }

  // Hard anti-cheat lock: if the phone is tilting, shaking, or panning, freeze counting
  // and clear the active half-rep/baseline so tilting back and forth can never score reps.
  if (!cameraStable) {
    const lockedState = resetCycleKeepReps(state, nowMs);
    return {
      nextState: {
        ...lockedState,
        lastValidPoseMs: nowMs,
      },
      repIncremented: false,
      formScore: averageForm(state.formSamples),
      liveFormScore: 0,
      feedbackKey: 'holdPhoneStill',
      primaryAngle: null,
      secondaryAngle: null,
      bodyDetected: true,
      depthRatio: 0,
      trackingMode: 'none',
    };
  }

  let nextState: PoseEngineState = { ...state, lastTimestampMs: nowMs };
  let repIncremented = false;
  let feedbackKey: PoseFeedbackKey = 'positionSide';
  let primaryAngle: number | null = null;
  let secondaryAngle: number | null = null;
  let currentForm = 0;
  let depthRatio = 0;
  let trackingMode: PushupTrackingMode = 'none';

  if (exercise === 'pushups') {
    const sx = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 1;
    const arm = pickBestSide(landmarks, [11, 13, 15], [12, 14, 16]);
    const shoulderIdx = arm.isLeft ? 11 : 12;
    const hipIdx = arm.isLeft ? 23 : 24;
    const kneeIdx = arm.isLeft ? 25 : 26;
    const ankleIdx = arm.isLeft ? 27 : 28;

    const shoulder = landmarks[shoulderIdx];
    const hip = landmarks[hipIdx];
    const knee = landmarks[kneeIdx];
    const ankle = landmarks[ankleIdx];

    const bodyLineFullPts = [shoulder, hip, ankle];
    const bodyLineKneePts = [shoulder, hip, knee];
    const hasFullLine =
      avgVisibility(bodyLineFullPts) >= MIN_AVG_VISIBILITY &&
      minVisibility(bodyLineFullPts) >= MIN_JOINT_VISIBILITY;
    const hasKneeLine =
      avgVisibility(bodyLineKneePts) >= MIN_AVG_VISIBILITY &&
      minVisibility(bodyLineKneePts) >= MIN_JOINT_VISIBILITY;
    const hasSideBody =
      arm.visibility >= MIN_AVG_VISIBILITY &&
      arm.minVis >= MIN_JOINT_VISIBILITY &&
      (hasFullLine || hasKneeLine);

    const torsoDx = hasSideBody ? Math.abs(shoulder.x - hip.x) * sx : 0;
    const torsoDy = hasSideBody ? Math.abs(shoulder.y - hip.y) : 0;
    const isHorizontalPlank = hasSideBody && torsoDx >= 0.05 && torsoDy <= torsoDx * 1.15;

    // Detect front-view push-up candidate (phone placed on the floor in front of athlete)
    const nose = landmarks[0];
    const lShoulder = landmarks[11];
    const rShoulder = landmarks[12];
    const lHip = landmarks[23];
    const rHip = landmarks[24];
    const lKnee = landmarks[25];
    const rKnee = landmarks[26];

    const lShoulderVis = lShoulder?.visibility ?? 0;
    const rShoulderVis = rShoulder?.visibility ?? 0;
    const noseVis = nose?.visibility ?? 0;
    const rawShoulderDx = lShoulder && rShoulder ? Math.abs(lShoulder.x - rShoulder.x) : 0;
    const shoulderWidth = rawShoulderDx * sx;
    const shoulderCenterY = lShoulder && rShoulder ? (lShoulder.y + rShoulder.y) / 2 : 0;
    const midShoulderX = lShoulder && rShoulder ? (lShoulder.x + rShoulder.x) / 2 : 0;
    const shoulderTilt = lShoulder && rShoulder ? Math.abs(lShoulder.y - rShoulder.y) : 1;

    const shouldersVisibleLevel =
      Boolean(lShoulder && rShoulder) &&
      lShoulderVis >= FRONT_SHOULDER_MIN_VIS &&
      rShoulderVis >= FRONT_SHOULDER_MIN_VIS &&
      rawShoulderDx >= FRONT_MIN_RAW_SHOULDER_DX &&
      shoulderWidth >= FRONT_MIN_SHOULDER_WIDTH &&
      shoulderTilt <= Math.max(0.08, shoulderWidth * FRONT_MAX_SHOULDER_TILT_RATIO);

    const noseCenteredFront =
      Boolean(nose) &&
      noseVis >= FRONT_NOSE_MIN_VIS &&
      Math.abs(nose.x - midShoulderX) <= rawShoulderDx * FRONT_MAX_NOSE_OFFSET_RATIO &&
      nose.y <= shoulderCenterY + Math.max(0.08, shoulderWidth * 0.22);

    const fullUprightLegsVisible =
      (lHip?.visibility ?? 0) >= 0.55 &&
      (rHip?.visibility ?? 0) >= 0.55 &&
      (lKnee?.visibility ?? 0) >= 0.55 &&
      (rKnee?.visibility ?? 0) >= 0.55 &&
      (lKnee.y + rKnee.y) / 2 - (lHip.y + rHip.y) / 2 >= 0.1 &&
      shoulderWidth < 0.28;

    const isFrontViewCandidate =
      shouldersVisibleLevel && noseCenteredFront && !fullUprightLegsVisible;

    // Path A: Strict side/diagonal plank mode (preferred whenever full horizontal body is visible)
    if (isHorizontalPlank) {
      trackingMode = 'side';
      if (state.trackingMode !== 'side') {
        nextState = resetCycleKeepReps(nextState, nowMs);
        nextState.trackingMode = 'side';
      } else {
        nextState.trackingMode = 'side';
      }

      const linePts = hasFullLine ? bodyLineFullPts : bodyLineKneePts;
      const elbowAngle = calculateJointAngle(arm.pts[0], arm.pts[1], arm.pts[2], aspectRatio);
      const bodyLineAngle = calculateJointAngle(linePts[0], linePts[1], linePts[2], aspectRatio);
      const wristY = arm.pts[2].y;
      const shoulderY = arm.pts[0].y;
      const handsBelowShoulders = wristY >= shoulderY - 0.05;

      primaryAngle = elbowAngle;
      secondaryAngle = bodyLineAngle;
      nextState.lastValidPoseMs = nowMs;
      depthRatio = clamp(
        (PUSHUP_TOP_ELBOW_DEG - elbowAngle) / (PUSHUP_TOP_ELBOW_DEG - PUSHUP_BOTTOM_ELBOW_DEG),
        0,
        1.35
      );

      if (!handsBelowShoulders) {
        feedbackKey = 'positionSide';
        nextState.badFormFramesInCycle = state.badFormFramesInCycle + 1;
        nextState.holdFramesDown = 0;
        nextState.holdFramesUp = 0;
        if (nextState.badFormFramesInCycle >= MAX_BAD_FORM_FRAMES) {
          nextState = resetCycleKeepReps(nextState, nowMs);
          nextState.lastValidPoseMs = nowMs;
          nextState.trackingMode = 'side';
        }
        currentForm = 35;
      } else {
        const straightBody = bodyLineAngle >= PUSHUP_BODY_LINE_MIN_DEG;
        currentForm = straightBody
          ? Math.min(100, 78 + Math.round((bodyLineAngle - PUSHUP_BODY_LINE_MIN_DEG) * 0.65))
          : Math.max(30, Math.round(bodyLineAngle * 0.38));

        if (!straightBody) {
          feedbackKey = 'holdStraight';
          nextState.badFormFramesInCycle = state.badFormFramesInCycle + 1;
          nextState.holdFramesDown = 0;
          nextState.holdFramesUp = 0;
          // Sustained hip sag/pike invalidates the current repetition cycle
          if (nextState.badFormFramesInCycle >= MAX_BAD_FORM_FRAMES) {
            nextState.reachedDepthInCurrentCycle = false;
            nextState.pushupStage = 'idle';
            nextState.cycleArmedFromStart = false;
            nextState.cycleStartRefY = null;
          }
        } else {
          nextState.badFormFramesInCycle = 0;
          const upperArmLen = pointDistance(arm.pts[0], arm.pts[1], aspectRatio);
          const forearmLen = pointDistance(arm.pts[1], arm.pts[2], aspectRatio);
          const approxArmLen = Math.max(0.08, upperArmLen + forearmLen);
          const minDrop = approxArmLen * PUSHUP_MIN_DROP_RATIO;
          const currentDrop =
            nextState.cycleStartRefY !== null ? shoulderY - nextState.cycleStartRefY : 0;

          if (elbowAngle >= PUSHUP_TOP_ELBOW_DEG) {
            nextState.holdFramesUp = nextState.holdFramesUp + 1;
            nextState.holdFramesDown = 0;

            if (nextState.holdFramesUp >= CONFIRM_HOLD_FRAMES) {
              const cycleElapsedOk =
                nextState.cycleStartedAtMs === null ||
                nowMs - nextState.cycleStartedAtMs >= MIN_REP_INTERVAL_MS;
              const cooldownOk =
                nextState.lastRepTimestampMs === 0 ||
                nowMs - nextState.lastRepTimestampMs >= MIN_REP_INTERVAL_MS;
              // Completing a valid rep ONLY if full state cycle reached verified bottom
              if (
                (nextState.pushupStage === 'ascending' || nextState.pushupStage === 'bottom') &&
                nextState.reachedDepthInCurrentCycle &&
                nextState.cycleArmedFromStart &&
                cycleElapsedOk &&
                cooldownOk
              ) {
                nextState.reps = nextState.reps + 1;
                nextState.lastRepTimestampMs = nowMs;
                repIncremented = true;
                feedbackKey = 'repCounted';
              } else {
                feedbackKey = 'goLower';
              }
              nextState.phase = 'up';
              nextState.pushupStage = 'ready_top';
              nextState.cycleArmedFromStart = true;
              nextState.reachedDepthInCurrentCycle = false;
              nextState.cycleStartRefY = shoulderY;
              nextState.cycleStartedAtMs = nowMs;
            } else {
              feedbackKey =
                nextState.pushupStage === 'ascending' || nextState.pushupStage === 'bottom'
                  ? 'extendArms'
                  : 'goLower';
            }
          } else if (elbowAngle <= PUSHUP_BOTTOM_ELBOW_DEG) {
            nextState.holdFramesUp = 0;
            const droppedEnough = nextState.cycleStartRefY === null ? false : currentDrop >= minDrop;

            if (nextState.cycleArmedFromStart && droppedEnough) {
              nextState.holdFramesDown = nextState.holdFramesDown + 1;
              if (nextState.holdFramesDown >= CONFIRM_HOLD_FRAMES) {
                nextState.phase = 'down';
                nextState.pushupStage = 'bottom';
                nextState.reachedDepthInCurrentCycle = true;
                feedbackKey = 'goodDepth';
              } else {
                feedbackKey = 'goLower';
              }
            } else {
              // User started mid-rep or didn't actually lower their torso
              nextState.holdFramesDown = 0;
              feedbackKey = nextState.cycleArmedFromStart ? 'goLower' : 'extendArms';
            }
          } else {
            // Intermediate transition zone (95..155 deg) with hysteresis
            nextState.holdFramesDown = 0;
            nextState.holdFramesUp = 0;
            if (nextState.pushupStage === 'ready_top' && elbowAngle < PUSHUP_DESCENDING_ELBOW_DEG) {
              nextState.pushupStage = 'descending';
              nextState.phase = 'down';
              feedbackKey = 'goLower';
            } else if (
              nextState.pushupStage === 'bottom' &&
              elbowAngle > PUSHUP_ASCENDING_ELBOW_DEG
            ) {
              nextState.pushupStage = 'ascending';
              nextState.phase = 'up';
              feedbackKey = 'extendArms';
            } else if (nextState.pushupStage === 'ascending') {
              feedbackKey = 'extendArms';
            } else if (nextState.pushupStage === 'descending') {
              feedbackKey = 'goLower';
            } else {
              feedbackKey = nextState.cycleArmedFromStart ? 'goLower' : 'extendArms';
            }
          }
        }
      }
    } else if (isFrontViewCandidate) {
      // Path B: Front-view push-up mode (phone placed on the floor directly in front of athlete)
      trackingMode = 'front';
      if (state.trackingMode !== 'front') {
        nextState = resetCycleKeepReps(nextState, nowMs);
        nextState.trackingMode = 'front';
      } else {
        nextState.trackingMode = 'front';
      }
      nextState.lastValidPoseMs = nowMs;
      nextState.badFormFramesInCycle = 0;

      const bodyRefY = shoulderCenterY * 0.65 + nose.y * 0.35;

      // Auto-calibrate baseline top position when athlete is initialized or rises higher than before
      if (
        nextState.frontTopRefY === null ||
        nextState.frontTopShoulderY === null ||
        nextState.frontTopShoulderWidth === null
      ) {
        nextState.frontTopRefY = bodyRefY;
        nextState.frontTopShoulderY = shoulderCenterY;
        nextState.frontTopShoulderWidth = shoulderWidth;
      } else if (bodyRefY < nextState.frontTopRefY) {
        // Blend smoothly upward so single noisy frames never lock an unreachable top baseline
        nextState.frontTopRefY = nextState.frontTopRefY * 0.5 + bodyRefY * 0.5;
        nextState.frontTopShoulderY =
          nextState.frontTopShoulderY * 0.5 + Math.min(nextState.frontTopShoulderY, shoulderCenterY) * 0.5;
        nextState.frontTopShoulderWidth =
          nextState.frontTopShoulderWidth * 0.5 + shoulderWidth * 0.5;
      }

      const topRefY = nextState.frontTopRefY;
      const topShoulderY = nextState.frontTopShoulderY;
      const baseW = Math.max(0.14, nextState.frontTopShoulderWidth);

      const bodyDrop = bodyRefY - topRefY;
      const shoulderDrop = shoulderCenterY - topShoulderY;
      const widthGrowth = (shoulderWidth - baseW) / baseW;

      const targetBodyDrop = Math.max(0.055, baseW * FRONT_TARGET_BODY_DROP_RATIO);
      const minShoulderDrop = Math.max(0.032, baseW * FRONT_MIN_SHOULDER_DROP_RATIO);

      const vertRatio = bodyDrop / targetBodyDrop;
      const shoulderDropRatio = shoulderDrop / minShoulderDrop;

      // Optional front-view elbow angle assist if both wrists/elbows are visible inside frame
      const lArmPts = [landmarks[11], landmarks[13], landmarks[15]];
      const rArmPts = [landmarks[12], landmarks[14], landmarks[16]];
      const lArmVis = minVisibility(lArmPts);
      const rArmVis = minVisibility(rArmPts);
      let frontElbowAngle: number | null = null;
      let elbowRatio = 0;
      if (lArmVis >= 0.45 && rArmVis >= 0.45) {
        const lAngle = calculateJointAngle(lArmPts[0], lArmPts[1], lArmPts[2], aspectRatio);
        const rAngle = calculateJointAngle(rArmPts[0], rArmPts[1], rArmPts[2], aspectRatio);
        frontElbowAngle = Math.round((lAngle + rAngle) / 2);
        if (shoulderDropRatio >= 0.75) {
          elbowRatio = clamp((155 - frontElbowAngle) / (155 - 102), 0, 1.35);
        }
      } else if (lArmVis >= 0.5) {
        frontElbowAngle = calculateJointAngle(lArmPts[0], lArmPts[1], lArmPts[2], aspectRatio);
      } else if (rArmVis >= 0.5) {
        frontElbowAngle = calculateJointAngle(rArmPts[0], rArmPts[1], rArmPts[2], aspectRatio);
      }

      // Reject pure head nods (nose drops while shoulders stay stationary & width doesn't grow)
      const isHeadNodOnly = shoulderDropRatio < 0.55 && widthGrowth < 0.14;
      const bothArmsClearlyVisible = lArmVis >= 0.5 && rArmVis >= 0.5 && frontElbowAngle !== null;
      const elbowBentEnough = frontElbowAngle !== null && frontElbowAngle <= 122;
      const perspectiveExpansionConfirmed = widthGrowth >= FRONT_MIN_WIDTH_GROWTH_FOR_DEPTH;
      const perspectiveRatio =
        shoulderDropRatio >= 0.65 && widthGrowth > 0
          ? widthGrowth / FRONT_TARGET_WIDTH_GROWTH
          : 0;

      // Anti-tilt gate: require either real perspective expansion (approaching camera on floor)
      // or real bilateral elbow flexion. Pure vertical image shift (tilting phone) fails both.
      const realPushupGeometry = bothArmsClearlyVisible
        ? elbowBentEnough
        : perspectiveExpansionConfirmed || elbowBentEnough;

      const shoulderOkForDepth =
        realPushupGeometry &&
        (shoulderDropRatio >= 1.0 ||
          (shoulderDropRatio >= 0.65 && widthGrowth >= 0.2) ||
          (frontElbowAngle !== null && frontElbowAngle <= 105 && shoulderDropRatio >= 0.75));

      if (isHeadNodOnly || (bothArmsClearlyVisible && !elbowBentEnough && shoulderDropRatio >= 0.9)) {
        depthRatio = clamp(Math.min(vertRatio, 0.35), 0, 0.35);
      } else {
        const rawDepth = Math.max(0, vertRatio, perspectiveRatio, elbowRatio);
        depthRatio = clamp(shoulderOkForDepth ? rawDepth : Math.min(rawDepth, 0.85), 0, 1.35);
      }

      primaryAngle = frontElbowAngle;
      secondaryAngle = Math.round(depthRatio * 100);

      // Score form based on shoulder levelness & depth achieved
      const tiltRatio = shoulderWidth > 0 ? shoulderTilt / shoulderWidth : 0;
      currentForm =
        tiltRatio <= 0.12
          ? depthRatio >= 1.0
            ? 97
            : 92
          : tiltRatio <= 0.26
            ? 84
            : 72;

      if (depthRatio <= FRONT_DEPTH_TOP_RATIO) {
        nextState.holdFramesUp = nextState.holdFramesUp + 1;
        nextState.holdFramesDown = 0;

        if (nextState.holdFramesUp >= CONFIRM_HOLD_FRAMES) {
          const cycleElapsedOk =
            nextState.cycleStartedAtMs === null ||
            nowMs - nextState.cycleStartedAtMs >= MIN_REP_INTERVAL_MS;
          const cooldownOk =
            nextState.lastRepTimestampMs === 0 ||
            nowMs - nextState.lastRepTimestampMs >= MIN_REP_INTERVAL_MS;

          if (
            (nextState.pushupStage === 'ascending' || nextState.pushupStage === 'bottom') &&
            nextState.reachedDepthInCurrentCycle &&
            nextState.cycleArmedFromStart &&
            cycleElapsedOk &&
            cooldownOk
          ) {
            nextState.reps = nextState.reps + 1;
            nextState.lastRepTimestampMs = nowMs;
            repIncremented = true;
            feedbackKey = 'repCounted';
          } else {
            feedbackKey = 'goLower';
          }
          nextState.phase = 'up';
          nextState.pushupStage = 'ready_top';
          nextState.cycleArmedFromStart = true;
          nextState.reachedDepthInCurrentCycle = false;
          nextState.cycleStartedAtMs = nowMs;
        } else {
          feedbackKey =
            nextState.pushupStage === 'ascending' || nextState.pushupStage === 'bottom'
              ? 'extendArms'
              : 'goLower';
        }
      } else if (depthRatio >= 1.0 && shoulderOkForDepth) {
        nextState.holdFramesUp = 0;
        if (nextState.cycleArmedFromStart) {
          nextState.holdFramesDown = nextState.holdFramesDown + 1;
          if (nextState.holdFramesDown >= CONFIRM_HOLD_FRAMES) {
            nextState.phase = 'down';
            nextState.pushupStage = 'bottom';
            nextState.reachedDepthInCurrentCycle = true;
            feedbackKey = 'goodDepth';
          } else {
            feedbackKey = 'goLower';
          }
        } else {
          nextState.holdFramesDown = 0;
          feedbackKey = 'extendArms';
        }
      } else {
        nextState.holdFramesDown = 0;
        nextState.holdFramesUp = 0;
        if (nextState.pushupStage === 'ready_top' && depthRatio >= FRONT_DEPTH_DESCENDING_RATIO) {
          nextState.pushupStage = 'descending';
          nextState.phase = 'down';
          feedbackKey = 'goLower';
        } else if (
          nextState.pushupStage === 'bottom' &&
          depthRatio <= FRONT_DEPTH_ASCENDING_RATIO
        ) {
          nextState.pushupStage = 'ascending';
          nextState.phase = 'up';
          feedbackKey = 'extendArms';
        } else if (nextState.pushupStage === 'ascending') {
          feedbackKey = 'extendArms';
        } else if (nextState.pushupStage === 'descending') {
          feedbackKey = 'goLower';
        } else {
          feedbackKey = nextState.cycleArmedFromStart ? 'goLower' : 'extendArms';
        }
      }
    } else if (hasSideBody) {
      // Side/standing pose visible, but not horizontal plank (reject standing arm bends!)
      const linePts = hasFullLine ? bodyLineFullPts : bodyLineKneePts;
      primaryAngle = calculateJointAngle(arm.pts[0], arm.pts[1], arm.pts[2], aspectRatio);
      secondaryAngle = calculateJointAngle(linePts[0], linePts[1], linePts[2], aspectRatio);
      nextState.lastValidPoseMs = nowMs;
      feedbackKey = 'positionSide';
      nextState.badFormFramesInCycle = state.badFormFramesInCycle + 1;
      nextState.holdFramesDown = 0;
      nextState.holdFramesUp = 0;
      if (nextState.badFormFramesInCycle >= MAX_BAD_FORM_FRAMES) {
        nextState = resetCycleKeepReps(nextState, nowMs);
        nextState.lastValidPoseMs = nowMs;
      }
      currentForm = 35;
    } else {
      return handleMissingBody(state, nowMs);
    }
  } else if (exercise === 'squats') {
    const sx = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 1;
    const leg = pickBestSide(landmarks, [23, 25, 27], [24, 26, 28]);
    const torso = pickBestSide(landmarks, [11, 23, 25], [12, 24, 26]);
    const hasSideSquat =
      leg.visibility >= 0.5 &&
      leg.minVis >= 0.35 &&
      torso.visibility >= 0.48 &&
      torso.minVis >= 0.32;

    const lShoulder = landmarks[11];
    const rShoulder = landmarks[12];
    const lHip = landmarks[23];
    const rHip = landmarks[24];
    const lKnee = landmarks[25];
    const rKnee = landmarks[26];
    const frontBodyVisible =
      Boolean(lShoulder && rShoulder && lHip && rHip && lKnee && rKnee) &&
      (lShoulder.visibility ?? 0) >= 0.45 &&
      (rShoulder.visibility ?? 0) >= 0.45 &&
      (lHip.visibility ?? 0) >= 0.45 &&
      (rHip.visibility ?? 0) >= 0.45 &&
      (lKnee.visibility ?? 0) >= 0.4 &&
      (rKnee.visibility ?? 0) >= 0.4 &&
      (lHip.y + rHip.y) / 2 > (lShoulder.y + rShoulder.y) / 2 + 0.06 &&
      (lKnee.y + rKnee.y) / 2 > (lHip.y + rHip.y) / 2 - 0.08;

    if (!hasSideSquat && !frontBodyVisible) {
      return handleMissingBody(state, nowMs);
    }

    const shoulderCenterY = frontBodyVisible
      ? (lShoulder.y + rShoulder.y) / 2
      : torso.pts[0].y;
    const hipCenterY = frontBodyVisible ? (lHip.y + rHip.y) / 2 : leg.pts[0].y;
    const kneeCenterY = frontBodyVisible ? (lKnee.y + rKnee.y) / 2 : leg.pts[1].y;
    const currentThighSpan = Math.max(0.01, kneeCenterY - hipCenterY);
    const currentTorsoSpan = Math.max(0.08, hipCenterY - shoulderCenterY);

    let kneeAngle: number | null = null;
    let torsoHipAngle: number | null = null;
    let uprightTorso = true;
    let depthReached = false;
    let atTop = false;

    nextState.lastValidPoseMs = nowMs;

    if (hasSideSquat) {
      kneeAngle = calculateJointAngle(leg.pts[0], leg.pts[1], leg.pts[2], aspectRatio);
      const hipY = leg.pts[0].y;
      const kneeY = leg.pts[1].y;
      torsoHipAngle = calculateJointAngle(
        torso.pts[0],
        torso.pts[1],
        torso.pts[2],
        aspectRatio
      );
      uprightTorso = torsoHipAngle >= SQUAT_TORSO_UPRIGHT_DEG;
      const sideDepthRatio = clamp(
        (SQUAT_TOP_KNEE_DEG - kneeAngle) / (SQUAT_TOP_KNEE_DEG - SQUAT_BOTTOM_KNEE_DEG),
        0,
        1.35
      );
      const sideDepthReached = kneeAngle <= SQUAT_BOTTOM_KNEE_DEG && hipY >= kneeY - 0.18;

      let frontDepthRatio = 0;
      let frontDepthReached = false;
      if (frontBodyVisible) {
        const refHipY = state.frontTopRefY ?? hipCenterY;
        const refShoulderY = state.frontTopShoulderY ?? shoulderCenterY;
        const refThighSpan = state.frontTopShoulderWidth ?? currentThighSpan;
        const refTorsoSpan = Math.max(0.08, refHipY - refShoulderY);
        const torsoScale = Math.max(0.12, refTorsoSpan, currentTorsoSpan);
        const thighCompress = clamp(
          (refThighSpan - currentThighSpan) / Math.max(0.08, refThighSpan),
          0,
          1.4
        );
        const refThighToTorso = refThighSpan / refTorsoSpan;
        const currentThighToTorso = currentThighSpan / currentTorsoSpan;
        const thighToTorsoDrop = clamp(
          (refThighToTorso - currentThighToTorso) / Math.max(0.15, refThighToTorso),
          0,
          1.4
        );
        const hipDropRatio = (hipCenterY - refHipY) / torsoScale;
        const shoulderDropRatio = (shoulderCenterY - refShoulderY) / torsoScale;
        frontDepthRatio = clamp(
          Math.max(
            thighCompress / SQUAT_FRONT_TARGET_COMPRESS,
            thighToTorsoDrop >= 0.16 ? hipDropRatio / SQUAT_FRONT_TARGET_HIP_DROP : 0
          ),
          0,
          1.35
        );
        frontDepthReached =
          state.frontTopRefY !== null &&
          frontDepthRatio >= 1.0 &&
          shoulderDropRatio >= SQUAT_FRONT_MIN_SHOULDER_DROP &&
          thighCompress >= 0.2 &&
          thighToTorsoDrop >= 0.16;
      }

      depthRatio = Math.max(sideDepthRatio, frontDepthRatio);
      depthReached = sideDepthReached || frontDepthReached;
      atTop = kneeAngle >= SQUAT_TOP_KNEE_DEG;
      trackingMode =
        sideDepthReached || !frontBodyVisible ? 'side' : frontDepthReached ? 'front' : 'side';

      // Calibrate standing baseline when standing upright at top
      if (
        frontBodyVisible &&
        atTop &&
        !state.reachedDepthInCurrentCycle &&
        (state.frontTopRefY === null || hipCenterY <= state.frontTopRefY + 0.04)
      ) {
        nextState.frontTopRefY =
          state.frontTopRefY === null
            ? hipCenterY
            : Math.min(state.frontTopRefY, hipCenterY) * 0.6 + hipCenterY * 0.4;
        nextState.frontTopShoulderY =
          state.frontTopShoulderY === null
            ? shoulderCenterY
            : Math.min(state.frontTopShoulderY, shoulderCenterY) * 0.6 + shoulderCenterY * 0.4;
        nextState.frontTopShoulderWidth =
          state.frontTopShoulderWidth === null
            ? currentThighSpan
            : Math.max(state.frontTopShoulderWidth, currentThighSpan) * 0.6 +
              currentThighSpan * 0.4;
      }

      primaryAngle = kneeAngle;
      secondaryAngle = torsoHipAngle;
      currentForm = !uprightTorso
        ? 48
        : depthReached
          ? 96
          : atTop
            ? 92
            : 82;
    } else {
      // Pure front-view squat fallback (cropped/occluded ankles)
      trackingMode = 'front';
      uprightTorso = shoulderCenterY < hipCenterY - 0.04;

      const isInitialCalibration = state.frontTopRefY === null;
      const standingHigher =
        state.frontTopRefY !== null &&
        !state.reachedDepthInCurrentCycle &&
        state.phase !== 'down' &&
        hipCenterY < state.frontTopRefY - 0.015;

      const refHipY = isInitialCalibration || standingHigher ? hipCenterY : state.frontTopRefY!;
      const refShoulderY =
        isInitialCalibration || standingHigher ? shoulderCenterY : state.frontTopShoulderY!;
      const refThighSpan =
        isInitialCalibration || standingHigher
          ? currentThighSpan
          : state.frontTopShoulderWidth ?? currentThighSpan;

      const refTorsoSpan = Math.max(0.08, refHipY - refShoulderY);
      const torsoScale = Math.max(0.12, refTorsoSpan, currentTorsoSpan);
      const thighCompress = clamp(
        (refThighSpan - currentThighSpan) / Math.max(0.08, refThighSpan),
        0,
        1.4
      );
      const refThighToTorso = refThighSpan / refTorsoSpan;
      const currentThighToTorso = currentThighSpan / currentTorsoSpan;
      const thighToTorsoDrop = clamp(
        (refThighToTorso - currentThighToTorso) / Math.max(0.15, refThighToTorso),
        0,
        1.4
      );
      const hipDropRatio = (hipCenterY - refHipY) / torsoScale;
      const shoulderDropRatio = (shoulderCenterY - refShoulderY) / torsoScale;
      const frontRawRatio = Math.max(
        thighCompress / SQUAT_FRONT_TARGET_COMPRESS,
        thighToTorsoDrop >= 0.16 ? hipDropRatio / SQUAT_FRONT_TARGET_HIP_DROP : 0
      );

      depthRatio = clamp(frontRawRatio, 0, 1.35);
      atTop = depthRatio <= SQUAT_FRONT_TOP_RATIO;
      depthReached =
        !isInitialCalibration &&
        depthRatio >= 1.0 &&
        shoulderDropRatio >= SQUAT_FRONT_MIN_SHOULDER_DROP &&
        thighCompress >= 0.2 &&
        thighToTorsoDrop >= 0.16;

      if (isInitialCalibration || standingHigher) {
        nextState.frontTopRefY = hipCenterY;
        nextState.frontTopShoulderY = shoulderCenterY;
        nextState.frontTopShoulderWidth = currentThighSpan;
      }

      // Compute pseudo-angle for HUD readability (175 standing -> ~95 deep squat)
      primaryAngle = Math.round(clamp(175 - depthRatio * 75, 70, 180));
      secondaryAngle = Math.round(clamp(sx * 100, 40, 180));
      currentForm = !uprightTorso
        ? 48
        : depthReached
          ? 94
          : atTop
            ? 90
            : 80;
    }

    if (!uprightTorso) {
      feedbackKey = 'keepTorsoUp';
      nextState.badFormFramesInCycle = state.badFormFramesInCycle + 1;
      nextState.holdFramesDown = 0;
      nextState.holdFramesUp = 0;
      if (nextState.badFormFramesInCycle >= MAX_BAD_FORM_FRAMES) {
        nextState.reachedDepthInCurrentCycle = false;
        nextState.cycleArmedFromStart = false;
      }
    } else {
      nextState.badFormFramesInCycle = 0;
      if (depthReached && state.cycleArmedFromStart) {
        nextState.holdFramesDown = state.holdFramesDown + 1;
        nextState.holdFramesUp = 0;
        if (nextState.holdFramesDown >= CONFIRM_HOLD_FRAMES) {
          nextState.phase = 'down';
          nextState.reachedDepthInCurrentCycle = true;
          feedbackKey = 'goodDepth';
        } else {
          feedbackKey = 'goLower';
        }
      } else if (atTop) {
        nextState.holdFramesUp = state.holdFramesUp + 1;
        nextState.holdFramesDown = 0;
        if (nextState.holdFramesUp >= CONFIRM_HOLD_FRAMES) {
          if (
            state.reachedDepthInCurrentCycle &&
            state.cycleArmedFromStart &&
            nowMs - state.lastRepTimestampMs >= MIN_REP_INTERVAL_MS
          ) {
            nextState.reps = state.reps + 1;
            nextState.lastRepTimestampMs = nowMs;
            repIncremented = true;
            feedbackKey = 'repCounted';
          } else {
            feedbackKey = 'goLower';
          }
          nextState.reachedDepthInCurrentCycle = false;
          nextState.cycleArmedFromStart = true;
          nextState.phase = 'up';
        } else {
          feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'goLower';
        }
      } else {
        nextState.holdFramesDown = 0;
        nextState.holdFramesUp = 0;
        feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'goLower';
      }
    }
  } else if (exercise === 'situps') {
    const torso = pickBestSide(landmarks, [11, 23, 25], [12, 24, 26]);
    if (torso.visibility < 0.48 || torso.minVis < 0.32) {
      return handleMissingBody(state, nowMs);
    }

    const hipAngle = calculateJointAngle(torso.pts[0], torso.pts[1], torso.pts[2], aspectRatio);
    const shoulderY = torso.pts[0].y;
    const hipY = torso.pts[1].y;
    const kneeY = torso.pts[2].y;
    const torsoLen = pointDistance(torso.pts[0], torso.pts[1], aspectRatio);
    const ankle = torso.isLeft ? landmarks[27] : landmarks[28];
    const standingUpright =
      Boolean(ankle) &&
      (ankle.visibility ?? 0) >= 0.4 &&
      hipY - shoulderY >= 0.14 &&
      kneeY - hipY >= 0.14 &&
      ankle.y - kneeY >= 0.1 &&
      hipAngle >= 150;

    primaryAngle = hipAngle;
    secondaryAngle = Math.round((hipY - shoulderY) * 100);
    trackingMode = 'side';
    nextState.lastValidPoseMs = nowMs;

    if (standingUpright) {
      currentForm = 35;
      depthRatio = 0;
      feedbackKey = 'positionSide';
      nextState.holdFramesDown = 0;
      nextState.holdFramesUp = 0;
      nextState.reachedDepthInCurrentCycle = false;
      nextState.cycleArmedFromStart = false;
    } else {
      depthRatio = clamp(
        (SITUP_DOWN_HIP_DEG - hipAngle) / (SITUP_DOWN_HIP_DEG - SITUP_UP_HIP_DEG),
        0,
        1.35
      );
      const roseFromRest =
        state.cycleStartRefY === null ||
        state.cycleStartRefY - shoulderY >= torsoLen * 0.12 ||
        shoulderY <= hipY + 0.02;
      const curledHigh =
        hipAngle <= SITUP_UP_HIP_DEG && shoulderY <= hipY + 0.08 && roseFromRest;
      currentForm = curledHigh ? 95 : hipAngle >= SITUP_DOWN_HIP_DEG ? 90 : 80;

      if (curledHigh && state.cycleArmedFromStart) {
        nextState.holdFramesUp = state.holdFramesUp + 1;
        nextState.holdFramesDown = 0;
        if (nextState.holdFramesUp >= CONFIRM_HOLD_FRAMES) {
          nextState.phase = 'up';
          nextState.reachedDepthInCurrentCycle = true;
          feedbackKey = 'goodDepth';
        } else {
          feedbackKey = 'curlHigher';
        }
      } else if (hipAngle >= SITUP_DOWN_HIP_DEG) {
        nextState.holdFramesDown = state.holdFramesDown + 1;
        nextState.holdFramesUp = 0;
        if (nextState.holdFramesDown >= CONFIRM_HOLD_FRAMES) {
          if (
            state.reachedDepthInCurrentCycle &&
            state.cycleArmedFromStart &&
            nowMs - state.lastRepTimestampMs >= MIN_REP_INTERVAL_MS
          ) {
            nextState.reps = state.reps + 1;
            nextState.lastRepTimestampMs = nowMs;
            repIncremented = true;
            feedbackKey = 'repCounted';
          } else {
            feedbackKey = 'curlHigher';
          }
          nextState.reachedDepthInCurrentCycle = false;
          nextState.cycleArmedFromStart = true;
          nextState.cycleStartRefY = shoulderY;
          nextState.phase = 'down';
        } else {
          feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'curlHigher';
        }
      } else {
        nextState.holdFramesDown = 0;
        nextState.holdFramesUp = 0;
        feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'curlHigher';
      }
    }
  } else if (exercise === 'planks') {
    const sx = aspectRatio > 0 && Number.isFinite(aspectRatio) ? aspectRatio : 1;
    const bodyFull = pickBestSide(landmarks, [11, 23, 27], [12, 24, 28]);
    const bodyKnee = pickBestSide(landmarks, [11, 23, 25], [12, 24, 26]);
    const hasFullLine = bodyFull.visibility >= 0.48 && bodyFull.minVis >= 0.32;
    const hasKneeLine = bodyKnee.visibility >= 0.48 && bodyKnee.minVis >= 0.32;

    const nose = landmarks[0];
    const lShoulder = landmarks[11];
    const rShoulder = landmarks[12];
    const lHip = landmarks[23];
    const rHip = landmarks[24];
    const lKnee = landmarks[25];
    const rKnee = landmarks[26];
    const rawShoulderDx = lShoulder && rShoulder ? Math.abs(lShoulder.x - rShoulder.x) : 0;
    const shoulderWidth = rawShoulderDx * sx;
    const shoulderCenterY = lShoulder && rShoulder ? (lShoulder.y + rShoulder.y) / 2 : 0;
    const midShoulderX = lShoulder && rShoulder ? (lShoulder.x + rShoulder.x) / 2 : 0;
    const shoulderTilt = lShoulder && rShoulder ? Math.abs(lShoulder.y - rShoulder.y) : 1;
    const fullUprightLegsVisible =
      (lHip?.visibility ?? 0) >= 0.55 &&
      (rHip?.visibility ?? 0) >= 0.55 &&
      (lKnee?.visibility ?? 0) >= 0.55 &&
      (rKnee?.visibility ?? 0) >= 0.55 &&
      (lKnee.y + rKnee.y) / 2 - (lHip.y + rHip.y) / 2 >= 0.1 &&
      shoulderWidth < 0.28;
    const lWrist = landmarks[15];
    const rWrist = landmarks[16];
    const lElbow = landmarks[13];
    const rElbow = landmarks[14];
    const uprightHoldingPhoneArms =
      ((lWrist?.visibility ?? 0) >= 0.55 &&
        (lElbow?.visibility ?? 0) >= 0.55 &&
        lWrist.y > shoulderCenterY + 0.28 &&
        calculateJointAngle(lShoulder, lElbow, lWrist, aspectRatio) > 158) ||
      ((rWrist?.visibility ?? 0) >= 0.55 &&
        (rElbow?.visibility ?? 0) >= 0.55 &&
        rWrist.y > shoulderCenterY + 0.28 &&
        calculateJointAngle(rShoulder, rElbow, rWrist, aspectRatio) > 158);
    const isFrontPlank =
      Boolean(lShoulder && rShoulder && nose) &&
      (lShoulder.visibility ?? 0) >= 0.45 &&
      (rShoulder.visibility ?? 0) >= 0.45 &&
      (nose.visibility ?? 0) >= 0.45 &&
      rawShoulderDx >= 0.22 &&
      shoulderWidth >= 0.22 &&
      shoulderTilt <= Math.max(0.07, shoulderWidth * 0.32) &&
      Math.abs(nose.x - midShoulderX) <= rawShoulderDx * 0.35 &&
      nose.y <= shoulderCenterY + Math.max(0.09, shoulderWidth * 0.24) &&
      nose.y >= shoulderCenterY - 0.32 &&
      !uprightHoldingPhoneArms &&
      !fullUprightLegsVisible;

    let isHolding = false;
    let isHorizontal = false;
    let lineAngle: number | null = null;

    if (hasFullLine || hasKneeLine) {
      const body = hasFullLine ? bodyFull : bodyKnee;
      const computedAngle = calculateJointAngle(body.pts[0], body.pts[1], body.pts[2], aspectRatio);
      const dx = Math.abs(body.pts[0].x - body.pts[2].x) * sx;
      const dy = Math.abs(body.pts[0].y - body.pts[2].y);
      isHorizontal = dx >= 0.06 && dy <= dx * 1.15;
      lineAngle = computedAngle;
      if (isHorizontal && computedAngle >= PLANK_LINE_MIN_DEG) {
        isHolding = true;
        trackingMode = 'side';
      } else if (isFrontPlank && !isHorizontal) {
        isHolding = true;
        trackingMode = 'front';
      }
    } else if (isFrontPlank) {
      isHolding = true;
      isHorizontal = true;
      trackingMode = 'front';
      lineAngle = 175;
    } else {
      return handleMissingBody(state, nowMs);
    }

    primaryAngle = lineAngle;
    nextState.lastValidPoseMs = nowMs;
    depthRatio = isHolding
      ? 1.0
      : lineAngle !== null
        ? clamp((lineAngle - 95) / (PLANK_LINE_MIN_DEG - 95), 0, 0.85)
        : 0;
    currentForm = isHolding
      ? trackingMode === 'front'
        ? 92
        : Math.min(100, 82 + Math.round(((lineAngle ?? PLANK_LINE_MIN_DEG) - PLANK_LINE_MIN_DEG) * 0.55))
      : Math.max(35, Math.round((lineAngle ?? 100) * 0.35));

    if (isHolding) {
      nextState.phase = 'hold';
      feedbackKey = 'holdStraight';
      const deltaMs = state.lastTimestampMs
        ? Math.max(0, Math.min(600, nowMs - state.lastTimestampMs))
        : 0;
      const totalAccum = state.plankAccumMs + deltaMs;
      const prevSecs = Math.floor(state.plankAccumMs / 1000);
      const nextSecs = Math.floor(totalAccum / 1000);
      nextState.plankAccumMs = totalAccum;
      if (nextSecs > prevSecs) {
        nextState.reps = nextSecs;
        repIncremented = true;
      }
    } else {
      nextState.phase = 'neutral';
      feedbackKey = isHorizontal ? 'holdStraight' : 'positionSide';
    }
  } else if (exercise === 'pullups') {
    const leftPts = [landmarks[11], landmarks[13], landmarks[15]];
    const rightPts = [landmarks[12], landmarks[14], landmarks[16]];
    const isArmValid = (pts: (PoseLandmarkPoint | undefined)[]) =>
      pts.every(Boolean) &&
      avgVisibility(pts) >= 0.45 &&
      (pts[0]!.visibility ?? 0) >= 0.45 &&
      (pts[1]!.visibility ?? 0) >= 0.45 &&
      (pts[2]!.visibility ?? 0) >= 0.3;

    const leftValid = isArmValid(leftPts);
    const rightValid = isArmValid(rightPts);
    if (!leftValid && !rightValid) {
      return handleMissingBody(state, nowMs);
    }

    const activeArms = [
      ...(leftValid ? [leftPts as PoseLandmarkPoint[]] : []),
      ...(rightValid ? [rightPts as PoseLandmarkPoint[]] : []),
    ];
    const elbowAngle = Math.round(
      activeArms.reduce(
        (sum, pts) => sum + calculateJointAngle(pts[0], pts[1], pts[2], aspectRatio),
        0
      ) / activeArms.length
    );
    const shoulderY =
      activeArms.reduce((sum, pts) => sum + pts[0].y, 0) / activeArms.length;
    const wristY =
      activeArms.reduce((sum, pts) => sum + pts[2].y, 0) / activeArms.length;
    const approxArmLen = Math.max(
      0.08,
      activeArms.reduce(
        (sum, pts) =>
          sum + pointDistance(pts[0], pts[1], aspectRatio) + pointDistance(pts[1], pts[2], aspectRatio),
        0
      ) / activeArms.length
    );
    const noseY = landmarks[0]?.y ?? shoulderY;
    const overheadGrip = wristY < shoulderY - 0.03;

    trackingMode = leftValid && rightValid ? 'front' : 'side';
    primaryAngle = elbowAngle;
    depthRatio = clamp(
      (PULLUP_HANG_ELBOW_DEG - elbowAngle) / (PULLUP_HANG_ELBOW_DEG - PULLUP_TOP_ELBOW_DEG),
      0,
      1.35
    );
    nextState.lastValidPoseMs = nowMs;

    const pulledVertically =
      noseY <= wristY + 0.12 ||
      shoulderY <= wristY + 0.18 ||
      (state.cycleStartRefY !== null &&
        state.cycleStartRefY - shoulderY >= approxArmLen * 0.28);
    const pulledHigh = elbowAngle <= PULLUP_TOP_ELBOW_DEG && pulledVertically;
    currentForm = pulledHigh ? 96 : elbowAngle >= PULLUP_HANG_ELBOW_DEG && overheadGrip ? 92 : 80;

    if (pulledHigh && state.cycleArmedFromStart) {
      nextState.holdFramesUp = state.holdFramesUp + 1;
      nextState.holdFramesDown = 0;
      if (nextState.holdFramesUp >= CONFIRM_HOLD_FRAMES) {
        nextState.phase = 'up';
        nextState.reachedDepthInCurrentCycle = true;
        feedbackKey = 'goodDepth';
      } else {
        feedbackKey = 'chinOverBar';
      }
    } else if (elbowAngle >= PULLUP_HANG_ELBOW_DEG && overheadGrip) {
      nextState.holdFramesDown = state.holdFramesDown + 1;
      nextState.holdFramesUp = 0;
      if (nextState.holdFramesDown >= CONFIRM_HOLD_FRAMES) {
        if (
          state.reachedDepthInCurrentCycle &&
          state.cycleArmedFromStart &&
          nowMs - state.lastRepTimestampMs >= MIN_REP_INTERVAL_MS
        ) {
          nextState.reps = state.reps + 1;
          nextState.lastRepTimestampMs = nowMs;
          repIncremented = true;
          feedbackKey = 'repCounted';
        } else {
          feedbackKey = 'chinOverBar';
        }
        nextState.reachedDepthInCurrentCycle = false;
        nextState.cycleArmedFromStart = true;
        nextState.cycleStartRefY = shoulderY;
        nextState.phase = 'down';
      } else {
        feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'chinOverBar';
      }
    } else {
      nextState.holdFramesDown = 0;
      nextState.holdFramesUp = 0;
      feedbackKey = state.reachedDepthInCurrentCycle ? 'extendArms' : 'chinOverBar';
    }
  }

  const samples = [...state.formSamples.slice(-29), currentForm];
  nextState.formSamples = samples;

  return {
    nextState,
    repIncremented,
    formScore: averageForm(samples),
    liveFormScore: currentForm,
    feedbackKey,
    primaryAngle,
    secondaryAngle,
    bodyDetected: true,
    depthRatio,
    trackingMode,
  };
}

function averageForm(samples: number[]): number {
  if (samples.length === 0) return 0;
  return Math.round(samples.reduce((acc, v) => acc + v, 0) / samples.length);
}
