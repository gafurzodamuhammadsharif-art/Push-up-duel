import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { WebSocket, WebSocketServer } from 'ws';
import {
  evaluateUnlockedCollectibles,
  type AthleteUnlockStats,
} from './src/lib/collectibles.ts';
import {
  calculateEloMatchOutcome,
  calculateLevelFromXp,
  computeQuestProgress,
  getCurrentSeasonKey,
  getIsoWeekKey,
  getLeagueForRating,
  getLocalDateKey,
  MATCH_FORMATS,
  validateRepSubmission,
  WORKOUT_MODES,
  XP_PER_UNIT,
  type ExerciseType,
  type LeagueTier,
  type MatchFormat,
  type WorkoutModeId,
} from './src/lib/competition.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'arena-store.json');
const SIGNING_SECRET = process.env.ARENA_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId: string;
};

const adminApp = getApps().length
  ? getApp()
  : initializeApp({
      projectId: firebaseConfig.projectId,
    });
const adminAuth = getAuth(adminApp);

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
const geminiConfigured = Boolean(geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY');
const geminiClient = geminiConfigured
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

interface AthleteRecord {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
  isPublic: boolean;
  rating: number;
  league: LeagueTier;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
  peakRating: number;
  weeklyReps: number;
  weeklyResetKey: string;
  seasonReps: number;
  seasonResetKey: string;
  dailyReps: number;
  dailyDateKey: string;
  teamId?: string;
  xp: number;
  level: number;
  verifiedSessions: number;
  highFormSessions: number;
  bestStreak: number;
  collectibles: string[];
  equippedCollectible: string | null;
  processedSessionIds: string[];
  exerciseReps: Partial<Record<ExerciseType, number>>;
  todayReps: Partial<Record<ExerciseType, number>>;
  todayDateKey: string;
  updatedAt: string;
}

interface MatchParticipantState {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
  ratingBefore: number;
  ratingAfter: number;
  ratingDelta: number;
  ready: boolean;
  verifiedReps: number;
  avgFormScore: number;
  connected: boolean;
  suspiciousFlags: number;
  disconnectedAt: number | null;
}

interface CompletedMatchRecord {
  matchId: string;
  exercise: ExerciseType;
  format: MatchFormat;
  mode: 'ranked' | 'private';
  status: 'completed' | 'cancelled';
  player1: MatchParticipantState;
  player2: MatchParticipantState;
  winnerUid: string | null;
  isDraw: boolean;
  forfeitedUid: string | null;
  createdAt: string;
  startedAt: string | null;
  endedAt: string;
  serverSignature: string;
}

interface MatchInviteRecord {
  inviteId: string;
  fromUid: string;
  fromUsername: string;
  fromDisplayName: string;
  toUid: string;
  toUsername?: string;
  toDisplayName?: string;
  exercise: ExerciseType;
  format: MatchFormat;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  matchId: string | null;
  createdAt: string;
  expiresAt?: number;
}

const INVITE_TTL_MS = 60_000;
const inviteExpiryTimers = new Map<string, NodeJS.Timeout>();

interface ArenaStore {
  athletes: Record<string, AthleteRecord>;
  matches: CompletedMatchRecord[];
  invites: MatchInviteRecord[];
  communityTotals: Record<ExerciseType, number>;
}

function createEmptyStore(): ArenaStore {
  return {
    athletes: {},
    matches: [],
    invites: [],
    communityTotals: {
      pushups: 0,
      squats: 0,
      situps: 0,
      planks: 0,
      pullups: 0,
    },
  };
}

function loadStore(): ArenaStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return createEmptyStore();
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<ArenaStore>;
    return {
      athletes: parsed.athletes || {},
      matches: Array.isArray(parsed.matches) ? parsed.matches : [],
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
      communityTotals: {
        pushups: parsed.communityTotals?.pushups ?? 0,
        squats: parsed.communityTotals?.squats ?? 0,
        situps: parsed.communityTotals?.situps ?? 0,
        planks: parsed.communityTotals?.planks ?? 0,
        pullups: parsed.communityTotals?.pullups ?? 0,
      },
    };
  } catch {
    return createEmptyStore();
  }
}

function saveStore(store: ArenaStore) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const store = loadStore();

function refreshCollectiblesForAthlete(athlete: AthleteRecord): string[] {
  const quest = computeQuestProgress(athlete.exerciseReps || {});
  const stats: AthleteUnlockStats = {
    verifiedSessions: athlete.verifiedSessions ?? 0,
    verifiedReps: Object.values(athlete.exerciseReps || {}).reduce((acc, v) => acc + (v ?? 0), 0),
    bestStreak: athlete.bestStreak ?? 0,
    highFormSessions: athlete.highFormSessions ?? 0,
    wins: athlete.wins ?? 0,
    level: athlete.level ?? calculateLevelFromXp(athlete.xp ?? 0).level,
    questStages: quest.completedCount,
    league: getLeagueForRating(athlete.rating),
  };
  const prev = new Set(athlete.collectibles || []);
  const unlocked = evaluateUnlockedCollectibles(stats);
  const newlyUnlocked = unlocked.filter((id) => !prev.has(id));
  athlete.collectibles = unlocked;
  if (!athlete.equippedCollectible && unlocked.length > 0) {
    athlete.equippedCollectible = unlocked[unlocked.length - 1];
  }
  return newlyUnlocked;
}

function ensureAthleteRecord(params: {
  uid: string;
  username?: string;
  displayName?: string;
  photoURL?: string;
  isPublic?: boolean;
  teamId?: string;
  bestStreak?: number;
}): AthleteRecord {
  const weekKey = getIsoWeekKey();
  const todayKey = getLocalDateKey(Date.now());
  const seasonKey = getCurrentSeasonKey();
  const existing = store.athletes[params.uid];
  if (existing) {
    if (existing.weeklyResetKey !== weekKey) {
      existing.weeklyReps = 0;
      existing.weeklyResetKey = weekKey;
    }
    if (existing.seasonResetKey !== seasonKey) {
      existing.seasonReps = 0;
      existing.seasonResetKey = seasonKey;
    }
    if (existing.todayDateKey !== todayKey) {
      existing.todayReps = {};
      existing.dailyReps = 0;
      existing.todayDateKey = todayKey;
      existing.dailyDateKey = todayKey;
    }
    if (!existing.exerciseReps) existing.exerciseReps = {};
    if (!Array.isArray(existing.collectibles)) existing.collectibles = [];
    if (!Array.isArray(existing.processedSessionIds)) existing.processedSessionIds = [];
    if (typeof existing.xp !== 'number') existing.xp = 0;
    existing.level = calculateLevelFromXp(existing.xp).level;
    if (typeof existing.verifiedSessions !== 'number') existing.verifiedSessions = 0;
    if (typeof existing.highFormSessions !== 'number') existing.highFormSessions = 0;
    if (typeof existing.bestStreak !== 'number') existing.bestStreak = 0;
    if (typeof params.bestStreak === 'number' && params.bestStreak > existing.bestStreak) {
      existing.bestStreak = Math.round(params.bestStreak);
    }
    if (params.username) existing.username = params.username.slice(0, 24);
    if (params.displayName) existing.displayName = params.displayName.slice(0, 48);
    if (typeof params.photoURL === 'string') existing.photoURL = params.photoURL.slice(0, 48000);
    if (typeof params.isPublic === 'boolean') existing.isPublic = params.isPublic;
    if (typeof params.teamId === 'string') existing.teamId = params.teamId.slice(0, 128);
    refreshCollectiblesForAthlete(existing);
    existing.updatedAt = new Date().toISOString();
    saveStore(store);
    return existing;
  }

  const created: AthleteRecord = {
    uid: params.uid,
    username: (params.username || `athlete_${params.uid.slice(0, 6)}`).toLowerCase().slice(0, 24),
    displayName: (params.displayName || 'Athlete').slice(0, 48),
    photoURL: (params.photoURL || '').slice(0, 48000),
    isPublic: params.isPublic ?? true,
    rating: 1000,
    league: 'Bronze',
    wins: 0,
    losses: 0,
    draws: 0,
    matchesPlayed: 0,
    peakRating: 1000,
    weeklyReps: 0,
    weeklyResetKey: weekKey,
    seasonReps: 0,
    seasonResetKey: seasonKey,
    dailyReps: 0,
    dailyDateKey: todayKey,
    teamId: params.teamId,
    xp: 0,
    level: 1,
    verifiedSessions: 0,
    highFormSessions: 0,
    bestStreak: params.bestStreak ?? 0,
    collectibles: [],
    equippedCollectible: null,
    processedSessionIds: [],
    exerciseReps: {},
    todayReps: {},
    todayDateKey: todayKey,
    updatedAt: new Date().toISOString(),
  };
  store.athletes[params.uid] = created;
  saveStore(store);
  return created;
}

