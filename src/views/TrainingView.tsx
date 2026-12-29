import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  X,
} from 'lucide-react';
import {
  EXERCISE_PALETTE,
  ExerciseSilhouetteIcon,
} from '../components/ExerciseIcons';
import {
  PoseTrackerCamera,
  type PoseCameraCaptureHandle,
} from '../components/PoseTrackerCamera';
import { useApp } from '../context/AppContext';
import { auth } from '../lib/firebase';
import {
  EXERCISE_ORDER,
  WORKOUT_CATALOG,
  WORKOUT_MODES,
  XP_PER_UNIT,
  type ExerciseType,
  type WorkoutModeId,
} from '../lib/competition';
import type { PoseFeedbackKey } from '../lib/poseEngine';
import { playRepCue, playSessionCompleteCue } from '../lib/soundEffects';

type TrainingFeedbackKey = PoseFeedbackKey | 'initializingModel';

export const TrainingView: React.FC = () => {
  const {
    t,
    language,
    selectedTrainingExercise,
    setSelectedTrainingExercise,
    selectedCatalogItemId,
    setSelectedCatalogItemId,
    selectedTrainingMode: workoutMode,
    setSelectedTrainingMode: setWorkoutMode,
    autoLaunchTraining,
    consumeAutoLaunchTraining,
    saveTrainingSession,
    trainingSessions,
    exerciseRecords,
  } = useApp();

  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [sessionActive, setSessionActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reps, setReps] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [avgForm, setAvgForm] = useState(0);
  const [hasFormSamples, setHasFormSamples] = useState(false);
  const [poseDetected, setPoseDetected] = useState(false);
  const [cameraStable, setCameraStable] = useState(true);
  const [instabilityEvents, setInstabilityEvents] = useState(0);
  const [feedbackCode, setFeedbackCode] = useState<TrainingFeedbackKey>('initializingModel');
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [flipSignal, setFlipSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [saving, setSaving] = useState(false);

  // Summary state (camera-only verified + optional AI audited results)
  const [summary, setSummary] = useState<{
    exercise: ExerciseType;
    reps: number;
    durationSec: number;
    avgFormScore: number;
    hasFormData: boolean;
    earnedXp?: number;
    levelUp?: boolean;
    instabilityEvents: number;
    aiStatus: 'idle' | 'checking' | 'approved' | 'rejected' | 'unavailable';
    aiVerdict?: {
      isGenuineWorkout: boolean;
      cheatingDetected: boolean;
      cheatReason: string;
      aiEstimatedReps: number;
      formRating: number;
      verdictSummary: string;
      coachTip: string;
    };
  } | null>(null);

  // Refs prevent stale closures inside PoseTrackerCamera callbacks
  const repsRef = useRef(0);
  const avgFormRef = useRef(0);
  const hasFormRef = useRef(false);
  const durationRef = useRef(0);
  const captureRef = useRef<PoseCameraCaptureHandle | null>(null);

  useEffect(() => {
    repsRef.current = reps;
  }, [reps]);

  useEffect(() => {
    durationRef.current = durationSec;
  }, [durationSec]);

  const exercise = selectedTrainingExercise;
  const activeModeObj = WORKOUT_MODES.find((m) => m.id === workoutMode) ?? WORKOUT_MODES[0];

  const totalByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps;
    }
    return map;
  }, [exerciseRecords]);

  const resetSessionCounters = useCallback(() => {
    repsRef.current = 0;
    avgFormRef.current = 0;
    hasFormRef.current = false;
    durationRef.current = 0;
    setReps(0);
    setDurationSec(0);
    setAvgForm(0);
    setHasFormSamples(false);
    setPoseDetected(false);
    setCameraStable(true);
    setInstabilityEvents(0);
    setFeedbackCode('initializingModel');
    setPaused(false);
    captureRef.current?.resetCapture();
    setResetSignal((n) => n + 1);
  }, []);

  const launchWorkoutNow = useCallback(
    (targetExercise: ExerciseType, catalogId?: string) => {
      setSelectedTrainingExercise(targetExercise);
      setSelectedCatalogItemId(catalogId || targetExercise);
      setSummary(null);
      resetSessionCounters();
      setSessionActive(true);
      setFullscreenOpen(true);
    },
    [resetSessionCounters, setSelectedCatalogItemId, setSelectedTrainingExercise]
  );

  // Immediate one-tap launch when navigating from Home, Quest, or Arena Events
  useEffect(() => {
    if (!autoLaunchTraining) return;
    consumeAutoLaunchTraining();
    setSummary(null);
    resetSessionCounters();
    setSessionActive(true);
    setFullscreenOpen(true);
  }, [autoLaunchTraining, consumeAutoLaunchTraining, resetSessionCounters]);

  // Prevent background scrolling while fullscreen camera is open
  useEffect(() => {
    if (!fullscreenOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fullscreenOpen]);

  // Session duration timer
  useEffect(() => {
    if (!fullscreenOpen || !sessionActive || paused) return;
    const timer = window.setInterval(() => {
      setDurationSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [fullscreenOpen, sessionActive, paused]);

  const handleCloseFullscreen = useCallback(() => {
    setSessionActive(false);
    setPaused(false);
    setFullscreenOpen(false);
  }, []);

  const handleRepUpdate = useCallback(
    (nextReps: number, nextAvgForm: number, nextFeedback: PoseFeedbackKey) => {
      if (nextReps > repsRef.current) {
        playRepCue();
      }
      repsRef.current = nextReps;
      setReps(nextReps);
      if (nextAvgForm > 0) {
        avgFormRef.current = nextAvgForm;
        hasFormRef.current = true;
        setAvgForm(nextAvgForm);
        setHasFormSamples(true);
      }
      setFeedbackCode(nextFeedback);
    },
    []
  );

  const handleTelemetry = useCallback(
    (data: {
      formScore: number;
      feedback: PoseFeedbackKey;
      poseDetected: boolean;
      hasFormSamples: boolean;
      cameraStable?: boolean;
      instabilityEvents?: number;
    }) => {
      setPoseDetected((prev) => (prev === data.poseDetected ? prev : data.poseDetected));
      setFeedbackCode((prev) => (prev === data.feedback ? prev : data.feedback));
      if (typeof data.cameraStable === 'boolean') {
        setCameraStable((prev) => (prev === data.cameraStable ? prev : data.cameraStable!));
      }
      if (typeof data.instabilityEvents === 'number') {
        setInstabilityEvents((prev) =>
          prev === data.instabilityEvents ? prev : data.instabilityEvents!
        );
      }
      if (data.hasFormSamples && data.formScore > 0) {
        avgFormRef.current = data.formScore;
        hasFormRef.current = true;
        setAvgForm((prev) => (prev === data.formScore ? prev : data.formScore));
        setHasFormSamples(true);
      }
    },
    []
  );

  const handleFinishAndSave = async () => {
    const finalReps = repsRef.current;
    const finalDuration = Math.max(1, durationRef.current);
    const finalHasForm = hasFormRef.current;
    const finalForm = finalHasForm ? avgFormRef.current : 0;
    const verificationBundle = captureRef.current?.getVerificationBundle() ?? null;
    const totalInstability = verificationBundle?.instabilityEvents ?? instabilityEvents;

    handleCloseFullscreen();
    if (finalReps <= 0) {
      return;
    }

    setSaving(true);
    const baseSummary = {
      exercise,
      reps: finalReps,
      durationSec: finalDuration,
      avgFormScore: finalForm,
      hasFormData: finalHasForm,
      instabilityEvents: totalInstability,
    };

    try {
      // Run real server-side Gemini Vision anti-cheat verification before crediting XP
      let aiStatus: 'approved' | 'rejected' | 'unavailable' = 'unavailable';
      let aiVerdict: {
        isGenuineWorkout: boolean;
        cheatingDetected: boolean;
        cheatReason: string;
        aiEstimatedReps: number;
        formRating: number;
        verdictSummary: string;
        coachTip: string;
      } | undefined;

      const currentUser = auth.currentUser;
      if (verificationBundle && currentUser && navigator.onLine) {
        setSummary({
          ...baseSummary,
          aiStatus: 'checking',
        });
        try {
          const idToken = await currentUser.getIdToken();
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 16_000);
          try {
            const resp = await fetch('/api/ai/verify-workout', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              signal: controller.signal,
              body: JSON.stringify({
                exercise,
                countedReps: finalReps,
                durationSec: finalDuration,
                instabilityEvents: verificationBundle.instabilityEvents,
                sensorMode: verificationBundle.sensorMode,
                language,
                contactSheetBase64: verificationBundle.contactSheetBase64,
              }),
            });
            if (resp.ok) {
              const data = (await resp.json()) as { verdict?: typeof aiVerdict };
              if (data.verdict) {
                aiVerdict = data.verdict;
                aiStatus =
                  data.verdict.cheatingDetected || !data.verdict.isGenuineWorkout
                    ? 'rejected'
                    : 'approved';
              }
            }
          } finally {
            window.clearTimeout(timeoutId);
          }
        } catch {
          aiStatus = 'unavailable';
        }
      }

      if (aiStatus === 'rejected') {
        setSummary({
          ...baseSummary,
          aiStatus: 'rejected',
          aiVerdict,
        });
        return;
      }

      const result = await saveTrainingSession({
        exercise,
        mode: 'camera_verified',
        workoutMode,
        reps: finalReps,
        durationSec: finalDuration,
        avgFormScore:
          aiStatus === 'approved' && aiVerdict && aiVerdict.formRating > 0
            ? aiVerdict.formRating
            : finalForm,
      });
      playSessionCompleteCue();
      setSummary({
        ...baseSummary,
        earnedXp: result?.earnedXp,
        levelUp: Boolean(result?.levelUpFrom && result?.levelUpTo && result.levelUpTo > result.levelUpFrom),
        aiStatus,
        aiVerdict,
      });
    } finally {
      setSaving(false);
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeCatalogMeta =
    selectedCatalogItemId &&
    selectedCatalogItemId in t.catalog.items
      ? t.catalog.items[selectedCatalogItemId as keyof typeof t.catalog.items]
      : null;

  const variations = useMemo(
    () => WORKOUT_CATALOG.filter((item) => item.category === 'variation'),
    []
  );
  const recentSessions = useMemo(
    () => trainingSessions.filter((s) => s.mode === 'camera_verified').slice(0, 5),
    [trainingSessions]
  );

  // While fullscreen camera is open, render ONLY the camera overlay so zero background DOM re-renders lag Android
  if (fullscreenOpen) {
    return createPortal(
      <div
        data-testid="fullscreen-workout-overlay"
        className="theme-preserve-dark fixed inset-0 z-[60] h-[100dvh] w-[100vw] overflow-hidden bg-black"
      >
        {/* Full-bleed edge-to-edge camera layer */}
        <div className="absolute inset-0">
          <PoseTrackerCamera
            exercise={exercise}
            t={t}
            active={sessionActive}
            paused={paused}
            autoStart
            hideControls
            immersive
            flipSignal={flipSignal}
            resetSignal={resetSignal}
            onRepUpdate={handleRepUpdate}
            onStatusChange={setCameraStatus}
            onTelemetry={handleTelemetry}
            sessionCaptureRef={captureRef}
          />
        </div>

        {/* Minimal Floating Top Safe-Area HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/75 to-transparent px-3 pb-5 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5">
          <button
            type="button"
            onClick={handleCloseFullscreen}
            aria-label={t.training.exitFullscreen}
            className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="inline-flex min-w-0 items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5 backdrop-blur-md">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                poseDetected
                  ? 'bg-[#10B981]'
                  : cameraStatus === 'ready'
                    ? 'bg-[#F59E0B]'
                    : 'bg-[#38BDF8]'
              }`}
            />
            <span className="truncate text-xs sm:text-sm font-bold text-white">
              {activeCatalogMeta ? activeCatalogMeta.name : t.exercises[exercise].name}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setFlipSignal((n) => n + 1)}
            aria-label={t.training.flipCamera}
            className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-md active:scale-95"
          >
            <SwitchCamera className="h-5 w-5" />
          </button>
        </div>

        {/* Anti-cheat phone stability banner */}
        {cameraStatus === 'ready' && !cameraStable && (
          <div className="pointer-events-none absolute inset-x-4 top-[max(5.5rem,calc(env(safe-area-inset-top)+4.75rem))] z-30 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-red-400/80 bg-red-950/90 px-4 py-1.5 text-xs font-bold text-red-100 shadow-lg backdrop-blur-md">
              <ShieldAlert className="h-4 w-4 shrink-0 animate-pulse text-red-400" />
              <span>{t.training.antiCheatLocked}</span>
            </div>
          </div>
        )}

        {/* Minimal Bottom Safe-Area Thumb-Zone HUD */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/92 via-black/60 to-transparent px-4 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="mx-auto max-w-md space-y-3">
            {/* Compact 1-line technique cue */}
            {cameraStatus === 'ready' && (
              <div className="flex justify-center">
                <div
                  className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold backdrop-blur-md ${
                    !cameraStable
                      ? 'border-red-400/60 bg-red-950/85 text-red-100'
                      : 'border-white/15 bg-black/60 text-white'
                  }`}
                >
                  {cameraStable ? (
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                  ) : (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-red-400" />
                  )}
                  <span className="truncate">
                    {feedbackCode === 'initializingModel'
                      ? t.training.feedback.initializingModel
                      : (t.training.feedback[feedbackCode] ?? t.training.feedback.standInFrame)}
                  </span>
                </div>
              </div>
            )}

            {/* Essential Live Numbers: Timer | Reps | Form (only when measured) */}
            <div className="grid grid-cols-3 items-end gap-2 text-center">
              <div>
                <p className="font-mono-tabular text-xl font-bold text-white drop-shadow">
                  {formatClock(durationSec)}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-white/70">
                  {t.training.sessionTimer}
                </p>
              </div>

              <div>
                <p
                  data-testid="live-rep-counter"
                  className="font-mono-tabular text-6xl font-extrabold leading-none text-[#34D399] drop-shadow-[0_2px_12px_rgba(16,185,129,0.45)]"
                >
                  {reps}
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/80">
                  {exercise === 'planks' ? t.training.holdSeconds : t.training.repsCounter}
                </p>
              </div>

              <div>
                <p className="font-mono-tabular text-xl font-bold text-[#38BDF8] drop-shadow">
                  {hasFormSamples && avgForm > 0 ? `${avgForm}%` : '—'}
                </p>
                <p className="text-[10px] uppercase tracking-wider text-white/70">
                  {t.training.formQuality}
                </p>
              </div>
            </div>

            {/* Pause / Finish / Reset Controls */}
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={resetSessionCounters}
                aria-label={t.training.reset}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md active:scale-95"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? t.training.resume : t.training.pause}
                className="flex h-12 min-w-0 shrink-0 items-center justify-center gap-1.5 rounded-full border border-white/20 bg-black/65 px-4 text-xs sm:text-sm font-bold text-white backdrop-blur-md active:scale-95 whitespace-nowrap"
              >
                {paused ? (
                  <>
                    <Play className="h-4 w-4 shrink-0 fill-current text-[#34D399]" />
                    <span>{t.training.resume}</span>
                  </>
                ) : (
                  <>
                    <Pause className="h-4 w-4 shrink-0" />
                    <span>{t.training.pause}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => void handleFinishAndSave()}
                className="flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-3.5 text-xs sm:text-sm font-bold text-[#051B14] shadow-[0_6px_20px_rgba(16,185,129,0.35)] hover:bg-[#059669] active:scale-95 disabled:opacity-50"
              >
                <Save className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.training.finishSave}</span>
              </button>
            </div>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact Header */}
      <div className="flex items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-white">{t.training.title}</h1>
        <span className="text-xs font-semibold text-[#34D399] whitespace-nowrap">
          ×{activeModeObj.xpMultiplier.toFixed(2)} XP
        </span>
      </div>

      {/* Post-Workout Summary Banner */}
      {summary && (
        <section
          className={`rounded-2xl border p-4 space-y-3 ${
            summary.aiStatus === 'rejected'
              ? 'border-red-500/50 bg-red-950/35'
              : summary.aiStatus === 'checking'
                ? 'border-[#38BDF8]/40 bg-[#0F1E2B]/70'
                : 'border-[#10B981]/40 bg-[#0F261F]/70'
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <div
              className={`inline-flex items-center gap-2 text-xs font-bold ${
                summary.aiStatus === 'rejected'
                  ? 'text-red-300'
                  : summary.aiStatus === 'checking'
                    ? 'text-[#38BDF8]'
                    : 'text-[#34D399]'
              }`}
            >
              {summary.aiStatus === 'checking' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : summary.aiStatus === 'rejected' ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {t.exercises[summary.exercise].name} ·{' '}
                {summary.aiStatus === 'checking'
                  ? t.training.summary.aiChecking
                  : summary.aiStatus === 'approved'
                    ? t.training.summary.aiApproved
                    : summary.aiStatus === 'rejected'
                      ? t.training.summary.aiRejected
                      : t.training.summary.verifiedBadge}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSummary(null)}
              aria-label={t.common.close}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-[#8F96A8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p
                className={`font-mono-tabular text-2xl font-bold ${
                  summary.aiStatus === 'rejected' ? 'text-red-300 line-through' : 'text-[#34D399]'
                }`}
              >
                {summary.reps}
              </p>
              <p className="text-[10px] text-[#8F96A8]">
                {summary.exercise === 'planks' ? t.training.holdSeconds : t.training.repsCounter}
              </p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-white">
                {formatClock(summary.durationSec)}
              </p>
              <p className="text-[10px] text-[#8F96A8]">{t.training.sessionTimer}</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-[#38BDF8]">
                {summary.aiVerdict && summary.aiVerdict.formRating > 0
                  ? `${summary.aiVerdict.formRating}%`
                  : summary.hasFormData && summary.avgFormScore > 0
                    ? `${summary.avgFormScore}%`
                    : '—'}
              </p>
              <p className="text-[10px] text-[#8F96A8]">
                {summary.aiStatus === 'approved'
                  ? t.training.summary.aiFormLabel
                  : t.training.formQuality}
              </p>
            </div>
          </div>

          {summary.aiVerdict && (
            <div
              className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                summary.aiStatus === 'rejected'
                  ? 'border-red-500/35 bg-black/25 text-red-100'
                  : 'border-[#10B981]/25 bg-black/20 text-[#CBD5E1]'
              }`}
            >
              <p className="font-semibold">
                {summary.aiVerdict.cheatReason || summary.aiVerdict.verdictSummary}
              </p>
              {summary.aiVerdict.coachTip && (
                <p className="mt-1 text-[11px] opacity-85">{summary.aiVerdict.coachTip}</p>
              )}
            </div>
          )}

          {summary.aiStatus === 'rejected' && !summary.aiVerdict?.cheatReason && (
            <p className="text-xs text-red-200">{t.training.summary.aiRejectedNote}</p>
          )}

          {summary.aiStatus === 'unavailable' && (
            <p className="text-[11px] text-[#94A3B8]">
              {t.training.summary.aiUnavailable}
              {summary.instabilityEvents > 0
                ? ` · ${t.training.summary.aiTiltEventsLabel}: ${summary.instabilityEvents}`
                : ''}
            </p>
          )}

          {typeof summary.earnedXp === 'number' && summary.earnedXp > 0 && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FBBF24]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                +{summary.earnedXp} XP{summary.levelUp ? ` · ${t.training.levelUpBanner}` : ''}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => launchWorkoutNow(summary.exercise, selectedCatalogItemId)}
            className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-5 text-sm font-bold text-[#051B14] hover:bg-[#059669]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{t.training.summary.startAnother}</span>
          </button>
        </section>
      )}

      {/* Compact Workout Mode Switch */}
      <div className="flex flex-wrap gap-2">
        {WORKOUT_MODES.map((wm) => {
          const active = workoutMode === wm.id;
          return (
            <button
              key={wm.id}
              type="button"
              onClick={() => setWorkoutMode(wm.id)}
              className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#10B981] bg-[#10B981]/15 text-[#34D399]'
                  : 'border-white/[0.08] bg-[#121722] text-[#8F96A8] hover:text-white'
              }`}
            >
              {t.training.modes[wm.id].name}
            </button>
          );
        })}
      </div>

      {/* One-Tap Immediate Launch Grid (Camera Only) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {EXERCISE_ORDER.map((ex) => {
          const palette = EXERCISE_PALETTE[ex];
          const total = totalByExercise[ex] ?? 0;
          const xpRate = XP_PER_UNIT[ex];
          const xpSuffix = ex === 'planks' ? t.home.xpPerSec : t.home.xpPerRep;
          return (
            <button
              key={ex}
              type="button"
              onClick={() => launchWorkoutNow(ex, ex)}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-left transition-all hover:border-[#10B981]/60 active:scale-[0.985]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${palette.tileBg}`}
                >
                  <ExerciseSilhouetteIcon exercise={ex} className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-white truncate">
                    {t.exercises[ex].name}
                  </h2>
                  <p className="text-xs text-[#8F96A8] tabular-nums">
                    {total} · +{xpRate} {xpSuffix}
                  </p>
                </div>
              </div>

              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${palette.playBg} ${palette.playText}`}
              >
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </span>
            </button>
          );
        })}
      </div>

      {/* Compact Variations */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
          {t.catalog.variationsTitle}
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {variations.map((item) => {
            const copy = t.catalog.items[item.id as keyof typeof t.catalog.items];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => launchWorkoutNow(item.baseExercise, item.id)}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.08] bg-[#121722] px-3 py-3 text-left transition-colors hover:border-[#38BDF8]/60 active:scale-[0.985]"
              >
                <span className="text-xs font-bold text-white truncate">{copy.name}</span>
                <Play className="h-3.5 w-3.5 shrink-0 fill-current text-[#38BDF8]" />
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Camera-Verified History */}
      {recentSessions.length > 0 && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#121722] p-4 space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
            {t.profile.trainingHistory}
          </h2>
          <div className="divide-y divide-white/[0.06]">
            {recentSessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2 text-xs gap-3">
                <span className="font-semibold text-white truncate">
                  {t.exercises[s.exercise].name}
                </span>
                <div className="flex items-center gap-3 font-mono-tabular shrink-0">
                  <span className="text-[#8F96A8]">{formatClock(s.durationSec)}</span>
                  <span className="font-bold text-[#34D399]">
                    {s.reps} {s.exercise === 'planks' ? t.common.secondsShort : t.common.repsShort}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
