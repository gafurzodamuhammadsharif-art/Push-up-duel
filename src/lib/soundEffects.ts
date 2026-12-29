const SOUND_KEY = 'replegends_sound_enabled';
const GOAL_KEY = 'replegends_daily_goal_reps';
const REMINDER_ENABLED_KEY = 'replegends_reminder_enabled';
const REMINDER_TIME_KEY = 'replegends_reminder_time';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, durationSec: number, type: OscillatorType = 'sine', gainVal = 0.08) {
  if (!readSoundPreference()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // ignore Web Audio blocks prior to user gesture
  }
}

export function playRepCue() {
  playTone(740, 0.09, 'triangle', 0.09);
}

export function playCountdownTick() {
  playTone(520, 0.08, 'sine', 0.07);
}

export function playMatchStartCue() {
  playTone(880, 0.16, 'triangle', 0.1);
}

export function playSessionCompleteCue() {
  playTone(659.25, 0.12, 'triangle', 0.09);
  window.setTimeout(() => playTone(987.77, 0.18, 'triangle', 0.09), 110);
}

export function readSoundPreference(): boolean {
  try {
    const val = localStorage.getItem(SOUND_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function writeSoundPreference(enabled: boolean) {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function readDailyGoalPreference(): number {
  try {
    const raw = Number(localStorage.getItem(GOAL_KEY));
    if (Number.isFinite(raw) && raw >= 10 && raw <= 500) return Math.round(raw);
  } catch {
    // ignore
  }
  return 40;
}

export function writeDailyGoalPreference(reps: number) {
  const safe = Math.max(10, Math.min(500, Math.round(reps)));
  try {
    localStorage.setItem(GOAL_KEY, String(safe));
  } catch {
    // ignore
  }
}

export function readReminderPreferences(): { enabled: boolean; time: string } {
  try {
    const enabled = localStorage.getItem(REMINDER_ENABLED_KEY) === 'true';
    const time = localStorage.getItem(REMINDER_TIME_KEY) || '07:30';
    return { enabled, time };
  } catch {
    return { enabled: false, time: '07:30' };
  }
}

export function writeReminderPreferences(enabled: boolean, time: string) {
  try {
    localStorage.setItem(REMINDER_ENABLED_KEY, String(enabled));
    localStorage.setItem(REMINDER_TIME_KEY, time);
  } catch {
    // ignore
  }
}
