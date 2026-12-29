export type CameraInstabilityReason = 'phone_tilt' | 'camera_shake' | 'background_shift' | null;

export interface OrientationSample {
  alpha: number | null;
  beta: number | null;
  gamma: number | null;
  timestampMs: number;
}

export interface MotionSample {
  rotationRateAlpha?: number | null;
  rotationRateBeta?: number | null;
  rotationRateGamma?: number | null;
  accelX?: number | null;
  accelY?: number | null;
  accelZ?: number | null;
  gravityX?: number | null;
  gravityY?: number | null;
  gravityZ?: number | null;
  timestampMs: number;
}

export interface ImuStabilityState {
  baselineBeta: number | null;
  baselineGamma: number | null;
  baselineGravity: { x: number; y: number; z: number } | null;
  lastCalmMs: number | null;
  lastUnstableMs: number;
  lastReason: CameraInstabilityReason;
  instabilityEvents: number;
  hasImuSignal: boolean;
}

export interface ImuStabilityEvaluation {
  nextState: ImuStabilityState;
  stable: boolean;
  reason: CameraInstabilityReason;
  tiltDeg: number;
}

export interface OpticalFrameDiffResult {
  stable: boolean;
  reason: CameraInstabilityReason;
  borderDiffScore: number;
  shiftedBorders: number;
}

export interface CameraStabilitySummary {
  stable: boolean;
  reason: CameraInstabilityReason;
  instabilityEvents: number;
  sensorMode: 'imu+optical' | 'optical';
}

// Strict thresholds calibrated so even gently tilting or rocking a phone locks the counter immediately.
export const MAX_TILT_DEG = 5.5;
export const MAX_ROTATION_RATE_DEG_PER_SEC = 18;
export const MAX_LINEAR_ACCEL_MPS2 = 1.9;
export const MAX_GRAVITY_SHIFT_MPS2 = 0.88; // ~5.1 deg tilt: 9.81 * sin(5.1°) ≈ 0.87
export const SETTLE_COOLDOWN_MS = 850;
export const BASELINE_REANCHOR_CALM_MS = 1200;

// Optical border stability thresholds (48x36 grayscale frame, 0..255 luma)
export const OPTICAL_GRID_W = 48;
export const OPTICAL_GRID_H = 36;
export const OPTICAL_BORDER_DIFF_THRESHOLD = 14.5;
export const OPTICAL_GLOBAL_SHIFT_THRESHOLD = 10.5;
export const OPTICAL_MIN_SHIFTED_BORDERS = 3;

export function createInitialImuStabilityState(): ImuStabilityState {
  return {
    baselineBeta: null,
    baselineGamma: null,
    baselineGravity: null,
    lastCalmMs: null,
    lastUnstableMs: 0,
    lastReason: null,
    instabilityEvents: 0,
    hasImuSignal: false,
  };
}

function angleDeltaDeg(a: number, b: number): number {
  let diff = a - b;
  while (diff > 180) diff -= 360;
  while (diff < -180) diff += 360;
  return Math.abs(diff);
}

/**
 * Evaluates a DeviceOrientationEvent sample against the resting baseline.
 * Tilting the phone even ~5.5 degrees from resting triggers an immediate lock
 * with a cooldown period so rocking the phone back and forth can never count reps.
 */
export function evaluateOrientationSample(
  state: ImuStabilityState,
  sample: OrientationSample
): ImuStabilityEvaluation {
  const { beta, gamma, timestampMs } = sample;
  if (typeof beta !== 'number' || !Number.isFinite(beta) || typeof gamma !== 'number' || !Number.isFinite(gamma)) {
    return {
      nextState: state,
      stable: state.lastUnstableMs === 0 || timestampMs - state.lastUnstableMs >= SETTLE_COOLDOWN_MS,
      reason:
        state.lastUnstableMs > 0 && timestampMs - state.lastUnstableMs < SETTLE_COOLDOWN_MS
          ? state.lastReason
          : null,
      tiltDeg: 0,
    };
  }

  if (state.baselineBeta === null || state.baselineGamma === null) {
    return {
      nextState: {
        ...state,
        baselineBeta: beta,
        baselineGamma: gamma,
        lastCalmMs: timestampMs,
        hasImuSignal: true,
      },
      stable: true,
      reason: null,
      tiltDeg: 0,
    };
  }

  const dBeta = angleDeltaDeg(beta, state.baselineBeta);
  const dGamma = angleDeltaDeg(gamma, state.baselineGamma);
  const tiltDeg = Math.hypot(dBeta, dGamma);
  const isTiltedNow = dBeta >= MAX_TILT_DEG || dGamma >= MAX_TILT_DEG || tiltDeg >= MAX_TILT_DEG + 1.5;

  if (isTiltedNow) {
    const wasAlreadyUnstable =
      state.lastUnstableMs > 0 && timestampMs - state.lastUnstableMs < SETTLE_COOLDOWN_MS;
    const shouldReanchorAfterHold =
      state.lastUnstableMs > 0 &&
      timestampMs - state.lastUnstableMs > BASELINE_REANCHOR_CALM_MS &&
      state.lastCalmMs !== null &&
      timestampMs - state.lastCalmMs >= BASELINE_REANCHOR_CALM_MS;

    if (shouldReanchorAfterHold) {
      return {
        nextState: {
          ...state,
          baselineBeta: beta,
          baselineGamma: gamma,
          lastUnstableMs: timestampMs,
          lastReason: 'phone_tilt',
          hasImuSignal: true,
        },
        stable: false,
        reason: 'phone_tilt',
        tiltDeg,
      };
    }

    return {
      nextState: {
        ...state,
        lastUnstableMs: timestampMs,
        lastCalmMs: null,
        lastReason: 'phone_tilt',
        instabilityEvents: wasAlreadyUnstable ? state.instabilityEvents : state.instabilityEvents + 1,
        hasImuSignal: true,
      },
      stable: false,
      reason: 'phone_tilt',
      tiltDeg,
    };
  }

  // Calm sample: slowly track tiny thermal drift when completely steady
  const inCooldown = state.lastUnstableMs > 0 && timestampMs - state.lastUnstableMs < SETTLE_COOLDOWN_MS;
  const blend = inCooldown ? 0 : 0.04;
  return {
    nextState: {
      ...state,
      baselineBeta: state.baselineBeta + (beta - state.baselineBeta) * blend,
      baselineGamma: state.baselineGamma + (gamma - state.baselineGamma) * blend,
      lastCalmMs: state.lastCalmMs ?? timestampMs,
      hasImuSignal: true,
    },
    stable: !inCooldown,
    reason: inCooldown ? state.lastReason : null,
    tiltDeg,
  };
}

