import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  CalendarCheck,
  Camera,
  Check,
  ChevronRight,
  Flag,
  Flame,
  Globe,
  Lock,
  LogOut,
  Pencil,
  Repeat,
  Settings,
  Shield,
  Snowflake,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { AthleteHero3D } from '../components/AthleteHero3D';
import { CollectibleArtwork } from '../components/CollectibleArtwork';
import { ExerciseSilhouetteIcon, TierCrestBadge } from '../components/ExerciseIcons';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { ThemeIcon, ThemePickerGrid } from '../components/ThemeDecorations';
import { useApp } from '../context/AppContext';
import { LANGUAGES, type Language } from '../i18n/translations';
import {
  COLLECTIBLE_CATALOG,
  getCollectibleProgress,
  RARITY_STYLE,
  type AthleteUnlockStats,
} from '../lib/collectibles';
import {
  calculateStreakAndWeekCalendar,
  calculateXpFromRecords,
  computeAthleteMissions,
  computeQuestProgress,
  computeRankingPlacements,
  EXERCISE_ORDER,
  getExerciseDisciplineRank,
  getLevelTierStyle,
  getLocalDateKey,
  type ExerciseType,
} from '../lib/competition';
import { buildHeroLoadout } from '../lib/heroAvatar';
import { playRepCue } from '../lib/soundEffects';
import {
  compressImageToDataUrl,
  PRESET_AVATARS,
  resolveMediaUrl,
} from '../lib/mediaAssets';
import type { ProfileSection } from '../types/app';

type GearFilter = 'all' | 'winter' | 'owned' | 'locked';

