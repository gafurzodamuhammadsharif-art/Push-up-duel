import type {
  ExerciseType,
  LeagueTier,
  MatchFormat,
  WorkoutModeId,
} from '../lib/competition';
import type { Language } from '../i18n/translations';
import type { AppThemeId } from '../lib/themes';

export type NavSection =
  | 'home'
  | 'quest'
  | 'training'
  | 'arena'
  | 'rankings'
  | 'friends'
  | 'profile';
export type FriendsTab = 'friends' | 'find' | 'requests' | 'teams';
export type RankingsTab = 'rank' | 'reps' | 'guilds';
export type ProfileSection =
  | 'hub'
  | 'hero'
  | 'gear'
  | 'achievements'
  | 'history'
  | 'notifications'
  | 'settings';
export interface FriendsNavIntent {
  tab: FriendsTab;
  focusCreateTeam?: boolean;
  standaloneGuilds?: boolean;
  returnTo: NavSection;
  seq: number;
}
export interface RankingsNavIntent {
  tab: RankingsTab;
  seq: number;
}
export interface ProfileNavIntent {
  section: ProfileSection;
  seq: number;
}
export type PrivacyLevel = 'public' | 'friends' | 'private';
export type AgeGroup = 'adult' | 'youth';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  accountStatus: 'active' | 'suspended';
  privacyProfile: PrivacyLevel;
  privacyActivity: PrivacyLevel;
  ageGroup: AgeGroup;
  preferredLang: Language;
  preferredTheme?: AppThemeId;
  teamId?: string;
  totalSessions: number;
  verifiedReps: number;
  manualReps: number;
  equippedCollectible?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AthleteRating {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  isPublic: boolean;
  rating: number;
  league: LeagueTier;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
  peakRating: number;
  weeklyReps: number;
  seasonReps?: number;
  seasonKey?: string;
  dailyReps?: number;
  dailyDateKey?: string;
  teamId?: string;
  xp?: number;
  level?: number;
  verifiedSessions?: number;
  highFormSessions?: number;
  bestStreak?: number;
  collectibles?: string[];
  equippedCollectible?: string | null;
  exerciseReps?: Partial<Record<ExerciseType, number>>;
  todayReps?: Partial<Record<ExerciseType, number>>;
  todayDateKey?: string;
  updatedAt?: string;
}

export interface TrainingSessionDoc {
  id: string;
  uid: string;
  exercise: ExerciseType;
  mode: 'camera_verified' | 'manual';
  workoutMode?: WorkoutModeId;
  verified: boolean;
  syncStatus?: 'synced' | 'pending_sync' | 'sync_error';
  pendingCameraVerification?: boolean;
  reps: number;
  durationSec: number;
  avgFormScore: number;
  earnedXp?: number;
  notes?: string;
  createdAtMs: number;
}

export interface ExerciseRecordDoc {
  id: string;
  uid: string;
  exercise: ExerciseType;
  bestVerifiedReps: number;
  bestDurationSec: number;
  totalVerifiedReps: number;
  totalManualReps: number;
}

export interface MatchParticipantState {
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

export interface ActiveMatchRoom {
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
  durationSec: number;
  targetReps: number | null;
}

export interface CompletedMatchRecord {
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

export interface MatchInviteRecord {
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

export interface InviteOutcome {
  status: 'rejected' | 'expired' | 'cancelled';
  exercise: ExerciseType;
  format: MatchFormat;
  targetName?: string;
}

export interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromUsername: string;
  fromDisplayName: string;
  status: 'pending' | 'accepted' | 'rejected';
}

export interface FriendshipDoc {
  id: string;
  userA: string;
  userB: string;
  userAUsername: string;
  userBUsername: string;
  friendUid: string;
  friendUsername: string;
}

export interface TeamDoc {
  id: string;
  name: string;
  tag: string;
  description: string;
  photoURL?: string;
  ownerUid: string;
  memberCount: number;
  isOpen: boolean;
}

export interface TeamMemberDoc {
  id: string;
  teamId: string;
  uid: string;
  username: string;
  displayName: string;
  role: 'owner' | 'member';
}

export interface NotificationDoc {
  id: string;
  uid: string;
  type:
    | 'friend_request'
    | 'match_invite'
    | 'match_accepted'
    | 'match_completed'
    | 'rank_changed'
    | 'team_invite'
    | 'challenge_completed'
    | 'level_up'
    | 'collectible_unlocked';
  title: string;
  body: string;
  refId?: string;
  read: boolean;
  createdAtMs: number;
}

export interface ChallengeProgressDoc {
  id: string;
  challengeId: string;
  uid: string;
  progressReps: number;
  completed: boolean;
}

export interface PublicAthleteProfileView {
  uid: string;
  username: string;
  displayName: string;
  photoURL?: string;
  isPublic: boolean;
  rating: number;
  league: LeagueTier;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
  peakRating: number;
  xp: number;
  level: number;
  weeklyReps: number;
  seasonReps: number;
  teamId?: string;
  collectibles: string[];
  equippedCollectible: string | null;
  exerciseReps: Partial<Record<ExerciseType, number>>;
  recentMatches: CompletedMatchRecord[];
}

export interface CompetitionEventOverview {
  id: string;
  scope: 'daily' | 'weekly' | 'seasonal' | 'team';
  category?: 'tournament' | 'event';
  metric?: 'reps' | 'rating';
  exercise: ExerciseType;
  periodKey: string;
  targetReps?: number;
  endsAtMs?: number;
  leaders: {
    uid: string;
    username: string;
    displayName: string;
    photoURL?: string;
    score: number;
    league: LeagueTier;
    teamId?: string;
    wins?: number;
    matchesPlayed?: number;
  }[];
  teamLeaders?: {
    teamId: string;
    weeklyReps: number;
    seasonReps: number;
    totalRating: number;
    memberCount: number;
  }[];
}