/**
 * Evaluates a DeviceMotionEvent sample using gyroscope rotationRate,
 * linear acceleration, and gravity vector shift (catches tilting even
 * on Android devices where DeviceOrientation events lag or throttle).
 */
export function evaluateMotionSample(
  state: ImuStabilityState,
  sample: MotionSample
): ImuStabilityEvaluation {
  const {
    rotationRateAlpha,
    rotationRateBeta,
    rotationRateGamma,
    accelX,
    accelY,
    accelZ,
    gravityX,
    gravityY,
    gravityZ,
    timestampMs,
  } = sample;

  let nextState: ImuStabilityState = { ...state };
  let reason: CameraInstabilityReason = null;
  let tiltDeg = 0;

  // 1. Gyroscope angular velocity check
  const hasRot =
    typeof rotationRateAlpha === 'number' ||
    typeof rotationRateBeta === 'number' ||
    typeof rotationRateGamma === 'number';
  if (hasRot) {
    nextState.hasImuSignal = true;
    const rotMag = Math.hypot(
      Number.isFinite(rotationRateAlpha ?? NaN) ? rotationRateAlpha! : 0,
      Number.isFinite(rotationRateBeta ?? NaN) ? rotationRateBeta! : 0,
      Number.isFinite(rotationRateGamma ?? NaN) ? rotationRateGamma! : 0
    );
    if (rotMag >= MAX_ROTATION_RATE_DEG_PER_SEC) {
      reason = 'phone_tilt';
    }
  }

  // 2. Linear acceleration shake check
  const hasLinear =
    typeof accelX === 'number' && typeof accelY === 'number' && typeof accelZ === 'number';
  if (hasLinear) {
    nextState.hasImuSignal = true;
    const accMag = Math.hypot(accelX!, accelY!, accelZ!);
    if (accMag >= MAX_LINEAR_ACCEL_MPS2 && !reason) {
      reason = 'camera_shake';
    }
  }

  // 3. Gravity vector tilt check (rock-solid fallback on Android)
  const hasGravity =
    typeof gravityX === 'number' &&
    Number.isFinite(gravityX) &&
    typeof gravityY === 'number' &&
    Number.isFinite(gravityY) &&
    typeof gravityZ === 'number' &&
    Number.isFinite(gravityZ);

  if (hasGravity) {
    nextState.hasImuSignal = true;
    if (!nextState.baselineGravity) {
      nextState.baselineGravity = { x: gravityX!, y: gravityY!, z: gravityZ! };
    } else {
      const gx = gravityX! - nextState.baselineGravity.x;
      const gy = gravityY! - nextState.baselineGravity.y;
      const gz = gravityZ! - nextState.baselineGravity.z;
      const gShift = Math.hypot(gx, gy, gz);
      const baseMag = Math.max(
        1,
        Math.hypot(
          nextState.baselineGravity.x,
          nextState.baselineGravity.y,
          nextState.baselineGravity.z
        )
      );
      const curMag = Math.max(1, Math.hypot(gravityX!, gravityY!, gravityZ!));
      const dot =
        (nextState.baselineGravity.x * gravityX! +
          nextState.baselineGravity.y * gravityY! +
          nextState.baselineGravity.z * gravityZ!) /
        (baseMag * curMag);
      tiltDeg = (Math.acos(Math.max(-1, Math.min(1, dot))) * 180) / Math.PI;

      if (gShift >= MAX_GRAVITY_SHIFT_MPS2 || tiltDeg >= MAX_TILT_DEG) {
        reason = 'phone_tilt';
      } else if (!reason) {
        const inCooldown =
          nextState.lastUnstableMs > 0 && timestampMs - nextState.lastUnstableMs < SETTLE_COOLDOWN_MS;
        if (!inCooldown) {
          // Very slow blend only while calm
          nextState.baselineGravity = {
            x: nextState.baselineGravity.x * 0.96 + gravityX! * 0.04,
            y: nextState.baselineGravity.y * 0.96 + gravityY! * 0.04,
            z: nextState.baselineGravity.z * 0.96 + gravityZ! * 0.04,
          };
        }
      }
    }
  }

  if (reason) {
    const wasAlreadyUnstable =
      nextState.lastUnstableMs > 0 && timestampMs - nextState.lastUnstableMs < SETTLE_COOLDOWN_MS;
    nextState.lastUnstableMs = timestampMs;
    nextState.lastCalmMs = null;
    nextState.lastReason = reason;
    if (!wasAlreadyUnstable) {
      nextState.instabilityEvents += 1;
    }
    return {
      nextState,
      stable: false,
      reason,
      tiltDeg,
    };
  }

  const inCooldown =
    nextState.lastUnstableMs > 0 && timestampMs - nextState.lastUnstableMs < SETTLE_COOLDOWN_MS;
  if (!inCooldown && nextState.lastCalmMs === null) {
    nextState.lastCalmMs = timestampMs;
  }

  return {
    nextState,
    stable: !inCooldown,
    reason: inCooldown ? nextState.lastReason : null,
    tiltDeg,
  };
}