function recordAthleteExerciseXp(
  athlete: AthleteRecord,
  exercise: ExerciseType,
  reps: number,
  options: {
    bonusXp?: number;
    xpMultiplier?: number;
    avgFormScore?: number;
    countSession?: boolean;
  } = {}
): { earnedXp: number; levelUpFrom: number; levelUpTo: number; newlyUnlockedCollectibles: string[] } {
  const prevLevel = athlete.level ?? calculateLevelFromXp(athlete.xp ?? 0).level;
  const todayKey = getLocalDateKey(Date.now());
  const seasonKey = getCurrentSeasonKey();
  if (athlete.todayDateKey !== todayKey) {
    athlete.todayReps = {};
    athlete.dailyReps = 0;
    athlete.todayDateKey = todayKey;
    athlete.dailyDateKey = todayKey;
  }
  if (athlete.seasonResetKey !== seasonKey) {
    athlete.seasonReps = 0;
    athlete.seasonResetKey = seasonKey;
  }
  athlete.exerciseReps = athlete.exerciseReps || {};
  athlete.todayReps = athlete.todayReps || {};
  const cleanReps = Math.max(0, Math.round(reps));
  athlete.exerciseReps[exercise] = (athlete.exerciseReps[exercise] ?? 0) + cleanReps;
  athlete.todayReps[exercise] = (athlete.todayReps[exercise] ?? 0) + cleanReps;
  athlete.dailyReps = (athlete.dailyReps ?? 0) + cleanReps;
  athlete.seasonReps = (athlete.seasonReps ?? 0) + cleanReps;

  if (options.countSession) {
    athlete.verifiedSessions = (athlete.verifiedSessions ?? 0) + 1;
    if ((options.avgFormScore ?? 0) >= 90) {
      athlete.highFormSessions = (athlete.highFormSessions ?? 0) + 1;
    }
  }

  const mult = options.xpMultiplier ?? 1;
  const baseXp = Math.round(cleanReps * (XP_PER_UNIT[exercise] ?? 10) * mult);
  const earnedXp = baseXp + (options.bonusXp ?? 0);
  athlete.xp = (athlete.xp ?? 0) + earnedXp;
  const newLevel = calculateLevelFromXp(athlete.xp).level;
  athlete.level = newLevel;

  const newlyUnlockedCollectibles = refreshCollectiblesForAthlete(athlete);

  return {
    earnedXp,
    levelUpFrom: prevLevel,
    levelUpTo: newLevel,
    newlyUnlockedCollectibles,
  };
}

interface ActiveMatchRoom {
  matchId: string;
  exercise: ExerciseType;
  format: MatchFormat;
  mode: 'ranked' | 'private';
  status: 'ready_check' | 'countdown' | 'active' | 'completed' | 'cancelled';
  player1: MatchParticipantState;
  player2: MatchParticipantState;
  createdAt: number;
  startAt: number | null;
  endsAt: number | null;
  completedLock: boolean;
  countdownTimer?: NodeJS.Timeout;
  endTimer?: NodeJS.Timeout;
  reconnectTimers: Record<string, NodeJS.Timeout | undefined>;
}

interface QueueEntry {
  uid: string;
  exercise: ExerciseType;
  format: MatchFormat;
  joinedAt: number;
}

const activeRooms = new Map<string, ActiveMatchRoom>();
const userActiveMatch = new Map<string, string>();
const matchmakingQueue: QueueEntry[] = [];
const userSockets = new Map<string, Set<WebSocket>>();
const socketRateLimits = new WeakMap<WebSocket, { count: number; windowStart: number }>();

function signMatchPayload(payload: object): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(JSON.stringify(payload)).digest('hex');
}

function sendWs(ws: WebSocket, event: string, data: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ event, data, serverTime: Date.now() }));
  }
}

function sendToUser(uid: string, event: string, data: unknown) {
  const sockets = userSockets.get(uid);
  if (!sockets) return;
  for (const ws of sockets) {
    sendWs(ws, event, data);
  }
}

function broadcastPresence() {
  const onlineUids = Array.from(userSockets.entries())
    .filter(([, set]) => set.size > 0)
    .map(([uid]) => uid);
  for (const [uid, set] of userSockets.entries()) {
    if (set.size === 0) continue;
    for (const ws of set) {
      sendWs(ws, 'presence:update', {
        onlineCount: onlineUids.length,
        onlineUids: onlineUids.filter((id) => id === uid || store.athletes[id]?.isPublic !== false),
      });
    }
  }
}

function broadcastLeaderboardUpdate(uid: string) {
  for (const set of userSockets.values()) {
    if (set.size === 0) continue;
    for (const ws of set) {
      sendWs(ws, 'leaderboard:updated', { uid });
    }
  }
}

function serializeRoom(room: ActiveMatchRoom) {
  return {
    matchId: room.matchId,
    exercise: room.exercise,
    format: room.format,
    mode: room.mode,
    status: room.status,
    player1: room.player1,
    player2: room.player2,
    createdAt: room.createdAt,
    startAt: room.startAt,
    endsAt: room.endsAt,
    durationSec: MATCH_FORMATS[room.format].durationSec,
    targetReps: MATCH_FORMATS[room.format].targetReps,
  };
}

function broadcastRoom(room: ActiveMatchRoom, event: string) {
  const payload = serializeRoom(room);
  sendToUser(room.player1.uid, event, payload);
  sendToUser(room.player2.uid, event, payload);
}

function clearInviteTimer(inviteId: string) {
  const timer = inviteExpiryTimers.get(inviteId);
  if (timer) {
    clearTimeout(timer);
    inviteExpiryTimers.delete(inviteId);
  }
}

function cancelMatchRoom(
  room: ActiveMatchRoom,
  reason: 'cancelled' | 'opponent_left' | 'timeout',
  actorUid: string | null = null
) {
  if (room.completedLock) return;
  room.completedLock = true;
  room.status = 'cancelled';
  if (room.countdownTimer) clearTimeout(room.countdownTimer);
  if (room.endTimer) clearTimeout(room.endTimer);
  for (const timer of Object.values(room.reconnectTimers)) {
    if (timer) clearTimeout(timer);
  }
  userActiveMatch.delete(room.player1.uid);
  userActiveMatch.delete(room.player2.uid);
  activeRooms.delete(room.matchId);

  const payload = {
    matchId: room.matchId,
    exercise: room.exercise,
    format: room.format,
    reason,
    actorUid,
  };
  sendToUser(room.player1.uid, 'match:cancelled', payload);
  sendToUser(room.player2.uid, 'match:cancelled', payload);
}

