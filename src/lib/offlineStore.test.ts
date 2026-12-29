import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGuestOfflineProfile,
  clearCachedAccountSnapshot,
  enqueueOfflineSession,
  getPendingSyncForUser,
  loadCachedAccountSnapshot,
  loadGuestOfflineSessions,
  markPendingSessionError,
  markPendingSessionSynced,
  mergeSessionsWithOffline,
  saveCachedAccountSnapshot,
  type StorageAdapter,
} from './offlineStore';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('offline queue marks both camera and manual offline workouts as unverified pending sync', () => {
  const storage = createMemoryStorage();
  const cam = enqueueOfflineSession(storage, {
    localId: 'loc_1',
    uid: 'user_a',
    isGuestOffline: false,
    exercise: 'pushups',
    mode: 'camera_verified',
    reps: 25,
    durationSec: 45,
    avgFormScore: 92,
    createdAtMs: 1000,
  });
  const man = enqueueOfflineSession(storage, {
    localId: 'loc_2',
    uid: 'user_a',
    isGuestOffline: false,
    exercise: 'pushups',
    mode: 'manual',
    reps: 40,
    durationSec: 90,
    avgFormScore: 99, // must be forced to 0 for manual
    createdAtMs: 2000,
  });

  assert.equal(cam.verified, false);
  assert.equal(cam.syncStatus, 'pending_sync');
  assert.equal(man.verified, false);
  assert.equal(man.avgFormScore, 0);
  assert.equal(getPendingSyncForUser(storage, 'user_a').length, 2);

  markPendingSessionError(storage, 'loc_1', 'network_timeout');
  assert.equal(getPendingSyncForUser(storage, 'user_a')[1].syncStatus, 'sync_error');

  markPendingSessionSynced(storage, 'loc_1');
  assert.equal(getPendingSyncForUser(storage, 'user_a').length, 1);
  assert.equal(getPendingSyncForUser(storage, 'user_a')[0].localId, 'loc_2');
});

test('guest offline training mode isolates local sessions and clears cleanly', () => {
  const storage = createMemoryStorage();
  const guestProfile = buildGuestOfflineProfile('ru');
  enqueueOfflineSession(storage, {
    localId: 'guest_1',
    uid: guestProfile.uid,
    isGuestOffline: true,
    exercise: 'pushups',
    mode: 'camera_verified',
    reps: 15,
    durationSec: 30,
    avgFormScore: 88,
    createdAtMs: 5000,
  });

  assert.equal(getPendingSyncForUser(storage, guestProfile.uid).length, 0);
  const guestSessions = loadGuestOfflineSessions(storage);
  assert.equal(guestSessions.length, 1);
  assert.equal(guestSessions[0].verified, false);

  const merged = mergeSessionsWithOffline([], guestSessions);
  assert.equal(merged[0].pendingCameraVerification, true);
  assert.equal(merged[0].syncStatus, 'pending_sync');
});

test('cached account snapshot saves, loads, and clears cleanly offline', () => {
  const storage = createMemoryStorage();
  saveCachedAccountSnapshot(storage, {
    uid: 'u123',
    profile: {
      uid: 'u123',
      username: 'altair',
      displayName: 'Altair',
      accountStatus: 'active',
      privacyProfile: 'public',
      privacyActivity: 'public',
      ageGroup: 'adult',
      preferredLang: 'ru',
      totalSessions: 5,
      verifiedReps: 100,
      manualReps: 0,
    },
    athleteRating: null,
    exerciseRecords: [],
    trainingSessions: [],
    cachedAtMs: 1000,
  });

  const loaded = loadCachedAccountSnapshot(storage);
  assert.ok(loaded);
  assert.equal(loaded.profile.username, 'altair');
  assert.equal(loaded.profile.verifiedReps, 100);

  clearCachedAccountSnapshot(storage);
  assert.equal(loadCachedAccountSnapshot(storage), null);
});
