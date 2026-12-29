import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOpticalBorderStability,
  createInitialImuStabilityState,
  evaluateMotionSample,
  evaluateOrientationSample,
  OPTICAL_GRID_H,
  OPTICAL_GRID_W,
  SETTLE_COOLDOWN_MS,
} from './cameraStability';

test('orientation detector locks counting on phone tilt and enforces settle cooldown', () => {
  let state = createInitialImuStabilityState();

  // Anchor resting vertical phone position
  let res = evaluateOrientationSample(state, { alpha: 0, beta: 75, gamma: 2, timestampMs: 1000 });
  state = res.nextState;
  assert.equal(res.stable, true);

  // Tiny jitter stays stable
  res = evaluateOrientationSample(state, { alpha: 0, beta: 76.5, gamma: 2.5, timestampMs: 1100 });
  state = res.nextState;
  assert.equal(res.stable, true);

  // Tilting phone forward by 10 degrees immediately locks counting
  res = evaluateOrientationSample(state, { alpha: 0, beta: 65, gamma: 2, timestampMs: 1200 });
  state = res.nextState;
  assert.equal(res.stable, false);
  assert.equal(res.reason, 'phone_tilt');
  assert.equal(state.instabilityEvents, 1);

  // Returning to baseline right away stays locked during cooldown
  res = evaluateOrientationSample(state, { alpha: 0, beta: 75, gamma: 2, timestampMs: 1400 });
  state = res.nextState;
  assert.equal(res.stable, false);
  assert.equal(res.reason, 'phone_tilt');

  // After cooldown passes, counting unlocks cleanly
  res = evaluateOrientationSample(state, {
    alpha: 0,
    beta: 75,
    gamma: 2,
    timestampMs: 1200 + SETTLE_COOLDOWN_MS + 50,
  });
  assert.equal(res.stable, true);
  assert.equal(res.reason, null);
});

test('motion detector catches gyroscope rotation and gravity tilt even without orientation events', () => {
  let state = createInitialImuStabilityState();

  // Resting gravity pointing down (phone upright on floor leaning slightly)
  let res = evaluateMotionSample(state, {
    rotationRateAlpha: 0,
    rotationRateBeta: 0,
    rotationRateGamma: 0,
    accelX: 0,
    accelY: 0,
    accelZ: 0,
    gravityX: 0,
    gravityY: 9.48,
    gravityZ: 2.54,
    timestampMs: 1000,
  });
  state = res.nextState;
  assert.equal(res.stable, true);

  // Slow deliberate tilt (low rotationRate but shifted gravity vector by ~12 deg)
  res = evaluateMotionSample(state, {
    rotationRateAlpha: 0,
    rotationRateBeta: 8,
    rotationRateGamma: 0,
    accelX: 0,
    accelY: 0,
    accelZ: 0,
    gravityX: 0,
    gravityY: 9.0,
    gravityZ: 3.9,
    timestampMs: 1300,
  });
  state = res.nextState;
  assert.equal(res.stable, false);
  assert.equal(res.reason, 'phone_tilt');
  assert.ok(res.tiltDeg >= 5.5);

  // Rapid shake spike
  res = evaluateMotionSample(createInitialImuStabilityState(), {
    accelX: 3.2,
    accelY: 0.4,
    accelZ: 0.2,
    timestampMs: 2000,
  });
  assert.equal(res.stable, false);
  assert.equal(res.reason, 'camera_shake');
});

test('optical outer-border detector allows stationary athlete motion but blocks global camera tilt/pan', () => {
  const size = OPTICAL_GRID_W * OPTICAL_GRID_H;
  const base = new Uint8Array(size);
  for (let y = 0; y < OPTICAL_GRID_H; y += 1) {
    for (let x = 0; x < OPTICAL_GRID_W; x += 1) {
      base[y * OPTICAL_GRID_W + x] = (x * 5 + y * 7) % 180;
    }
  }

  // Case 1: Only center silhouette moves (athlete doing push-up/squat in front of stationary phone)
  const athleteMoved = new Uint8Array(base);
  for (let y = 10; y < 26; y += 1) {
    for (let x = 14; x < 34; x += 1) {
      athleteMoved[y * OPTICAL_GRID_W + x] = (athleteMoved[y * OPTICAL_GRID_W + x] + 85) % 255;
    }
  }
  const stationaryRes = computeOpticalBorderStability(base, athleteMoved);
  assert.equal(stationaryRes.stable, true);
  assert.equal(stationaryRes.shiftedBorders, 0);

  // Case 2: Entire room shifts because user tilted/moved the phone
  const tiltedFrame = new Uint8Array(size);
  for (let y = 0; y < OPTICAL_GRID_H; y += 1) {
    for (let x = 0; x < OPTICAL_GRID_W; x += 1) {
      const srcY = Math.max(0, Math.min(OPTICAL_GRID_H - 1, y - 3));
      const srcX = Math.max(0, Math.min(OPTICAL_GRID_W - 1, x - 2));
      tiltedFrame[y * OPTICAL_GRID_W + x] = base[srcY * OPTICAL_GRID_W + srcX];
    }
  }
  const tiltRes = computeOpticalBorderStability(base, tiltedFrame);
  assert.equal(tiltRes.stable, false);
  assert.equal(tiltRes.reason, 'background_shift');
  assert.ok(tiltRes.shiftedBorders >= 3);
});