function finalizeMatch(room: ActiveMatchRoom, forfeitedUid: string | null = null) {
  if (room.completedLock) return;
  room.completedLock = true;
  if (room.countdownTimer) clearTimeout(room.countdownTimer);
  if (room.endTimer) clearTimeout(room.endTimer);
  for (const timer of Object.values(room.reconnectTimers)) {
    if (timer) clearTimeout(timer);
  }

  const p1Athlete = ensureAthleteRecord({ uid: room.player1.uid });
  const p2Athlete = ensureAthleteRecord({ uid: room.player2.uid });

  const outcome = calculateEloMatchOutcome({
    player1Uid: room.player1.uid,
    player2Uid: room.player2.uid,
    player1Rating: p1Athlete.rating,
    player2Rating: p2Athlete.rating,
    player1Matches: p1Athlete.matchesPlayed,
    player2Matches: p2Athlete.matchesPlayed,
    player1Reps: room.player1.verifiedReps,
    player2Reps: room.player2.verifiedReps,
    forfeitedUid,
  });

  room.status = 'completed';
  room.player1.ratingAfter = outcome.p1NewRating;
  room.player1.ratingDelta = outcome.p1Delta;
  room.player2.ratingAfter = outcome.p2NewRating;
  room.player2.ratingDelta = outcome.p2Delta;

  p1Athlete.rating = outcome.p1NewRating;
  p1Athlete.league = outcome.p1NewLeague;
  p1Athlete.matchesPlayed += 1;
  p1Athlete.peakRating = Math.max(p1Athlete.peakRating, outcome.p1NewRating);
  p1Athlete.weeklyReps += room.player1.verifiedReps;
  if (outcome.isDraw) p1Athlete.draws += 1;
  else if (outcome.winnerUid === p1Athlete.uid) p1Athlete.wins += 1;
  else p1Athlete.losses += 1;
  recordAthleteExerciseXp(p1Athlete, room.exercise, room.player1.verifiedReps, {
    bonusXp: outcome.winnerUid === p1Athlete.uid ? 110 : 60,
    avgFormScore: room.player1.avgFormScore,
    countSession: true,
  });
  p1Athlete.updatedAt = new Date().toISOString();

  p2Athlete.rating = outcome.p2NewRating;
  p2Athlete.league = outcome.p2NewLeague;
  p2Athlete.matchesPlayed += 1;
  p2Athlete.peakRating = Math.max(p2Athlete.peakRating, outcome.p2NewRating);
  p2Athlete.weeklyReps += room.player2.verifiedReps;
  if (outcome.isDraw) p2Athlete.draws += 1;
  else if (outcome.winnerUid === p2Athlete.uid) p2Athlete.wins += 1;
  else p2Athlete.losses += 1;
  recordAthleteExerciseXp(p2Athlete, room.exercise, room.player2.verifiedReps, {
    bonusXp: outcome.winnerUid === p2Athlete.uid ? 110 : 60,
    avgFormScore: room.player2.avgFormScore,
    countSession: true,
  });
  p2Athlete.updatedAt = new Date().toISOString();

  store.communityTotals[room.exercise] += room.player1.verifiedReps + room.player2.verifiedReps;

  const coreRecord = {
    matchId: room.matchId,
    exercise: room.exercise,
    format: room.format,
    mode: room.mode,
    status: 'completed' as const,
    player1: room.player1,
    player2: room.player2,
    winnerUid: outcome.winnerUid,
    isDraw: outcome.isDraw,
    forfeitedUid,
    createdAt: new Date(room.createdAt).toISOString(),
    startedAt: room.startAt ? new Date(room.startAt).toISOString() : null,
    endedAt: new Date().toISOString(),
  };

  const completed: CompletedMatchRecord = {
    ...coreRecord,
    serverSignature: signMatchPayload(coreRecord),
  };

  store.matches.unshift(completed);
  if (store.matches.length > 500) {
    store.matches = store.matches.slice(0, 500);
  }
  broadcastLeaderboardUpdate(room.player1.uid);
  saveStore(store);

  userActiveMatch.delete(room.player1.uid);
  userActiveMatch.delete(room.player2.uid);
  activeRooms.delete(room.matchId);

  sendToUser(room.player1.uid, 'match:completed', completed);
  sendToUser(room.player2.uid, 'match:completed', completed);
}

