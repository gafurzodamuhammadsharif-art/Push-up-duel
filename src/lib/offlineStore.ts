import type { ExerciseType } from './competition';
import type { AthleteRating, ExerciseRecordDoc, TrainingSessionDoc, UserProfile } from '../types/app';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const CACHE_KEYS = {
  accountSnapshot: 'replegends_offline_cache_v1',
  pendingQueue: 'replegends_offline_queue_v1',
  guestSessions: 'replegends_offline_guest_sessions_v1',
} as const;

export function getBrowserStorage(): StorageAdapter | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore storage disabled errors
  }
  return null;
}

export interface OfflineCachedAccountSnapshot {
  uid: string;
  profile: UserProfile;
  athleteRating: AthleteRating | null;
  exerciseRecords: ExerciseRecordDoc[];
  trainingSessions: TrainingSessionDoc[];
  cachedAtMs: number;
}

export interface OfflinePendingSession {
  localId: string;
  uid: string;
  isGuestOffline: boolean;
  exercise: ExerciseType;
  mode: 'camera_verified' | 'manual';
  verified: boolean;
  syncStatus: 'pending_sync' | 'sync_error';
  reps: number;
  durationSec: number;
  avgFormScore: number;
  notes?: string;
  createdAtMs: number;
  lastError?: string;
}

function readJson<T>(storage: StorageAdapter | null, key: string, fallback: T): T {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(storage: StorageAdapter | null, key: string, value: unknown): void {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export function saveCachedAccountSnapshot(
  storage: StorageAdapter | null,
  snapshot: OfflineCachedAccountSnapshot
): void {
  writeJson(storage, CACHE_KEYS.accountSnapshot, snapshot);
}

export function loadCachedAccountSnapshot(
  storage: StorageAdapter | null
): OfflineCachedAccountSnapshot | null {
  const parsed = readJson<OfflineCachedAccountSnapshot | null>(
    storage,
    CACHE_KEYS.accountSnapshot,
    null
  );
  if (!parsed || !parsed.uid || !parsed.profile) return null;
  return parsed;
}

export function clearCachedAccountSnapshot(storage: StorageAdapter | null): void {
  if (!storage) return;
  try {
    storage.removeItem(CACHE_KEYS.accountSnapshot);
  } catch {
    // ignore
  }
}

export function loadPendingSyncQueue(storage: StorageAdapter | null): OfflinePendingSession[] {
  const list = readJson<OfflinePendingSession[]>(storage, CACHE_KEYS.pendingQueue, []);
  return Array.isArray(list) ? list : [];
}

export function getPendingSyncForUser(
  storage: StorageAdapter | null,
  uid: string
): OfflinePendingSession[] {
  return loadPendingSyncQueue(storage).filter((item) => item.uid === uid);
}

export function enqueueOfflineSession(
  storage: StorageAdapter | null,
  input: {
    localId: string;
    uid: string;
    isGuestOffline: boolean;
    exercise: ExerciseType;
    mode: 'camera_verified' | 'manual';
    reps: number;
    durationSec: number;
    avgFormScore: number;
    notes?: string;
    createdAtMs?: number;
  }
): OfflinePendingSession {
  // Fair-play rule: manual entries can never be camera-verified, and offline sessions
  // always remain unverified/pending until uploaded and verified online.
  const entry: OfflinePendingSession = {
    localId: input.localId,
    uid: input.uid,
    isGuestOffline: input.isGuestOffline,
    exercise: input.exercise,
    mode: input.mode,
    verified: false,
    syncStatus: 'pending_sync',
    reps: Math.max(1, Math.min(1000, Math.round(input.reps))),
    durationSec: Math.max(1, Math.min(7200, Math.round(input.durationSec))),
    avgFormScore:
      input.mode === 'manual' ? 0 : Math.max(0, Math.min(100, Math.round(input.avgFormScore))),
    notes: input.notes?.trim() ? input.notes.trim().slice(0, 200) : undefined,
    createdAtMs: input.createdAtMs ?? Date.now(),
  };

  if (input.isGuestOffline) {
    const guestList = loadGuestOfflineSessions(storage);
    writeJson(storage, CACHE_KEYS.guestSessions, [entry, ...guestList].slice(0, 100));
    return entry;
  }

  const queue = loadPendingSyncQueue(storage);
  writeJson(storage, CACHE_KEYS.pendingQueue, [entry, ...queue].slice(0, 200));
  return entry;
}

export function markPendingSessionSynced(storage: StorageAdapter | null, localId: string): void {
  const queue = loadPendingSyncQueue(storage);
  const next = queue.filter((item) => item.localId !== localId);
  writeJson(storage, CACHE_KEYS.pendingQueue, next);
}

export function markPendingSessionError(
  storage: StorageAdapter | null,
  localId: string,
  errorMessage: string
): void {
  const queue = loadPendingSyncQueue(storage);
  const next = queue.map((item) =>
    item.localId === localId
      ? { ...item, syncStatus: 'sync_error' as const, lastError: errorMessage.slice(0, 200) }
      : item
  );
  writeJson(storage, CACHE_KEYS.pendingQueue, next);
}

export function loadGuestOfflineSessions(storage: StorageAdapter | null): OfflinePendingSession[] {
  const list = readJson<OfflinePendingSession[]>(storage, CACHE_KEYS.guestSessions, []);
  return Array.isArray(list) ? list : [];
}

export function pendingToTrainingSessionDoc(item: OfflinePendingSession): TrainingSessionDoc {
  return {
    id: item.localId,
    uid: item.uid,
    exercise: item.exercise,
    mode: item.mode,
    verified: false,
    syncStatus: item.syncStatus,
    pendingCameraVerification: item.mode === 'camera_verified',
    reps: item.reps,
    durationSec: item.durationSec,
    avgFormScore: item.avgFormScore,
    notes: item.notes,
    createdAtMs: item.createdAtMs,
  };
}

export function mergeSessionsWithOffline(
  remoteSessions: TrainingSessionDoc[],
  pendingItems: OfflinePendingSession[]
): TrainingSessionDoc[] {
  const seen = new Set(remoteSessions.map((s) => s.id));
  const merged = [...remoteSessions];
  for (const item of pendingItems) {
    if (!seen.has(item.localId)) {
      merged.push(pendingToTrainingSessionDoc(item));
    }
  }
  return merged.sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export function buildGuestOfflineProfile(preferredLang: 'ru' | 'en' | 'tg'): UserProfile {
  return {
    uid: 'offline_guest',
    username: 'offline_athlete',
    displayName: 'Offline Athlete',
    accountStatus: 'active',
    privacyProfile: 'private',
    privacyActivity: 'private',
    ageGroup: 'adult',
    preferredLang,
    totalSessions: 0,
    verifiedReps: 0,
    manualReps: 0,
  };
}
