import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import { AlertCircle, Camera, CameraOff, RefreshCw, SwitchCamera } from 'lucide-react';
import type { TranslationDictionary } from '../i18n/translations';
import type { ExerciseType } from '../lib/competition';
import {
  computeOpticalBorderStability,
  createInitialImuStabilityState,
  evaluateMotionSample,
  evaluateOrientationSample,
  extractGrayscaleLuma,
  OPTICAL_GRID_H,
  OPTICAL_GRID_W,
  resetImuBaseline,
  SETTLE_COOLDOWN_MS,
  type CameraInstabilityReason,
  type ImuStabilityState,
} from '../lib/cameraStability';
import {
  createInitialPoseEngineState,
  evaluateExerciseFrame,
  smoothLandmarks,
  type PoseEngineState,
  type PoseFeedbackKey,
  type PoseLandmarkPoint,
} from '../lib/poseEngine';

type CameraFeedbackKey = PoseFeedbackKey | 'initializingModel';

export interface WorkoutVerificationBundle {
  contactSheetBase64: string;
  frameCount: number;
  instabilityEvents: number;
  sensorMode: 'imu+optical' | 'optical';
}

export interface PoseCameraCaptureHandle {
  getVerificationBundle: () => WorkoutVerificationBundle | null;
  resetCapture: () => void;
}

interface PoseTrackerCameraProps {
  exercise: ExerciseType;
  t: TranslationDictionary;
  active: boolean;
  paused: boolean;
  autoStart?: boolean;
  hideControls?: boolean;
  immersive?: boolean;
  flipSignal?: number;
  resetSignal?: number;
  onRepUpdate: (
    reps: number,
    avgFormScore: number,
    feedbackCode: PoseFeedbackKey,
    angleDeg?: number | null,
    phaseLabel?: 'idle' | 'down' | 'up' | 'hold'
  ) => void;
  onStatusChange?: (status: 'idle' | 'loading' | 'ready' | 'error') => void;
  onTelemetry?: (data: {
    angleDeg: number | null;
    phase: 'idle' | 'down' | 'up' | 'hold';
    formScore: number;
    feedback: PoseFeedbackKey;
    modelReady: boolean;
    poseDetected: boolean;
    hasFormSamples: boolean;
    cameraStable?: boolean;
    instabilityReason?: CameraInstabilityReason;
    instabilityEvents?: number;
  }) => void;
  sessionCaptureRef?: React.MutableRefObject<PoseCameraCaptureHandle | null>;
}

const SKELETON_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

const KEY_JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

const LOCAL_WASM_PATH = '/mediapipe/wasm';
const LOCAL_MODEL_PATH = '/mediapipe/pose_landmarker_lite.task';
const CDN_WASM_PATH = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm';
const CDN_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

// Inference throttle (~26 FPS max) prevents Android thermal throttling & UI lag
const MIN_DETECT_INTERVAL_MS = 38;
// Reset EMA smoothing if pose disappears for longer than 400ms so skeleton never drags from old pose
const STALE_SMOOTH_RESET_MS = 400;
const TELEMETRY_EMIT_INTERVAL_MS = 220;
const OPTICAL_SAMPLE_INTERVAL_MS = 70;
const KEYFRAME_W = 224;
const KEYFRAME_H = 168;
const MAX_KEYFRAMES = 8;
const PERIODIC_KEYFRAME_MS = 3500;

// Module-level singleton prevents reloading & recompiling MediaPipe WASM/model on every workout
let sharedLandmarker: PoseLandmarker | null = null;
let sharedModelPromise: Promise<PoseLandmarker | null> | null = null;
let sharedLastDetectMs = 0;

async function getOrLoadSharedLandmarker(): Promise<PoseLandmarker | null> {
  if (sharedLandmarker) return sharedLandmarker;
  if (sharedModelPromise) return sharedModelPromise;

  const task = (async (): Promise<PoseLandmarker | null> => {
    const attempts: { wasm: string; model: string; delegate: 'GPU' | 'CPU' }[] = [
      { wasm: LOCAL_WASM_PATH, model: LOCAL_MODEL_PATH, delegate: 'GPU' },
      { wasm: LOCAL_WASM_PATH, model: LOCAL_MODEL_PATH, delegate: 'CPU' },
      { wasm: CDN_WASM_PATH, model: CDN_MODEL_PATH, delegate: 'GPU' },
      { wasm: CDN_WASM_PATH, model: CDN_MODEL_PATH, delegate: 'CPU' },
    ];

    for (const attempt of attempts) {
      try {
        const vision = await FilesetResolver.forVisionTasks(attempt.wasm);
        const lm = await PoseLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: attempt.model,
            delegate: attempt.delegate,
          },
          runningMode: 'VIDEO',
          numPoses: 1,
          minPoseDetectionConfidence: 0.45,
          minPosePresenceConfidence: 0.45,
          minTrackingConfidence: 0.45,
        });
        sharedLandmarker = lm;
        return lm;
      } catch {
        // Try next delegate / path
      }
    }
    return null;
  })();

  sharedModelPromise = task;
  try {
    return await task;
  } finally {
    sharedModelPromise = null;
  }
}

function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    try {
      track.stop();
    } catch {
      // ignore track stop failures
    }
  }
}