function createMatchRoom(params: {
  player1Uid: string;
  player2Uid: string;
  exercise: ExerciseType;
  format: MatchFormat;
  mode: 'ranked' | 'private';
}): ActiveMatchRoom {
  const a1 = ensureAthleteRecord({ uid: params.player1Uid });
  const a2 = ensureAthleteRecord({ uid: params.player2Uid });
  const matchId = `m_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

  const room: ActiveMatchRoom = {
    matchId,
    exercise: params.exercise,
    format: params.format,
    mode: params.mode,
    status: 'ready_check',
    player1: {
      uid: a1.uid,
      username: a1.username,
      displayName: a1.displayName,
      photoURL: a1.photoURL,
      ratingBefore: a1.rating,
      ratingAfter: a1.rating,
      ratingDelta: 0,
      ready: false,
      verifiedReps: 0,
      avgFormScore: 100,
      connected: (userSockets.get(a1.uid)?.size ?? 0) > 0,
      suspiciousFlags: 0,
      disconnectedAt: null,
    },
    player2: {
      uid: a2.uid,
      username: a2.username,
      displayName: a2.displayName,
      photoURL: a2.photoURL,
      ratingBefore: a2.rating,
      ratingAfter: a2.rating,
      ratingDelta: 0,
      ready: false,
      verifiedReps: 0,
      avgFormScore: 100,
      connected: (userSockets.get(a2.uid)?.size ?? 0) > 0,
      suspiciousFlags: 0,
      disconnectedAt: null,
    },
    createdAt: Date.now(),
    startAt: null,
    endsAt: null,
    completedLock: false,
    reconnectTimers: {},
  };

  activeRooms.set(matchId, room);
  userActiveMatch.set(a1.uid, matchId);
  userActiveMatch.set(a2.uid, matchId);
  broadcastRoom(room, 'match:found');
  return room;
}

function removeFromQueue(uid: string) {
  for (let i = matchmakingQueue.length - 1; i >= 0; i -= 1) {
    if (matchmakingQueue[i].uid === uid) {
      matchmakingQueue.splice(i, 1);
    }
  }
}

async function verifyBearerToken(
  req: express.Request
): Promise<{ uid: string; emailVerified: boolean } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return {
      uid: decoded.uid,
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch {
    return null;
  }
}

const httpRateMap = new Map<string, { count: number; windowStart: number }>();
function checkHttpRateLimit(key: string, maxPerMin = 90): boolean {
  const now = Date.now();
  const entry = httpRateMap.get(key);
  if (!entry || now - entry.windowStart > 60_000) {
    httpRateMap.set(key, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= maxPerMin) return false;
  entry.count += 1;
  return true;
}

function resolveRequestBaseUrl(req: express.Request): string {
  const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && envUrl !== 'MY_APP_URL') return envUrl;
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      onlineAthletes: userSockets.size,
      activeMatches: activeRooms.size,
      queueSize: matchmakingQueue.length,
    });
  });

  app.post('/api/athletes/sync', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    if (!checkHttpRateLimit(`sync:${authUser.uid}`, 30)) {
      res.status(429).json({ error: 'rate_limited' });
      return;
    }
    const body = req.body as {
      username?: unknown;
      displayName?: unknown;
      photoURL?: unknown;
      isPublic?: unknown;
      teamId?: unknown;
      bestStreak?: unknown;
    };
    const athlete = ensureAthleteRecord({
      uid: authUser.uid,
      username: typeof body.username === 'string' ? body.username : undefined,
      displayName: typeof body.displayName === 'string' ? body.displayName : undefined,
      photoURL: typeof body.photoURL === 'string' ? body.photoURL : undefined,
      isPublic: typeof body.isPublic === 'boolean' ? body.isPublic : undefined,
      teamId: typeof body.teamId === 'string' ? body.teamId : undefined,
      bestStreak: typeof body.bestStreak === 'number' ? body.bestStreak : undefined,
    });
    res.json({ athlete });
  });

  app.get('/api/athletes/me', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const athlete = store.athletes[authUser.uid] || ensureAthleteRecord({ uid: authUser.uid });
    res.json({ athlete });
  });

  app.get('/api/athletes/:uid/profile', async (req, res) => {
    const targetUid = String(req.params.uid || '').trim();
    if (!targetUid || targetUid.length > 128) {
      res.status(400).json({ error: 'invalid_uid' });
      return;
    }
    const authUser = await verifyBearerToken(req);
    const athlete = store.athletes[targetUid];
    if (!athlete) {
      res.status(404).json({ error: 'athlete_not_found' });
      return;
    }
    const isSelf = authUser?.uid === targetUid;
    if (!athlete.isPublic && !isSelf) {
      res.status(403).json({ error: 'profile_private' });
      return;
    }
    const recentMatches = store.matches
      .filter((m) => m.player1.uid === targetUid || m.player2.uid === targetUid)
      .slice(0, 10);

    res.json({
      athlete: {
        uid: athlete.uid,
        username: athlete.username,
        displayName: athlete.displayName,
        photoURL: athlete.photoURL,
        isPublic: athlete.isPublic,
        rating: athlete.rating,
        league: getLeagueForRating(athlete.rating),
        wins: athlete.wins,
        losses: athlete.losses,
        draws: athlete.draws,
        matchesPlayed: athlete.matchesPlayed,
        peakRating: athlete.peakRating,
        xp: athlete.xp ?? 0,
        level: athlete.level ?? calculateLevelFromXp(athlete.xp ?? 0).level,
        weeklyReps: athlete.weeklyResetKey === getIsoWeekKey() ? athlete.weeklyReps : 0,
        seasonReps: athlete.seasonResetKey === getCurrentSeasonKey() ? (athlete.seasonReps ?? 0) : 0,
        teamId: athlete.teamId,
        collectibles: athlete.collectibles || [],
        equippedCollectible: athlete.equippedCollectible || null,
        exerciseReps: athlete.exerciseReps || {},
        recentMatches,
      },
    });
  });

  app.post('/api/athletes/equip-collectible', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser || !authUser.emailVerified) {
      res.status(401).json({ error: 'verified_auth_required' });
      return;
    }
    const body = req.body as { collectibleId?: unknown };
    const collectibleId =
      body.collectibleId === null ? null : String(body.collectibleId || '').trim();
    const athlete = ensureAthleteRecord({ uid: authUser.uid });
    if (collectibleId !== null && !athlete.collectibles.includes(collectibleId)) {
      res.status(403).json({ error: 'collectible_not_unlocked' });
      return;
    }
    athlete.equippedCollectible = collectibleId;
    athlete.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ athlete });
  });

  app.delete('/api/athletes/me', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    removeFromQueue(authUser.uid);
    delete store.athletes[authUser.uid];
    store.invites = store.invites.filter(
      (i) => i.fromUid !== authUser.uid && i.toUid !== authUser.uid
    );
    saveStore(store);
    res.json({ deleted: true });
  });

  app.get('/api/leaderboards', async (req, res) => {
    const scope = String(req.query.scope || 'global');
    const weekKey = getIsoWeekKey();
    const todayKey = getLocalDateKey(Date.now());
    const seasonKey = getCurrentSeasonKey();
    const exerciseFilter =
      typeof req.query.exercise === 'string' &&
      ['pushups', 'squats', 'situps', 'planks', 'pullups'].includes(req.query.exercise)
        ? (req.query.exercise as ExerciseType)
        : null;
    const period = req.query.period === 'today' ? 'today' : 'all';
    const uidsFilter =
      typeof req.query.uids === 'string' && req.query.uids.trim().length > 0
        ? new Set(req.query.uids.split(',').map((s) => s.trim()).filter(Boolean))
        : null;

    let authUid: string | null = null;
    if (req.headers.authorization) {
      const verified = await verifyBearerToken(req);
      authUid = verified?.uid ?? null;
    }

    const all = Object.values(store.athletes).filter((a) => {
      if (uidsFilter) {
        return uidsFilter.has(a.uid);
      }
      return a.isPublic || a.uid === authUid;
    });

    const normalized = all.map((a) => ({
      ...a,
      weeklyReps: a.weeklyResetKey === weekKey ? a.weeklyReps : 0,
      seasonReps: a.seasonResetKey === seasonKey ? (a.seasonReps ?? 0) : 0,
      todayReps: a.todayDateKey === todayKey ? a.todayReps || {} : {},
      exerciseReps: a.exerciseReps || {},
      xp: a.xp ?? 0,
      level: a.level ?? calculateLevelFromXp(a.xp ?? 0).level,
      league: getLeagueForRating(a.rating),
    }));

    const sorted = normalized.sort((a, b) => {
      if (scope === 'level') {
        return (b.xp ?? 0) - (a.xp ?? 0) || (b.level ?? 1) - (a.level ?? 1) || b.rating - a.rating;
      }
      if (scope === 'seasonal') {
        return (b.seasonReps ?? 0) - (a.seasonReps ?? 0) || b.rating - a.rating;
      }
      if (scope === 'reps' && exerciseFilter) {
        const aVal =
          period === 'today'
            ? a.todayReps[exerciseFilter] ?? 0
            : a.exerciseReps[exerciseFilter] ?? 0;
        const bVal =
          period === 'today'
            ? b.todayReps[exerciseFilter] ?? 0
            : b.exerciseReps[exerciseFilter] ?? 0;
        return bVal - aVal || b.rating - a.rating;
      }
      if (scope === 'weekly') {
        return b.weeklyReps - a.weeklyReps || b.rating - a.rating;
      }
      return b.rating - a.rating || b.wins - a.wins;
    });

    res.json({ entries: sorted.slice(0, 100), weekKey, todayKey, seasonKey });
  });

  app.get('/api/competitions/overview', async (_req, res) => {
    const now = new Date();
    const weekKey = getIsoWeekKey();
    const todayKey = getLocalDateKey(now.getTime());
    const seasonKey = getCurrentSeasonKey();
    const publicAthletes = Object.values(store.athletes).filter((a) => a.isPublic);

    // Real calendar period end timestamps (no fake countdowns)
    const endOfDayMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0);
    const utcDay = now.getUTCDay(); // 0=Sun..6=Sat
    const daysToMonday = utcDay === 0 ? 1 : 8 - utcDay;
    const endOfWeekMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate() + daysToMonday,
      0,
      0,
      0
    );
    const endOfMonthMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0);

    const dailyPushupLeaders = [...publicAthletes]
      .map((a) => ({
        uid: a.uid,
        username: a.username,
        displayName: a.displayName,
        photoURL: a.photoURL,
        score: a.todayDateKey === todayKey ? (a.todayReps?.pushups ?? 0) : 0,
        league: getLeagueForRating(a.rating),
        teamId: a.teamId,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);

    const dailySquatLeaders = [...publicAthletes]
      .map((a) => ({
        uid: a.uid,
        username: a.username,
        displayName: a.displayName,
        photoURL: a.photoURL,
        score: a.todayDateKey === todayKey ? (a.todayReps?.squats ?? 0) : 0,
        league: getLeagueForRating(a.rating),
        teamId: a.teamId,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);

    const weeklyLeaders = [...publicAthletes]
      .map((a) => ({
        uid: a.uid,
        username: a.username,
        displayName: a.displayName,
        photoURL: a.photoURL,
        score: a.weeklyResetKey === weekKey ? a.weeklyReps : 0,
        league: getLeagueForRating(a.rating),
        teamId: a.teamId,
      }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 15);

    const eloLeaders = [...publicAthletes]
      .filter((a) => a.matchesPlayed > 0 || a.rating > 1000)
      .map((a) => ({
        uid: a.uid,
        username: a.username,
        displayName: a.displayName,
        photoURL: a.photoURL,
        score: a.rating,
        league: getLeagueForRating(a.rating),
        teamId: a.teamId,
        wins: a.wins,
        matchesPlayed: a.matchesPlayed,
      }))
      .sort((a, b) => b.score - a.score || (b.wins ?? 0) - (a.wins ?? 0))
      .slice(0, 16);

    const seasonalLeaders = [...publicAthletes]
      .filter(
        (a) =>
          (a.seasonResetKey === seasonKey && (a.seasonReps ?? 0) > 0) || a.matchesPlayed > 0
      )
      .map((a) => ({
        uid: a.uid,
        username: a.username,
        displayName: a.displayName,
        photoURL: a.photoURL,
        score: a.seasonResetKey === seasonKey ? (a.seasonReps ?? 0) : 0,
        league: getLeagueForRating(a.rating),
        teamId: a.teamId,
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 16);

    const teamMap: Record<
      string,
      { teamId: string; weeklyReps: number; seasonReps: number; totalRating: number; memberCount: number }
    > = {};
    for (const a of Object.values(store.athletes)) {
      if (!a.teamId) continue;
      if (!teamMap[a.teamId]) {
        teamMap[a.teamId] = {
          teamId: a.teamId,
          weeklyReps: 0,
          seasonReps: 0,
          totalRating: 0,
          memberCount: 0,
        };
      }
      teamMap[a.teamId].totalRating += a.rating;
      teamMap[a.teamId].memberCount += 1;
      teamMap[a.teamId].weeklyReps += a.weeklyResetKey === weekKey ? a.weeklyReps : 0;
      teamMap[a.teamId].seasonReps += a.seasonResetKey === seasonKey ? (a.seasonReps ?? 0) : 0;
    }

    const teamLeaders = Object.values(teamMap)
      .sort((a, b) => b.seasonReps - a.seasonReps || b.totalRating - a.totalRating)
      .slice(0, 15);

    res.json({
      events: [
        {
          id: 'daily_pushup_challenge',
          scope: 'daily',
          category: 'event',
          metric: 'reps',
          exercise: 'pushups',
          periodKey: todayKey,
          targetReps: 50,
          endsAtMs: endOfDayMs,
          leaders: dailyPushupLeaders,
        },
        {
          id: 'daily_squat_blitz',
          scope: 'daily',
          category: 'event',
          metric: 'reps',
          exercise: 'squats',
          periodKey: todayKey,
          targetReps: 60,
          endsAtMs: endOfDayMs,
          leaders: dailySquatLeaders,
        },
        {
          id: 'weekly_elo_cup',
          scope: 'weekly',
          category: 'tournament',
          metric: 'rating',
          exercise: 'pushups',
          periodKey: weekKey,
          endsAtMs: endOfWeekMs,
          leaders: eloLeaders,
        },
        {
          id: 'weekly_arena_sprint',
          scope: 'weekly',
          category: 'event',
          metric: 'reps',
          exercise: 'pushups',
          periodKey: weekKey,
          targetReps: 250,
          endsAtMs: endOfWeekMs,
          leaders: weeklyLeaders,
        },
        {
          id: 'seasonal_championship',
          scope: 'seasonal',
          category: 'tournament',
          metric: 'reps',
          exercise: 'pushups',
          periodKey: seasonKey,
          targetReps: 1500,
          endsAtMs: endOfMonthMs,
          leaders: seasonalLeaders,
        },
        {
          id: 'team_clash_cup',
          scope: 'team',
          category: 'tournament',
          metric: 'reps',
          exercise: 'squats',
          periodKey: weekKey,
          targetReps: 500,
          endsAtMs: endOfWeekMs,
          leaders: [],
          teamLeaders,
        },
      ],
    });
  });

  app.get('/api/matches/history', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const mine = store.matches
      .filter((m) => m.player1.uid === authUser.uid || m.player2.uid === authUser.uid)
      .slice(0, 50);
    res.json({ matches: mine });
  });

  app.get('/api/invites', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const now = Date.now();
    const incoming = store.invites.filter(
      (i) => i.toUid === authUser.uid && i.status === 'pending' && (!i.expiresAt || i.expiresAt > now)
    );
    const outgoing = store.invites.filter(
      (i) => i.fromUid === authUser.uid && i.status === 'pending' && (!i.expiresAt || i.expiresAt > now)
    );
    res.json({ incoming, outgoing });
  });

  app.post('/api/training/verified-sync', async (req, res) => {
    const authUser = await verifyBearerToken(req);
    if (!authUser || !authUser.emailVerified) {
      res.status(401).json({ error: 'verified_auth_required' });
      return;
    }
    if (!checkHttpRateLimit(`train:${authUser.uid}`, 20)) {
      res.status(429).json({ error: 'rate_limited' });
      return;
    }
    const body = req.body as {
      sessionId?: unknown;
      exercise?: unknown;
      reps?: unknown;
      durationSec?: unknown;
      avgFormScore?: unknown;
      workoutMode?: unknown;
    };

    const sessionId =
      typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
    if (!sessionId || !/^[a-zA-Z0-9_-]{8,80}$/.test(sessionId)) {
      res.status(400).json({ error: 'invalid_session_id' });
      return;
    }

    const exercise = String(body.exercise) as ExerciseType;
    if (!['pushups', 'squats', 'situps', 'planks', 'pullups'].includes(exercise)) {
      res.status(400).json({ error: 'invalid_exercise' });
      return;
    }
    const reps = Number(body.reps);
    const durationSec = Number(body.durationSec);
    const avgFormScore = Math.min(100, Math.max(0, Math.round(Number(body.avgFormScore ?? 90))));
    const workoutModeRaw = String(body.workoutMode || 'standard') as WorkoutModeId;
    const modeDef = WORKOUT_MODES.find((m) => m.id === workoutModeRaw) ?? WORKOUT_MODES[0];

    const check = validateRepSubmission({
      exercise,
      previousReps: 0,
      nextReps: reps,
      elapsedSec: durationSec,
    });
    if (!check.valid || reps <= 0) {
      res.status(400).json({ error: check.reason || 'invalid_reps' });
      return;
    }

    const athlete = ensureAthleteRecord({ uid: authUser.uid });
    // Strict idempotency guard against replay / double XP farming
    if (athlete.processedSessionIds.includes(sessionId)) {
      res.json({
        alreadyProcessed: true,
        athlete,
        earnedXp: 0,
        levelUpFrom: athlete.level,
        levelUpTo: athlete.level,
        newlyUnlockedCollectibles: [],
        communityTotals: store.communityTotals,
      });
      return;
    }

    const cleanReps = Math.round(reps);
    const qualifiedFormBonus =
      modeDef.id === 'form_accuracy' && avgFormScore >= 90
        ? modeDef.xpMultiplier
        : modeDef.id === 'endurance' && durationSec >= 90
          ? modeDef.xpMultiplier
          : modeDef.id === 'timed_sprint'
            ? modeDef.xpMultiplier
            : 1;

    athlete.weeklyReps += cleanReps;
    const xpOutcome = recordAthleteExerciseXp(athlete, exercise, cleanReps, {
      bonusXp: 25, // verified workout completion bonus
      xpMultiplier: qualifiedFormBonus,
      avgFormScore,
      countSession: true,
    });
    athlete.processedSessionIds = [sessionId, ...athlete.processedSessionIds.slice(0, 199)];
    athlete.updatedAt = new Date().toISOString();
    store.communityTotals[exercise] += cleanReps;
    saveStore(store);
    broadcastLeaderboardUpdate(authUser.uid);

    res.json({
      alreadyProcessed: false,
      athlete,
      earnedXp: xpOutcome.earnedXp,
      levelUpFrom: xpOutcome.levelUpFrom,
      levelUpTo: xpOutcome.levelUpTo,
      newlyUnlockedCollectibles: xpOutcome.newlyUnlockedCollectibles,
      communityTotals: store.communityTotals,
    });
  });

  app.post(
    '/api/ai/verify-workout',
    express.json({ limit: '3mb' }),
    async (req, res) => {
      const authUser = await verifyBearerToken(req);
      if (!authUser) {
        res.status(401).json({ error: 'unauthorized' });
        return;
      }
      if (!checkHttpRateLimit(`ai_verify:${authUser.uid}`, 12)) {
        res.status(429).json({ error: 'rate_limited' });
        return;
      }
      if (!geminiClient) {
        res.status(503).json({
          error: 'ai_not_configured',
          message: 'GEMINI_API_KEY is not configured on the server.',
        });
        return;
      }

      const body = req.body as {
        exercise?: unknown;
        countedReps?: unknown;
        durationSec?: unknown;
        instabilityEvents?: unknown;
        sensorMode?: unknown;
        language?: unknown;
        contactSheetBase64?: unknown;
      };

      const exercise = String(body.exercise || '') as ExerciseType;
      if (!['pushups', 'squats', 'situps', 'planks', 'pullups'].includes(exercise)) {
        res.status(400).json({ error: 'invalid_exercise' });
        return;
      }
      const countedReps = Math.round(Number(body.countedReps));
      const durationSec = Number(body.durationSec);
      const instabilityEvents = Math.max(0, Math.round(Number(body.instabilityEvents ?? 0)));
      const sensorMode = body.sensorMode === 'imu+optical' ? 'imu+optical' : 'optical';
      const language =
        body.language === 'en' || body.language === 'tg' ? body.language : 'ru';

      if (!Number.isFinite(countedReps) || countedReps < 0 || countedReps > 1000) {
        res.status(400).json({ error: 'invalid_reps' });
        return;
      }
      if (!Number.isFinite(durationSec) || durationSec < 1 || durationSec > 7200) {
        res.status(400).json({ error: 'invalid_duration' });
        return;
      }

      const rawImage = typeof body.contactSheetBase64 === 'string' ? body.contactSheetBase64.trim() : '';
      const cleanBase64 = rawImage.startsWith('data:image/jpeg;base64,')
        ? rawImage.slice('data:image/jpeg;base64,'.length).trim()
        : rawImage;

      // Validate strict base64 JPEG payload (JPEG magic prefix '/9j/' and max ~1.8MB encoded)
      if (
        !cleanBase64 ||
        cleanBase64.length > 2_400_000 ||
        !cleanBase64.startsWith('/9j/') ||
        !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)
      ) {
        res.status(400).json({ error: 'invalid_image' });
        return;
      }

      const exerciseLabels: Record<ExerciseType, string> = {
        pushups: 'push-ups (отжимания)',
        squats: 'squats (приседания)',
        situps: 'sit-ups / crunches (подъём корпуса / пресс)',
        planks: 'plank hold (планка)',
        pullups: 'pull-ups (подтягивания)',
      };

      const langInstruction =
        language === 'en'
          ? 'Write verdictSummary, cheatReason, and coachTip in natural English.'
          : language === 'tg'
            ? 'Write verdictSummary, cheatReason, and coachTip in clear Tajik (Тоҷикӣ).'
            : 'Write verdictSummary, cheatReason, and coachTip in natural Russian.';

      const systemInstruction = `You are a strict competitive fitness video referee and anti-cheat inspector.
You receive ONE chronological contact-sheet image (up to 4x2 frames from top-left to bottom-right) sampled from a user's workout camera session. Each frame may have a small timestamp and phase label.

Your job is to catch cheating and verify genuine exercise execution:
1. Confirm a real person is visibly performing the target exercise: ${exerciseLabels[exercise]}.
2. Look closely at the room background, walls, ceiling, floor, and furniture across frames:
   - If the background shifts/tilts/rotates sharply while the person stays rigid or holds the phone, mark cheatingDetected=true and isGenuineWorkout=false (phone tilting/shaking cheat).
   - If the person is merely standing, sitting, lying idle, holding the phone close to their face, nodding their head, or showing random objects/empty room, mark cheatingDetected=true and isGenuineWorkout=false.
   - If the person is clearly performing a different exercise or only tiny partial twitches with no real range of motion, mark isGenuineWorkout=false and cheatingDetected=true.
3. For genuine workouts where the phone stays steady on the floor/stand and the athlete performs authentic reps/plank holds (even if framed tightly from the front on a phone on the floor), mark isGenuineWorkout=true and cheatingDetected=false. Note that the contact sheet only shows up to 8 sampled keyframes, so if countedReps > 8 do NOT flag cheating solely because fewer than countedReps appear in the grid — evaluate whether the sampled keyframes genuinely show proper movement phases (e.g., START, DOWN, UP).
4. Treat elevated instabilityEvents (${instabilityEvents}) as a supporting clue: a few minor events happen when placing the phone down, but repeated instability combined with shifting backgrounds confirms cheating.
5. Be honest, fair, and strict — never rubber-stamp an obvious fake or tilt-only recording.
${langInstruction}
Keep verdictSummary and coachTip concise (1 short sentence each).`;

      const promptText = `Target exercise: ${exerciseLabels[exercise]}
On-device counted reps/seconds: ${countedReps}
Session duration: ${Math.round(durationSec)}s
Camera instability events detected (${sensorMode}): ${instabilityEvents}

Audit the chronological keyframes in the attached image and return the strict JSON verification verdict.`;

      const schema = {
        type: 'object',
        properties: {
          isGenuineWorkout: {
            type: 'boolean',
            description: 'True only if the keyframes clearly show the athlete genuinely performing the target exercise with real form.',
          },
          cheatingDetected: {
            type: 'boolean',
            description: 'True if phone tilting, camera shaking, fake/non-exercise poses, empty frame, or standing/sitting cheating is detected.',
          },
          cheatReason: {
            type: 'string',
            description: 'Short explanation of cheating if detected, otherwise empty string.',
          },
          aiEstimatedReps: {
            type: 'integer',
            description: 'Number of distinct genuine rep cycles or valid plank holds clearly evidenced inside the sampled frames (0 if fake).',
          },
          formRating: {
            type: 'integer',
            description: 'Form quality score from 0 to 100 (0 if not genuine).',
          },
          verdictSummary: {
            type: 'string',
            description: 'One short plain-language sentence summarizing the AI audit result.',
          },
          coachTip: {
            type: 'string',
            description: 'One short practical tip for camera setup or exercise technique.',
          },
        },
        required: [
          'isGenuineWorkout',
          'cheatingDetected',
          'cheatReason',
          'aiEstimatedReps',
          'formRating',
          'verdictSummary',
          'coachTip',
        ],
      };

      const callGemini = async () =>
        geminiClient.interactions.create({
          model: 'gemini-helium',
          input: [
            {
              type: 'image',
              mime_type: 'image/jpeg',
              data: cleanBase64,
            },
            {
              type: 'text',
              text: promptText,
            },
          ],
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        });

      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          const interaction = await callGemini();
          const rawJson = interaction.output_text?.trim();
          if (!rawJson) {
            throw new Error('empty_ai_response');
          }
          const parsed = JSON.parse(rawJson) as {
            isGenuineWorkout?: unknown;
            cheatingDetected?: unknown;
            cheatReason?: unknown;
            aiEstimatedReps?: unknown;
            formRating?: unknown;
            verdictSummary?: unknown;
            coachTip?: unknown;
          };
          const verdict = {
            isGenuineWorkout: Boolean(parsed.isGenuineWorkout),
            cheatingDetected: Boolean(parsed.cheatingDetected),
            cheatReason: String(parsed.cheatReason || '').slice(0, 280),
            aiEstimatedReps: Math.max(0, Math.min(1000, Math.round(Number(parsed.aiEstimatedReps ?? 0)))),
            formRating: Math.max(0, Math.min(100, Math.round(Number(parsed.formRating ?? 0)))),
            verdictSummary: String(parsed.verdictSummary || '').slice(0, 320),
            coachTip: String(parsed.coachTip || '').slice(0, 280),
            model: 'gemini-helium',
          };
          res.json({ verdict });
          return;
        } catch (err) {
          lastErr = err;
          const status = (err as { status?: number })?.status;
          if (status === 400 || status === 401 || status === 403 || status === 429) {
            break;
          }
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 450));
          }
        }
      }

      const statusCode = (lastErr as { status?: number })?.status;
      if (statusCode === 429) {
        res.status(429).json({
          error: 'ai_rate_limited',
          message: 'AI verification quota reached. Please try again later.',
        });
        return;
      }
      if (statusCode === 401 || statusCode === 403 || statusCode === 400) {
        res.status(502).json({
          error: 'ai_upstream_error',
          message: 'AI verification service rejected the request. Check GEMINI_API_KEY configuration.',
        });
        return;
      }
      res.status(502).json({
        error: 'ai_verification_failed',
        message: 'AI verification temporarily unavailable.',
      });
    }
  );

  app.get('/api/challenges/community', (_req, res) => {
    res.json({ communityTotals: store.communityTotals });
  });

  app.get('/api/teams/stats', (_req, res) => {
    const byTeam: Record<
      string,
      { teamId: string; totalRating: number; weeklyReps: number; seasonReps: number; memberCount: number }
    > = {};
    const weekKey = getIsoWeekKey();
    const seasonKey = getCurrentSeasonKey();
    for (const athlete of Object.values(store.athletes)) {
      if (!athlete.teamId) continue;
      if (!byTeam[athlete.teamId]) {
        byTeam[athlete.teamId] = {
          teamId: athlete.teamId,
          totalRating: 0,
          weeklyReps: 0,
          seasonReps: 0,
          memberCount: 0,
        };
      }
      byTeam[athlete.teamId].totalRating += athlete.rating;
      byTeam[athlete.teamId].weeklyReps +=
        athlete.weeklyResetKey === weekKey ? athlete.weeklyReps : 0;
      byTeam[athlete.teamId].seasonReps +=
        athlete.seasonResetKey === seasonKey ? (athlete.seasonReps ?? 0) : 0;
      byTeam[athlete.teamId].memberCount += 1;
    }
    res.json({ teamStats: byTeam });
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !hmrDisabled,
        ws: { server },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });
    app.get('/@vite-plugin-pwa/pwa-entry-point-loaded', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send('export default function registerDevSW() {}\n');
    });
    app.get('/dev-sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(
        `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    for (const c of clients) {
      c.navigate(c.url);
    }
  })());
});\n`
      );
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname === '/ws') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (ws) => {
    let authedUid: string | null = null;

    ws.on('message', async (raw) => {
      const now = Date.now();
      const rate = socketRateLimits.get(ws);
      if (!rate || now - rate.windowStart > 1000) {
        socketRateLimits.set(ws, { count: 1, windowStart: now });
      } else {
        rate.count += 1;
        if (rate.count > 20) {
          sendWs(ws, 'error', { code: 'rate_limited' });
          return;
        }
      }

      let msg: { type?: string; payload?: Record<string, unknown> };
      try {
        msg = JSON.parse(raw.toString()) as { type?: string; payload?: Record<string, unknown> };
      } catch {
        return;
      }

      const payload = msg.payload || {};

      if (msg.type === 'auth') {
        const token = typeof payload.token === 'string' ? payload.token : '';
        if (!token) {
          sendWs(ws, 'auth:error', { code: 'missing_token' });
          return;
        }
        try {
          const decoded = await adminAuth.verifyIdToken(token);
          if (!decoded.email_verified) {
            sendWs(ws, 'auth:error', { code: 'email_not_verified' });
            return;
          }
          authedUid = decoded.uid;
          ensureAthleteRecord({
            uid: authedUid,
            username: typeof payload.username === 'string' ? payload.username : undefined,
            displayName: typeof payload.displayName === 'string' ? payload.displayName : undefined,
            photoURL: typeof payload.photoURL === 'string' ? payload.photoURL : undefined,
            isPublic: typeof payload.isPublic === 'boolean' ? payload.isPublic : undefined,
            teamId: typeof payload.teamId === 'string' ? payload.teamId : undefined,
          });
          if (!userSockets.has(authedUid)) {
            userSockets.set(authedUid, new Set());
          }
          userSockets.get(authedUid)!.add(ws);
          sendWs(ws, 'auth:ok', { uid: authedUid });
          broadcastPresence();

          const existingMatchId = userActiveMatch.get(authedUid);
          if (existingMatchId) {
            const room = activeRooms.get(existingMatchId);
            if (room && !room.completedLock) {
              const p = room.player1.uid === authedUid ? room.player1 : room.player2;
              p.connected = true;
              p.disconnectedAt = null;
              if (room.reconnectTimers[authedUid]) {
                clearTimeout(room.reconnectTimers[authedUid]);
                delete room.reconnectTimers[authedUid];
              }
              broadcastRoom(room, 'match:state');
            }
          }
        } catch {
          sendWs(ws, 'auth:error', { code: 'invalid_token' });
        }
        return;
      }

      if (!authedUid) {
        sendWs(ws, 'error', { code: 'not_authenticated' });
        return;
      }

      if (msg.type === 'queue:join') {
        const exercise = String(payload.exercise || '') as ExerciseType;
        const format = String(payload.format || '') as MatchFormat;
        if (
          !['pushups', 'squats', 'situps', 'planks', 'pullups'].includes(exercise) ||
          !['sprint_60', 'endurance_120', 'target_30'].includes(format)
        ) {
          sendWs(ws, 'error', { code: 'invalid_match_params' });
          return;
        }
        if (userActiveMatch.has(authedUid)) {
          const room = activeRooms.get(userActiveMatch.get(authedUid)!);
          if (room) {
            sendWs(ws, 'match:state', serializeRoom(room));
            return;
          }
        }
        removeFromQueue(authedUid);
        const oppIdx = matchmakingQueue.findIndex(
          (q) => q.uid !== authedUid && q.exercise === exercise && q.format === format
        );
        if (oppIdx !== -1) {
          const opponent = matchmakingQueue.splice(oppIdx, 1)[0];
          createMatchRoom({
            player1Uid: opponent.uid,
            player2Uid: authedUid,
            exercise,
            format,
            mode: 'ranked',
          });
        } else {
          matchmakingQueue.push({ uid: authedUid, exercise, format, joinedAt: Date.now() });
          sendWs(ws, 'queue:waiting', { exercise, format, joinedAt: Date.now() });
        }
        return;
      }

      if (msg.type === 'queue:leave') {
        removeFromQueue(authedUid);
        sendWs(ws, 'queue:left', {});
        return;
      }

      if (msg.type === 'invite:send') {
        const toUid = typeof payload.toUid === 'string' ? payload.toUid : '';
        const exercise = String(payload.exercise || 'pushups') as ExerciseType;
        const format = String(payload.format || 'sprint_60') as MatchFormat;
        if (!toUid || toUid === authedUid) return;
        const sender = ensureAthleteRecord({ uid: authedUid });
        const recipient = store.athletes[toUid];
        const inviteId = `inv_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
        const invite: MatchInviteRecord = {
          inviteId,
          fromUid: authedUid,
          fromUsername: sender.username,
          fromDisplayName: sender.displayName,
          toUid,
          toUsername:
            recipient?.username ||
            (typeof payload.toUsername === 'string' ? payload.toUsername.slice(0, 24) : undefined),
          toDisplayName:
            recipient?.displayName ||
            (typeof payload.toDisplayName === 'string'
              ? payload.toDisplayName.slice(0, 48)
              : undefined),
          exercise,
          format,
          status: 'pending',
          matchId: null,
          createdAt: new Date().toISOString(),
          expiresAt: Date.now() + INVITE_TTL_MS,
        };
        store.invites.unshift(invite);
        if (store.invites.length > 200) store.invites = store.invites.slice(0, 200);
        saveStore(store);

        const expiryTimer = setTimeout(() => {
          inviteExpiryTimers.delete(inviteId);
          if (invite.status !== 'pending') return;
          invite.status = 'cancelled';
          saveStore(store);
          sendToUser(invite.fromUid, 'invite:expired', invite);
          sendToUser(invite.toUid, 'invite:expired', invite);
        }, INVITE_TTL_MS);
        inviteExpiryTimers.set(inviteId, expiryTimer);

        sendWs(ws, 'invite:sent', invite);
        sendToUser(toUid, 'invite:received', invite);
        return;
      }

      if (msg.type === 'invite:cancel') {
        const inviteId = typeof payload.inviteId === 'string' ? payload.inviteId : '';
        const invite = store.invites.find((i) => i.inviteId === inviteId && i.fromUid === authedUid);
        if (!invite || invite.status !== 'pending') return;
        clearInviteTimer(inviteId);
        invite.status = 'cancelled';
        saveStore(store);
        sendWs(ws, 'invite:cancelled', invite);
        sendToUser(invite.toUid, 'invite:cancelled', invite);
        return;
      }

      if (msg.type === 'invite:respond') {
        const inviteId = typeof payload.inviteId === 'string' ? payload.inviteId : '';
        const accept = Boolean(payload.accept);
        const invite = store.invites.find((i) => i.inviteId === inviteId && i.toUid === authedUid);
        if (!invite || invite.status !== 'pending') return;
        clearInviteTimer(inviteId);

        if (!accept) {
          invite.status = 'rejected';
          saveStore(store);
          sendToUser(invite.fromUid, 'invite:rejected', invite);
          sendWs(ws, 'invite:rejected', invite);
          return;
        }

        if (userActiveMatch.has(invite.fromUid) || userActiveMatch.has(authedUid)) {
          sendWs(ws, 'error', { code: 'player_already_in_match' });
          return;
        }

        invite.status = 'accepted';
        removeFromQueue(invite.fromUid);
        removeFromQueue(authedUid);
        const room = createMatchRoom({
          player1Uid: invite.fromUid,
          player2Uid: authedUid,
          exercise: invite.exercise,
          format: invite.format,
          mode: 'private',
        });
        invite.matchId = room.matchId;
        saveStore(store);
        return;
      }

      if (msg.type === 'match:ready') {
        const matchId = typeof payload.matchId === 'string' ? payload.matchId : '';
        const room = activeRooms.get(matchId);
        if (!room || room.status !== 'ready_check') return;
        const participant =
          room.player1.uid === authedUid
            ? room.player1
            : room.player2.uid === authedUid
              ? room.player2
              : null;
        if (!participant) return;
        participant.ready = true;

        if (room.player1.ready && room.player2.ready) {
          room.status = 'countdown';
          const startAt = Date.now() + 5000;
          const durationMs = MATCH_FORMATS[room.format].durationSec * 1000;
          room.startAt = startAt;
          room.endsAt = startAt + durationMs;
          broadcastRoom(room, 'match:countdown');

          room.countdownTimer = setTimeout(() => {
            if (room.completedLock) return;
            room.status = 'active';
            broadcastRoom(room, 'match:started');
            room.endTimer = setTimeout(() => {
              finalizeMatch(room, null);
            }, durationMs);
          }, 5000);
        } else {
          broadcastRoom(room, 'match:state');
        }
        return;
      }

      if (msg.type === 'match:rep') {
        const matchId = typeof payload.matchId === 'string' ? payload.matchId : '';
        const room = activeRooms.get(matchId);
        if (!room || room.status !== 'active' || room.completedLock) return;
        const participant =
          room.player1.uid === authedUid
            ? room.player1
            : room.player2.uid === authedUid
              ? room.player2
              : null;
        if (!participant) return;

        const nextReps = Math.round(Number(payload.reps));
        const formScore = Math.min(100, Math.max(0, Math.round(Number(payload.formScore ?? 90))));
        const elapsedSec = room.startAt ? Math.max(1, (Date.now() - room.startAt) / 1000) : 1;

        const validation = validateRepSubmission({
          exercise: room.exercise,
          previousReps: participant.verifiedReps,
          nextReps,
          elapsedSec,
        });

        if (!validation.valid) {
          participant.suspiciousFlags += 1;
          sendWs(ws, 'match:validation_warning', { reason: validation.reason });
          return;
        }

        participant.verifiedReps = nextReps;
        participant.avgFormScore = Math.round(participant.avgFormScore * 0.7 + formScore * 0.3);
        broadcastRoom(room, 'match:state');

        const targetReps = MATCH_FORMATS[room.format].targetReps;
        if (targetReps !== null && nextReps >= targetReps) {
          finalizeMatch(room, null);
        }
        return;
      }

      if (msg.type === 'match:forfeit') {
        const matchId = typeof payload.matchId === 'string' ? payload.matchId : '';
        const room = activeRooms.get(matchId);
        if (!room || room.completedLock) return;
        if (room.player1.uid !== authedUid && room.player2.uid !== authedUid) return;
        if (room.status !== 'active') {
          cancelMatchRoom(room, 'cancelled', authedUid);
          return;
        }
        finalizeMatch(room, authedUid);
      }
    });

    ws.on('close', () => {
      if (!authedUid) return;
      const uid = authedUid;
      const set = userSockets.get(uid);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          userSockets.delete(uid);
          removeFromQueue(uid);
          const matchId = userActiveMatch.get(uid);
          if (matchId) {
            const room = activeRooms.get(matchId);
            if (room && !room.completedLock) {
              const p = room.player1.uid === uid ? room.player1 : room.player2;
              p.connected = false;
              p.disconnectedAt = Date.now();
              broadcastRoom(room, 'match:state');
              room.reconnectTimers[uid] = setTimeout(() => {
                if (!p.connected && !room.completedLock) {
                  if (room.status !== 'active') {
                    cancelMatchRoom(room, 'opponent_left', uid);
                  } else {
                    finalizeMatch(room, uid);
                  }
                }
              }, 20_000);
            }
          }
        }
      }
      broadcastPresence();
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PUSH-UP DUEL server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