export const ProfileView: React.FC = () => {
  const {
    t,
    theme,
    setAccountTheme,
    recentAccounts,
    switchToAccount,
    startAddAccount,
    forgetRecentAccount,
    language,
    setLanguage,
    profile,
    athleteRating,
    exerciseRecords,
    trainingSessions,
    matchHistory,
    friendships,
    teams,
    globalLeaderboard,
    weeklyLeaderboard,
    friendsLeaderboard,
    notifications,
    hasMoreTrainingSessions,
    loadingMoreTrainingSessions,
    loadMoreTrainingSessions,
    hasMoreNotifications,
    loadingMoreNotifications,
    loadMoreNotifications,
    soundEnabled,
    setSoundEnabled,
    dailyGoalReps,
    updatePrivacyAndLang,
    updateProfilePhoto,
    markAllNotificationsRead,
    profileNavIntent,
    openFriendsSection,
    setActiveNav,
    signOut,
    deleteAthleteAccount,
    offlineMode,
    isOnline,
    pendingSyncCount,
    exitOfflineMode,
    equipCollectible,
  } = useApp();
  const isOfflineState = offlineMode !== 'none' || !isOnline;

  const [section, setSection] = useState<ProfileSection>(
    () => profileNavIntent?.section ?? 'hub'
  );
  const lastProfileIntentRef = React.useRef<number>(0);

  useEffect(() => {
    if (!profileNavIntent || profileNavIntent.seq === lastProfileIntentRef.current) return;
    lastProfileIntentRef.current = profileNavIntent.seq;
    setSection(profileNavIntent.section);
  }, [profileNavIntent]);
  const [gearFilter, setGearFilter] = useState<GearFilter>('all');
  const [equippingId, setEquippingId] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [inlineName, setInlineName] = useState(profile?.displayName || '');
  const [preferredLang, setPreferredLang] = useState<Language>(
    profile?.preferredLang || language
  );
  const [saving, setSaving] = useState(false);

  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string>(profile?.photoURL || '');
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setInlineName(profile.displayName);
      setPreferredLang(profile.preferredLang || language);
    }
  }, [profile?.displayName, profile?.preferredLang, language]);

  const openSection = (next: ProfileSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const verifiedByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps;
    }
    return map;
  }, [exerciseRecords]);

  const totalByExercise = useMemo(() => {
    const map: Partial<Record<ExerciseType, number>> = {};
    for (const r of exerciseRecords) {
      map[r.exercise] = r.totalVerifiedReps + r.totalManualReps;
    }
    return map;
  }, [exerciseRecords]);

  const totalAllReps = useMemo(
    () => EXERCISE_ORDER.reduce((sum, ex) => sum + (totalByExercise[ex] ?? 0), 0),
    [totalByExercise]
  );

  const xpSummary = useMemo(
    () =>
      calculateXpFromRecords({
        records: exerciseRecords.map((r) => ({
          exercise: r.exercise,
          totalVerifiedReps: r.totalVerifiedReps,
        })),
        matchesPlayed: athleteRating?.matchesPlayed ?? 0,
        matchesWon: athleteRating?.wins ?? 0,
        serverXp: athleteRating?.xp,
      }),
    [exerciseRecords, athleteRating?.matchesPlayed, athleteRating?.wins, athleteRating?.xp]
  );

  const levelStyle = getLevelTierStyle(xpSummary.level);

  const streak = useMemo(
    () => calculateStreakAndWeekCalendar(trainingSessions.map((s) => s.createdAtMs)),
    [trainingSessions]
  );

  const questSummary = useMemo(
    () => computeQuestProgress(verifiedByExercise),
    [verifiedByExercise]
  );

  const missionAndCollectibleStats = useMemo(() => {
    const todayKey = getLocalDateKey(Date.now());
    const todayVerifiedReps = trainingSessions
      .filter((s) => s.verified && getLocalDateKey(s.createdAtMs) === todayKey)
      .reduce((acc, s) => acc + s.reps, 0);
    const verifiedSessions = trainingSessions.filter((s) => s.verified).length;
    const highFormSessions = trainingSessions.filter(
      (s) => s.verified && s.avgFormScore >= 90
    ).length;
    const totalVerifiedReps = EXERCISE_ORDER.reduce(
      (sum, ex) => sum + (verifiedByExercise[ex] ?? 0),
      0
    );
    const unlockStats: AthleteUnlockStats = {
      verifiedSessions: Math.max(verifiedSessions, athleteRating?.verifiedSessions ?? 0),
      verifiedReps: Math.max(totalVerifiedReps, profile?.verifiedReps ?? 0),
      bestStreak: Math.max(streak.bestStreak, athleteRating?.bestStreak ?? 0),
      highFormSessions: Math.max(highFormSessions, athleteRating?.highFormSessions ?? 0),
      wins: athleteRating?.wins ?? 0,
      level: xpSummary.level,
      questStages: questSummary.completedCount,
      league: athleteRating?.league ?? 'Bronze',
    };
    const missions = computeAthleteMissions({
      todayVerifiedReps,
      dailyGoalReps,
      weeklyVerifiedReps: athleteRating?.weeklyReps ?? todayVerifiedReps,
      highFormSessionsCount: unlockStats.highFormSessions,
      streakDays: unlockStats.bestStreak,
      wins: unlockStats.wins,
      completedQuestStages: unlockStats.questStages,
      verifiedByExercise,
    });
    return { unlockStats, missions };
  }, [
    trainingSessions,
    athleteRating,
    verifiedByExercise,
    profile?.verifiedReps,
    streak.bestStreak,
    xpSummary.level,
    questSummary.completedCount,
    dailyGoalReps,
  ]);

  const collectibleItemsWithStatus = useMemo(() => {
    return COLLECTIBLE_CATALOG.map((item) => {
      const prog = getCollectibleProgress(item, missionAndCollectibleStats.unlockStats);
      const serverUnlocked = (athleteRating?.collectibles || []).includes(item.id);
      const unlocked = prog.unlocked || serverUnlocked;
      return { item, prog, unlocked };
    });
  }, [missionAndCollectibleStats.unlockStats, athleteRating?.collectibles]);

  const unlockedGearCount = useMemo(
    () => collectibleItemsWithStatus.filter((x) => x.unlocked).length,
    [collectibleItemsWithStatus]
  );

  const winterGearCount = useMemo(
    () => collectibleItemsWithStatus.filter((x) => x.item.season === 'winter').length,
    [collectibleItemsWithStatus]
  );

  const unlockedCollectibleIds = useMemo(
    () => collectibleItemsWithStatus.filter((x) => x.unlocked).map((x) => x.item.id),
    [collectibleItemsWithStatus]
  );

  const heroLoadout = useMemo(
    () =>
      buildHeroLoadout({
        league: athleteRating?.league ?? 'Bronze',
        level: xpSummary.level,
        wins: athleteRating?.wins ?? 0,
        verifiedReps: missionAndCollectibleStats.unlockStats.verifiedReps,
        bestStreak: missionAndCollectibleStats.unlockStats.bestStreak,
        highFormSessions: missionAndCollectibleStats.unlockStats.highFormSessions,
        questStages: missionAndCollectibleStats.unlockStats.questStages,
        unlockedCollectibles: unlockedCollectibleIds,
        equippedCollectible: athleteRating?.equippedCollectible ?? profile?.equippedCollectible ?? null,
        theme,
      }),
    [
      athleteRating?.league,
      athleteRating?.wins,
      athleteRating?.equippedCollectible,
      profile?.equippedCollectible,
      xpSummary.level,
      missionAndCollectibleStats.unlockStats,
      unlockedCollectibleIds,
      theme,
    ]
  );

  const filteredGear = useMemo(() => {
    if (gearFilter === 'winter')
      return collectibleItemsWithStatus.filter((x) => x.item.season === 'winter');
    if (gearFilter === 'owned') return collectibleItemsWithStatus.filter((x) => x.unlocked);
    if (gearFilter === 'locked') return collectibleItemsWithStatus.filter((x) => !x.unlocked);
    return collectibleItemsWithStatus;
  }, [collectibleItemsWithStatus, gearFilter]);

  const placements = useMemo(() => {
    if (!profile) return { firstPlace: 0, top3: 0, top10: 0, top50: 0 };
    const positions: number[] = [];
    const gIdx = globalLeaderboard.findIndex((e) => e.uid === profile.uid);
    if (gIdx >= 0) positions.push(gIdx + 1);
    const wIdx = weeklyLeaderboard.findIndex((e) => e.uid === profile.uid);
    if (wIdx >= 0) positions.push(wIdx + 1);
    const fIdx = friendsLeaderboard.findIndex((e) => e.uid === profile.uid);
    if (fIdx >= 0) positions.push(fIdx + 1);
    return computeRankingPlacements(positions);
  }, [profile, globalLeaderboard, weeklyLeaderboard, friendsLeaderboard]);

  const analyticsData = useMemo(() => {
    const camSessions = trainingSessions.filter(
      (s) => s.mode === 'camera_verified' && s.avgFormScore > 0
    );
    const avgForm =
      camSessions.length > 0
        ? Math.round(camSessions.reduce((acc, s) => acc + s.avgFormScore, 0) / camSessions.length)
        : 0;
    const totalRepsSum = trainingSessions.reduce((acc, s) => acc + s.reps, 0);
    const verifiedRepsSum = trainingSessions
      .filter((s) => s.verified)
      .reduce((acc, s) => acc + s.reps, 0);
    const verifiedRatioPct =
      totalRepsSum > 0 ? Math.round((verifiedRepsSum / totalRepsSum) * 100) : 0;

    const repsByDay = new Map<string, number>();
    for (const s of trainingSessions) {
      const k = getLocalDateKey(s.createdAtMs);
      repsByDay.set(k, (repsByDay.get(k) ?? 0) + s.reps);
    }
    const dayBars = streak.last7Days.map((d) => ({
      dateKey: d.dateKey,
      dayNumber: d.dayNumber,
      reps: repsByDay.get(d.dateKey) ?? 0,
    }));
    const maxDayReps = Math.max(1, ...dayBars.map((b) => b.reps));

    return { avgForm, verifiedRatioPct, dayBars, maxDayReps };
  }, [trainingSessions, streak.last7Days]);

  if (!profile) return null;

  const myTeam = teams.find((tm) => tm.id === profile.teamId) || null;
  const initials = (profile.displayName || profile.username || 'A').slice(0, 2).toUpperCase();
  const equippedId = athleteRating?.equippedCollectible ?? profile.equippedCollectible ?? null;
  const equippedItem = equippedId
    ? COLLECTIBLE_CATALOG.find((c) => c.id === equippedId) || null
    : null;
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;
  const completedMissionsCount = missionAndCollectibleStats.missions.filter((m) => m.completed).length;

  const ringRadius = 28;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - xpSummary.levelProgressPct / 100);

  const handleInlineNameSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inlineName.trim()) return;
    setSaving(true);
    try {
      await updatePrivacyAndLang({
        displayName: inlineName,
        privacyProfile: profile.ageGroup === 'adult' ? 'public' : profile.privacyProfile,
        privacyActivity: 'public',
        preferredLang,
      });
      setEditingName(false);
    } finally {
      setSaving(false);
    }
  };

  const handleLanguageChange = async (nextLang: Language) => {
    setPreferredLang(nextLang);
    setLanguage(nextLang);
    await updatePrivacyAndLang({
      displayName: inlineName || profile.displayName,
      privacyProfile: profile.ageGroup === 'adult' ? 'public' : profile.privacyProfile,
      privacyActivity: 'public',
      preferredLang: nextLang,
    });
  };

  const handleOpenPhotoPicker = () => {
    setSelectedPhoto(profile.photoURL || '');
    setPhotoError(null);
    setPhotoModalOpen(true);
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError(null);
    setPhotoBusy(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setSelectedPhoto(dataUrl);
    } catch {
      setPhotoError(language === 'en' ? 'Could not load image.' : language === 'tg' ? 'Тасвир бор нашуд.' : 'Не удалось обработать фото.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSavePhoto = async () => {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await updateProfilePhoto(selectedPhoto);
      setPhotoModalOpen(false);
    } catch {
      setPhotoError(t.auth.errors.generic);
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      const res = await deleteAthleteAccount();
      if (!res.ok) {
        setDeleteError(
          res.error === 'reauth_required'
            ? t.profile.deleteReauthError
            : t.auth.errors.generic
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  const renderBackHeader = (title: string, right?: React.ReactNode) => (
    <div className="flex items-center justify-between gap-3 pb-1">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => openSection('hub')}
          aria-label={t.common.back}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#121722] text-white transition-colors hover:border-[#10B981]/50 hover:text-[#34D399]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white truncate">
          {title}
        </h1>
      </div>
      {right}
    </div>
  );

  // ------------------------------------------------------------------
  // SUB-VIEW: 3D ATHLETE HERO STUDIO
  // ------------------------------------------------------------------
  if (section === 'hero') {
    const unlockedItems = collectibleItemsWithStatus.filter((x) => x.unlocked);
    const activeWeaponName = heroLoadout.handWeapon
      ? t.collectibles.items[heroLoadout.handWeapon]?.name || heroLoadout.handWeapon
      : t.hero3d.noWeaponEquipped;

    return (
      <div className="space-y-5">
        {renderBackHeader(
          t.hero3d.shortTitle,
          <button
            type="button"
            onClick={() => openSection('gear')}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-[#121722] px-3.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#38BDF8]/60 hover:text-white"
          >
            <Swords className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>{t.collectibles.shortTitle}</span>
          </button>
        )}

        {/* Interactive 3D Hero Stage */}
        <AthleteHero3D
          loadout={heroLoadout}
          labels={t.hero3d.controls}
          className="h-[490px] sm:h-[560px] w-full"
        />

        {/* Hero Summary Stats */}
        <section className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#8F96A8]">{t.hero3d.armorTierLabel}</p>
            <p className="mt-1 text-sm font-bold text-white truncate">
              {t.hero3d.armorTiers[heroLoadout.armorTier]}
            </p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#8F96A8]">{t.hero3d.equippedLabel}</p>
            <p className="mt-1 text-sm font-bold text-[#38BDF8] truncate">{activeWeaponName}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#8F96A8]">{t.collectibles.shortTitle}</p>
            <p className="mt-1 font-mono-tabular text-sm font-bold text-[#34D399]">
              {unlockedGearCount}/{COLLECTIBLE_CATALOG.length}
            </p>
          </div>
        </section>

        {/* Orbiting Achievements Strip */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8F96A8]">
              {t.hero3d.orbitTitle}
            </h2>
            <span className="text-xs font-semibold text-[#38BDF8]">
              {t.leagues[athleteRating?.league || 'Bronze']}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {heroLoadout.orbitalProps.map((prop) => (
              <div
                key={prop.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-white/[0.06] bg-[#0E131D] px-3 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: prop.accentHex }}
                  />
                  <span className="text-xs font-medium text-[#CBD5E1] truncate">
                    {t.hero3d.orbitLabels[prop.labelKey]}
                  </span>
                </div>
                <span className="font-mono-tabular text-xs font-bold text-white shrink-0">
                  {prop.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Live Equip Strip */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#8F96A8]">
              {t.hero3d.gearSwitcherTitle}
            </h2>
            <button
              type="button"
              onClick={() => openSection('gear')}
              className="text-xs font-semibold text-[#34D399] hover:underline"
            >
              {t.hero3d.manageArmoryBtn}
            </button>
          </div>
          {unlockedItems.length === 0 ? (
            <p className="text-xs text-[#8F96A8] leading-relaxed">{t.hero3d.subtitle}</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {unlockedItems.map(({ item }) => {
                const isEquipped = equippedId === item.id;
                const copy = t.collectibles.items[item.id];
                const style = RARITY_STYLE[item.rarity];
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isOfflineState || equippingId === item.id}
                    onClick={async () => {
                      setEquippingId(item.id);
                      await equipCollectible(isEquipped ? null : item.id);
                      setEquippingId(null);
                    }}
                    className={`flex items-center gap-2.5 rounded-2xl border p-2 text-left transition-colors disabled:opacity-50 ${
                      isEquipped
                        ? 'border-[#34D399] bg-[#0F2A22]/80'
                        : 'border-white/[0.08] bg-[#0E131D] hover:border-[#38BDF8]/50'
                    }`}
                  >
                    <div className="theme-preserve-dark shrink-0">
                      <CollectibleArtwork
                        id={item.id}
                        rarity={item.rarity}
                        alt={copy?.name || item.id}
                        className="h-11 w-11"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-white truncate">
                        {copy?.name || item.id}
                      </p>
                      <p className={`text-[10px] font-semibold truncate ${isEquipped ? 'text-[#34D399]' : style.badgeText}`}>
                        {isEquipped ? t.hero3d.equippedLabel : t.collectibles.slot[item.slot]}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SUB-VIEW: GEAR / ARMORY (minimal photo-first gallery)
  // ------------------------------------------------------------------
  if (section === 'gear') {
    return (
      <div className="space-y-5">
        {renderBackHeader(
          t.collectibles.shortTitle,
          <span className="font-mono-tabular text-sm font-semibold text-[#8F96A8] shrink-0">
            <span className="text-[#34D399]">{unlockedGearCount}</span>/{COLLECTIBLE_CATALOG.length}
          </span>
        )}

        <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#121722] p-1 sm:grid-cols-4">
          {(
            [
              { id: 'all', label: t.collectibles.filterAll, count: COLLECTIBLE_CATALOG.length },
              { id: 'winter', label: t.collectibles.filterWinter, count: winterGearCount },
              { id: 'owned', label: t.collectibles.filterOwned, count: unlockedGearCount },
              {
                id: 'locked',
                label: t.collectibles.filterLocked,
                count: COLLECTIBLE_CATALOG.length - unlockedGearCount,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setGearFilter(tab.id)}
              className={`min-h-[40px] rounded-lg px-2 text-xs font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                gearFilter === tab.id
                  ? tab.id === 'winter'
                    ? 'bg-[#38BDF8]/20 text-[#38BDF8]'
                    : 'bg-[#10B981]/20 text-[#34D399]'
                  : 'text-[#8F96A8] hover:text-white'
              }`}
            >
              {tab.id === 'winter' && <Snowflake className="h-3.5 w-3.5 shrink-0" />}
              <span>
                {tab.label} · {tab.count}
              </span>
            </button>
          ))}
        </div>

        {(gearFilter === 'all' || gearFilter === 'winter') && (
          <div className="flex items-start gap-3 rounded-2xl border border-[#38BDF8]/30 bg-gradient-to-r from-[#0E1E2E] to-[#121722] p-4 theme-preserve-dark">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#BAE6FD]">
              <Snowflake className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-bold text-white">{t.collectibles.winterSectionTitle}</p>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                {t.collectibles.winterSectionSub}
              </p>
            </div>
          </div>
        )}

        {filteredGear.length === 0 ? (
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] px-6 py-12 text-center space-y-3">
            <Swords className="mx-auto h-7 w-7 text-[#64748B]" />
            <p className="text-sm text-[#94A3B8] max-w-xs mx-auto leading-relaxed">
              {t.collectibles.emptyOwned}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {filteredGear.map(({ item, prog, unlocked }) => {
              const isEquipped = equippedId === item.id;
              const style = RARITY_STYLE[item.rarity];
              const copy = t.collectibles.items[item.id];
              const isWinter = item.season === 'winter';
              return (
                <article
                  key={item.id}
                  className={`flex flex-col rounded-2xl border bg-[#121722] p-2.5 sm:p-3 transition-colors ${
                    isEquipped
                      ? 'border-[#10B981]/70'
                      : isWinter
                        ? 'border-[#38BDF8]/35'
                        : unlocked
                          ? 'border-white/[0.1]'
                          : 'border-white/[0.06]'
                  }`}
                >
                  <div className="theme-preserve-dark relative">
                    <CollectibleArtwork
                      id={item.id}
                      rarity={item.rarity}
                      alt={copy?.name || item.id}
                      variant="tile"
                      className={`aspect-square w-full ${unlocked ? '' : isWinter ? 'opacity-80' : 'grayscale opacity-50'}`}
                    />
                    {isWinter && (
                      <span
                        title={t.collectibles.winterBadge}
                        className="absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#071524]/85 text-[#7DD3FC] border border-[#38BDF8]/40"
                      >
                        <Snowflake className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {isEquipped && (
                      <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-[#051B14]">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {!unlocked && (
                      <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#0A0D12]/80 text-[#94A3B8]">
                        <Lock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col pt-3 space-y-2.5">
                    <div className="space-y-0.5 min-w-0">
                      <h2 className="text-sm font-bold text-white leading-tight truncate">
                        {copy?.name || item.id}
                      </h2>
                      <p className={`text-[11px] font-medium truncate ${style.badgeText}`}>
                        {t.collectibles.rarity[item.rarity]} · {t.collectibles.slot[item.slot]}
                      </p>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        disabled={isOfflineState || equippingId === item.id}
                        onClick={async () => {
                          setEquippingId(item.id);
                          await equipCollectible(isEquipped ? null : item.id);
                          setEquippingId(null);
                        }}
                        className={`mt-auto min-h-[40px] w-full rounded-full px-3 text-xs font-bold transition-colors disabled:opacity-50 ${
                          isEquipped
                            ? 'border border-[#34D399]/50 bg-[#0F2A22] text-[#34D399]'
                            : 'bg-[#10B981] text-[#051B14] hover:bg-[#34D399]'
                        }`}
                      >
                        {isEquipped ? t.collectibles.unequipBtn : t.collectibles.equipBtn}
                      </button>
                    ) : (
                      <div className="mt-auto space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#8F96A8] truncate">{copy?.unlockHint}</span>
                          <span className="font-mono-tabular font-semibold text-[#CBD5E1] shrink-0">
                            {prog.current}/{prog.target}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0D12]">
                          <div
                            className="h-full rounded-full bg-[#10B981]/75"
                            style={{ width: `${Math.max(4, prog.pct)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SUB-VIEW: ACHIEVEMENTS & MISSIONS
  // ------------------------------------------------------------------
  if (section === 'achievements') {
    return (
      <div className="space-y-6">
        {renderBackHeader(t.missions.title)}

        {/* Level & XP Progress Ring */}
        <section className={`rounded-3xl border border-white/[0.08] bg-gradient-to-br ${levelStyle.ringBg} p-5`}>
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative flex h-18 w-18 shrink-0 items-center justify-center">
              <svg className="h-18 w-18 -rotate-90" viewBox="0 0 68 68" aria-hidden="true">
                <circle cx="34" cy="34" r={ringRadius} fill="none" stroke="#0E131D" strokeWidth="5.5" />
                <circle
                  cx="34"
                  cy="34"
                  r={ringRadius}
                  fill="none"
                  stroke={levelStyle.accentHex}
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-[9px] font-bold tracking-wider text-[#8F96A8]">
                  {t.quest.levelShort}
                </span>
                <span className="font-mono-tabular text-lg font-bold text-white">
                  {xpSummary.level}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white truncate">
                  {t.profile.levelTitle} {xpSummary.level} ·{' '}
                  <span style={{ color: levelStyle.accentHex }}>
                    {t.levels.tiers[xpSummary.tierKey]}
                  </span>
                </h2>
                <span className="font-mono-tabular text-xs font-semibold text-[#34D399] shrink-0">
                  {xpSummary.totalXp.toLocaleString()} {t.quest.xpLabel}
                </span>
              </div>
              <p className="font-mono-tabular text-xs text-[#8F96A8]">
                {xpSummary.xpIntoLevel} / {xpSummary.xpForNextLevel} {t.quest.xpLabel}{' '}
                {t.profile.xpToNextLevel} {xpSummary.level + 1}
              </p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0E131D]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(5, xpSummary.levelProgressPct)}%`,
                    backgroundColor: levelStyle.accentHex,
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Missions */}
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
              {t.missions.title}
            </h2>
            <span className="font-mono-tabular text-xs text-[#8F96A8]">
              {completedMissionsCount}/{missionAndCollectibleStats.missions.length}
            </span>
          </div>
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] px-5">
            {missionAndCollectibleStats.missions.map((m) => {
              const pct = Math.min(100, Math.round((m.current / m.target) * 100));
              const copy = t.missions.items[m.id];
              return (
                <div key={m.id} className="py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{copy?.name || m.id}</p>
                      <p className="text-xs text-[#8F96A8] mt-0.5">{copy?.desc}</p>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-xs font-bold text-[#F59E0B]">
                      +{m.xpReward} XP
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0D12]">
                    <div
                      className={`h-full rounded-full ${m.completed ? 'bg-[#34D399]' : 'bg-[#38BDF8]'}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                    <span className={m.completed ? 'text-[#34D399] font-bold' : 'text-[#8F96A8]'}>
                      {m.current} / {m.target}
                    </span>
                    {m.completed && <Check className="h-3.5 w-3.5 text-[#34D399]" />}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Discipline Ranks */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
            {t.profile.disciplineRanksSection}
          </h2>
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] px-5">
            {EXERCISE_ORDER.map((ex) => {
              const tier = getExerciseDisciplineRank(ex, verifiedByExercise[ex] ?? 0);
              return (
                <div key={ex} className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3.5">
                    <ExerciseSilhouetteIcon exercise={ex} className="h-6 w-6" />
                    <span className="text-sm font-medium text-white">{t.exercises[ex].name}</span>
                  </div>
                  <TierCrestBadge tier={tier} label={t.leagues[tier]} />
                </div>
              );
            })}
          </div>
        </section>

        {/* Ranking Placements */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
            {t.profile.placementsSection}
          </h2>
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: t.profile.firstPlace, count: placements.firstPlace, accent: 'text-[#F59E0B]' },
                { label: t.profile.top3, count: placements.top3, accent: 'text-[#34D399]' },
                { label: t.profile.top10, count: placements.top10, accent: 'text-[#38BDF8]' },
                { label: t.profile.top50, count: placements.top50, accent: 'text-[#CBD5E1]' },
              ].map((item) => (
                <div key={item.label} className="space-y-1.5">
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E131D]">
                    <Award className={`h-4 w-4 ${item.count > 0 ? item.accent : 'text-[#64748B]'}`} />
                  </div>
                  <p className="font-mono-tabular text-xl font-bold text-white">{item.count}</p>
                  <p className="text-[11px] text-[#8F96A8]">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SUB-VIEW: ANALYTICS & HISTORY
  // ------------------------------------------------------------------
  if (section === 'history') {
    return (
      <div className="space-y-6">
        {renderBackHeader(t.catalog.analyticsTitle)}

        {/* Weekly Form Chart */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-4">
          <div className="grid grid-cols-2 gap-4 border-b border-white/[0.08] pb-3.5">
            <div>
              <span className="text-xs text-[#8F96A8]">{t.training.formQuality}</span>
              <p className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#34D399]">
                {analyticsData.avgForm > 0 ? `${analyticsData.avgForm}%` : '—'}
              </p>
            </div>
            <div>
              <span className="text-xs text-[#8F96A8]">{t.common.verified}</span>
              <p className="mt-0.5 font-mono-tabular text-2xl font-bold text-[#38BDF8]">
                {analyticsData.verifiedRatioPct}%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-7 items-end gap-2 h-28 pt-1">
            {analyticsData.dayBars.map((b) => {
              const pct = Math.max(8, Math.round((b.reps / analyticsData.maxDayReps) * 100));
              return (
                <div key={b.dateKey} className="flex h-full flex-col items-center justify-end gap-1">
                  <span className="font-mono-tabular text-[10px] text-[#CBD5E1]">
                    {b.reps > 0 ? b.reps : ''}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      className="w-5 rounded-t-md bg-[#10B981]"
                      style={{ height: `${b.reps > 0 ? pct : 6}%`, opacity: b.reps > 0 ? 1 : 0.2 }}
                    />
                  </div>
                  <span className="font-mono-tabular text-[10px] text-[#8F96A8]">
                    {b.dayNumber}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2x2 Stats */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-4 space-y-1.5">
            <Repeat className="h-4 w-4 text-[#34D399]" />
            <p className="font-mono-tabular text-2xl font-bold text-white">{totalAllReps}</p>
            <p className="text-xs text-[#8F96A8]">{t.profile.totalRepsStat}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-4 space-y-1.5">
            <CalendarCheck className="h-4 w-4 text-[#38BDF8]" />
            <p className="font-mono-tabular text-2xl font-bold text-white">
              {profile.totalSessions}
            </p>
            <p className="text-xs text-[#8F96A8]">{t.profile.sessionsStat}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-4 space-y-1.5">
            <Flag className="h-4 w-4 text-[#F59E0B]" />
            <p className="font-mono-tabular text-2xl font-bold text-white">
              {questSummary.completedCount}
            </p>
            <p className="text-xs text-[#8F96A8]">{t.profile.stagesClearedStat}</p>
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#121722] p-4 space-y-1.5">
            <Flame className="h-4 w-4 text-[#FB923C]" />
            <p className="font-mono-tabular text-2xl font-bold text-white">
              {streak.bestStreak} {t.profile.daysUnit}
            </p>
            <p className="text-xs text-[#8F96A8]">{t.profile.bestStreakStat}</p>
          </div>
        </section>

        {/* All-Time Reps */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
            {t.profile.allTimeRepsSection}
          </h2>
          <div className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] px-5">
            {EXERCISE_ORDER.map((ex) => (
              <div key={ex} className="flex items-center justify-between py-3.5">
                <div className="flex items-center gap-3.5">
                  <ExerciseSilhouetteIcon exercise={ex} className="h-6 w-6" />
                  <span className="text-sm font-medium text-white">{t.exercises[ex].name}</span>
                </div>
                <span className="font-mono-tabular text-base font-bold text-white">
                  {totalByExercise[ex] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Arena W/D/L */}
        <section className="space-y-2.5">
          <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
            {t.profile.arenaSection}
          </h2>
          <div className="grid grid-cols-3 rounded-3xl border border-white/[0.08] bg-[#121722] p-5 text-center">
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-[#34D399]">
                {athleteRating?.wins ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#8F96A8]">{t.profile.winsStat}</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-[#F59E0B]">
                {athleteRating?.draws ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#8F96A8]">{t.profile.drawsStat}</p>
            </div>
            <div>
              <p className="font-mono-tabular text-2xl font-bold text-[#FB7185]">
                {athleteRating?.losses ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#8F96A8]">{t.profile.lossesStat}</p>
            </div>
          </div>
        </section>

        {/* Training History */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              {t.profile.trainingHistory}
            </h2>
            {pendingSyncCount > 0 && (
              <span className="font-mono-tabular text-xs font-semibold text-amber-300">
                {t.offline.pendingSyncCount}: {pendingSyncCount}
              </span>
            )}
          </div>
          {trainingSessions.length === 0 ? (
            <p className="text-sm text-[#8F96A8]">{t.profile.noTrainingHistory}</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {trainingSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-2.5 text-sm gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{t.exercises[s.exercise].name}</p>
                    <p className="text-xs text-[#8F96A8] truncate">
                      {s.syncStatus === 'pending_sync'
                        ? t.offline.pendingSyncBadge
                        : s.verified
                          ? t.common.verified
                          : t.common.manual}{' '}
                      · {new Date(s.createdAtMs).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right font-mono-tabular shrink-0">
                    <div className={`font-bold ${s.verified ? 'text-[#34D399]' : 'text-[#CBD5E1]'}`}>
                      {s.reps} {t.exercises[s.exercise].unit}
                    </div>
                    <div className="text-xs text-[#8F96A8]">
                      {s.durationSec}
                      {t.common.secondsShort}
                    </div>
                  </div>
                </div>
              ))}
              {hasMoreTrainingSessions && (
                <div className="pt-3 text-center">
                  <button
                    type="button"
                    disabled={loadingMoreTrainingSessions}
                    onClick={() => void loadMoreTrainingSessions()}
                    className="min-h-[38px] rounded-full border border-white/15 bg-[#0E131D] px-5 text-xs font-semibold text-[#CBD5E1] hover:border-[#10B981] hover:text-white disabled:opacity-50"
                  >
                    {loadingMoreTrainingSessions ? t.common.loading : t.common.loadMore}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Competition History */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3">
          <h2 className="font-display text-xl font-bold text-white">
            {t.profile.competitionHistory}
          </h2>
          {matchHistory.length === 0 ? (
            <p className="text-sm text-[#8F96A8]">{t.profile.noMatchHistory}</p>
          ) : (
            <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
              {matchHistory.slice(0, 20).map((m) => {
                const isP1 = m.player1.uid === profile.uid;
                const me = isP1 ? m.player1 : m.player2;
                const opp = isP1 ? m.player2 : m.player1;
                const won = m.winnerUid === profile.uid;
                return (
                  <div key={m.matchId} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-white">
                        {t.exercises[m.exercise].name} vs @{opp.username}
                      </p>
                      <p className="text-xs text-[#8F96A8] font-mono-tabular">
                        {me.verifiedReps} : {opp.verifiedReps}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <div
                        className={`text-xs font-semibold ${
                          m.isDraw ? 'text-[#CBD5E1]' : won ? 'text-[#34D399]' : 'text-[#FB7185]'
                        }`}
                      >
                        {m.isDraw ? t.arena.draw : won ? t.arena.victory : t.arena.defeat}
                      </div>
                      <div className="text-xs text-[#8F96A8]">
                        {me.ratingDelta >= 0 ? `+${me.ratingDelta}` : me.ratingDelta}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SUB-VIEW: NOTIFICATIONS
  // ------------------------------------------------------------------
  if (section === 'notifications') {
    return (
      <div className="space-y-5">
        {renderBackHeader(
          t.profile.notificationsTitle,
          unreadNotificationsCount > 0 ? (
            <button
              type="button"
              onClick={() => void markAllNotificationsRead()}
              className="text-xs font-semibold text-[#34D399] hover:underline shrink-0"
            >
              {t.profile.markAllRead}
            </button>
          ) : undefined
        )}

        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5">
          {notifications.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Bell className="mx-auto h-7 w-7 text-[#64748B]" />
              <p className="text-sm text-[#8F96A8]">{t.profile.noNotifications}</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {notifications.map((n) => {
                const dt = new Date(n.createdAtMs);
                const isToday = dt.toDateString() === new Date().toDateString();
                const timeLabel = isToday
                  ? dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : dt.toLocaleDateString();
                const handleOpenNotification = () => {
                  if (n.type === 'friend_request') {
                    openFriendsSection('requests');
                  } else if (
                    n.type === 'match_invite' ||
                    n.type === 'match_accepted' ||
                    n.type === 'match_completed'
                  ) {
                    setActiveNav('arena');
                  } else if (n.type === 'team_invite') {
                    openFriendsSection('teams');
                  }
                };
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={handleOpenNotification}
                    className="w-full py-3.5 space-y-1 text-left transition-colors hover:bg-white/[0.02]"
                  >
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 min-w-0">
                        {!n.read && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-[#10B981]" />
                        )}
                        <span className={`font-semibold truncate ${n.read ? 'text-[#CBD5E1]' : 'text-white'}`}>
                          {n.title}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#8F96A8] shrink-0">
                        {timeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#8F96A8] leading-relaxed">{n.body}</p>
                  </button>
                );
              })}
              {hasMoreNotifications && (
                <div className="pt-3 text-center">
                  <button
                    type="button"
                    disabled={loadingMoreNotifications}
                    onClick={() => void loadMoreNotifications()}
                    className="min-h-[38px] rounded-full border border-white/15 bg-[#0E131D] px-5 text-xs font-semibold text-[#CBD5E1] hover:border-[#10B981] hover:text-white disabled:opacity-50"
                  >
                    {loadingMoreNotifications ? t.common.loading : t.common.loadMore}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // SUB-VIEW: SETTINGS & ACCOUNT
  // ------------------------------------------------------------------
  if (section === 'settings') {
    return (
      <div className="space-y-6">
        {renderBackHeader(t.profile.settingsSection)}

        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] px-5">
          {/* Sound Effects Switch */}
          <div className="flex items-center justify-between py-4 gap-3">
            <div className="flex items-center gap-3.5">
              <Volume2 className="h-5 w-5 text-[#8F96A8]" />
              <span className="text-sm font-medium text-white">{t.profile.soundEffects}</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label={t.profile.soundEffects}
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playRepCue();
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                soundEnabled ? 'bg-[#10B981]' : 'bg-[#0E131D] border border-white/15'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                  soundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Per-Account Theme Picker */}
          <div className="py-4 space-y-3">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-white">{t.profile.themeSetting}</p>
              <p className="text-xs text-[#8F96A8]">{t.profile.themeSavedPerAccount}</p>
            </div>
            <ThemePickerGrid
              value={theme}
              onSelect={(id) => void setAccountTheme(id)}
              labels={t.profile.themes}
            />
          </div>

          {/* Language Selector */}
          <div className="flex items-center justify-between py-4 gap-3">
            <div className="flex items-center gap-3.5">
              <Globe className="h-5 w-5 text-[#8F96A8]" />
              <span className="text-sm font-medium text-white">{t.profile.languageSetting}</span>
            </div>
            <select
              aria-label={t.profile.languageSetting}
              value={preferredLang}
              onChange={(e) => void handleLanguageChange(e.target.value as Language)}
              className="min-h-[40px] rounded-xl border border-white/15 bg-[#0E131D] px-3 text-xs font-semibold text-white focus:border-[#10B981] focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Install App shortcut */}
        <div className="flex justify-start">
          <PWAInstallButton t={t} />
        </div>

        {/* Account Switcher (password-free recent accounts) */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-white">{t.profile.accountsTitle}</h2>
              <p className="text-xs text-[#8F96A8] leading-relaxed">{t.profile.accountsSub}</p>
            </div>
          </div>

          <div className="space-y-2">
            {recentAccounts.length === 0 ? (
              <p className="text-xs text-[#8F96A8]">{t.profile.noSavedAccounts}</p>
            ) : (
              recentAccounts.map((acc) => {
                const isCurrent = acc.uid === profile.uid;
                const avatar = resolveMediaUrl(acc.photoURL);
                return (
                  <div
                    key={acc.uid}
                    className={`flex items-center gap-3 rounded-2xl border p-2.5 ${
                      isCurrent
                        ? 'border-[#10B981]/50 bg-[#0F231C]/60'
                        : 'border-white/[0.08] bg-[#0E131D]'
                    }`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-[#121722]">
                      {avatar ? (
                        <img
                          src={avatar}
                          alt={acc.displayName}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-sm font-bold text-white">
                          {(acc.displayName || acc.username || 'A').slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-sm font-bold text-white truncate">{acc.displayName}</p>
                        {acc.preferredTheme && (
                          <span className="text-[#8F96A8] shrink-0" title={t.profile.themes[acc.preferredTheme]?.name}>
                            <ThemeIcon theme={acc.preferredTheme} className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#8F96A8] truncate">
                        @{acc.username} ·{' '}
                        {acc.provider === 'google'
                          ? t.profile.providerGoogle
                          : acc.email || t.profile.providerEmail}
                      </p>
                    </div>
                    {isCurrent ? (
                      <span className="shrink-0 rounded-full bg-[#10B981]/20 px-2.5 py-1 text-[11px] font-bold text-[#34D399]">
                        {t.profile.activeAccountBadge}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void switchToAccount(acc)}
                          className="min-h-[34px] rounded-full bg-[#10B981] px-3 text-xs font-bold text-[#051B14] hover:bg-[#34D399]"
                        >
                          {t.profile.switchAccountBtn}
                        </button>
                        <button
                          type="button"
                          aria-label={t.profile.removeAccountBtn}
                          onClick={() => forgetRecentAccount(acc.uid)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-[#8F96A8] hover:bg-white/5 hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            type="button"
            onClick={() => void startAddAccount()}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#0E131D] px-4 text-xs font-bold text-white transition-colors hover:border-[#10B981]/60 hover:text-[#34D399]"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            <span>{t.profile.addAccountBtn}</span>
          </button>
        </section>

        {/* Account Section */}
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06]">
          {offlineMode !== 'none' ? (
            <button
              type="button"
              onClick={exitOfflineMode}
              className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-white/[0.02] rounded-3xl"
            >
              <WifiOff className="h-5 w-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-white">{t.offline.exitOfflineBtn}</p>
                <p className="text-xs text-[#8F96A8]">{t.offline.notSyncedStatus}</p>
              </div>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void signOut()}
                className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-white/[0.02] rounded-t-3xl"
              >
                <LogOut className="h-5 w-5 text-[#CBD5E1] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-white">{t.nav.signOut}</p>
                  <p className="text-xs text-[#8F96A8]">{t.profile.signOutSub}</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setDeleteModalOpen(true);
                }}
                className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-red-950/20 rounded-b-3xl"
              >
                <Trash2 className="h-5 w-5 text-[#FB7185] shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-[#FB7185]">{t.profile.deleteAccount}</p>
                  <p className="text-xs text-[#8F96A8]">{t.profile.deleteAccountSub}</p>
                </div>
              </button>
            </>
          )}
        </section>

        {/* Delete Account Modal */}
        {deleteModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121722] p-6 space-y-4">
              <h3 id="delete-account-title" className="font-display text-2xl font-bold text-white">
                {t.profile.deleteConfirmTitle}
              </h3>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{t.profile.deleteConfirmBody}</p>

              {deleteError && (
                <p className="rounded-xl border border-red-500/40 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                  {deleteError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteModalOpen(false)}
                  className="min-h-[42px] rounded-full border border-white/15 bg-[#0E131D] px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDeleteAccount()}
                  className="min-h-[42px] rounded-full bg-[#FB7185] px-5 text-xs font-bold text-[#260610] hover:bg-[#F43F5E] disabled:opacity-50"
                >
                  {deleting ? t.common.loading : t.profile.deleteAccount}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------
  // DEFAULT VIEW: MINIMAL PROFILE HUB
  // ------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Compact Athlete Identity Header */}
      <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={handleOpenPhotoPicker}
              aria-label={language === 'en' ? 'Change photo' : language === 'tg' ? 'Ивази акс' : 'Изменить фото'}
              className="group relative shrink-0 focus:outline-none"
            >
              <div className="flex h-16 w-16 sm:h-18 sm:w-18 items-center justify-center rounded-full border-2 border-[#10B981] bg-[#0E131D] overflow-hidden transition-transform group-hover:scale-[1.03]">
                {resolveMediaUrl(profile.photoURL) ? (
                  <img
                    src={resolveMediaUrl(profile.photoURL)}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-2xl font-bold text-white">{initials}</span>
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#121722] bg-[#10B981] text-[#051B14] group-hover:bg-[#34D399]">
                <Camera className="h-3 w-3" />
              </span>
            </button>

            <div className="min-w-0 flex-1 space-y-0.5">
              {editingName ? (
                <form onSubmit={handleInlineNameSave} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    maxLength={48}
                    aria-label={t.auth.displayNameLabel}
                    value={inlineName}
                    onChange={(e) => setInlineName(e.target.value)}
                    className="min-h-[38px] w-40 sm:w-48 max-w-full rounded-xl border border-[#10B981]/60 bg-[#0E131D] px-3 text-sm font-bold text-white focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    aria-label={t.common.save}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#10B981] text-[#051B14]"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={t.common.cancel}
                    onClick={() => {
                      setInlineName(profile.displayName);
                      setEditingName(false);
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#0E131D] text-[#CBD5E1]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 min-w-0">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-white truncate leading-tight">
                    {profile.displayName}
                  </h1>
                  <button
                    type="button"
                    aria-label={t.auth.displayNameLabel}
                    onClick={() => setEditingName(true)}
                    className="shrink-0 p-1 text-[#8F96A8] hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <p className="text-xs text-[#8F96A8] truncate">
                @{profile.username} · {t.quest.levelShort} {xpSummary.level} ·{' '}
                <span className="text-[#38BDF8] font-semibold">
                  {t.leagues[athleteRating?.league || 'Bronze']}
                </span>
              </p>
            </div>
          </div>

          {equippedItem && (
            <button
              type="button"
              onClick={() => openSection('gear')}
              aria-label={t.collectibles.shortTitle}
              className="shrink-0 transition-transform hover:scale-105"
            >
              <CollectibleArtwork
                id={equippedItem.id}
                rarity={equippedItem.rarity}
                alt={t.collectibles.items[equippedItem.id]?.name || equippedItem.id}
                className="h-12 w-12"
              />
            </button>
          )}
        </div>

        {/* Clean 4-stat summary row */}
        <div className="grid grid-cols-4 gap-2 border-t border-white/[0.06] pt-4 text-center">
          <div>
            <p className="font-mono-tabular text-lg font-bold text-white">{totalAllReps}</p>
            <p className="text-[11px] text-[#8F96A8] truncate">{t.profile.totalRepsStat}</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-bold text-white">
              {profile.totalSessions}
            </p>
            <p className="text-[11px] text-[#8F96A8] truncate">{t.profile.sessionsStat}</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-bold text-[#34D399]">
              {athleteRating?.wins ?? 0}
              <span className="text-[#64748B] font-normal">/</span>
              <span className="text-[#FB7185]">{athleteRating?.losses ?? 0}</span>
            </p>
            <p className="text-[11px] text-[#8F96A8] truncate">{t.profile.arenaSection}</p>
          </div>
          <div>
            <p className="font-mono-tabular text-lg font-bold text-[#FB923C]">
              {streak.bestStreak}
            </p>
            <p className="text-[11px] text-[#8F96A8] truncate">{t.profile.bestStreakStat}</p>
          </div>
        </div>
      </section>

      {/* Featured Interactive 3D Athlete Hero Preview Card */}
      <section className="rounded-3xl border border-[#38BDF8]/30 bg-[#121722] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
              <Sparkles className="h-4 w-4 text-[#38BDF8] shrink-0" />
              <span className="truncate">{t.hero3d.title}</span>
            </h2>
            <p className="text-xs text-[#8F96A8] truncate">
              {t.hero3d.armorTiers[heroLoadout.armorTier]} · {unlockedGearCount}/{COLLECTIBLE_CATALOG.length}{' '}
              {t.collectibles.shortTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openSection('hero')}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full bg-[#38BDF8] px-3.5 text-xs font-bold text-[#051524] transition-colors hover:bg-[#7DD3FC]"
          >
            <span>{t.hero3d.openBtn}</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => openSection('hero')}
          aria-label={t.hero3d.openBtn}
          className="block w-full text-left focus:outline-none"
        >
          <AthleteHero3D
            loadout={heroLoadout}
            labels={t.hero3d.controls}
            compact
            className="h-[250px] sm:h-[280px] w-full pointer-events-none"
          />
        </button>
      </section>

      {/* Clean Drill-In Menu List */}
      <nav
        aria-label={t.nav.profile}
        className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] overflow-hidden"
      >
        {/* 1. Gear / Arsenal */}
        <button
          type="button"
          onClick={() => openSection('gear')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {equippedItem ? (
              <CollectibleArtwork
                id={equippedItem.id}
                rarity={equippedItem.rarity}
                className="h-10 w-10 shrink-0"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#F59E0B]">
                <Swords className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.collectibles.shortTitle}</p>
              <p className="text-xs text-[#8F96A8] truncate">
                {equippedItem
                  ? t.collectibles.items[equippedItem.id]?.name || equippedItem.id
                  : t.collectibles.title}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs font-semibold text-[#34D399]">
              {unlockedGearCount}/{COLLECTIBLE_CATALOG.length}
            </span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 2. Achievements & Missions */}
        <button
          type="button"
          onClick={() => openSection('achievements')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#38BDF8]">
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.missions.title}</p>
              <p className="text-xs text-[#8F96A8] truncate">
                {t.profile.levelTitle} {xpSummary.level} · {xpSummary.totalXp.toLocaleString()}{' '}
                {t.quest.xpLabel}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#8F96A8]">
              {completedMissionsCount}/{missionAndCollectibleStats.missions.length}
            </span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 3. Analytics & History */}
        <button
          type="button"
          onClick={() => openSection('history')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#34D399]">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.catalog.analyticsTitle}</p>
              <p className="text-xs text-[#8F96A8] truncate">
                {t.profile.trainingHistory} · {t.profile.competitionHistory}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#8F96A8]">
              {trainingSessions.length}
            </span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 4. Quest Path */}
        <button
          type="button"
          onClick={() => setActiveNav('quest')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#F59E0B]">
              <Flag className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.nav.quest}</p>
              <p className="text-xs text-[#8F96A8] truncate">{t.profile.stagesClearedStat}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#8F96A8]">
              {questSummary.completedCount}
            </span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 5. Guild / Clan (direct standalone screen) */}
        <button
          type="button"
          onClick={() =>
            openFriendsSection('teams', {
              standaloneGuilds: true,
              focusCreateTeam: !myTeam,
              returnTo: 'profile',
            })
          }
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#34D399]">
              <Shield className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.profile.guildRow}</p>
              <p className="text-xs text-[#8F96A8] truncate">
                {myTeam ? `${myTeam.name} [${myTeam.tag}]` : t.profile.noGuild}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[#64748B] shrink-0" />
        </button>

        {/* 6. Friends & Challenges */}
        <button
          type="button"
          onClick={() => openFriendsSection('friends', { returnTo: 'profile' })}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#38BDF8]">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.profile.friendsRow}</p>
              <p className="text-xs text-[#8F96A8] truncate">{t.friends.tabFind}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-tabular text-xs text-[#8F96A8]">{friendships.length}</span>
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 6. Notifications */}
        <button
          type="button"
          onClick={() => openSection('notifications')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#F59E0B]">
              <Bell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">
                {t.profile.notificationsTitle}
              </p>
              <p className="text-xs text-[#8F96A8] truncate">
                {notifications.length > 0
                  ? notifications[0].title
                  : t.profile.noNotifications}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {unreadNotificationsCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#10B981] px-1.5 font-mono-tabular text-[11px] font-bold text-[#051B14]">
                {unreadNotificationsCount}
              </span>
            )}
            <ChevronRight className="h-4 w-4 text-[#64748B]" />
          </div>
        </button>

        {/* 7. Settings */}
        <button
          type="button"
          onClick={() => openSection('settings')}
          className="flex min-h-[64px] w-full items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.03]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0E131D] text-[#CBD5E1]">
              <Settings className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{t.profile.settingsSection}</p>
              <p className="text-xs text-[#8F96A8] truncate">
                {LANGUAGES.find((l) => l.code === language)?.nativeName} ·{' '}
                {t.profile.themes[theme].name}
              </p>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-[#64748B] shrink-0" />
        </button>
      </nav>

      {offlineMode !== 'none' && (
        <button
          type="button"
          onClick={exitOfflineMode}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-amber-500/35 bg-[#1A140B] px-5 text-xs font-semibold text-amber-200 hover:border-amber-400"
        >
          <WifiOff className="h-4 w-4 text-amber-400" />
          <span>{t.offline.exitOfflineBtn}</span>
        </button>
      )}

      {/* Profile Photo Picker Modal (device upload + preset studio avatars) */}
      {photoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#121722] p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-white">
                {language === 'en' ? 'Profile Photo' : language === 'tg' ? 'Акси профил' : 'Фото профиля'}
              </h2>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setPhotoModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#8F96A8] hover:bg-white/5 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Live Preview */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-[#10B981] bg-[#0E131D]">
                {resolveMediaUrl(selectedPhoto) ? (
                  <img
                    src={resolveMediaUrl(selectedPhoto)}
                    alt={profile.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-3xl font-bold text-white">{initials}</span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-[#0E131D] px-4 text-xs font-semibold text-white transition-colors hover:border-[#10B981]/60"
              >
                <Upload className="h-3.5 w-3.5 text-[#34D399]" />
                <span>
                  {language === 'en'
                    ? 'Upload photo'
                    : language === 'tg'
                      ? 'Боркунии акс'
                      : 'Загрузить своё фото'}
                </span>
              </button>
            </div>

            {/* Studio Avatar Presets */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#8F96A8]">
                {language === 'en'
                  ? 'Choose avatar'
                  : language === 'tg'
                    ? 'Интихоби аватар'
                    : 'Выбрать картинку'}
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {PRESET_AVATARS.map((preset) => {
                  const active = selectedPhoto === preset.id;
                  const label =
                    language === 'en' ? preset.labelEn : language === 'tg' ? preset.labelTg : preset.labelRu;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedPhoto(preset.id)}
                      className={`group flex flex-col items-center gap-1.5 rounded-2xl border p-2 transition-colors ${
                        active
                          ? 'border-[#10B981] bg-[#10B981]/10'
                          : 'border-white/10 bg-[#0E131D] hover:border-white/25'
                      }`}
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-xl">
                        <img
                          src={preset.src}
                          alt={label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="truncate text-[11px] font-semibold text-white">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {photoError && (
              <p className="rounded-xl border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-300">
                {photoError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => setPhotoModalOpen(false)}
                className="min-h-[42px] rounded-full border border-white/15 px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={photoBusy}
                onClick={() => void handleSavePhoto()}
                className="min-h-[42px] rounded-full bg-[#10B981] px-5 text-xs font-bold text-[#051B14] hover:bg-[#34D399] disabled:opacity-50"
              >
                {photoBusy ? t.common.loading : t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