async function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= 1 && video.videoWidth > 0 && video.videoHeight > 0) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      window.clearTimeout(timer);
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('canplay', onReady);
      video.removeEventListener('error', onError);
    };
    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };
    const onReady = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        finish();
      }
    };
    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('video_error'));
    };
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    }, 6000);
    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
    video.addEventListener('error', onError);
  });
}

async function requestCameraStream(facingMode: 'user' | 'environment'): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('media_devices_unavailable');
  }
  const constraintChain: MediaStreamConstraints[] = [
    {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 960 },
        height: { ideal: 540 },
        frameRate: { ideal: 30, max: 30 },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
      audio: false,
    },
    {
      video: {
        facingMode: { ideal: facingMode },
      },
      audio: false,
    },
    {
      video: true,
      audio: false,
    },
  ];

  let lastErr: unknown = null;
  for (const constraints of constraintChain) {
    try {
      return await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      lastErr = err;
      const errName = (err as { name?: string })?.name || '';
      if (
        errName === 'NotAllowedError' ||
        errName === 'PermissionDeniedError' ||
        errName === 'NotFoundError' ||
        errName === 'DevicesNotFoundError'
      ) {
        throw err;
      }
    }
  }
  throw lastErr ?? new Error('camera_failed');
}

function resolvePhaseLabel(state: PoseEngineState): 'idle' | 'down' | 'up' | 'hold' {
  if (state.phase === 'hold') return 'hold';
  if (state.phase === 'down') return 'down';
  if (state.phase === 'up') return 'up';
  return 'idle';
}

function computeAvgFormScore(samples: number[]): number {
  if (samples.length === 0) return 0;
  let total = 0;
  for (const s of samples) total += s;
  return Math.round(total / samples.length);
}

