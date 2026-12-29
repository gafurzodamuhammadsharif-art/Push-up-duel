import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteUser,
  onAuthStateChanged,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import { TRANSLATIONS, type Language, type TranslationDictionary } from '../i18n/translations';
import {
  calculateLevelFromXp,
  SAFE_CHALLENGES,
  type ExerciseType,
  type MatchFormat,
} from '../lib/competition';
import {
  auth,
  db,
  handleFirestoreError,
  handleFirestoreReadError,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  applyThemeToDocument,
  isValidAppTheme,
  readStoredTheme,
  writeStoredTheme,
  type AppThemeId,
} from '../lib/themes';
import {
  readRecentAccounts,
  removeRecentAccount,
  saveAccountSwitchHint,
  upsertRecentAccount,
  type RecentAccountEntry,
} from '../lib/accountSwitcher';
import { googleProvider } from '../lib/firebase';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  buildGuestOfflineProfile,
  enqueueOfflineSession,
  getBrowserStorage,
  getPendingSyncForUser,
  loadCachedAccountSnapshot,
  loadGuestOfflineSessions,
  markPendingSessionError,
  markPendingSessionSynced,
  mergeSessionsWithOffline,
  pendingToTrainingSessionDoc,
  saveCachedAccountSnapshot,
  type OfflineCachedAccountSnapshot,
} from '../lib/offlineStore';
import {
  readDailyGoalPreference,
  readReminderPreferences,
  readSoundPreference,
  writeDailyGoalPreference,
  writeReminderPreferences,
  writeSoundPreference,
} from '../lib/soundEffects';
import type {
  ActiveMatchRoom,
  AgeGroup,
  AthleteRating,
  ChallengeProgressDoc,
  CompetitionEventOverview,
  CompletedMatchRecord,
  ExerciseRecordDoc,
  FriendRequestDoc,
  FriendsNavIntent,
  FriendsTab,
  FriendshipDoc,
  InviteOutcome,
  MatchInviteRecord,
  NavSection,
  NotificationDoc,
  PrivacyLevel,
  ProfileNavIntent,
  ProfileSection,
  PublicAthleteProfileView,
  RankingsNavIntent,
  RankingsTab,
  TeamDoc,
  TeamMemberDoc,
  TrainingSessionDoc,
  UserProfile,
} from '../types/app';
import type { WorkoutModeId } from '../lib/competition';

export type OfflineModeState = 'none' | 'cached_account' | 'guest_offline';

interface AppContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  theme: AppThemeId;
  setAccountTheme: (theme: AppThemeId) => Promise<void>;
  recentAccounts: RecentAccountEntry[];
  switchToAccount: (entry: RecentAccountEntry) => Promise<void>;
  startAddAccount: () => Promise<void>;
  forgetRecentAccount: (uid: string) => void;
  t: TranslationDictionary;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  friendsNavIntent: FriendsNavIntent | null;
  rankingsNavIntent: RankingsNavIntent | null;
  profileNavIntent: ProfileNavIntent | null;
  openFriendsSection: (
    tab: FriendsTab,
    options?: { focusCreateTeam?: boolean; standaloneGuilds?: boolean; returnTo?: NavSection }
  ) => void;
  openRankingsTab: (tab: RankingsTab) => void;
  openProfileSection: (section: ProfileSection) => void;
  selectedTrainingExercise: ExerciseType;
  setSelectedTrainingExercise: (ex: ExerciseType) => void;
  selectedCatalogItemId: string;
  setSelectedCatalogItemId: (id: string) => void;
  selectedTrainingMode: WorkoutModeId;
  setSelectedTrainingMode: (mode: WorkoutModeId) => void;
  startTrainingFor: (ex: ExerciseType, catalogId?: string, mode?: WorkoutModeId) => void;
  autoLaunchTraining: boolean;
  consumeAutoLaunchTraining: () => void;
  startQuickMatch: (ex?: ExerciseType, format?: MatchFormat) => void;
  authReady: boolean;
  isOnline: boolean;
  offlineMode: OfflineModeState;
  hasCachedAccount: boolean;
  cachedAccountMeta: { displayName: string; username: string } | null;
  pendingSyncCount: number;
  syncStatusNotice: 'idle' | 'syncing' | 'synced';
  enterCachedOfflineMode: () => boolean;
  enterGuestOfflineMode: () => void;
  exitOfflineMode: () => void;
  competitionEvents: CompetitionEventOverview[];
  levelUpEvent: { from: number; to: number } | null;
  dismissLevelUpEvent: () => void;
  newCollectibles: string[];
  dismissNewCollectibles: () => void;
  equipCollectible: (collectibleId: string | null) => Promise<void>;
  fetchPublicAthleteProfile: (
    uid: string
  ) => Promise<{ ok: true; athlete: PublicAthleteProfileView } | { ok: false; error: string }>;
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  athleteRating: AthleteRating | null;
  trainingSessions: TrainingSessionDoc[];
  exerciseRecords: ExerciseRecordDoc[];
  matchHistory: CompletedMatchRecord[];
  friendRequestsIncoming: FriendRequestDoc[];
  friendRequestsOutgoing: FriendRequestDoc[];
  friendships: FriendshipDoc[];
  blockedUids: string[];
  notifications: NotificationDoc[];
  challengeProgress: Record<string, ChallengeProgressDoc>;
  communityTotals: Record<ExerciseType, number>;
  teams: TeamDoc[];
  myTeam: TeamDoc | null;
  teamStats: Record<string, { teamId: string; totalRating: number; weeklyReps: number; memberCount: number }>;
  myTeamMembers: TeamMemberDoc[];
  globalLeaderboard: AthleteRating[];
  weeklyLeaderboard: AthleteRating[];
  friendsLeaderboard: AthleteRating[];
  wsConnected: boolean;
  onlineCount: number;
  onlineUids: string[];
  queueWaiting: { exercise: ExerciseType; format: MatchFormat; joinedAt: number } | null;
  activeMatch: ActiveMatchRoom | null;
  completedMatch: CompletedMatchRecord | null;
  incomingInvites: MatchInviteRecord[];
  outgoingInvite: MatchInviteRecord | null;
  inviteOutcome: InviteOutcome | null;
  validationWarning: string | null;
  signOut: () => Promise<void>;
  refreshUserFromAuth: () => Promise<void>;
  createAthleteProfile: (input: {
    username: string;
    displayName: string;
    ageGroup: AgeGroup;
  }) => Promise<{ ok: boolean; error?: 'taken' | 'invalid' | 'unknown' }>;
  saveTrainingSession: (input: {
    exercise: ExerciseType;
    mode: 'camera_verified';
    workoutMode?: WorkoutModeId;
    reps: number;
    durationSec: number;
    avgFormScore: number;
    notes?: string;
  }) => Promise<{
    earnedXp?: number;
    levelUpFrom?: number | null;
    levelUpTo?: number | null;
    newlyUnlockedCollectibles?: string[];
  } | void>;
  updatePrivacyAndLang: (input: {
    displayName: string;
    privacyProfile: PrivacyLevel;
    privacyActivity: PrivacyLevel;
    preferredLang: Language;
  }) => Promise<void>;
  updateProfilePhoto: (photoURL: string) => Promise<void>;
  searchUserByUsername: (username: string) => Promise<UserProfile | null>;
  sendFriendRequest: (target: Pick<UserProfile, 'uid' | 'username' | 'displayName'>) => Promise<void>;
  respondFriendRequest: (req: FriendRequestDoc, accept: boolean) => Promise<void>;
  cancelFriendRequest: (requestId: string) => Promise<void>;
  removeFriendship: (friendship: FriendshipDoc) => Promise<void>;
  blockUser: (targetUid: string) => Promise<void>;
  submitReport: (targetUid: string, reason: 'suspicious_reps' | 'harassment' | 'impersonation' | 'other', details: string) => Promise<void>;
  createTeam: (input: { name: string; tag: string; description: string; photoURL?: string; isOpen: boolean }) => Promise<{ ok: boolean; error?: 'invalid_name' | 'invalid_tag' | 'unknown' }>;
  joinTeam: (team: TeamDoc) => Promise<void>;
  leaveTeam: () => Promise<void>;
  hasMoreTrainingSessions: boolean;
  loadingMoreTrainingSessions: boolean;
  loadMoreTrainingSessions: () => Promise<void>;
  hasMoreNotifications: boolean;
  loadingMoreNotifications: boolean;
  loadMoreNotifications: () => Promise<void>;
  hasMoreTeams: boolean;
  loadingMoreTeams: boolean;
  loadMoreTeams: () => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  refreshServerData: () => Promise<void>;
  joinMatchmaking: (exercise: ExerciseType, format: MatchFormat) => void;
  leaveMatchmaking: () => void;
  sendMatchInvite: (
    toUid: string,
    exercise: ExerciseType,
    format: MatchFormat,
    targetMeta?: { username?: string; displayName?: string }
  ) => void;
  respondMatchInvite: (inviteId: string, accept: boolean) => void;
  cancelMatchInvite: (inviteId: string) => void;
  clearInviteOutcome: () => void;
  confirmMatchReady: (matchId: string) => void;
  sendMatchRep: (matchId: string, reps: number, formScore: number) => void;
  forfeitMatch: (matchId: string) => void;
  clearCompletedMatch: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
  dailyGoalReps: number;
  setDailyGoalReps: (reps: number) => void;
  reminderEnabled: boolean;
  reminderTime: string;
  setReminderPreference: (enabled: boolean, time: string) => void;
  deleteAthleteAccount: () => Promise<{ ok: boolean; error?: 'reauth_required' | 'unknown' }>;
}

const AppContext = createContext<AppContextValue | null>(null);

function tsToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'object' && val !== null && 'toMillis' in val) {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function deriveLocalExerciseRecords(
  uid: string,
  sessions: TrainingSessionDoc[]
): ExerciseRecordDoc[] {
  const map = new Map<ExerciseType, ExerciseRecordDoc>();
  for (const s of sessions) {
    const prev = map.get(s.exercise) || {
      id: `${uid}_${s.exercise}`,
      uid,
      exercise: s.exercise,
      bestVerifiedReps: 0,
      bestDurationSec: 0,
      totalVerifiedReps: 0,
      totalManualReps: 0,
    };
    const isVerified = s.verified;
    map.set(s.exercise, {
      ...prev,
      bestVerifiedReps: isVerified ? Math.max(prev.bestVerifiedReps, s.reps) : prev.bestVerifiedReps,
      bestDurationSec: Math.max(prev.bestDurationSec, s.durationSec),
      totalVerifiedReps: prev.totalVerifiedReps + (isVerified ? s.reps : 0),
      totalManualReps: prev.totalManualReps + (!isVerified ? s.reps : 0),
    });
  }
  return Array.from(map.values());
}

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem('replegends_lang');
    if (saved === 'ru' || saved === 'en' || saved === 'tg') return saved;
  } catch {
    // ignore storage failures
  }
  return 'ru';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [theme, setThemeState] = useState<AppThemeId>(() => readStoredTheme());
  const [recentAccounts, setRecentAccounts] = useState<RecentAccountEntry[]>(() =>
    readRecentAccounts()
  );
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const navIntentSeqRef = useRef(0);
  const [friendsNavIntent, setFriendsNavIntent] = useState<FriendsNavIntent | null>(null);
  const [rankingsNavIntent, setRankingsNavIntent] = useState<RankingsNavIntent | null>(null);
  const [profileNavIntent, setProfileNavIntent] = useState<ProfileNavIntent | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [offlineMode, setOfflineMode] = useState<OfflineModeState>('none');
  const [cachedSnapshot, setCachedSnapshot] = useState<OfflineCachedAccountSnapshot | null>(() =>
    loadCachedAccountSnapshot(getBrowserStorage())
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncStatusNotice, setSyncStatusNotice] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const [selectedCatalogItemId, setSelectedCatalogItemId] = useState<string>('pushups');
  const [selectedTrainingMode, setSelectedTrainingMode] = useState<WorkoutModeId>('standard');
  const [autoLaunchTraining, setAutoLaunchTraining] = useState(false);
  const [competitionEvents, setCompetitionEvents] = useState<CompetitionEventOverview[]>([]);
  const [levelUpEvent, setLevelUpEvent] = useState<{ from: number; to: number } | null>(null);
  const [newCollectibles, setNewCollectibles] = useState<string[]>([]);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [athleteRating, setAthleteRating] = useState<AthleteRating | null>(null);

  const [liveTrainingSessions, setLiveTrainingSessions] = useState<TrainingSessionDoc[]>([]);
  const [olderTrainingSessions, setOlderTrainingSessions] = useState<TrainingSessionDoc[]>([]);
  const [hasMoreTrainingSessions, setHasMoreTrainingSessions] = useState(false);
  const [loadingMoreTrainingSessions, setLoadingMoreTrainingSessions] = useState(false);
  const [guestSessions, setGuestSessions] = useState<TrainingSessionDoc[]>(() =>
    loadGuestOfflineSessions(getBrowserStorage()).map(pendingToTrainingSessionDoc)
  );
  const [exerciseRecords, setExerciseRecords] = useState<ExerciseRecordDoc[]>([]);
  const [matchHistory, setMatchHistory] = useState<CompletedMatchRecord[]>([]);
  const [friendRequestsIncoming, setFriendRequestsIncoming] = useState<FriendRequestDoc[]>([]);
  const [friendRequestsOutgoing, setFriendRequestsOutgoing] = useState<FriendRequestDoc[]>([]);
  const [friendshipsA, setFriendshipsA] = useState<FriendshipDoc[]>([]);
  const [friendshipsB, setFriendshipsB] = useState<FriendshipDoc[]>([]);
  const [blockedUids, setBlockedUids] = useState<string[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<NotificationDoc[]>([]);
  const [olderNotifications, setOlderNotifications] = useState<NotificationDoc[]>([]);
  const [hasMoreNotifications, setHasMoreNotifications] = useState(false);
  const [loadingMoreNotifications, setLoadingMoreNotifications] = useState(false);
  const [challengeProgress, setChallengeProgress] = useState<Record<string, ChallengeProgressDoc>>({});
  const [selectedTrainingExercise, setSelectedTrainingExercise] = useState<ExerciseType>('pushups');
  const [communityTotals, setCommunityTotals] = useState<Record<ExerciseType, number>>({
    pushups: 0,
    squats: 0,
    situps: 0,
    planks: 0,
    pullups: 0,
  });
  const [teams, setTeams] = useState<TeamDoc[]>([]);
  const [hasMoreTeams, setHasMoreTeams] = useState(false);
  const [loadingMoreTeams, setLoadingMoreTeams] = useState(false);
  const [myTeam, setMyTeam] = useState<TeamDoc | null>(null);
  const [teamStats, setTeamStats] = useState<
    Record<string, { teamId: string; totalRating: number; weeklyReps: number; memberCount: number }>
  >({});
  const [myTeamMembers, setMyTeamMembers] = useState<TeamMemberDoc[]>([]);
  const [globalLeaderboard, setGlobalLeaderboard] = useState<AthleteRating[]>([]);
  const [weeklyLeaderboard, setWeeklyLeaderboard] = useState<AthleteRating[]>([]);
  const [friendsLeaderboard, setFriendsLeaderboard] = useState<AthleteRating[]>([]);

  const [wsConnected, setWsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [onlineUids, setOnlineUids] = useState<string[]>([]);
  const [queueWaiting, setQueueWaiting] = useState<{
    exercise: ExerciseType;
    format: MatchFormat;
    joinedAt: number;
  } | null>(null);
  const [activeMatch, setActiveMatch] = useState<ActiveMatchRoom | null>(null);
  const [completedMatch, setCompletedMatch] = useState<CompletedMatchRecord | null>(null);
  const [incomingInvites, setIncomingInvites] = useState<MatchInviteRecord[]>([]);
  const [outgoingInvite, setOutgoingInvite] = useState<MatchInviteRecord | null>(null);
  const [inviteOutcome, setInviteOutcome] = useState<InviteOutcome | null>(null);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(readSoundPreference);
  const [dailyGoalReps, setDailyGoalRepsState] = useState<number>(readDailyGoalPreference);
  const [reminderPref, setReminderPrefState] = useState<{ enabled: boolean; time: string }>(
    readReminderPreferences
  );

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const leaderboardRefreshTimerRef = useRef<number | null>(null);
  const lastFocusRefreshRef = useRef<number>(0);
  const [friendsRefreshSeq, setFriendsRefreshSeq] = useState(0);
  const offlineModeRef = useRef<OfflineModeState>('none');
  offlineModeRef.current = offlineMode;
  const cachedSnapshotRef = useRef<OfflineCachedAccountSnapshot | null>(cachedSnapshot);
  cachedSnapshotRef.current = cachedSnapshot;
  const languageRef = useRef<Language>(language);
  languageRef.current = language;
  const profileRef = useRef<UserProfile | null>(profile);
  profileRef.current = profile;
  const exerciseRecordsRef = useRef<ExerciseRecordDoc[]>(exerciseRecords);
  exerciseRecordsRef.current = exerciseRecords;
  const lastCachedSignatureRef = useRef<string | null>(null);
  const syncingQueueRef = useRef(false);
  const lastTrainingDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const lastNotificationDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);
  const lastTeamDocRef = useRef<QueryDocumentSnapshot<DocumentData> | null>(null);

  const remoteTrainingSessions = useMemo(() => {
    if (olderTrainingSessions.length === 0) return liveTrainingSessions;
    const seen = new Set(liveTrainingSessions.map((s) => s.id));
    return [...liveTrainingSessions, ...olderTrainingSessions.filter((s) => !seen.has(s.id))];
  }, [liveTrainingSessions, olderTrainingSessions]);

  const notifications = useMemo(() => {
    if (olderNotifications.length === 0) return liveNotifications;
    const seen = new Set(liveNotifications.map((n) => n.id));
    return [...liveNotifications, ...olderNotifications.filter((n) => !seen.has(n.id))];
  }, [liveNotifications, olderNotifications]);

  const t = TRANSLATIONS[language];

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setSoundEnabledState(enabled);
    writeSoundPreference(enabled);
  }, []);

  const setDailyGoalReps = useCallback((reps: number) => {
    const safe = Math.max(10, Math.min(500, Math.round(reps)));
    setDailyGoalRepsState(safe);
    writeDailyGoalPreference(safe);
  }, []);

  const setReminderPreference = useCallback((enabled: boolean, time: string) => {
    setReminderPrefState({ enabled, time });
    writeReminderPreferences(enabled, time);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('replegends_lang', lang);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    void testFirestoreConnection();
    const handleOnline = () => {
      void testFirestoreConnection();
    };
    window.addEventListener('online', handleOnline);
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setOfflineMode((prev) => (prev === 'guest_offline' ? 'none' : prev));
      } else if (offlineModeRef.current === 'none') {
        setProfile(null);
        setProfileLoading(false);
        setAthleteRating(null);
      }
    });
    return () => {
      window.removeEventListener('online', handleOnline);
      unsub();
    };
  }, []);

  const refreshUserFromAuth = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser(auth.currentUser);
  }, []);

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const user = auth.currentUser;
      const headers = new Headers(init?.headers || {});
      if (user) {
        const token = await user.getIdToken();
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    []
  );

  const friendships = useMemo(() => {
    const map = new Map<string, FriendshipDoc>();
    for (const f of [...friendshipsA, ...friendshipsB]) {
      map.set(f.id, f);
    }
    return Array.from(map.values()).filter((f) => !blockedUids.includes(f.friendUid));
  }, [friendshipsA, friendshipsB, blockedUids]);

  const refreshServerData = useCallback(async () => {
    try {
      const [globalRes, weeklyRes, communityRes, teamsRes, eventsRes] = await Promise.all([
        authFetch('/api/leaderboards?scope=global'),
        authFetch('/api/leaderboards?scope=weekly'),
        fetch('/api/challenges/community'),
        fetch('/api/teams/stats'),
        fetch('/api/competitions/overview'),
      ]);
      let serverGlobalEntries: AthleteRating[] = [];
      if (globalRes.ok) {
        const data = (await globalRes.json()) as { entries: AthleteRating[] };
        serverGlobalEntries = data.entries || [];
      }
      // Merge persistent public athletes from Firestore so inactive players stay visible after server restarts
      if (auth.currentUser) {
        try {
          const [ratingsSnap, usersSnap] = await Promise.all([
            getDocs(query(collection(db, 'competitiveRatings'), where('isPublic', '==', true), limit(50))),
            getDocs(query(collection(db, 'users'), where('privacyProfile', '==', 'public'), limit(50))),
          ]);
          const userMetaByUid = new Map<string, Partial<UserProfile>>();
          for (const d of usersSnap.docs) {
            userMetaByUid.set(d.id, d.data() as UserProfile);
          }
          const deriveXpAndLevel = (
            serverEntry: { xp?: number; level?: number; verifiedSessions?: number } | undefined,
            uMeta: Partial<UserProfile> | undefined
          ) => {
            const verifiedRepsTotal = Math.max(0, Number(uMeta?.verifiedReps ?? 0));
            const fallbackXp = verifiedRepsTotal * 10;
            const xp = Math.max(Number(serverEntry?.xp ?? 0), fallbackXp);
            const level = Math.max(
              Number(serverEntry?.level ?? 1),
              calculateLevelFromXp(xp).level
            );
            const verifiedSessions = Math.max(
              Number(serverEntry?.verifiedSessions ?? 0),
              Number(uMeta?.totalSessions ?? 0)
            );
            return { xp, level, verifiedSessions };
          };
          const mergedMap = new Map<string, AthleteRating>();
          for (const entry of serverGlobalEntries) {
            const uMeta = userMetaByUid.get(entry.uid);
            const { xp, level, verifiedSessions } = deriveXpAndLevel(entry, uMeta);
            mergedMap.set(entry.uid, {
              ...entry,
              xp,
              level,
              verifiedSessions,
              photoURL: entry.photoURL || uMeta?.photoURL || '',
              displayName: entry.displayName || uMeta?.displayName || entry.username,
            });
          }
          for (const d of ratingsSnap.docs) {
            if (mergedMap.has(d.id)) continue;
            const r = d.data() as Record<string, unknown>;
            const uMeta = userMetaByUid.get(d.id);
            const username = String(r.username || uMeta?.username || 'athlete');
            const { xp, level, verifiedSessions } = deriveXpAndLevel(undefined, uMeta);
            mergedMap.set(d.id, {
              uid: d.id,
              username,
              displayName: String(r.displayName || uMeta?.displayName || username),
              photoURL: String(uMeta?.photoURL || ''),
              isPublic: true,
              rating: Number(r.rating ?? 1000),
              league: (r.league as AthleteRating['league']) || 'Bronze',
              wins: Number(r.wins ?? 0),
              losses: Number(r.losses ?? 0),
              draws: Number(r.draws ?? 0),
              matchesPlayed: Number(r.matchesPlayed ?? 0),
              peakRating: Number(r.peakRating ?? r.rating ?? 1000),
              weeklyReps: 0,
              xp,
              level,
              verifiedSessions,
              equippedCollectible: uMeta?.equippedCollectible ?? null,
            });
          }
          for (const [uid, uMeta] of userMetaByUid.entries()) {
            if (mergedMap.has(uid)) continue;
            const username = String(uMeta.username || 'athlete');
            const { xp, level, verifiedSessions } = deriveXpAndLevel(undefined, uMeta);
            mergedMap.set(uid, {
              uid,
              username,
              displayName: String(uMeta.displayName || username),
              photoURL: String(uMeta.photoURL || ''),
              isPublic: true,
              rating: 1000,
              league: 'Bronze',
              wins: 0,
              losses: 0,
              draws: 0,
              matchesPlayed: 0,
              peakRating: 1000,
              weeklyReps: 0,
              xp,
              level,
              verifiedSessions,
              equippedCollectible: uMeta.equippedCollectible ?? null,
            });
          }
          const mergedGlobal = Array.from(mergedMap.values()).sort(
            (a, b) => b.rating - a.rating || b.wins - a.wins
          );
          setGlobalLeaderboard(mergedGlobal);
        } catch {
          setGlobalLeaderboard(serverGlobalEntries);
        }
      } else {
        setGlobalLeaderboard(serverGlobalEntries);
      }
      setFriendsRefreshSeq((s) => s + 1);
      if (weeklyRes.ok) {
        const data = (await weeklyRes.json()) as { entries: AthleteRating[] };
        setWeeklyLeaderboard(data.entries || []);
      }
      if (communityRes.ok) {
        const data = (await communityRes.json()) as { communityTotals: Record<ExerciseType, number> };
        if (data.communityTotals) setCommunityTotals(data.communityTotals);
      }
      if (teamsRes.ok) {
        const data = (await teamsRes.json()) as {
          teamStats: Record<string, { teamId: string; totalRating: number; weeklyReps: number; memberCount: number }>;
        };
        setTeamStats(data.teamStats || {});
      }
      if (eventsRes.ok) {
        const data = (await eventsRes.json()) as { events: CompetitionEventOverview[] };
        setCompetitionEvents(Array.isArray(data.events) ? data.events : []);
      }

      if (auth.currentUser?.emailVerified) {
        const [meRes, histRes, invRes] = await Promise.all([
          authFetch('/api/athletes/me'),
          authFetch('/api/matches/history'),
          authFetch('/api/invites'),
        ]);
        if (meRes.ok) {
          const d = (await meRes.json()) as { athlete: AthleteRating };
          setAthleteRating(d.athlete);
        }
        if (histRes.ok) {
          const d = (await histRes.json()) as { matches: CompletedMatchRecord[] };
          setMatchHistory(d.matches || []);
        }
        if (invRes.ok) {
          const d = (await invRes.json()) as {
            incoming: MatchInviteRecord[];
            outgoing?: MatchInviteRecord[];
          };
          setIncomingInvites(d.incoming || []);
          setOutgoingInvite(d.outgoing?.[0] ?? null);
        }
      }
    } catch {
      // Offline or transient error handled gracefully
    }
  }, [authFetch]);

  const activeUid = profile?.uid || firebaseUser?.uid || null;
  const trainingSessions = useMemo(() => {
    if (offlineMode === 'guest_offline') {
      return guestSessions;
    }
    const storage = getBrowserStorage();
    const pending = activeUid ? getPendingSyncForUser(storage, activeUid) : [];
    return mergeSessionsWithOffline(remoteTrainingSessions, pending);
  }, [offlineMode, guestSessions, activeUid, remoteTrainingSessions, pendingSyncCount]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;
    setProfileLoading(true);
    const profileRef = doc(db, 'users', uid);

    const unsub = onSnapshot(
      profileRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.preferredLang && data.preferredLang !== languageRef.current) {
            setLanguage(data.preferredLang);
          }
          if (isValidAppTheme(data.preferredTheme)) {
            setThemeState(data.preferredTheme);
            writeStoredTheme(data.preferredTheme, uid);
            applyThemeToDocument(data.preferredTheme);
          } else {
            const fallback = readStoredTheme(uid);
            setThemeState(fallback);
            applyThemeToDocument(fallback);
          }
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (err) => {
        setProfileLoading(false);
        handleFirestoreReadError(err, OperationType.GET, `users/${uid}`);
      }
    );
    return unsub;
  }, [authReady, firebaseUser?.uid, setLanguage]);

  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !profile) return;
    const uid = firebaseUser.uid;

    void authFetch('/api/athletes/sync', {
      method: 'POST',
      body: JSON.stringify({
        username: profile.username,
        displayName: profile.displayName,
        photoURL: profile.photoURL || '',
        isPublic: profile.privacyProfile === 'public' && profile.ageGroup === 'adult',
        teamId: profile.teamId || '',
      }),
    }).then(() => refreshServerData());

    const unsubs: (() => void)[] = [];

    const TRAINING_PAGE_SIZE = 20;
    const NOTIFICATIONS_PAGE_SIZE = 15;
    const TEAMS_PAGE_SIZE = 8;

    const mapTrainingDoc = (d: QueryDocumentSnapshot<DocumentData>): TrainingSessionDoc => {
      const raw = d.data();
      return {
        id: d.id,
        uid: raw.uid,
        exercise: raw.exercise,
        mode: raw.mode,
        verified: raw.verified,
        syncStatus: 'synced',
        reps: raw.reps,
        durationSec: raw.durationSec,
        avgFormScore: raw.avgFormScore,
        notes: raw.notes,
        createdAtMs: tsToMs(raw.createdAt),
      } as TrainingSessionDoc;
    };

    const mapNotificationDoc = (d: QueryDocumentSnapshot<DocumentData>): NotificationDoc => {
      const raw = d.data();
      return {
        id: d.id,
        uid: raw.uid,
        type: raw.type,
        title: raw.title,
        body: raw.body,
        refId: raw.refId,
        read: raw.read,
        createdAtMs: tsToMs(raw.createdAt),
      } as NotificationDoc;
    };

    // Reset pagination cursors on account switch
    lastTrainingDocRef.current = null;
    lastNotificationDocRef.current = null;
    lastTeamDocRef.current = null;
    setOlderTrainingSessions([]);
    setOlderNotifications([]);

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'trainingSessions'),
          where('uid', '==', uid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(TRAINING_PAGE_SIZE)
        ),
        (snap) => {
          setLiveTrainingSessions(snap.docs.map(mapTrainingDoc));
          if (!lastTrainingDocRef.current) {
            lastTrainingDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreTrainingSessions(snap.docs.length === TRAINING_PAGE_SIZE);
          }
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'trainingSessions')
      )
    );

    // Exactly 5 supported exercises exist in EXERCISE_ORDER
    unsubs.push(
      onSnapshot(
        query(collection(db, 'exerciseRecords'), where('uid', '==', uid), limit(5)),
        (snap) => {
          setExerciseRecords(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExerciseRecordDoc, 'id'>) }))
          );
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'exerciseRecords')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendRequests'), where('toUid', '==', uid), where('status', '==', 'pending'), limit(20)),
        (snap) => {
          setFriendRequestsIncoming(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
          );
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'friendRequests/incoming')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendRequests'), where('fromUid', '==', uid), where('status', '==', 'pending'), limit(20)),
        (snap) => {
          setFriendRequestsOutgoing(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
          );
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'friendRequests/outgoing')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendships'), where('userA', '==', uid), limit(25)),
        (snap) => {
          setFriendshipsA(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                userA: raw.userA,
                userB: raw.userB,
                userAUsername: raw.userAUsername,
                userBUsername: raw.userBUsername,
                friendUid: raw.userB,
                friendUsername: raw.userBUsername,
              };
            })
          );
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'friendships/A')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendships'), where('userB', '==', uid), limit(25)),
        (snap) => {
          setFriendshipsB(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                userA: raw.userA,
                userB: raw.userB,
                userAUsername: raw.userAUsername,
                userBUsername: raw.userBUsername,
                friendUid: raw.userA,
                friendUsername: raw.userAUsername,
              };
            })
          );
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'friendships/B')
      )
    );

    // One-time bounded read instead of permanent real-time listener (rarely changes)
    void getDocs(query(collection(db, 'blocks'), where('blockerUid', '==', uid), limit(50)))
      .then((snap) => {
        setBlockedUids(snap.docs.map((d) => String(d.data().blockedUid)));
      })
      .catch((err) => handleFirestoreReadError(err, OperationType.LIST, 'blocks'));

    unsubs.push(
      onSnapshot(
        query(
          collection(db, 'notifications'),
          where('uid', '==', uid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(NOTIFICATIONS_PAGE_SIZE)
        ),
        (snap) => {
          setLiveNotifications(snap.docs.map(mapNotificationDoc));
          if (!lastNotificationDocRef.current) {
            lastNotificationDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
            setHasMoreNotifications(snap.docs.length === NOTIFICATIONS_PAGE_SIZE);
          }
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'notifications')
      )
    );

    // Bound tightly to the exact number of SAFE_CHALLENGES (7)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'challengeProgress'), where('uid', '==', uid), limit(SAFE_CHALLENGES.length)),
        (snap) => {
          const next: Record<string, ChallengeProgressDoc> = {};
          for (const d of snap.docs) {
            const data = d.data() as Omit<ChallengeProgressDoc, 'id'>;
            next[data.challengeId] = { id: d.id, ...data };
          }
          setChallengeProgress(next);
        },
        (err) => handleFirestoreReadError(err, OperationType.LIST, 'challengeProgress')
      )
    );

    // One-time paginated read for open teams (avoids a permanent listener across all screens)
    void getDocs(
      query(
        collection(db, 'teams'),
        where('isOpen', '==', true),
        orderBy('createdAt', 'desc'),
        orderBy(documentId(), 'desc'),
        limit(TEAMS_PAGE_SIZE)
      )
    )
      .then((snap) => {
        setTeams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamDoc, 'id'>) })));
        lastTeamDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
        setHasMoreTeams(snap.docs.length === TEAMS_PAGE_SIZE);
      })
      .catch((err) => handleFirestoreReadError(err, OperationType.LIST, 'teams'));

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, profile?.username]);

  const refreshMyTeam = useCallback(async (teamId: string | undefined) => {
    if (!teamId || !auth.currentUser?.emailVerified) {
      setMyTeam(null);
      setMyTeamMembers([]);
      return;
    }
    try {
      const [teamSnap, membersSnap] = await Promise.all([
        getDoc(doc(db, 'teams', teamId)),
        getDocs(query(collection(db, 'teamMembers'), where('teamId', '==', teamId), limit(30))),
      ]);
      setMyTeam(
        teamSnap.exists() ? { id: teamSnap.id, ...(teamSnap.data() as Omit<TeamDoc, 'id'>) } : null
      );
      setMyTeamMembers(
        membersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamMemberDoc, 'id'>) }))
      );
    } catch (err) {
      handleFirestoreReadError(err, OperationType.GET, `teams/${teamId}`);
    }
  }, []);

  const refreshTeamsList = useCallback(async () => {
    if (!auth.currentUser?.emailVerified) return;
    try {
      const snap = await getDocs(
        query(
          collection(db, 'teams'),
          where('isOpen', '==', true),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(8)
        )
      );
      setTeams(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamDoc, 'id'>) })));
      lastTeamDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreTeams(snap.docs.length === 8);
    } catch (err) {
      handleFirestoreReadError(err, OperationType.LIST, 'teams');
    }
  }, []);

  useEffect(() => {
    void refreshMyTeam(profile?.teamId);
  }, [profile?.teamId, firebaseUser?.emailVerified, refreshMyTeam]);

  const loadMoreTrainingSessions = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    const cursor = lastTrainingDocRef.current;
    if (!uid || !cursor || loadingMoreTrainingSessions || !hasMoreTrainingSessions) return;
    setLoadingMoreTrainingSessions(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'trainingSessions'),
          where('uid', '==', uid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursor),
          limit(20)
        )
      );
      const next = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          uid: raw.uid,
          exercise: raw.exercise,
          mode: raw.mode,
          verified: raw.verified,
          syncStatus: 'synced',
          reps: raw.reps,
          durationSec: raw.durationSec,
          avgFormScore: raw.avgFormScore,
          notes: raw.notes,
          createdAtMs: tsToMs(raw.createdAt),
        } as TrainingSessionDoc;
      });
      setOlderTrainingSessions((prev) => {
        const seen = new Set(prev.map((s) => s.id));
        return [...prev, ...next.filter((s) => !seen.has(s.id))];
      });
      lastTrainingDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreTrainingSessions(snap.docs.length === 20);
    } catch (err) {
      handleFirestoreReadError(err, OperationType.LIST, 'trainingSessions/more');
    } finally {
      setLoadingMoreTrainingSessions(false);
    }
  }, [loadingMoreTrainingSessions, hasMoreTrainingSessions]);

  const loadMoreNotifications = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    const cursor = lastNotificationDocRef.current;
    if (!uid || !cursor || loadingMoreNotifications || !hasMoreNotifications) return;
    setLoadingMoreNotifications(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'notifications'),
          where('uid', '==', uid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursor),
          limit(15)
        )
      );
      const next = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          uid: raw.uid,
          type: raw.type,
          title: raw.title,
          body: raw.body,
          refId: raw.refId,
          read: raw.read,
          createdAtMs: tsToMs(raw.createdAt),
        } as NotificationDoc;
      });
      setOlderNotifications((prev) => {
        const seen = new Set(prev.map((n) => n.id));
        return [...prev, ...next.filter((n) => !seen.has(n.id))];
      });
      lastNotificationDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreNotifications(snap.docs.length === 15);
    } catch (err) {
      handleFirestoreReadError(err, OperationType.LIST, 'notifications/more');
    } finally {
      setLoadingMoreNotifications(false);
    }
  }, [loadingMoreNotifications, hasMoreNotifications]);

  const loadMoreTeams = useCallback(async () => {
    const cursor = lastTeamDocRef.current;
    if (!auth.currentUser?.emailVerified || !cursor || loadingMoreTeams || !hasMoreTeams) return;
    setLoadingMoreTeams(true);
    try {
      const snap = await getDocs(
        query(
          collection(db, 'teams'),
          where('isOpen', '==', true),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursor),
          limit(8)
        )
      );
      const next = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamDoc, 'id'>) }));
      setTeams((prev) => {
        const seen = new Set(prev.map((tm) => tm.id));
        return [...prev, ...next.filter((tm) => !seen.has(tm.id))];
      });
      lastTeamDocRef.current = snap.docs[snap.docs.length - 1] ?? null;
      setHasMoreTeams(snap.docs.length === 8);
    } catch (err) {
      handleFirestoreReadError(err, OperationType.LIST, 'teams/more');
    } finally {
      setLoadingMoreTeams(false);
    }
  }, [loadingMoreTeams, hasMoreTeams]);

  useEffect(() => {
    if (!firebaseUser || !profile) return;
    let cancelled = false;
    const myUid = firebaseUser.uid;
    const friendList = friendships;
    const uidList = [myUid, ...friendList.map((f) => f.friendUid)];
    const friendUsernameByUid = new Map<string, string>();
    friendUsernameByUid.set(myUid, profile.username);
    for (const f of friendList) {
      friendUsernameByUid.set(f.friendUid, f.friendUsername);
    }

    const hydrateFriendsRanking = async () => {
      const mergedMap = new Map<string, AthleteRating>();

      // 1. Live server entries (if friends synced/played on current server instance)
      try {
        const res = await authFetch(
          `/api/leaderboards?scope=global&uids=${encodeURIComponent(uidList.join(','))}`
        );
        if (res.ok) {
          const data = (await res.json()) as { entries: AthleteRating[] };
          for (const entry of data.entries || []) {
            mergedMap.set(entry.uid, entry);
          }
        }
      } catch {
        // Fallback to Firestore below
      }

      // 2. Always hydrate accepted friends + self from persistent Firestore docs
      const settled = await Promise.allSettled(
        uidList.map(async (uid) => {
          const [userSnap, ratingSnap] = await Promise.allSettled([
            getDoc(doc(db, 'users', uid)),
            getDoc(doc(db, 'competitiveRatings', uid)),
          ]);
          return { uid, userSnap, ratingSnap };
        })
      );

      for (const item of settled) {
        if (item.status !== 'fulfilled') continue;
        const { uid, userSnap, ratingSnap } = item.value;
        const existing = mergedMap.get(uid);
        const uData =
          userSnap.status === 'fulfilled' && userSnap.value.exists()
            ? (userSnap.value.data() as Partial<UserProfile>)
            : undefined;
        const rData =
          ratingSnap.status === 'fulfilled' && ratingSnap.value.exists()
            ? (ratingSnap.value.data() as Record<string, unknown>)
            : undefined;

        const isSelf = uid === myUid;
        const fallbackUsername =
          friendUsernameByUid.get(uid) ||
          (isSelf ? profile.username : undefined) ||
          String(rData?.username || uData?.username || 'athlete');
        const displayName =
          existing?.displayName ||
          (isSelf ? profile.displayName : undefined) ||
          String(uData?.displayName || rData?.displayName || fallbackUsername);
        const photoURL =
          existing?.photoURL ||
          (isSelf ? profile.photoURL : undefined) ||
          String(uData?.photoURL || '');

        const verifiedRepsTotal = Math.max(
          0,
          Number((isSelf ? profile.verifiedReps : uData?.verifiedReps) ?? 0)
        );
        const baseXp = Math.max(
          Number(existing?.xp ?? 0),
          isSelf ? Number(athleteRating?.xp ?? 0) : 0,
          verifiedRepsTotal * 10
        );
        const computedLevel = Math.max(
          Number(existing?.level ?? 1),
          isSelf ? Number(athleteRating?.level ?? 1) : 1,
          calculateLevelFromXp(baseXp).level
        );
        const verifiedSessions = Math.max(
          Number(existing?.verifiedSessions ?? 0),
          Number((isSelf ? profile.totalSessions : uData?.totalSessions) ?? 0)
        );

        if (existing) {
          mergedMap.set(uid, {
            ...existing,
            xp: baseXp,
            level: computedLevel,
            verifiedSessions,
            displayName,
            photoURL,
            isPublic: true,
          });
        } else {
          mergedMap.set(uid, {
            uid,
            username: fallbackUsername,
            displayName,
            photoURL,
            isPublic: true,
            rating:
              isSelf && athleteRating
                ? athleteRating.rating
                : Number(rData?.rating ?? 1000),
            league:
              isSelf && athleteRating
                ? athleteRating.league
                : ((rData?.league as AthleteRating['league']) || 'Bronze'),
            wins: isSelf && athleteRating ? athleteRating.wins : Number(rData?.wins ?? 0),
            losses: isSelf && athleteRating ? athleteRating.losses : Number(rData?.losses ?? 0),
            draws: isSelf && athleteRating ? athleteRating.draws : Number(rData?.draws ?? 0),
            matchesPlayed:
              isSelf && athleteRating
                ? athleteRating.matchesPlayed
                : Number(rData?.matchesPlayed ?? 0),
            peakRating:
              isSelf && athleteRating
                ? athleteRating.peakRating
                : Number(rData?.peakRating ?? rData?.rating ?? 1000),
            weeklyReps: isSelf && athleteRating ? athleteRating.weeklyReps : 0,
            xp: baseXp,
            level: computedLevel,
            verifiedSessions,
            equippedCollectible: uData?.equippedCollectible ?? null,
          });
        }
      }

      // 3. Guarantee every accepted friendship appears even if a friend's profile read was restricted/offline
      for (const f of friendList) {
        if (mergedMap.has(f.friendUid)) continue;
        mergedMap.set(f.friendUid, {
          uid: f.friendUid,
          username: f.friendUsername,
          displayName: f.friendUsername,
          photoURL: '',
          isPublic: true,
          rating: 1000,
          league: 'Bronze',
          wins: 0,
          losses: 0,
          draws: 0,
          matchesPlayed: 0,
          peakRating: 1000,
          weeklyReps: 0,
          xp: 0,
          level: 1,
          equippedCollectible: null,
        });
      }

      if (!cancelled) {
        const sorted = Array.from(mergedMap.values()).sort(
          (a, b) => b.rating - a.rating || b.wins - a.wins
        );
        setFriendsLeaderboard(sorted);
      }
    };

    void hydrateFriendsRanking();
    return () => {
      cancelled = true;
    };
  }, [
    friendships,
    firebaseUser?.uid,
    profile?.uid,
    profile?.username,
    profile?.displayName,
    profile?.photoURL,
    profile?.verifiedReps,
    profile?.totalSessions,
    athleteRating?.rating,
    athleteRating?.wins,
    athleteRating?.losses,
    athleteRating?.draws,
    athleteRating?.xp,
    athleteRating?.level,
    friendsRefreshSeq,
    authFetch,
  ]);

  // Keep rankings & friend levels fresh when opening Rankings or returning to the app tab
  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || offlineMode !== 'none' || !isOnline) return;
    if (activeNav === 'rankings') {
      void refreshServerData();
    }
  }, [activeNav, authReady, firebaseUser?.emailVerified, offlineMode, isOnline, refreshServerData]);

  useEffect(() => {
    if (!authReady || !firebaseUser?.emailVerified || offlineMode !== 'none') return;
    const triggerRefresh = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastFocusRefreshRef.current < 10_000) return;
      lastFocusRefreshRef.current = now;
      void refreshServerData();
    };
    window.addEventListener('focus', triggerRefresh);
    document.addEventListener('visibilitychange', triggerRefresh);
    return () => {
      window.removeEventListener('focus', triggerRefresh);
      document.removeEventListener('visibilitychange', triggerRefresh);
    };
  }, [authReady, firebaseUser?.emailVerified, offlineMode, refreshServerData]);

  // Real-time WebSocket connection for Arena matches & presence
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified || !profile) {
      return;
    }

    let disposed = false;

    const connectWs = async () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = async () => {
        try {
          const token = await firebaseUser.getIdToken();
          ws.send(
            JSON.stringify({
              type: 'auth',
              payload: {
                token,
                username: profile.username,
                displayName: profile.displayName,
                photoURL: profile.photoURL || '',
                isPublic: profile.privacyProfile === 'public' && profile.ageGroup === 'adult',
                teamId: profile.teamId || '',
              },
            })
          );
        } catch {
          ws.close();
        }
      };

      ws.onmessage = (evt) => {
        let msg: { event: string; data: unknown };
        try {
          msg = JSON.parse(evt.data as string) as { event: string; data: unknown };
        } catch {
          return;
        }
        if (msg.event === 'auth:ok') {
          setWsConnected(true);
        } else if (msg.event === 'presence:update') {
          const d = msg.data as { onlineCount: number; onlineUids: string[] };
          setOnlineCount(d.onlineCount);
          setOnlineUids(d.onlineUids);
        } else if (msg.event === 'queue:waiting') {
          setQueueWaiting(
            msg.data as { exercise: ExerciseType; format: MatchFormat; joinedAt: number }
          );
        } else if (msg.event === 'queue:left') {
          setQueueWaiting(null);
        } else if (msg.event === 'invite:sent') {
          const inv = msg.data as MatchInviteRecord;
          setInviteOutcome(null);
          setOutgoingInvite(inv);
        } else if (msg.event === 'invite:received') {
          const inv = msg.data as MatchInviteRecord;
          setIncomingInvites((prev) => [inv, ...prev.filter((i) => i.inviteId !== inv.inviteId)]);
        } else if (msg.event === 'invite:rejected') {
          const inv = msg.data as MatchInviteRecord;
          setIncomingInvites((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
          setOutgoingInvite((prev) => (prev?.inviteId === inv.inviteId ? null : prev));
          if (inv.fromUid === firebaseUser.uid) {
            setInviteOutcome({
              status: 'rejected',
              exercise: inv.exercise,
              format: inv.format,
              targetName: inv.toDisplayName || inv.toUsername,
            });
          }
        } else if (msg.event === 'invite:expired') {
          const inv = msg.data as MatchInviteRecord;
          setIncomingInvites((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
          setOutgoingInvite((prev) => (prev?.inviteId === inv.inviteId ? null : prev));
          if (inv.fromUid === firebaseUser.uid) {
            setInviteOutcome({
              status: 'expired',
              exercise: inv.exercise,
              format: inv.format,
              targetName: inv.toDisplayName || inv.toUsername,
            });
          }
        } else if (msg.event === 'invite:cancelled') {
          const inv = msg.data as MatchInviteRecord;
          setIncomingInvites((prev) => prev.filter((i) => i.inviteId !== inv.inviteId));
          setOutgoingInvite((prev) => (prev?.inviteId === inv.inviteId ? null : prev));
          if (inv.fromUid === firebaseUser.uid) {
            setInviteOutcome({
              status: 'cancelled',
              exercise: inv.exercise,
              format: inv.format,
              targetName: inv.toDisplayName || inv.toUsername,
            });
          }
        } else if (
          msg.event === 'match:found' ||
          msg.event === 'match:countdown' ||
          msg.event === 'match:started' ||
          msg.event === 'match:state'
        ) {
          setQueueWaiting(null);
          setOutgoingInvite(null);
          setInviteOutcome(null);
          setCompletedMatch(null);
          setActiveMatch(msg.data as ActiveMatchRoom);
        } else if (msg.event === 'match:cancelled') {
          const d = msg.data as { exercise: ExerciseType; format: MatchFormat };
          setActiveMatch(null);
          setQueueWaiting(null);
          setOutgoingInvite(null);
          setInviteOutcome({
            status: 'cancelled',
            exercise: d.exercise,
            format: d.format,
          });
        } else if (msg.event === 'match:validation_warning') {
          setValidationWarning(t.arena.validationWarning);
          window.setTimeout(() => setValidationWarning(null), 4000);
        } else if (msg.event === 'match:completed') {
          const completed = msg.data as CompletedMatchRecord;
          setActiveMatch(null);
          setQueueWaiting(null);
          setCompletedMatch(completed);
          void refreshServerData();
        } else if (msg.event === 'leaderboard:updated') {
          if (leaderboardRefreshTimerRef.current !== null) {
            clearTimeout(leaderboardRefreshTimerRef.current);
          }
          leaderboardRefreshTimerRef.current = window.setTimeout(() => {
            leaderboardRefreshTimerRef.current = null;
            void refreshServerData();
          }, 1500);
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
        if (!disposed) {
          reconnectTimerRef.current = window.setTimeout(() => {
            void connectWs();
          }, 3000);
        }
      };
    };

    void connectWs();

    return () => {
      disposed = true;
      if (reconnectTimerRef.current !== null) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (leaderboardRefreshTimerRef.current !== null) {
        clearTimeout(leaderboardRefreshTimerRef.current);
        leaderboardRefreshTimerRef.current = null;
      }
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [authReady, firebaseUser?.uid, firebaseUser?.emailVerified, profile?.username]);

  const sendWsMessage = useCallback((type: string, payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }, []);

  const createAthleteProfile = useCallback(
    async (input: { username: string; displayName: string; ageGroup: AgeGroup }) => {
      const user = auth.currentUser;
      if (!user) return { ok: false as const, error: 'unknown' as const };
      const cleanUsername = input.username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
        return { ok: false as const, error: 'invalid' as const };
      }
      const cleanDisplay = input.displayName.trim().slice(0, 48) || cleanUsername;
      const defaultPrivacy: PrivacyLevel = input.ageGroup === 'youth' ? 'friends' : 'public';

      try {
        await runTransaction(db, async (tx) => {
          const usernameRef = doc(db, 'usernames', cleanUsername);
          const usernameSnap = await tx.get(usernameRef);
          if (usernameSnap.exists()) {
            throw new Error('USERNAME_TAKEN');
          }

          const userRef = doc(db, 'users', user.uid);
          const privateRef = doc(db, 'users', user.uid, 'private', 'info');
          const ratingRef = doc(db, 'competitiveRatings', user.uid);

          tx.set(usernameRef, {
            uid: user.uid,
            username: cleanUsername,
            createdAt: serverTimestamp(),
          });

          tx.set(userRef, {
            uid: user.uid,
            username: cleanUsername,
            displayName: cleanDisplay,
            photoURL: (user.photoURL || '').slice(0, 512),
            accountStatus: 'active',
            privacyProfile: defaultPrivacy,
            privacyActivity: defaultPrivacy,
            ageGroup: input.ageGroup,
            preferredLang: language,
            preferredTheme: theme,
            totalSessions: 0,
            verifiedReps: 0,
            manualReps: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          tx.set(privateRef, {
            uid: user.uid,
            email: (user.email || 'user@pushupduel.app').slice(0, 254),
            emailVerified: Boolean(user.emailVerified),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          tx.set(ratingRef, {
            uid: user.uid,
            username: cleanUsername,
            displayName: cleanDisplay,
            isPublic: defaultPrivacy === 'public',
            rating: 1000,
            league: 'Bronze',
            wins: 0,
            losses: 0,
            draws: 0,
            matchesPlayed: 0,
            peakRating: 1000,
            seasonId: 'S1-2026',
            updatedAt: serverTimestamp(),
          });
        });

        await authFetch('/api/athletes/sync', {
          method: 'POST',
          body: JSON.stringify({
            username: cleanUsername,
            displayName: cleanDisplay,
            photoURL: user.photoURL || '',
            isPublic: defaultPrivacy === 'public',
          }),
        });
        await refreshServerData();
        return { ok: true as const };
      } catch (err) {
        if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
          return { ok: false as const, error: 'taken' as const };
        }
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      }
    },
    [language, authFetch, refreshServerData]
  );

  // Persist cached account snapshot whenever signed-in user data updates online
  useEffect(() => {
    if (offlineMode !== 'none' || !firebaseUser?.emailVerified || !profile) return;

    const storage = getBrowserStorage();
    const nextPendingCount = getPendingSyncForUser(storage, profile.uid).length;
    setPendingSyncCount((prev) => (prev === nextPendingCount ? prev : nextPendingCount));

    const signature = JSON.stringify({
      uid: profile.uid,
      profile,
      athleteRating,
      exerciseRecords,
      trainingSessions: remoteTrainingSessions,
    });
    if (lastCachedSignatureRef.current === signature) {
      return;
    }
    lastCachedSignatureRef.current = signature;

    const snapshot: OfflineCachedAccountSnapshot = {
      uid: profile.uid,
      profile,
      athleteRating,
      exerciseRecords,
      trainingSessions: remoteTrainingSessions,
      cachedAtMs: Date.now(),
    };
    saveCachedAccountSnapshot(storage, snapshot);
    setCachedSnapshot(snapshot);
  }, [
    offlineMode,
    firebaseUser?.emailVerified,
    profile,
    athleteRating,
    exerciseRecords,
    remoteTrainingSessions,
  ]);

  // Background queue sync when returning online with verified account
  const flushPendingQueue = useCallback(async () => {
    const user = auth.currentUser;
    const currentProfile = profileRef.current;
    if (
      !isOnline ||
      !user ||
      !user.emailVerified ||
      !currentProfile ||
      offlineMode !== 'none' ||
      syncingQueueRef.current
    ) {
      return;
    }
    const storage = getBrowserStorage();
    const queue = getPendingSyncForUser(storage, user.uid);
    if (queue.length === 0) {
      setPendingSyncCount((prev) => (prev === 0 ? prev : 0));
      return;
    }
    syncingQueueRef.current = true;
    setSyncStatusNotice('syncing');
    let anySynced = false;
    const CHUNK_SIZE = 80;
    const runningRecordByEx = new Map<ExerciseType, ExerciseRecordDoc>();
    for (const rec of exerciseRecordsRef.current) {
      runningRecordByEx.set(rec.exercise, rec);
    }
    try {
      for (let i = 0; i < queue.length; i += CHUNK_SIZE) {
        const chunk = queue.slice(i, i + CHUNK_SIZE);
        const batch = writeBatch(db);
        let chunkSessions = 0;
        let chunkManualReps = 0;
        const exDeltas = new Map<
          ExerciseType,
          { addManualReps: number; bestDurationSec: number }
        >();

        for (const item of chunk) {
          const sessionPayload: Record<string, unknown> = {
            uid: user.uid,
            exercise: item.exercise,
            mode: item.mode,
            verified: false,
            reps: item.reps,
            durationSec: item.durationSec,
            avgFormScore: item.avgFormScore,
            createdAt: serverTimestamp(),
          };
          if (item.notes) sessionPayload.notes = item.notes;
          batch.set(doc(db, 'trainingSessions', item.localId), sessionPayload);

          chunkSessions += 1;
          chunkManualReps += item.reps;
          const prevDelta = exDeltas.get(item.exercise) || {
            addManualReps: 0,
            bestDurationSec: 0,
          };
          exDeltas.set(item.exercise, {
            addManualReps: prevDelta.addManualReps + item.reps,
            bestDurationSec: Math.max(prevDelta.bestDurationSec, item.durationSec),
          });
        }

        // Write each touched exerciseRecord once per batch instead of once per queued session
        for (const [exercise, delta] of exDeltas.entries()) {
          const existingRec = runningRecordByEx.get(exercise);
          const recRef = doc(db, 'exerciseRecords', `${user.uid}_${exercise}`);
          if (existingRec) {
            batch.update(recRef, {
              bestDurationSec: Math.max(existingRec.bestDurationSec ?? 0, delta.bestDurationSec),
              totalManualReps: increment(delta.addManualReps),
              updatedAt: serverTimestamp(),
            });
            runningRecordByEx.set(exercise, {
              ...existingRec,
              bestDurationSec: Math.max(existingRec.bestDurationSec ?? 0, delta.bestDurationSec),
              totalManualReps: (existingRec.totalManualReps ?? 0) + delta.addManualReps,
            });
          } else {
            const nextRec: ExerciseRecordDoc = {
              id: `${user.uid}_${exercise}`,
              uid: user.uid,
              exercise,
              bestVerifiedReps: 0,
              bestDurationSec: delta.bestDurationSec,
              totalVerifiedReps: 0,
              totalManualReps: delta.addManualReps,
            };
            batch.set(recRef, {
              uid: user.uid,
              exercise,
              bestVerifiedReps: 0,
              bestDurationSec: delta.bestDurationSec,
              totalVerifiedReps: 0,
              totalManualReps: delta.addManualReps,
              updatedAt: serverTimestamp(),
            });
            runningRecordByEx.set(exercise, nextRec);
          }
        }

        // Single users/{uid} write per batch using atomic increments (avoids rewriting 18–48KB photoURL per session)
        batch.update(doc(db, 'users', user.uid), {
          totalSessions: increment(chunkSessions),
          manualReps: increment(chunkManualReps),
          updatedAt: serverTimestamp(),
        });

        try {
          await batch.commit();
          for (const item of chunk) {
            markPendingSessionSynced(storage, item.localId);
          }
          anySynced = true;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'sync_failed';
          for (const item of chunk) {
            markPendingSessionError(storage, item.localId, message);
          }
        }
      }
      setPendingSyncCount(getPendingSyncForUser(storage, user.uid).length);
      if (anySynced) {
        setSyncStatusNotice('synced');
        window.setTimeout(() => setSyncStatusNotice('idle'), 4000);
      } else {
        setSyncStatusNotice('idle');
      }
    } finally {
      syncingQueueRef.current = false;
    }
  }, [isOnline, offlineMode]);

  useEffect(() => {
    if (isOnline && authReady && firebaseUser?.emailVerified && profile?.uid && offlineMode === 'none') {
      void flushPendingQueue();
    }
  }, [isOnline, authReady, firebaseUser?.uid, firebaseUser?.emailVerified, profile?.uid, offlineMode, flushPendingQueue]);

  const enterGuestOfflineMode = useCallback(() => {
    const storage = getBrowserStorage();
    const list = loadGuestOfflineSessions(storage).map(pendingToTrainingSessionDoc);
    const guestProfile = buildGuestOfflineProfile(language);
    const totalReps = list.reduce((acc, s) => acc + s.reps, 0);
    setGuestSessions(list);
    setExerciseRecords(deriveLocalExerciseRecords(guestProfile.uid, list));
    setProfile({
      ...guestProfile,
      totalSessions: list.length,
      manualReps: totalReps,
    });
    setAthleteRating(null);
    setProfileLoading(false);
    setOfflineMode('guest_offline');
    setActiveNav('home');
  }, [language]);

  const enterCachedOfflineMode = useCallback(() => {
    const storage = getBrowserStorage();
    const snap = loadCachedAccountSnapshot(storage);
    if (!snap) return false;
    setCachedSnapshot(snap);
    const pendingForUser = getPendingSyncForUser(storage, snap.uid);
    const combinedSessions = mergeSessionsWithOffline(snap.trainingSessions, pendingForUser);
    setProfile({
      ...snap.profile,
      totalSessions: snap.profile.totalSessions + pendingForUser.length,
      manualReps:
        snap.profile.manualReps + pendingForUser.reduce((acc, item) => acc + item.reps, 0),
    });
    setAthleteRating(snap.athleteRating);
    setExerciseRecords(deriveLocalExerciseRecords(snap.uid, combinedSessions));
    setLiveTrainingSessions(snap.trainingSessions);
    setOlderTrainingSessions([]);
    setPendingSyncCount(pendingForUser.length);
    setProfileLoading(false);
    setOfflineMode('cached_account');
    setActiveNav('home');
    return true;
  }, []);

  const exitOfflineMode = useCallback(() => {
    setOfflineMode('none');
    if (!auth.currentUser) {
      setProfile(null);
      setAthleteRating(null);
      setExerciseRecords([]);
      setLiveTrainingSessions([]);
      setOlderTrainingSessions([]);
    }
  }, []);

  const dismissLevelUpEvent = useCallback(() => setLevelUpEvent(null), []);
  const dismissNewCollectibles = useCallback(() => setNewCollectibles([]), []);

  const equipCollectible = useCallback(
    async (collectibleId: string | null) => {
      if (!auth.currentUser || !isOnline || offlineMode !== 'none') return;
      try {
        const res = await authFetch('/api/athletes/equip-collectible', {
          method: 'POST',
          body: JSON.stringify({ collectibleId }),
        });
        if (res.ok) {
          const data = (await res.json()) as { athlete: AthleteRating };
          setAthleteRating(data.athlete);
          setProfile((prev) =>
            prev ? { ...prev, equippedCollectible: data.athlete.equippedCollectible ?? null } : prev
          );
          try {
            await updateDoc(doc(db, 'users', auth.currentUser.uid), {
              equippedCollectible: data.athlete.equippedCollectible ?? null,
              updatedAt: serverTimestamp(),
            });
          } catch {
            // optional Firestore profile mirror
          }
        }
      } catch {
        // ignore network error
      }
    },
    [isOnline, offlineMode, authFetch]
  );

  const fetchPublicAthleteProfile = useCallback(
    async (
      uid: string
    ): Promise<{ ok: true; athlete: PublicAthleteProfileView } | { ok: false; error: string }> => {
      if (!isOnline) return { ok: false, error: 'offline' };
      try {
        const [apiRes, userRes, ratingRes] = await Promise.allSettled([
          authFetch(`/api/athletes/${encodeURIComponent(uid)}/profile`).then(async (r) => ({
            ok: r.ok,
            data: (await r.json()) as {
              athlete?: PublicAthleteProfileView;
              profile?: PublicAthleteProfileView;
              error?: string;
            },
          })),
          getDoc(doc(db, 'users', uid)),
          getDoc(doc(db, 'competitiveRatings', uid)),
        ]);

        const apiResolved =
          apiRes.status === 'fulfilled' && apiRes.value.ok
            ? apiRes.value.data.athlete ?? apiRes.value.data.profile
            : undefined;
        const uData =
          userRes.status === 'fulfilled' && userRes.value.exists()
            ? (userRes.value.data() as Partial<UserProfile>)
            : undefined;
        const rData =
          ratingRes.status === 'fulfilled' && ratingRes.value.exists()
            ? (ratingRes.value.data() as Record<string, unknown>)
            : undefined;

        const verifiedRepsTotal = Math.max(0, Number(uData?.verifiedReps ?? 0));
        const fallbackXp = verifiedRepsTotal * 10;

        if (apiResolved) {
          const xp = Math.max(Number(apiResolved.xp ?? 0), fallbackXp);
          const level = Math.max(
            Number(apiResolved.level ?? 1),
            calculateLevelFromXp(xp).level
          );
          return {
            ok: true,
            athlete: {
              ...apiResolved,
              displayName: apiResolved.displayName || String(uData?.displayName || apiResolved.username),
              photoURL: apiResolved.photoURL || String(uData?.photoURL || ''),
              xp,
              level,
            },
          };
        }

        if (uData || rData) {
          const username = String(uData?.username || rData?.username || 'athlete');
          const xp = fallbackXp;
          const level = calculateLevelFromXp(xp).level;
          const fallbackAthlete: PublicAthleteProfileView = {
            uid,
            username,
            displayName: String(uData?.displayName || rData?.displayName || username),
            photoURL: String(uData?.photoURL || ''),
            rating: Number(rData?.rating ?? 1000),
            league: (rData?.league as AthleteRating['league']) || 'Bronze',
            wins: Number(rData?.wins ?? 0),
            losses: Number(rData?.losses ?? 0),
            draws: Number(rData?.draws ?? 0),
            matchesPlayed: Number(rData?.matchesPlayed ?? 0),
            peakRating: Number(rData?.peakRating ?? rData?.rating ?? 1000),
            weeklyReps: 0,
            seasonReps: 0,
            xp,
            level,
            collectibles: [],
            equippedCollectible: uData?.equippedCollectible ?? null,
            exerciseReps: {},
            recentMatches: [],
            isPublic: uData?.privacyProfile !== 'private',
          };
          return {
            ok: true,
            athlete: fallbackAthlete,
          };
        }

        const errCode =
          apiRes.status === 'fulfilled'
            ? apiRes.value.data.error || 'profile_unavailable'
            : 'profile_unavailable';
        return { ok: false, error: errCode };
      } catch {
        return { ok: false, error: 'network_error' };
      }
    },
    [isOnline, authFetch]
  );

  const saveTrainingSession = useCallback(
    async (input: {
      exercise: ExerciseType;
      mode: 'camera_verified';
      workoutMode?: WorkoutModeId;
      reps: number;
      durationSec: number;
      avgFormScore: number;
      notes?: string;
    }) => {
      if (input.mode !== 'camera_verified') return;
      const safeReps = Math.max(1, Math.min(1000, Math.round(input.reps)));
      const safeDur = Math.max(1, Math.min(7200, Math.round(input.durationSec)));
      const safeForm = Math.max(0, Math.min(100, Math.round(input.avgFormScore)));
      const isVerified = true;
      const sessionId = `ts_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
      const storage = getBrowserStorage();

      // 1. Guest Offline Mode -> Local isolated storage (always unverified)
      if (offlineMode === 'guest_offline') {
        enqueueOfflineSession(storage, {
          localId: sessionId,
          uid: 'offline_guest',
          isGuestOffline: true,
          exercise: input.exercise,
          mode: input.mode,
          reps: safeReps,
          durationSec: safeDur,
          avgFormScore: safeForm,
          notes: input.notes,
        });
        const list = loadGuestOfflineSessions(storage).map(pendingToTrainingSessionDoc);
        setGuestSessions(list);
        setExerciseRecords(deriveLocalExerciseRecords('offline_guest', list));
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                totalSessions: list.length,
                manualReps: list.reduce((acc, s) => acc + s.reps, 0),
              }
            : prev
        );
        return;
      }

      const user = auth.currentUser;
      const targetUid = user?.uid || profile?.uid;
      if (!targetUid || !profile) return;

      const queueLocally = () => {
        enqueueOfflineSession(storage, {
          localId: sessionId,
          uid: targetUid,
          isGuestOffline: false,
          exercise: input.exercise,
          mode: input.mode,
          reps: safeReps,
          durationSec: safeDur,
          avgFormScore: safeForm,
          notes: input.notes,
        });
        const pendingForUser = getPendingSyncForUser(storage, targetUid);
        setPendingSyncCount(pendingForUser.length);
        const combined = mergeSessionsWithOffline(remoteTrainingSessions, pendingForUser);
        setExerciseRecords(deriveLocalExerciseRecords(targetUid, combined));
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                totalSessions: prev.totalSessions + 1,
                manualReps: prev.manualReps + safeReps,
              }
            : prev
        );
      };

      // 2. Offline / Cached Mode -> Enqueue for sync upon reconnection
      if (!isOnline || offlineMode === 'cached_account' || !user) {
        queueLocally();
        return;
      }

      const recordId = `${user.uid}_${input.exercise}`;

      try {
        const batch = writeBatch(db);
        const sessionPayload: Record<string, unknown> = {
          uid: user.uid,
          exercise: input.exercise,
          mode: input.mode,
          verified: isVerified,
          reps: safeReps,
          durationSec: safeDur,
          avgFormScore: safeForm,
          createdAt: serverTimestamp(),
        };
        if (input.notes && input.notes.trim().length > 0) {
          sessionPayload.notes = input.notes.trim().slice(0, 200);
        }

        batch.set(doc(db, 'trainingSessions', sessionId), sessionPayload);

        const existingRec = exerciseRecords.find((r) => r.exercise === input.exercise);
        const recRef = doc(db, 'exerciseRecords', recordId);
        if (existingRec) {
          batch.update(recRef, {
            bestVerifiedReps: isVerified
              ? Math.max(existingRec.bestVerifiedReps ?? 0, safeReps)
              : existingRec.bestVerifiedReps ?? 0,
            bestDurationSec: Math.max(existingRec.bestDurationSec ?? 0, safeDur),
            totalVerifiedReps: increment(isVerified ? safeReps : 0),
            totalManualReps: increment(!isVerified ? safeReps : 0),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(recRef, {
            uid: user.uid,
            exercise: input.exercise,
            bestVerifiedReps: isVerified ? safeReps : 0,
            bestDurationSec: safeDur,
            totalVerifiedReps: isVerified ? safeReps : 0,
            totalManualReps: !isVerified ? safeReps : 0,
            updatedAt: serverTimestamp(),
          });
        }

        batch.update(doc(db, 'users', user.uid), {
          totalSessions: increment(1),
          verifiedReps: increment(isVerified ? safeReps : 0),
          manualReps: increment(!isVerified ? safeReps : 0),
          updatedAt: serverTimestamp(),
        });

        if (isVerified) {
          for (const ch of SAFE_CHALLENGES) {
            if (ch.exercise !== input.exercise) continue;
            const prev = challengeProgress[ch.id];
            const cappedAdd = Math.min(safeReps, ch.dailySafeCap);
            const nextProg = Math.min(ch.targetReps, (prev?.progressReps ?? 0) + cappedAdd);
            const nowCompleted = nextProg >= ch.targetReps;
            batch.set(doc(db, 'challengeProgress', `${user.uid}_${ch.id}`), {
              challengeId: ch.id,
              uid: user.uid,
              progressReps: nextProg,
              completed: nowCompleted,
              updatedAt: serverTimestamp(),
            });
            if (nowCompleted && !prev?.completed) {
              batch.set(doc(db, 'notifications', `n_${crypto.randomUUID().slice(0, 12)}`), {
                uid: user.uid,
                type: 'challenge_completed',
                title: t.friends.completedLabel,
                body: `${t.exercises[ch.exercise].name}: ${ch.targetReps}`,
                refId: ch.id,
                read: false,
                createdAt: serverTimestamp(),
              });
            }
          }
        }

        await batch.commit();

        if (isVerified) {
          const syncRes = await authFetch('/api/training/verified-sync', {
            method: 'POST',
            body: JSON.stringify({
              sessionId,
              exercise: input.exercise,
              reps: safeReps,
              durationSec: safeDur,
              avgFormScore: safeForm,
              workoutMode: input.workoutMode || 'standard',
            }),
          });
          let syncOutcome: {
            earnedXp?: number;
            levelUpFrom?: number | null;
            levelUpTo?: number | null;
            newlyUnlockedCollectibles?: string[];
          } = {};
          if (syncRes.ok) {
            const d = (await syncRes.json()) as {
              athlete?: AthleteRating;
              earnedXp?: number;
              levelUpFrom?: number | null;
              levelUpTo?: number | null;
              newlyUnlockedCollectibles?: string[];
            };
            if (d.athlete) setAthleteRating(d.athlete);
            if (d.levelUpFrom && d.levelUpTo && d.levelUpTo > d.levelUpFrom) {
              setLevelUpEvent({ from: d.levelUpFrom, to: d.levelUpTo });
            }
            if (Array.isArray(d.newlyUnlockedCollectibles) && d.newlyUnlockedCollectibles.length > 0) {
              setNewCollectibles(d.newlyUnlockedCollectibles);
            }
            syncOutcome = {
              earnedXp: d.earnedXp,
              levelUpFrom: d.levelUpFrom,
              levelUpTo: d.levelUpTo,
              newlyUnlockedCollectibles: d.newlyUnlockedCollectibles,
            };
          }
          await refreshServerData();
          return syncOutcome;
        }
      } catch (err) {
        const code = (err as { code?: string }).code || '';
        if (!navigator.onLine || code === 'unavailable' || code === 'failed-precondition') {
          queueLocally();
          return;
        }
        handleFirestoreError(err, OperationType.WRITE, 'trainingSessions');
      }
    },
    [offlineMode, isOnline, profile, exerciseRecords, challengeProgress, t, authFetch, refreshServerData]
  );

  const updatePrivacyAndLang = useCallback(
    async (input: {
      displayName: string;
      privacyProfile: PrivacyLevel;
      privacyActivity: PrivacyLevel;
      preferredLang: Language;
    }) => {
      const user = auth.currentUser;
      if (!user || !profile) return;
      const effectiveProfilePrivacy: PrivacyLevel =
        profile.ageGroup === 'youth' && input.privacyProfile === 'public'
          ? 'friends'
          : input.privacyProfile;

      const nextDisplayName = input.displayName.trim().slice(0, 48) || profile.displayName;
      const isNoOp =
        nextDisplayName === profile.displayName &&
        effectiveProfilePrivacy === profile.privacyProfile &&
        input.privacyActivity === profile.privacyActivity &&
        input.preferredLang === profile.preferredLang;
      if (isNoOp) {
        return;
      }

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: nextDisplayName,
          privacyProfile: effectiveProfilePrivacy,
          privacyActivity: input.privacyActivity,
          preferredLang: input.preferredLang,
          updatedAt: serverTimestamp(),
        });
        setLanguage(input.preferredLang);
        await authFetch('/api/athletes/sync', {
          method: 'POST',
          body: JSON.stringify({
            displayName: nextDisplayName,
            isPublic: effectiveProfilePrivacy === 'public' && profile.ageGroup === 'adult',
          }),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [profile, setLanguage, authFetch]
  );

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  useEffect(() => {
    const uid = firebaseUser?.uid ?? null;
    if (uid) {
      const next = readStoredTheme(uid);
      setThemeState(next);
      applyThemeToDocument(next);
    }
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser || !profile || offlineMode !== 'none') return;
    const isGoogle = firebaseUser.providerData.some((p) => p?.providerId === 'google.com');
    const resolvedTheme = isValidAppTheme(profile.preferredTheme)
      ? profile.preferredTheme
      : theme;
    const next = upsertRecentAccount({
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: profile.displayName || firebaseUser.displayName || profile.username,
      username: profile.username,
      photoURL: profile.photoURL || firebaseUser.photoURL || '',
      provider: isGoogle ? 'google' : 'email',
      preferredTheme: resolvedTheme,
      lastUsedAtMs: Date.now(),
    });
    setRecentAccounts(next);
  }, [
    firebaseUser?.uid,
    firebaseUser?.email,
    profile?.username,
    profile?.displayName,
    profile?.photoURL,
    profile?.preferredTheme,
    offlineMode,
    theme,
  ]);

  const setAccountTheme = useCallback(
    async (nextTheme: AppThemeId) => {
      if (!isValidAppTheme(nextTheme)) return;
      const uid = profileRef.current?.uid || firebaseUser?.uid || null;
      setThemeState(nextTheme);
      writeStoredTheme(nextTheme, uid);
      applyThemeToDocument(nextTheme);

      const user = auth.currentUser;
      const currentProfile = profileRef.current;
      if (
        !user ||
        !currentProfile ||
        offlineModeRef.current !== 'none' ||
        !isOnline ||
        currentProfile.preferredTheme === nextTheme
      ) {
        return;
      }

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          preferredTheme: nextTheme,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [firebaseUser?.uid, isOnline]
  );

  const switchToAccount = useCallback(async (entry: RecentAccountEntry) => {
    saveAccountSwitchHint({
      email: entry.email || undefined,
      provider: entry.provider,
      preferredTheme: entry.preferredTheme,
    });
    if (entry.preferredTheme && isValidAppTheme(entry.preferredTheme)) {
      setThemeState(entry.preferredTheme);
      applyThemeToDocument(entry.preferredTheme);
    }
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    wsRef.current?.close();
    await firebaseSignOut(auth);
  }, []);

  const startAddAccount = useCallback(async () => {
    saveAccountSwitchHint({ provider: 'any' });
    googleProvider.setCustomParameters({ prompt: 'select_account' });
    wsRef.current?.close();
    await firebaseSignOut(auth);
  }, []);

  const forgetRecentAccount = useCallback((uid: string) => {
    setRecentAccounts(removeRecentAccount(uid));
  }, []);

  const updateProfilePhoto = useCallback(
    async (photoURL: string) => {
      const clean = photoURL.trim().slice(0, 48000);
      const user = auth.currentUser;
      if (!profile) return;
      if (clean === (profile.photoURL || '')) {
        return;
      }
      if (!user || offlineMode !== 'none' || !isOnline) {
        setProfile((prev) => (prev ? { ...prev, photoURL: clean } : prev));
        return;
      }
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          photoURL: clean,
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) => (prev ? { ...prev, photoURL: clean } : prev));
        await authFetch('/api/athletes/sync', {
          method: 'POST',
          body: JSON.stringify({
            photoURL: clean,
            isPublic: profile.ageGroup === 'adult',
          }),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [profile, offlineMode, isOnline, authFetch]
  );

  const searchUserByUsername = useCallback(async (username: string): Promise<UserProfile | null> => {
    const clean = username.trim().replace(/^@+/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) return null;
    try {
      const claimSnap = await getDoc(doc(db, 'usernames', clean));
      if (!claimSnap.exists()) return null;
      const targetUid = String(claimSnap.data().uid);
      if (targetUid === auth.currentUser?.uid) return null;
      const userSnap = await getDoc(doc(db, 'users', targetUid));
      if (!userSnap.exists()) return null;
      return userSnap.data() as UserProfile;
    } catch {
      return null;
    }
  }, []);

  const sendFriendRequest = useCallback(
    async (target: Pick<UserProfile, 'uid' | 'username' | 'displayName'>) => {
      const user = auth.currentUser;
      if (!user || !profile) return;
      const reqId = `${user.uid}_${target.uid}`;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'friendRequests', reqId), {
          fromUid: user.uid,
          toUid: target.uid,
          fromUsername: profile.username,
          fromDisplayName: profile.displayName,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', `n_${crypto.randomUUID().slice(0, 12)}`), {
          uid: target.uid,
          type: 'friend_request',
          title: t.friends.incomingRequests,
          body: `@${profile.username}`,
          refId: reqId,
          read: false,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `friendRequests/${reqId}`);
      }
    },
    [profile, t]
  );

  const respondFriendRequest = useCallback(
    async (req: FriendRequestDoc, accept: boolean) => {
      const user = auth.currentUser;
      if (!user || !profile) return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'friendRequests', req.id), {
          status: accept ? 'accepted' : 'rejected',
          updatedAt: serverTimestamp(),
        });
        if (accept) {
          const [userA, userB] =
            req.fromUid < user.uid ? [req.fromUid, user.uid] : [user.uid, req.fromUid];
          const [userAUsername, userBUsername] =
            req.fromUid < user.uid
              ? [req.fromUsername, profile.username]
              : [profile.username, req.fromUsername];
          const fid = `${userA}_${userB}`;
          batch.set(doc(db, 'friendships', fid), {
            userA,
            userB,
            userAUsername,
            userBUsername,
            createdAt: serverTimestamp(),
          });
          batch.set(doc(db, 'notifications', `n_${crypto.randomUUID().slice(0, 12)}`), {
            uid: req.fromUid,
            type: 'friend_request',
            title: t.friends.friendAcceptedTitle,
            body: `@${profile.username}`,
            refId: req.id,
            read: false,
            createdAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendRequests/${req.id}`);
      }
    },
    [profile, t]
  );

  const cancelFriendRequest = useCallback(async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'friendRequests', requestId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friendRequests/${requestId}`);
    }
  }, []);

  const removeFriendship = useCallback(async (friendship: FriendshipDoc) => {
    try {
      await deleteDoc(doc(db, 'friendships', friendship.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friendships/${friendship.id}`);
    }
  }, []);

  const blockUser = useCallback(async (targetUid: string) => {
    const user = auth.currentUser;
    if (!user) return;
    const blockId = `${user.uid}_${targetUid}`;
    try {
      await setDoc(doc(db, 'blocks', blockId), {
        blockerUid: user.uid,
        blockedUid: targetUid,
        createdAt: serverTimestamp(),
      });
      setBlockedUids((prev) => (prev.includes(targetUid) ? prev : [...prev, targetUid]));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `blocks/${blockId}`);
    }
  }, []);

  const submitReport = useCallback(
    async (
      targetUid: string,
      reason: 'suspicious_reps' | 'harassment' | 'impersonation' | 'other',
      details: string
    ) => {
      const user = auth.currentUser;
      if (!user) return;
      const reportId = `rep_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
      try {
        await setDoc(doc(db, 'reports', reportId), {
          reporterUid: user.uid,
          targetUid,
          reason,
          details: details.trim().slice(0, 400),
          status: 'open',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
      }
    },
    []
  );

  const createTeam = useCallback(
    async (input: { name: string; tag: string; description: string; photoURL?: string; isOpen: boolean }) => {
      const user = auth.currentUser;
      if (!user || !profile || !isOnline || offlineMode !== 'none') {
        return { ok: false as const, error: 'unknown' as const };
      }
      const cleanName = input.name.trim().slice(0, 40);
      if (cleanName.length < 2) {
        return { ok: false as const, error: 'invalid_name' as const };
      }
      const cleanTag = input.tag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      if (!/^[A-Z0-9]{2,6}$/.test(cleanTag)) {
        return { ok: false as const, error: 'invalid_tag' as const };
      }
      const cleanPhoto = (input.photoURL || '').trim().slice(0, 48000);
      const teamId = `tm_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
      try {
        const batch = writeBatch(db);
        const teamPayload: Record<string, unknown> = {
          name: cleanName,
          tag: cleanTag,
          description: input.description.trim().slice(0, 240),
          ownerUid: user.uid,
          memberCount: 1,
          isOpen: input.isOpen,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (cleanPhoto) teamPayload.photoURL = cleanPhoto;
        batch.set(doc(db, 'teams', teamId), teamPayload);
        batch.set(doc(db, 'teamMembers', `${teamId}_${user.uid}`), {
          teamId,
          uid: user.uid,
          username: profile.username,
          displayName: profile.displayName,
          role: 'owner',
          teamIsOpen: input.isOpen,
          teamOwnerUid: user.uid,
          joinedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', user.uid), {
          teamId,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await authFetch('/api/athletes/sync', {
          method: 'POST',
          body: JSON.stringify({ teamId }),
        });
        await Promise.all([refreshServerData(), refreshTeamsList(), refreshMyTeam(teamId)]);
        return { ok: true as const };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `teams/${teamId}`);
      }
    },
    [profile, isOnline, offlineMode, authFetch, refreshServerData, refreshTeamsList, refreshMyTeam]
  );

  const joinTeam = useCallback(
    async (team: TeamDoc) => {
      const user = auth.currentUser;
      if (!user || !profile) return;
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'teamMembers', `${team.id}_${user.uid}`), {
          teamId: team.id,
          uid: user.uid,
          username: profile.username,
          displayName: profile.displayName,
          role: 'member',
          teamIsOpen: team.isOpen,
          teamOwnerUid: team.ownerUid,
          joinedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'teams', team.id), {
          memberCount: team.memberCount + 1,
          updatedAt: serverTimestamp(),
        });
        batch.update(doc(db, 'users', user.uid), {
          teamId: team.id,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        await authFetch('/api/athletes/sync', {
          method: 'POST',
          body: JSON.stringify({ teamId: team.id }),
        });
        await Promise.all([refreshServerData(), refreshTeamsList(), refreshMyTeam(team.id)]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `teams/${team.id}`);
      }
    },
    [profile, authFetch, refreshServerData, refreshTeamsList, refreshMyTeam]
  );

  const leaveTeam = useCallback(async () => {
    const user = auth.currentUser;
    if (!user || !profile?.teamId) return;
    const teamId = profile.teamId;
    try {
      const teamSnap = await getDoc(doc(db, 'teams', teamId));
      const batch = writeBatch(db);
      batch.delete(doc(db, 'teamMembers', `${teamId}_${user.uid}`));
      if (teamSnap.exists()) {
        const data = teamSnap.data();
        const count = Number(data.memberCount || 1);
        if (count <= 1 && data.ownerUid === user.uid) {
          batch.delete(doc(db, 'teams', teamId));
        } else {
          batch.update(doc(db, 'teams', teamId), {
            memberCount: Math.max(1, count - 1),
            updatedAt: serverTimestamp(),
          });
        }
      }
      batch.update(doc(db, 'users', user.uid), {
        teamId: '',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await authFetch('/api/athletes/sync', {
        method: 'POST',
        body: JSON.stringify({ teamId: '' }),
      });
      await Promise.all([refreshServerData(), refreshTeamsList(), refreshMyTeam(undefined)]);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `teamMembers/${teamId}_${user.uid}`);
    }
  }, [profile?.teamId, authFetch, refreshServerData, refreshTeamsList, refreshMyTeam]);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'notifications');
    }
  }, [notifications]);

  const signOut = useCallback(async () => {
    wsRef.current?.close();
    await firebaseSignOut(auth);
  }, []);

  const deleteAthleteAccount = useCallback(async (): Promise<{
    ok: boolean;
    error?: 'reauth_required' | 'unknown';
  }> => {
    const user = auth.currentUser;
    if (!user) return { ok: false, error: 'unknown' };
    try {
      wsRef.current?.close();
      await authFetch('/api/athletes/me', { method: 'DELETE' });
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', user.uid, 'private', 'info'));
      batch.delete(doc(db, 'users', user.uid));
      batch.delete(doc(db, 'competitiveRatings', user.uid));
      await batch.commit();
      await deleteUser(user);
      return { ok: true };
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/requires-recent-login') {
        return { ok: false, error: 'reauth_required' };
      }
      return { ok: false, error: 'unknown' };
    }
  }, [authFetch]);

  const joinMatchmaking = useCallback(
    (exercise: ExerciseType, format: MatchFormat) => {
      sendWsMessage('queue:join', { exercise, format });
    },
    [sendWsMessage]
  );

  const leaveMatchmaking = useCallback(() => {
    sendWsMessage('queue:leave', {});
    setQueueWaiting(null);
  }, [sendWsMessage]);

  const sendMatchInvite = useCallback(
    (
      toUid: string,
      exercise: ExerciseType,
      format: MatchFormat,
      targetMeta?: { username?: string; displayName?: string }
    ) => {
      setInviteOutcome(null);
      sendWsMessage('invite:send', {
        toUid,
        exercise,
        format,
        toUsername: targetMeta?.username,
        toDisplayName: targetMeta?.displayName,
      });
      if (auth.currentUser?.emailVerified && profile && isOnline) {
        void setDoc(doc(db, 'notifications', `n_${crypto.randomUUID().slice(0, 12)}`), {
          uid: toUid,
          type: 'match_invite',
          title: t.arena.incomingDuelToast,
          body: `@${profile.username} · ${t.exercises[exercise].name} · ${t.arena.formats[format]}`,
          read: false,
          createdAt: serverTimestamp(),
        }).catch(() => {
          // Best-effort persistent notification mirror
        });
      }
    },
    [sendWsMessage, profile, isOnline, t]
  );

  const respondMatchInvite = useCallback(
    (inviteId: string, accept: boolean) => {
      setIncomingInvites((prev) => prev.filter((i) => i.inviteId !== inviteId));
      sendWsMessage('invite:respond', { inviteId, accept });
    },
    [sendWsMessage]
  );

  const cancelMatchInvite = useCallback(
    (inviteId: string) => {
      setOutgoingInvite((prev) => (prev?.inviteId === inviteId ? null : prev));
      sendWsMessage('invite:cancel', { inviteId });
    },
    [sendWsMessage]
  );

  const clearInviteOutcome = useCallback(() => {
    setInviteOutcome(null);
  }, []);

  const confirmMatchReady = useCallback(
    (matchId: string) => {
      sendWsMessage('match:ready', { matchId });
    },
    [sendWsMessage]
  );

  const sendMatchRep = useCallback(
    (matchId: string, reps: number, formScore: number) => {
      sendWsMessage('match:rep', { matchId, reps, formScore });
    },
    [sendWsMessage]
  );

  const forfeitMatch = useCallback(
    (matchId: string) => {
      sendWsMessage('match:forfeit', { matchId });
    },
    [sendWsMessage]
  );

  const clearCompletedMatch = useCallback(() => {
    setCompletedMatch(null);
  }, []);

  const startTrainingFor = useCallback((ex: ExerciseType, catalogId?: string, mode?: WorkoutModeId) => {
    setSelectedTrainingExercise(ex);
    setSelectedCatalogItemId(catalogId || ex);
    if (mode) setSelectedTrainingMode(mode);
    else setSelectedTrainingMode('standard');
    setAutoLaunchTraining(true);
    setActiveNav('training');
  }, []);

  const consumeAutoLaunchTraining = useCallback(() => {
    setAutoLaunchTraining(false);
  }, []);

  const startQuickMatch = useCallback(
    (ex: ExerciseType = 'pushups', format: MatchFormat = 'sprint_60') => {
      setActiveNav('arena');
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'queue:join', payload: { exercise: ex, format } }));
      }
    },
    []
  );

  const openFriendsSection = useCallback(
    (
      tab: FriendsTab,
      options?: { focusCreateTeam?: boolean; standaloneGuilds?: boolean; returnTo?: NavSection }
    ) => {
      navIntentSeqRef.current += 1;
      setFriendsNavIntent({
        tab,
        focusCreateTeam: options?.focusCreateTeam,
        standaloneGuilds: options?.standaloneGuilds,
        returnTo: options?.returnTo ?? activeNav,
        seq: navIntentSeqRef.current,
      });
      setActiveNav('friends');
    },
    [activeNav]
  );

  const openRankingsTab = useCallback((tab: RankingsTab) => {
    navIntentSeqRef.current += 1;
    setRankingsNavIntent({ tab, seq: navIntentSeqRef.current });
    setActiveNav('rankings');
  }, []);

  const openProfileSection = useCallback((section: ProfileSection) => {
    navIntentSeqRef.current += 1;
    setProfileNavIntent({ section, seq: navIntentSeqRef.current });
    setActiveNav('profile');
  }, []);

  const value: AppContextValue = {
    language,
    setLanguage,
    theme,
    setAccountTheme,
    recentAccounts,
    switchToAccount,
    startAddAccount,
    forgetRecentAccount,
    t,
    activeNav,
    setActiveNav,
    friendsNavIntent,
    rankingsNavIntent,
    profileNavIntent,
    openFriendsSection,
    openRankingsTab,
    openProfileSection,
    selectedTrainingExercise,
    setSelectedTrainingExercise,
    selectedCatalogItemId,
    setSelectedCatalogItemId,
    selectedTrainingMode,
    setSelectedTrainingMode,
    startTrainingFor,
    autoLaunchTraining,
    consumeAutoLaunchTraining,
    startQuickMatch,
    authReady,
    isOnline,
    offlineMode,
    hasCachedAccount: Boolean(cachedSnapshot),
    cachedAccountMeta: cachedSnapshot
      ? {
          displayName: cachedSnapshot.profile.displayName,
          username: cachedSnapshot.profile.username,
        }
      : null,
    pendingSyncCount,
    syncStatusNotice,
    enterCachedOfflineMode,
    enterGuestOfflineMode,
    exitOfflineMode,
    competitionEvents,
    levelUpEvent,
    dismissLevelUpEvent,
    newCollectibles,
    dismissNewCollectibles,
    equipCollectible,
    fetchPublicAthleteProfile,
    firebaseUser,
    profile,
    profileLoading,
    athleteRating,
    trainingSessions,
    exerciseRecords,
    matchHistory,
    friendRequestsIncoming,
    friendRequestsOutgoing,
    friendships,
    blockedUids,
    notifications,
    challengeProgress,
    communityTotals,
    teams,
    myTeam,
    teamStats,
    myTeamMembers,
    globalLeaderboard,
    weeklyLeaderboard,
    friendsLeaderboard,
    wsConnected,
    onlineCount,
    onlineUids,
    queueWaiting,
    activeMatch,
    completedMatch,
    incomingInvites,
    outgoingInvite,
    inviteOutcome,
    validationWarning,
    signOut,
    refreshUserFromAuth,
    createAthleteProfile,
    saveTrainingSession,
    updatePrivacyAndLang,
    updateProfilePhoto,
    searchUserByUsername,
    sendFriendRequest,
    respondFriendRequest,
    cancelFriendRequest,
    removeFriendship,
    blockUser,
    submitReport,
    createTeam,
    joinTeam,
    leaveTeam,
    hasMoreTrainingSessions,
    loadingMoreTrainingSessions,
    loadMoreTrainingSessions,
    hasMoreNotifications,
    loadingMoreNotifications,
    loadMoreNotifications,
    hasMoreTeams,
    loadingMoreTeams,
    loadMoreTeams,
    markAllNotificationsRead,
    refreshServerData,
    joinMatchmaking,
    leaveMatchmaking,
    sendMatchInvite,
    respondMatchInvite,
    cancelMatchInvite,
    clearInviteOutcome,
    confirmMatchReady,
    sendMatchRep,
    forfeitMatch,
    clearCompletedMatch,
    soundEnabled,
    setSoundEnabled,
    dailyGoalReps,
    setDailyGoalReps,
    reminderEnabled: reminderPref.enabled,
    reminderTime: reminderPref.time,
    setReminderPreference,
    deleteAthleteAccount,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