/**
 * Allows re-anchoring the IMU resting baseline when the athlete explicitly puts the phone down
 * and presses Reset or starts a fresh workout.
 */
export function resetImuBaseline(state: ImuStabilityState): ImuStabilityState {
  return {
    ...state,
    baselineBeta: null,
    baselineGamma: null,
    baselineGravity: null,
    lastCalmMs: null,
    lastUnstableMs: 0,
    lastReason: null,
  };
}

/**
 * Converts RGBA pixels from a small offscreen canvas into grayscale luma array.
 */
export function extractGrayscaleLuma(rgba: Uint8ClampedArray): Uint8Array {
  const count = Math.floor(rgba.length / 4);
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i += 1) {
    const j = i * 4;
    out[i] = Math.round(rgba[j] * 0.299 + rgba[j + 1] * 0.587 + rgba[j + 2] * 0.114);
  }
  return out;
}

/**
 * Compares the 4 outer border bands of two consecutive low-res grayscale video frames.
 * A stationary camera with a moving athlete changes the center while outer borders stay calm.
 * Tilting, panning, or shaking the phone shifts 3–4 outer borders simultaneously.
 */
export function computeOpticalBorderStability(
  prevLuma: Uint8Array,
  currLuma: Uint8Array,
  width = OPTICAL_GRID_W,
  height = OPTICAL_GRID_H
): OpticalFrameDiffResult {
  if (prevLuma.length !== width * height || currLuma.length !== width * height) {
    return {
      stable: true,
      reason: null,
      borderDiffScore: 0,
      shiftedBorders: 0,
    };
  }

  const bandY = Math.max(2, Math.floor(height * 0.16));
  const bandX = Math.max(2, Math.floor(width * 0.16));

  let topSum = 0;
  let topCount = 0;
  let botSum = 0;
  let botCount = 0;
  let leftSum = 0;
  let leftCount = 0;
  let rightSum = 0;
  let rightCount = 0;

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = rowOffset + x;
      const diff = Math.abs(currLuma[idx] - prevLuma[idx]);
      if (y < bandY) {
        topSum += diff;
        topCount += 1;
      } else if (y >= height - bandY) {
        botSum += diff;
        botCount += 1;
      } else if (x < bandX) {
        leftSum += diff;
        leftCount += 1;
      } else if (x >= width - bandX) {
        rightSum += diff;
        rightCount += 1;
      }
    }
  }

  const borders = [
    topCount > 0 ? topSum / topCount : 0,
    botCount > 0 ? botSum / botCount : 0,
    leftCount > 0 ? leftSum / leftCount : 0,
    rightCount > 0 ? rightSum / rightCount : 0,
  ];
  const avgDiff = borders.reduce((a, b) => a + b, 0) / borders.length;
  const shiftedBorders = borders.filter((v) => v >= OPTICAL_BORDER_DIFF_THRESHOLD).length;

  // Trigger if at least 3 outer borders move together OR average border shift is unmistakably global
  const isUnstable =
    shiftedBorders >= OPTICAL_MIN_SHIFTED_BORDERS ||
    (avgDiff >= OPTICAL_GLOBAL_SHIFT_THRESHOLD && shiftedBorders >= 2) ||
    avgDiff >= OPTICAL_BORDER_DIFF_THRESHOLD * 1.1;

  return {
    stable: !isUnstable,
    reason: isUnstable ? 'background_shift' : null,
    borderDiffScore: Math.round(avgDiff * 10) / 10,
    shiftedBorders,
  };
}