export const PoseTrackerCamera: React.FC<PoseTrackerCameraProps> = ({
  exercise,
  t,
  active,
  paused,
  autoStart = false,
  hideControls = false,
  immersive = false,
  flipSignal = 0,
  resetSignal = 0,
  onRepUpdate,
  onStatusChange,
  onTelemetry,
  sessionCaptureRef,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const depthFillRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const loopTokenRef = useRef(0);
  const mountedRef = useRef(true);
  const startSeqRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastInferWallMsRef = useRef(0);
  const lastPoseSeenMsRef = useRef(0);
  const containerSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const lastCanvasSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });

  const engineStateRef = useRef<PoseEngineState>(createInitialPoseEngineState());
  const smoothedRef = useRef<PoseLandmarkPoint[] | null>(null);

  // Anti-cheat: IMU + optical outer-border stability tracking
  const imuStateRef = useRef<ImuStabilityState>(createInitialImuStabilityState());
  const opticalCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const prevOpticalLumaRef = useRef<Uint8Array | null>(null);
  const lastOpticalSampleMsRef = useRef(0);
  const lastOpticalUnstableMsRef = useRef(0);
  const opticalInstabilityEventsRef = useRef(0);
  const cameraStableRef = useRef(true);
  const instabilityReasonRef = useRef<CameraInstabilityReason>(null);

  // AI verification: compact chronological keyframe snapshots (4x2 contact sheet)
  const keyframeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const keyframesRef = useRef<{ canvas: HTMLCanvasElement; label: string; atMs: number }[]>([]);
  const sessionStartWallMsRef = useRef(0);
  const lastPeriodicKeyframeMsRef = useRef(0);
  const lastPhaseKeyframeRef = useRef<string>('idle');

  const [cameraStatus, setCameraStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [modelReady, setModelReady] = useState(Boolean(sharedLandmarker));
  const [modelLoadError, setModelLoadError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [feedback, setFeedback] = useState<CameraFeedbackKey>('initializingModel');
  const [poseDetected, setPoseDetected] = useState(false);
  const [cameraStableUi, setCameraStableUi] = useState(true);

  const activeRef = useRef(active);
  const pausedRef = useRef(paused);
  const exerciseRef = useRef(exercise);
  const facingModeRef = useRef(facingMode);
  const onRepUpdateRef = useRef(onRepUpdate);
  const onTelemetryRef = useRef(onTelemetry);
  const onStatusChangeRef = useRef(onStatusChange);
  const tRef = useRef(t);
  const prevFlipSignalRef = useRef(flipSignal);
  const lastTelemetryEmitRef = useRef(0);
  const lastEmittedFeedbackRef = useRef<CameraFeedbackKey>('initializingModel');
  const lastEmittedPoseRef = useRef(false);
  const lastEmittedAngleRef = useRef<number | null>(null);
  const lastEmittedPhaseRef = useRef<'idle' | 'down' | 'up' | 'hold'>('idle');
  const lastEmittedFormRef = useRef(0);
  const cameraStatusRef = useRef<'idle' | 'loading' | 'ready' | 'error'>('idle');

  activeRef.current = active;
  pausedRef.current = paused;
  exerciseRef.current = exercise;
  facingModeRef.current = facingMode;
  onRepUpdateRef.current = onRepUpdate;
  onTelemetryRef.current = onTelemetry;
  onStatusChangeRef.current = onStatusChange;
  tRef.current = t;
  cameraStatusRef.current = cameraStatus;

  const updateStatus = useCallback((next: 'idle' | 'loading' | 'ready' | 'error') => {
    cameraStatusRef.current = next;
    setCameraStatus(next);
    onStatusChangeRef.current?.(next);
  }, []);

  const clearOverlayCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (depthFillRef.current) {
      depthFillRef.current.style.width = '0%';
      depthFillRef.current.style.backgroundColor = '#F8FAFC';
    }
  }, []);

  const updateDepthBar = useCallback((depthRatio: number) => {
    const bar = depthFillRef.current;
    if (!bar) return;
    const pct = Math.max(0, Math.min(100, (depthRatio / 1.35) * 100));
    bar.style.width = `${pct.toFixed(1)}%`;
    bar.style.backgroundColor = depthRatio >= 1.0 ? '#10B981' : '#F8FAFC';
  }, []);

  const captureKeyframe = useCallback(
    (video: HTMLVideoElement, label: string, nowMs: number, priority = false) => {
      if (!video.videoWidth || !video.videoHeight) return;
      if (keyframesRef.current.length >= MAX_KEYFRAMES && !priority) return;

      const tile = document.createElement('canvas');
      tile.width = KEYFRAME_W;
      tile.height = KEYFRAME_H;
      const ctx = tile.getContext('2d');
      if (!ctx) return;

      // Center-crop cover into compact 224x168 JPEG tile
      const srcAspect = video.videoWidth / video.videoHeight;
      const dstAspect = KEYFRAME_W / KEYFRAME_H;
      let sx = 0;
      let sy = 0;
      let sw = video.videoWidth;
      let sh = video.videoHeight;
      if (srcAspect > dstAspect) {
        sw = video.videoHeight * dstAspect;
        sx = (video.videoWidth - sw) / 2;
      } else {
        sh = video.videoWidth / dstAspect;
        sy = (video.videoHeight - sh) / 2;
      }

      ctx.save();
      if (facingModeRef.current === 'user') {
        ctx.translate(KEYFRAME_W, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, KEYFRAME_W, KEYFRAME_H);
      ctx.restore();

      const elapsedSec =
        sessionStartWallMsRef.current > 0
          ? Math.max(0, (nowMs - sessionStartWallMsRef.current) / 1000)
          : 0;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.68)';
      ctx.fillRect(0, 0, KEYFRAME_W, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`t=${elapsedSec.toFixed(1)}s ${label}`, 6, 14);

      if (keyframesRef.current.length < MAX_KEYFRAMES) {
        keyframesRef.current.push({ canvas: tile, label, atMs: nowMs });
      } else if (priority) {
        // Replace an interior middle frame to preserve START and latest reps across long sessions
        const replaceIdx = 1 + ((Math.floor(elapsedSec) + keyframesRef.current.length) % (MAX_KEYFRAMES - 2));
        keyframesRef.current[replaceIdx] = { canvas: tile, label, atMs: nowMs };
      }
    },
    []
  );

  const resetCaptureBuffer = useCallback(() => {
    keyframesRef.current = [];
    sessionStartWallMsRef.current = 0;
    lastPeriodicKeyframeMsRef.current = 0;
    lastPhaseKeyframeRef.current = 'idle';
    opticalInstabilityEventsRef.current = 0;
    prevOpticalLumaRef.current = null;
    lastOpticalUnstableMsRef.current = 0;
    imuStateRef.current = resetImuBaseline(imuStateRef.current);
    cameraStableRef.current = true;
    instabilityReasonRef.current = null;
    setCameraStableUi(true);
  }, []);

  const buildVerificationBundle = useCallback((): WorkoutVerificationBundle | null => {
    const frames = keyframesRef.current;
    if (frames.length === 0) return null;

    const cols = Math.min(4, frames.length);
    const rows = frames.length > 4 ? 2 : 1;
    const sheet = keyframeCanvasRef.current ?? document.createElement('canvas');
    keyframeCanvasRef.current = sheet;
    sheet.width = cols * KEYFRAME_W;
    sheet.height = rows * KEYFRAME_H;
    const ctx = sheet.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0A0D12';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    frames.forEach((f, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      ctx.drawImage(f.canvas, col * KEYFRAME_W, row * KEYFRAME_H);
    });

    const dataUrl = sheet.toDataURL('image/jpeg', 0.72);
    const prefix = 'data:image/jpeg;base64,';
    const base64 = dataUrl.startsWith(prefix) ? dataUrl.slice(prefix.length) : dataUrl;
    if (!base64 || !base64.startsWith('/9j/')) return null;

    return {
      contactSheetBase64: base64,
      frameCount: frames.length,
      instabilityEvents: imuStateRef.current.instabilityEvents + opticalInstabilityEventsRef.current,
      sensorMode: imuStateRef.current.hasImuSignal ? 'imu+optical' : 'optical',
    };
  }, []);

  useEffect(() => {
    if (!sessionCaptureRef) return;
    sessionCaptureRef.current = {
      getVerificationBundle: buildVerificationBundle,
      resetCapture: resetCaptureBuffer,
    };
    return () => {
      sessionCaptureRef.current = null;
    };
  }, [sessionCaptureRef, buildVerificationBundle, resetCaptureBuffer]);

  // Attach hardware IMU orientation & motion listeners (Android Chrome works directly with zero prompt)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOrientation = (ev: DeviceOrientationEvent) => {
      if (!activeRef.current || pausedRef.current) return;
      const now = performance.now();
      const res = evaluateOrientationSample(imuStateRef.current, {
        alpha: ev.alpha,
        beta: ev.beta,
        gamma: ev.gamma,
        timestampMs: now,
      });
      imuStateRef.current = res.nextState;
      if (!res.stable) {
        cameraStableRef.current = false;
        instabilityReasonRef.current = res.reason;
      }
    };
    const onMotion = (ev: DeviceMotionEvent) => {
      if (!activeRef.current || pausedRef.current) return;
      const now = performance.now();
      const res = evaluateMotionSample(imuStateRef.current, {
        rotationRateAlpha: ev.rotationRate?.alpha,
        rotationRateBeta: ev.rotationRate?.beta,
        rotationRateGamma: ev.rotationRate?.gamma,
        accelX: ev.acceleration?.x,
        accelY: ev.acceleration?.y,
        accelZ: ev.acceleration?.z,
        gravityX: ev.accelerationIncludingGravity?.x,
        gravityY: ev.accelerationIncludingGravity?.y,
        gravityZ: ev.accelerationIncludingGravity?.z,
        timestampMs: now,
      });
      imuStateRef.current = res.nextState;
      if (!res.stable) {
        cameraStableRef.current = false;
        instabilityReasonRef.current = res.reason;
      }
    };

    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    window.addEventListener('devicemotion', onMotion, { passive: true });
    return () => {
      window.removeEventListener('deviceorientation', onOrientation);
      window.removeEventListener('devicemotion', onMotion);
    };
  }, []);

  // Cache container dimensions via ResizeObserver (avoids layout thrashing per frame)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const updateSize = (w: number, h: number) => {
      containerSizeRef.current = { w: Math.max(1, w), h: Math.max(1, h) };
    };
    const rect = container.getBoundingClientRect();
    updateSize(rect.width, rect.height);
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      updateSize(entry.contentRect.width, entry.contentRect.height);
    });
    ro.observe(container);
    return () => {
      ro.disconnect();
    };
  }, []);

  const cancelDetectionLoop = useCallback(() => {
    loopTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    startSeqRef.current += 1;
    cancelDetectionLoop();
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.srcObject = null;
    }
    smoothedRef.current = null;
    lastVideoTimeRef.current = -1;
    clearOverlayCanvas();
    lastEmittedPoseRef.current = false;
    setPoseDetected(false);
    updateStatus('idle');
  }, [cancelDetectionLoop, clearOverlayCanvas, updateStatus]);

  const drawSkeletonOverlay = useCallback(
    (video: HTMLVideoElement, landmarks: PoseLandmarkPoint[], formScore: number) => {
      const canvas = canvasRef.current;
      if (!canvas || !video.videoWidth || !video.videoHeight) return;

      const cssW = containerSizeRef.current.w;
      const cssH = containerSizeRef.current.h;
      if (cssW <= 1 || cssH <= 1) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (lastCanvasSizeRef.current.w !== targetW || lastCanvasSizeRef.current.h !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        lastCanvasSizeRef.current = { w: targetW, h: targetH };
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      // Exact object-cover projection math so landmarks lock to native video on any aspect ratio
      const srcAspect = video.videoWidth / video.videoHeight;
      const dstAspect = cssW / cssH;
      let drawW = cssW;
      let drawH = cssH;
      let offsetX = 0;
      let offsetY = 0;
      if (srcAspect > dstAspect) {
        drawW = cssH * srcAspect;
        offsetX = (cssW - drawW) / 2;
      } else {
        drawH = cssW / srcAspect;
        offsetY = (cssH - drawH) / 2;
      }

      const mirrored = facingModeRef.current === 'user';
      const mapX = (nx: number) => offsetX + (mirrored ? 1 - nx : nx) * drawW;
      const mapY = (ny: number) => offsetY + ny * drawH;

      const goodForm = formScore === 0 || formScore >= 75;
      const lockedByTilt = !cameraStableRef.current;
      const strokeColor = lockedByTilt ? '#EF4444' : goodForm ? '#10B981' : '#F59E0B';
      const glowColor = lockedByTilt
        ? 'rgba(239, 68, 68, 0.36)'
        : goodForm
          ? 'rgba(16, 185, 129, 0.32)'
          : 'rgba(245, 158, 11, 0.32)';

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft outer glow pass
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 7;
      for (const [a, b] of SKELETON_CONNECTIONS) {
        const pA = landmarks[a];
        const pB = landmarks[b];
        if (!pA || !pB || (pA.visibility ?? 1) < 0.45 || (pB.visibility ?? 1) < 0.45) continue;
        ctx.beginPath();
        ctx.moveTo(mapX(pA.x), mapY(pA.y));
        ctx.lineTo(mapX(pB.x), mapY(pB.y));
        ctx.stroke();
      }

      // Crisp inner bones
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 3;
      for (const [a, b] of SKELETON_CONNECTIONS) {
        const pA = landmarks[a];
        const pB = landmarks[b];
        if (!pA || !pB || (pA.visibility ?? 1) < 0.45 || (pB.visibility ?? 1) < 0.45) continue;
        ctx.beginPath();
        ctx.moveTo(mapX(pA.x), mapY(pA.y));
        ctx.lineTo(mapX(pB.x), mapY(pB.y));
        ctx.stroke();
      }

      // Key joint markers
      const fillDot = lockedByTilt ? '#F87171' : goodForm ? '#34D399' : '#FBBF24';
      for (const idx of KEY_JOINTS) {
        const p = landmarks[idx];
        if (!p || (p.visibility ?? 1) < 0.45) continue;
        const x = mapX(p.x);
        const y = mapY(p.y);
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0A0D12';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, 3.8, 0, Math.PI * 2);
        ctx.fillStyle = fillDot;
        ctx.fill();
      }
    },
    []
  );

  const runDetectionLoop = useCallback(() => {
    cancelDetectionLoop();
    const myToken = loopTokenRef.current;

    const emitIfChanged = (params: {
      feedbackKey: PoseFeedbackKey;
      poseDetected: boolean;
      angleDeg: number | null;
      phase: 'idle' | 'down' | 'up' | 'hold';
      formScore: number;
      hasFormSamples: boolean;
      now: number;
      force?: boolean;
    }) => {
      if (lastEmittedFeedbackRef.current !== params.feedbackKey) {
        lastEmittedFeedbackRef.current = params.feedbackKey;
        setFeedback(params.feedbackKey);
      }
      if (lastEmittedPoseRef.current !== params.poseDetected) {
        lastEmittedPoseRef.current = params.poseDetected;
        setPoseDetected(params.poseDetected);
      }
      const changed =
        params.force ||
        lastEmittedAngleRef.current !== params.angleDeg ||
        lastEmittedPhaseRef.current !== params.phase ||
        lastEmittedFormRef.current !== params.formScore;
      if (changed && (params.force || params.now - lastTelemetryEmitRef.current >= TELEMETRY_EMIT_INTERVAL_MS)) {
        lastTelemetryEmitRef.current = params.now;
        lastEmittedAngleRef.current = params.angleDeg;
        lastEmittedPhaseRef.current = params.phase;
        lastEmittedFormRef.current = params.formScore;
        onTelemetryRef.current?.({
          angleDeg: params.angleDeg,
          phase: params.phase,
          formScore: params.formScore,
          feedback: params.feedbackKey,
          modelReady: true,
          poseDetected: params.poseDetected,
          hasFormSamples: params.hasFormSamples,
          cameraStable: cameraStableRef.current,
          instabilityReason: instabilityReasonRef.current,
          instabilityEvents:
            imuStateRef.current.instabilityEvents + opticalInstabilityEventsRef.current,
        });
      }
    };

    const loop = () => {
      if (!mountedRef.current || !streamRef.current || loopTokenRef.current !== myToken) {
        return;
      }
      const video = videoRef.current;
      const lm = sharedLandmarker;
      const now = performance.now();

      if (
        video &&
        lm &&
        !video.paused &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        video.currentTime !== lastVideoTimeRef.current &&
        now - lastInferWallMsRef.current >= MIN_DETECT_INTERVAL_MS
      ) {
        lastVideoTimeRef.current = video.currentTime;
        lastInferWallMsRef.current = now;

        const tsMs = Math.max(now, sharedLastDetectMs + 1);
        sharedLastDetectMs = tsMs;

        try {
          const result = lm.detectForVideo(video, tsMs);
          const rawLandmarks = result.landmarks?.[0];

          if (rawLandmarks && rawLandmarks.length > 0) {
            if (lastPoseSeenMsRef.current > 0 && now - lastPoseSeenMsRef.current > STALE_SMOOTH_RESET_MS) {
              smoothedRef.current = null;
            }
            lastPoseSeenMsRef.current = now;

            const points: PoseLandmarkPoint[] = rawLandmarks.map((pt) => ({
              x: pt.x,
              y: pt.y,
              z: pt.z,
              visibility: pt.visibility ?? 1,
            }));
            const smoothAlpha = exerciseRef.current === 'planks' ? 0.45 : 0.58;
            const smoothed = smoothLandmarks(smoothedRef.current, points, smoothAlpha);

            if (smoothed) {
              smoothedRef.current = smoothed;

              if (activeRef.current && !pausedRef.current) {
                if (sessionStartWallMsRef.current === 0) {
                  sessionStartWallMsRef.current = now;
                  captureKeyframe(video, 'START', now, true);
                  lastPeriodicKeyframeMsRef.current = now;
                }

                // Optical outer-border background shift check (works even without IMU/gyroscope)
                if (now - lastOpticalSampleMsRef.current >= OPTICAL_SAMPLE_INTERVAL_MS) {
                  lastOpticalSampleMsRef.current = now;
                  let optCanvas = opticalCanvasRef.current;
                  if (!optCanvas) {
                    optCanvas = document.createElement('canvas');
                    optCanvas.width = OPTICAL_GRID_W;
                    optCanvas.height = OPTICAL_GRID_H;
                    opticalCanvasRef.current = optCanvas;
                  }
                  const optCtx = optCanvas.getContext('2d', { willReadFrequently: true });
                  if (optCtx) {
                    optCtx.drawImage(video, 0, 0, OPTICAL_GRID_W, OPTICAL_GRID_H);
                    const rgba = optCtx.getImageData(0, 0, OPTICAL_GRID_W, OPTICAL_GRID_H).data;
                    const currLuma = extractGrayscaleLuma(rgba);
                    if (prevOpticalLumaRef.current) {
                      const optRes = computeOpticalBorderStability(
                        prevOpticalLumaRef.current,
                        currLuma
                      );
                      if (!optRes.stable) {
                        const wasInCooldown =
                          lastOpticalUnstableMsRef.current > 0 &&
                          now - lastOpticalUnstableMsRef.current < SETTLE_COOLDOWN_MS;
                        lastOpticalUnstableMsRef.current = now;
                        if (!wasInCooldown) {
                          opticalInstabilityEventsRef.current += 1;
                        }
                        cameraStableRef.current = false;
                        instabilityReasonRef.current = optRes.reason;
                      }
                    }
                    prevOpticalLumaRef.current = currLuma;
                  }
                }

                // Combined IMU + optical cooldown check
                const imuCooldown =
                  imuStateRef.current.lastUnstableMs > 0 &&
                  now - imuStateRef.current.lastUnstableMs < SETTLE_COOLDOWN_MS;
                const optCooldown =
                  lastOpticalUnstableMsRef.current > 0 &&
                  now - lastOpticalUnstableMsRef.current < SETTLE_COOLDOWN_MS;
                const isCameraStable = !imuCooldown && !optCooldown;
                if (cameraStableRef.current !== isCameraStable) {
                  cameraStableRef.current = isCameraStable;
                  if (isCameraStable) {
                    instabilityReasonRef.current = null;
                  }
                  setCameraStableUi(isCameraStable);
                }

                const videoAspect = video.videoWidth / video.videoHeight;
                const evalResult = evaluateExerciseFrame({
                  exercise: exerciseRef.current,
                  landmarks: smoothed,
                  state: engineStateRef.current,
                  nowMs: now,
                  aspectRatio: videoAspect,
                  cameraStable: isCameraStable,
                });
                engineStateRef.current = evalResult.nextState;
                const phaseLabel = resolvePhaseLabel(evalResult.nextState);
                const avgForm = Math.round(evalResult.formScore);
                const hasSamples = evalResult.nextState.formSamples.length > 0;

                drawSkeletonOverlay(video, smoothed, evalResult.liveFormScore);
                updateDepthBar(evalResult.depthRatio);

                // Sample chronological keyframes for Gemini AI verification
                if (evalResult.repIncremented) {
                  captureKeyframe(video, `R${evalResult.nextState.reps}`, now, true);
                  lastPeriodicKeyframeMsRef.current = now;
                } else if (
                  !isCameraStable &&
                  now - lastPeriodicKeyframeMsRef.current >= 1400
                ) {
                  captureKeyframe(video, 'SHIFT', now, true);
                  lastPeriodicKeyframeMsRef.current = now;
                } else if (
                  (phaseLabel === 'down' || phaseLabel === 'up') &&
                  phaseLabel !== lastPhaseKeyframeRef.current &&
                  now - lastPeriodicKeyframeMsRef.current >= 900
                ) {
                  captureKeyframe(video, phaseLabel.toUpperCase(), now, false);
                  lastPeriodicKeyframeMsRef.current = now;
                } else if (now - lastPeriodicKeyframeMsRef.current >= PERIODIC_KEYFRAME_MS) {
                  captureKeyframe(
                    video,
                    exerciseRef.current === 'planks' ? 'HOLD' : 'FRAME',
                    now,
                    false
                  );
                  lastPeriodicKeyframeMsRef.current = now;
                }
                lastPhaseKeyframeRef.current = phaseLabel;

                if (evalResult.repIncremented) {
                  lastEmittedFeedbackRef.current = evalResult.feedbackKey;
                  lastEmittedPoseRef.current = evalResult.bodyDetected;
                  lastEmittedAngleRef.current = evalResult.primaryAngle;
                  lastEmittedPhaseRef.current = phaseLabel;
                  lastEmittedFormRef.current = avgForm;
                  setFeedback(evalResult.feedbackKey);
                  setPoseDetected(evalResult.bodyDetected);
                  onRepUpdateRef.current(
                    evalResult.nextState.reps,
                    avgForm,
                    evalResult.feedbackKey,
                    evalResult.primaryAngle,
                    phaseLabel
                  );
                } else {
                  emitIfChanged({
                    feedbackKey: evalResult.feedbackKey,
                    poseDetected: evalResult.bodyDetected,
                    angleDeg: evalResult.primaryAngle,
                    phase: phaseLabel,
                    formScore: avgForm,
                    hasFormSamples: hasSamples,
                    now,
                    force: !isCameraStable && lastEmittedFeedbackRef.current !== evalResult.feedbackKey,
                  });
                }
              } else {
                drawSkeletonOverlay(video, smoothed, 0);
                emitIfChanged({
                  feedbackKey: 'standInFrame',
                  poseDetected: true,
                  angleDeg: null,
                  phase: 'idle',
                  formScore: computeAvgFormScore(engineStateRef.current.formSamples),
                  hasFormSamples: engineStateRef.current.formSamples.length > 0,
                  now,
                });
              }
            }
          } else {
            if (lastPoseSeenMsRef.current > 0 && now - lastPoseSeenMsRef.current > STALE_SMOOTH_RESET_MS) {
              smoothedRef.current = null;
            }
            clearOverlayCanvas();
            if (activeRef.current && !pausedRef.current) {
              const missingRes = evaluateExerciseFrame({
                exercise: exerciseRef.current,
                landmarks: null,
                state: engineStateRef.current,
                nowMs: now,
              });
              engineStateRef.current = missingRes.nextState;
            }
            emitIfChanged({
              feedbackKey: 'standInFrame',
              poseDetected: false,
              angleDeg: null,
              phase: 'idle',
              formScore: computeAvgFormScore(engineStateRef.current.formSamples),
              hasFormSamples: engineStateRef.current.formSamples.length > 0,
              now,
            });
          }
        } catch {
          // Ignore single transient MediaPipe frame errors
        }
      }

      if (mountedRef.current && streamRef.current && loopTokenRef.current === myToken) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [cancelDetectionLoop, captureKeyframe, clearOverlayCanvas, drawSkeletonOverlay, updateDepthBar]);

  const startCamera = useCallback(
    async (requestedFacing?: 'user' | 'environment') => {
      const targetFacing = requestedFacing ?? facingModeRef.current;
      const mySeq = ++startSeqRef.current;
      const strings = tRef.current;

      setErrorMessage(null);
      updateStatus('loading');
      if (!sharedLandmarker) {
        lastEmittedFeedbackRef.current = 'initializingModel';
        setFeedback('initializingModel');
      }

      cancelDetectionLoop();
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      lastVideoTimeRef.current = -1;

      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setErrorMessage(strings.training.cameraErrorInsecure);
        updateStatus('error');
        return;
      }

      try {
        // Request iOS 13+ Motion/Orientation permission cleanly inside user gesture (no-op on Android Chrome)
        const devMotion = (window as unknown as {
          DeviceMotionEvent?: { requestPermission?: () => Promise<string> };
        }).DeviceMotionEvent;
        if (typeof devMotion?.requestPermission === 'function') {
          void devMotion.requestPermission().catch(() => undefined);
        }
        const devOrient = (window as unknown as {
          DeviceOrientationEvent?: { requestPermission?: () => Promise<string> };
        }).DeviceOrientationEvent;
        if (typeof devOrient?.requestPermission === 'function') {
          void devOrient.requestPermission().catch(() => undefined);
        }

        // Load shared ML model in parallel with camera acquisition (instant if already cached)
        const modelLoadPromise = getOrLoadSharedLandmarker();
        const stream = await requestCameraStream(targetFacing);

        if (!mountedRef.current || startSeqRef.current !== mySeq) {
          stopMediaStream(stream);
          return;
        }

        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) {
          stopMediaStream(stream);
          streamRef.current = null;
          updateStatus('error');
          return;
        }

        video.playsInline = true;
        video.muted = true;
        video.autoplay = true;
        video.srcObject = stream;

        await waitForVideoReady(video);
        if (!mountedRef.current || startSeqRef.current !== mySeq) {
          stopMediaStream(stream);
          streamRef.current = null;
          return;
        }

        try {
          await video.play();
        } catch {
          video.muted = true;
          await video.play().catch(() => undefined);
        }

        if (!mountedRef.current || startSeqRef.current !== mySeq) {
          stopMediaStream(stream);
          streamRef.current = null;
          return;
        }

        updateStatus('ready');
        if (sharedLandmarker) {
          setModelReady(true);
          setModelLoadError(false);
          lastEmittedFeedbackRef.current = 'standInFrame';
          setFeedback('standInFrame');
        }
        runDetectionLoop();

        void modelLoadPromise.then((lm) => {
          if (!mountedRef.current || startSeqRef.current !== mySeq) return;
          if (!lm) {
            setModelLoadError(true);
            setModelReady(false);
          } else {
            setModelReady(true);
            setModelLoadError(false);
            lastEmittedFeedbackRef.current = 'standInFrame';
            setFeedback('standInFrame');
          }
        });
      } catch (err) {
        if (!mountedRef.current || startSeqRef.current !== mySeq) return;
        const errName = (err as { name?: string })?.name || '';
        const errMsg = err instanceof Error ? err.message : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setErrorMessage(strings.training.cameraErrorPermission);
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setErrorMessage(strings.training.cameraErrorNoDevice);
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setErrorMessage(strings.training.cameraErrorBusy);
        } else if (errMsg === 'media_devices_unavailable') {
          setErrorMessage(strings.training.cameraErrorInsecure);
        } else {
          setErrorMessage(strings.training.cameraErrorNoDevice);
        }
        updateStatus('error');
      }
    },
    [cancelDetectionLoop, runDetectionLoop, updateStatus]
  );

  const flipCamera = useCallback(() => {
    const next: 'user' | 'environment' = facingModeRef.current === 'user' ? 'environment' : 'user';
    facingModeRef.current = next;
    setFacingMode(next);
    if (
      cameraStatusRef.current === 'ready' ||
      cameraStatusRef.current === 'loading' ||
      autoStart
    ) {
      void startCamera(next);
    }
  }, [autoStart, startCamera]);

  useEffect(() => {
    if (flipSignal !== prevFlipSignalRef.current) {
      prevFlipSignalRef.current = flipSignal;
      flipCamera();
    }
  }, [flipSignal, flipCamera]);

  useEffect(() => {
    engineStateRef.current = createInitialPoseEngineState();
    smoothedRef.current = null;
    lastPoseSeenMsRef.current = 0;
    lastEmittedAngleRef.current = null;
    lastEmittedPhaseRef.current = 'idle';
    lastEmittedFormRef.current = 0;
    resetCaptureBuffer();
    const resetFeedback: CameraFeedbackKey = sharedLandmarker ? 'standInFrame' : 'initializingModel';
    lastEmittedFeedbackRef.current = resetFeedback;
    setFeedback(resetFeedback);
    clearOverlayCanvas();
  }, [exercise, resetSignal, clearOverlayCanvas, resetCaptureBuffer]);

  useEffect(() => {
    mountedRef.current = true;
    if (autoStart) {
      void startCamera(facingModeRef.current);
    }
    return () => {
      mountedRef.current = false;
      startSeqRef.current += 1;
      cancelDetectionLoop();
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      const video = videoRef.current;
      if (video) {
        video.pause();
        video.srcObject = null;
      }
      // Note: sharedLandmarker stays alive across workouts to avoid slow reload/lag
    };
  }, [autoStart, cancelDetectionLoop, startCamera]);

  const feedbackText =
    feedback === 'initializingModel'
      ? t.training.feedback.initializingModel
      : (t.training.feedback[feedback] ?? t.training.feedback.standInFrame);

  return (
    <div
      ref={containerRef}
      data-testid="pose-camera-container"
      className={
        immersive
          ? 'theme-preserve-dark relative h-full w-full overflow-hidden bg-black'
          : 'theme-preserve-dark relative aspect-[3/4] sm:aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black'
      }
    >
      {/* Full-bleed native video stream */}
      <video
        ref={videoRef}
        playsInline
        autoPlay
        muted
        className={`absolute inset-0 h-full w-full object-cover ${
          facingMode === 'user' ? '-scale-x-100' : ''
        }`}
      />

      {/* Transparent DPR-scaled MediaPipe skeleton overlay */}
      <canvas
        ref={canvasRef}
        data-testid="pose-camera-canvas"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Loading overlay while acquiring camera */}
      {cameraStatus === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/75 p-6 text-center backdrop-blur-sm">
          <RefreshCw className="h-8 w-8 animate-spin text-[#10B981]" />
          <p className="text-sm font-semibold text-white">
            {t.training.feedback.initializingModel}
          </p>
        </div>
      )}

      {/* Idle state (only when not autoStart) */}
      {cameraStatus === 'idle' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0A0D12] p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-[#121722] text-[#34D399]">
            <Camera className="h-7 w-7" />
          </div>
          <p className="max-w-xs text-sm text-[#CBD5E1]">{t.training.cameraPrivacyNote}</p>
          <button
            type="button"
            onClick={() => void startCamera()}
            className="min-h-[48px] inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
          >
            <Camera className="h-4 w-4" />
            <span>{t.training.startCamera}</span>
          </button>
        </div>
      )}

      {/* Error state with clear Android Chrome instructions & Retry */}
      {cameraStatus === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-4 bg-[#0A0D12]/95 p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full border border-red-500/40 bg-red-950/40 text-red-400">
            <AlertCircle className="h-7 w-7" />
          </div>
          <p className="max-w-sm text-sm font-medium leading-relaxed text-[#F3F5F8]">
            {errorMessage || t.training.cameraErrorPermission}
          </p>
          <button
            type="button"
            onClick={() => void startCamera(facingModeRef.current)}
            className="min-h-[48px] inline-flex items-center gap-2 rounded-full bg-[#10B981] px-6 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
          >
            <RefreshCw className="h-4 w-4" />
            <span>{t.training.retryCamera}</span>
          </button>
        </div>
      )}

      {/* Model warning pill if camera works but pose model failed to download */}
      {cameraStatus === 'ready' && modelLoadError && (
        <div className="pointer-events-none absolute inset-x-4 top-20 z-20 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/50 bg-[#1A140B]/90 px-3.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-md">
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            <span>{t.training.feedback.initializingModel}</span>
          </div>
        </div>
      )}

      {/* Minimal live depth / alignment gauge with target marker (depthRatio = 1.0 at 74%) for all exercises */}
      {cameraStatus === 'ready' && active && !paused && !modelLoadError && (
        <div
          className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-6 ${
            immersive
              ? 'top-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))]'
              : 'bottom-3'
          }`}
        >
          <div className="relative h-2.5 w-56 max-w-[75vw] overflow-hidden rounded-full border border-white/20 bg-black/55 backdrop-blur-md">
            <div
              ref={depthFillRef}
              className="h-full rounded-full bg-[#F8FAFC] transition-[width] duration-75 ease-out"
              style={{ width: '0%' }}
            />
            <div
              className="absolute inset-y-0 w-0.5 bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.85)]"
              style={{ left: '74.1%' }}
            />
          </div>
        </div>
      )}

      {/* Built-in minimal controls when not hidden by fullscreen HUD */}
      {!hideControls && cameraStatus === 'ready' && (
        <>
          <div
            className={`absolute left-3 top-3 z-10 flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md ${
              !cameraStableUi ? 'border border-red-400/70 bg-red-950/85' : 'bg-black/55'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                !cameraStableUi
                  ? 'animate-pulse bg-red-400'
                  : poseDetected
                    ? 'bg-[#10B981]'
                    : modelReady
                      ? 'bg-[#F59E0B]'
                      : 'bg-[#38BDF8]'
              }`}
            />
            <span className="truncate max-w-[180px]">{feedbackText}</span>
          </div>

          <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={flipCamera}
              aria-label={t.training.flipCamera}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md hover:bg-black/75"
            >
              <SwitchCamera className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={stopCamera}
              aria-label={t.common.close}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md hover:bg-black/75"
            >
              <CameraOff className="h-5 w-5" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
