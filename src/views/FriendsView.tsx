import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  Check,
  Copy,
  Flag,
  MoreHorizontal,
  Search,
  ShieldAlert,
  Swords,
  Trash2,
  Upload,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { AthleteProfileModal } from '../components/AthleteProfileModal';
import { useApp } from '../context/AppContext';
import { SAFE_CHALLENGES } from '../lib/competition';
import {
  compressImageToDataUrl,
  PRESET_CLAN_EMBLEMS,
  resolveMediaUrl,
} from '../lib/mediaAssets';
import type { AthleteRating, FriendsTab, NavSection, UserProfile } from '../types/app';

function AthleteAvatar({
  photoURL,
  label,
}: {
  photoURL?: string;
  label: string;
}) {
  const initials = (label || 'A').replace(/^@/, '').slice(0, 2).toUpperCase();
  const resolved = resolveMediaUrl(photoURL);
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-[#0E131D]">
      {resolved ? (
        <img
          src={resolved}
          alt={label}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-display text-sm font-bold text-white">{initials}</span>
      )}
    </div>
  );
}

export const FriendsView: React.FC = () => {
  const {
    t,
    language,
    profile,
    globalLeaderboard,
    friendRequestsIncoming,
    friendRequestsOutgoing,
    friendships,
    blockedUids,
    teams,
    myTeam: contextMyTeam,
    teamStats,
    myTeamMembers,
    challengeProgress,
    communityTotals,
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
    hasMoreTeams,
    loadingMoreTeams,
    loadMoreTeams,
    sendMatchInvite,
    friendsNavIntent,
    openRankingsTab,
    setActiveNav,
    isOnline,
    offlineMode,
    exitOfflineMode,
  } = useApp();
  const isOfflineState = offlineMode !== 'none' || !isOnline;

  const [tab, setTab] = useState<FriendsTab>(() =>
    friendsNavIntent
      ? friendsNavIntent.tab
      : friendRequestsIncoming.length > 0
        ? 'requests'
        : 'friends'
  );
  const [returnTo, setReturnTo] = useState<NavSection>(
    () => friendsNavIntent?.returnTo ?? 'profile'
  );
  const [standaloneGuilds, setStandaloneGuilds] = useState<boolean>(
    () => Boolean(friendsNavIntent?.standaloneGuilds)
  );
  const [createTeamFirst, setCreateTeamFirst] = useState<boolean>(
    () => Boolean(friendsNavIntent?.focusCreateTeam)
  );
  const lastIntentSeqRef = useRef<number>(0);
  const teamNameInputRef = useRef<HTMLInputElement | null>(null);
  const createTeamFormRef = useRef<HTMLFormElement | null>(null);

  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [exactResult, setExactResult] = useState<UserProfile | null>(null);
  const [searchNotFound, setSearchNotFound] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [openMenuUid, setOpenMenuUid] = useState<string | null>(null);
  const [copiedHandle, setCopiedHandle] = useState(false);

  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [teamDesc, setTeamDesc] = useState('');
  const [teamPhoto, setTeamPhoto] = useState<string>(PRESET_CLAN_EMBLEMS[0].id);
  const [teamOpen, setTeamOpen] = useState(true);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [teamError, setTeamError] = useState<string | null>(null);
  const teamFileInputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!friendsNavIntent || friendsNavIntent.seq === lastIntentSeqRef.current) return;
    lastIntentSeqRef.current = friendsNavIntent.seq;
    setTab(friendsNavIntent.tab);
    setReturnTo(friendsNavIntent.returnTo);
    setStandaloneGuilds(Boolean(friendsNavIntent.standaloneGuilds));
    setCreateTeamFirst(Boolean(friendsNavIntent.focusCreateTeam));
    if (friendsNavIntent.focusCreateTeam && friendsNavIntent.tab === 'teams') {
      window.setTimeout(() => {
        createTeamFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        teamNameInputRef.current?.focus();
      }, 60);
    }
  }, [friendsNavIntent]);

  const [reportTargetUid, setReportTargetUid] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<
    'suspicious_reps' | 'harassment' | 'impersonation' | 'other'
  >('suspicious_reps');
  const [reportDetails, setReportDetails] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);
  const [inspectUid, setInspectUid] = useState<string | null>(null);

  const leaderboardByUid = useMemo(() => {
    const map = new Map<string, AthleteRating>();
    for (const entry of globalLeaderboard) {
      map.set(entry.uid, entry);
    }
    return map;
  }, [globalLeaderboard]);

  const discoveryCandidates = useMemo(() => {
    if (!profile) return [];
    const normalizedQuery = queryText.trim().replace(/^@+/, '').toLowerCase();
    return globalLeaderboard.filter((entry) => {
      if (entry.uid === profile.uid) return false;
      if (blockedUids.includes(entry.uid)) return false;
      if (!entry.isPublic) return false;
      if (!normalizedQuery) return true;
      return (
        entry.username.toLowerCase().includes(normalizedQuery) ||
        entry.displayName.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [globalLeaderboard, profile, blockedUids, queryText]);

  if (!profile) return null;

  const friendUidSet = new Set(friendships.map((f) => f.friendUid));
  const outgoingByToUid = new Map(friendRequestsOutgoing.map((r) => [r.toUid, r]));
  const incomingByFromUid = new Map(friendRequestsIncoming.map((r) => [r.fromUid, r]));

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(`@${profile.username}`);
      setCopiedHandle(true);
      window.setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts — ignore cleanly
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = queryText.trim().replace(/^@+/, '').toLowerCase();
    if (!clean) {
      setExactResult(null);
      setSearchNotFound(false);
      return;
    }
    setSearching(true);
    setSearchNotFound(false);
    setExactResult(null);
    try {
      const found = await searchUserByUsername(clean);
      if (!found || blockedUids.includes(found.uid) || found.ageGroup === 'youth') {
        if (discoveryCandidates.length === 0) {
          setSearchNotFound(true);
        }
      } else {
        setExactResult(found);
      }
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (target: Pick<UserProfile, 'uid' | 'username' | 'displayName'>) => {
    if (isOfflineState) return;
    setBusyUid(target.uid);
    try {
      await sendFriendRequest(target);
    } finally {
      setBusyUid(null);
    }
  };

  const handleCancelRequest = async (reqId: string, toUid: string) => {
    if (isOfflineState) return;
    setBusyUid(toUid);
    try {
      await cancelFriendRequest(reqId);
    } finally {
      setBusyUid(null);
    }
  };

  const handleTeamPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTeamError(null);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setTeamPhoto(dataUrl);
    } catch {
      setTeamError(language === 'en' ? 'Could not load image.' : language === 'tg' ? 'Тасвир бор нашуд.' : 'Не удалось обработать фото.');
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeamError(null);
    if (!teamName.trim() || !teamTag.trim()) return;
    setCreatingTeam(true);
    try {
      const res = await createTeam({
        name: teamName,
        tag: teamTag,
        description: teamDesc,
        photoURL: teamPhoto,
        isOpen: teamOpen,
      });
      if (!res.ok) {
        if (res.error === 'invalid_tag') setTeamError(t.friends.teamTag);
        else if (res.error === 'invalid_name') setTeamError(t.friends.teamName);
        return;
      }
      setTeamName('');
      setTeamTag('');
      setTeamDesc('');
      setTeamPhoto(PRESET_CLAN_EMBLEMS[0].id);
    } finally {
      setCreatingTeam(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTargetUid || reportDetails.trim().length < 4) return;
    await submitReport(reportTargetUid, reportReason, reportDetails);
    setReportTargetUid(null);
    setReportDetails('');
    setReportNotice(t.friends.reportSubmitted);
    window.setTimeout(() => setReportNotice(null), 3500);
  };

  const renderRelationshipAction = (
    target: Pick<UserProfile, 'uid' | 'username' | 'displayName'>
  ) => {
    const isBusy = busyUid === target.uid;
    if (friendUidSet.has(target.uid)) {
      return (
        <span className="shrink-0 text-xs font-semibold text-[#34D399]">
          {t.friends.alreadyFriends}
        </span>
      );
    }
    const incoming = incomingByFromUid.get(target.uid);
    if (incoming) {
      return (
        <button
          type="button"
          disabled={isBusy || isOfflineState}
          onClick={() => void respondFriendRequest(incoming, true)}
          className="min-h-[38px] shrink-0 rounded-full bg-[#10B981] px-3.5 text-xs font-bold text-[#051B14] transition-colors hover:bg-[#34D399] disabled:opacity-50"
        >
          {t.friends.accept}
        </button>
      );
    }
    const outgoing = outgoingByToUid.get(target.uid);
    if (outgoing) {
      return (
        <button
          type="button"
          disabled={isBusy || isOfflineState}
          onClick={() => void handleCancelRequest(outgoing.id, target.uid)}
          className="min-h-[38px] shrink-0 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
        >
          {t.friends.cancelRequest}
        </button>
      );
    }
    return (
      <button
        type="button"
        disabled={isBusy || isOfflineState}
        onClick={() => void handleSendRequest(target)}
        className="min-h-[38px] shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-3.5 text-xs font-bold text-[#051B14] transition-colors hover:bg-[#34D399] disabled:opacity-50"
      >
        <UserPlus className="h-3.5 w-3.5" />
        <span>{t.friends.sendRequest}</span>
      </button>
    );
  };

  // Merge exact lookup result with discovery list without duplicates
  const mergedFindList: {
    uid: string;
    username: string;
    displayName: string;
    photoURL?: string;
    meta?: string;
  }[] = [];
  const seenUids = new Set<string>();
  if (exactResult) {
    seenUids.add(exactResult.uid);
    const lb = leaderboardByUid.get(exactResult.uid);
    mergedFindList.push({
      uid: exactResult.uid,
      username: exactResult.username,
      displayName: exactResult.displayName,
      photoURL: exactResult.photoURL || lb?.photoURL,
      meta: lb ? `${t.leagues[lb.league]} · ${lb.rating}` : undefined,
    });
  }
  for (const entry of discoveryCandidates) {
    if (seenUids.has(entry.uid)) continue;
    seenUids.add(entry.uid);
    mergedFindList.push({
      uid: entry.uid,
      username: entry.username,
      displayName: entry.displayName,
      photoURL: entry.photoURL,
      meta: `${t.leagues[entry.league]} · ${entry.rating}`,
    });
  }

  const myTeam = contextMyTeam || teams.find((tm) => tm.id === profile.teamId) || null;
  const incomingCount = friendRequestsIncoming.length;

  const headerTitle =
    standaloneGuilds && tab === 'teams'
      ? createTeamFirst && !contextMyTeam
        ? t.friends.createTeam
        : t.friends.tabTeams
      : tab === 'teams'
        ? t.friends.tabTeams
        : tab === 'find'
          ? t.friends.tabFind
          : tab === 'requests'
            ? t.friends.tabRequests
            : t.friends.tabFriends;

  const handleBack = () => {
    if (returnTo === 'rankings') {
      openRankingsTab('guilds');
      return;
    }
    setActiveNav(returnTo);
  };

  return (
    <div className="space-y-5">
      {/* Clean Back Header + Copy Own Handle */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleBack}
            aria-label={t.common.back}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#121722] text-white transition-colors hover:border-[#10B981]/50 hover:text-[#34D399]"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-white truncate">
            {headerTitle}
          </h1>
        </div>

        {!standaloneGuilds && (
          <button
            type="button"
            onClick={() => void handleCopyUsername()}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-[#121722] px-3.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[#10B981]/50 hover:text-white"
          >
            {copiedHandle ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#34D399]" />
                <span className="text-[#34D399]">{t.friends.copiedLabel}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#8F96A8]" />
                <span className="font-mono">@{profile.username}</span>
              </>
            )}
          </button>
        )}
      </div>

      {profile.ageGroup === 'youth' && (
        <p className="inline-flex items-center gap-1.5 text-xs text-amber-300">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span>{t.friends.youthRestrictionNote}</span>
        </p>
      )}

      {isOfflineState && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-[#1A140B] px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{t.offline.onlineActionRequiresNet}</span>
          </div>
          {offlineMode !== 'none' && (
            <button
              type="button"
              onClick={exitOfflineMode}
              className="min-h-[34px] rounded-full border border-amber-400/50 bg-[#0A0D12]/60 px-3.5 text-xs font-semibold text-amber-100 hover:bg-amber-400/15 whitespace-nowrap"
            >
              {t.offline.exitOfflineBtn}
            </button>
          )}
        </div>
      )}

      {reportNotice && (
        <div className="rounded-2xl border border-[#10B981]/40 bg-[#0F2A22] px-4 py-3 text-xs text-[#34D399]">
          {reportNotice}
        </div>
      )}

      {/* Segmented 4-Tab Bar (hidden when entered directly into Guild creation/management) */}
      {!standaloneGuilds && (
        <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-[#121722] p-1">
          {(
            [
              { id: 'friends', label: t.friends.tabFriends, count: friendships.length },
              { id: 'find', label: t.friends.tabFind, count: 0 },
              { id: 'requests', label: t.friends.tabRequests, count: incomingCount },
              { id: 'teams', label: t.friends.tabTeams, count: 0 },
            ] as const
          ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] rounded-lg px-1.5 text-xs font-semibold transition-colors whitespace-nowrap truncate ${
                active ? 'bg-[#10B981]/20 text-[#34D399]' : 'text-[#8F96A8] hover:text-white'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 'requests' && item.count > 0 && (
                <span className="ml-1 font-mono-tabular text-[#34D399]">({item.count})</span>
              )}
            </button>
          );
        })}
        </div>
      )}

      {/* TAB 1: FRIENDS LIST */}
      {tab === 'friends' && (
        <section className="rounded-3xl border border-white/[0.08] bg-[#121722] overflow-hidden">
          {friendships.length === 0 ? (
            <div className="px-6 py-12 text-center space-y-4">
              <Users className="mx-auto h-7 w-7 text-[#64748B]" />
              <p className="text-sm text-[#94A3B8]">{t.friends.noFriendsYet}</p>
              <button
                type="button"
                onClick={() => setTab('find')}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-[#10B981] px-5 text-xs font-bold text-[#051B14] transition-colors hover:bg-[#34D399]"
              >
                <UserPlus className="h-4 w-4" />
                <span>{t.friends.tabFind}</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {friendships.map((f) => {
                const lb = leaderboardByUid.get(f.friendUid);
                const displayName = lb?.displayName || f.friendUsername;
                const menuOpen = openMenuUid === f.friendUid;
                return (
                  <div key={f.id} className="px-4 py-3.5 sm:px-5">
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setInspectUid(f.friendUid)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-85 transition-opacity"
                      >
                        <AthleteAvatar photoURL={lb?.photoURL} label={displayName} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{displayName}</p>
                          <p className="text-xs text-[#8F96A8] truncate">
                            @{f.friendUsername}
                            {lb ? ` · ${t.leagues[lb.league]}` : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            sendMatchInvite(f.friendUid, 'pushups', 'sprint_60');
                            setActiveNav('arena');
                          }}
                          className="min-h-[38px] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-white hover:border-[#F59E0B]"
                        >
                          <Swords className="h-3.5 w-3.5 text-[#F59E0B]" />
                          <span>1v1</span>
                        </button>
                        <button
                          type="button"
                          aria-label={f.friendUsername}
                          onClick={() => setOpenMenuUid(menuOpen ? null : f.friendUid)}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-[#8F96A8] hover:bg-white/5 hover:text-white"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {menuOpen && (
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.06] pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuUid(null);
                            setReportTargetUid(f.friendUid);
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0E131D] px-3 text-xs text-[#CBD5E1] hover:text-amber-300"
                        >
                          <Flag className="h-3.5 w-3.5" />
                          <span>{t.friends.reportUser}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuUid(null);
                            void blockUser(f.friendUid);
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0E131D] px-3 text-xs text-[#CBD5E1] hover:text-red-300"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          <span>{t.friends.blockUser}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuUid(null);
                            void removeFriendship(f);
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1.5 rounded-full border border-red-500/25 bg-[#0E131D] px-3 text-xs text-[#FB7185] hover:bg-red-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{t.friends.removeFriend}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: FIND & ADD ATHLETES */}
      {tab === 'find' && (
        <div className="space-y-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                id="friend-search"
                type="text"
                disabled={isOfflineState}
                value={queryText}
                onChange={(e) => {
                  setQueryText(e.target.value);
                  setSearchNotFound(false);
                }}
                placeholder={t.friends.searchPlaceholder}
                className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#121722] pl-10 pr-9 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none disabled:opacity-50"
              />
              {queryText && (
                <button
                  type="button"
                  aria-label={t.common.close}
                  onClick={() => {
                    setQueryText('');
                    setExactResult(null);
                    setSearchNotFound(false);
                  }}
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-[#8F96A8] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              disabled={searching || isOfflineState}
              className="min-h-[46px] shrink-0 rounded-full bg-[#10B981] px-5 text-xs font-bold text-[#051B14] transition-colors hover:bg-[#34D399] disabled:opacity-45"
            >
              {searching ? '…' : t.friends.searchBtn}
            </button>
          </form>

          {mergedFindList.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.08] bg-[#121722] px-6 py-10 text-center space-y-2">
              <Search className="mx-auto h-6 w-6 text-[#64748B]" />
              <p className="text-sm text-[#8F96A8]">
                {searchNotFound ? t.common.noDataYet : t.common.noDataYet}
              </p>
            </div>
          ) : (
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                {t.friends.suggestedTitle}
              </h2>
              <div className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] overflow-hidden">
                {mergedFindList.slice(0, 25).map((person) => (
                  <div
                    key={person.uid}
                    className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                  >
                    <button
                      type="button"
                      onClick={() => setInspectUid(person.uid)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left hover:opacity-85 transition-opacity"
                    >
                      <AthleteAvatar photoURL={person.photoURL} label={person.displayName} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {person.displayName}
                        </p>
                        <p className="text-xs text-[#8F96A8] truncate">
                          @{person.username}
                          {person.meta ? ` · ${person.meta}` : ''}
                        </p>
                      </div>
                    </button>

                    {renderRelationshipAction(person)}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: REQUESTS (INCOMING + OUTGOING) */}
      {tab === 'requests' && (
        <div className="space-y-5">
          <section className="space-y-2">
            <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
              {t.friends.incomingRequests}
            </h2>
            <div className="rounded-3xl border border-white/[0.08] bg-[#121722] overflow-hidden">
              {friendRequestsIncoming.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-[#8F96A8]">
                  {t.friends.noIncomingRequests}
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {friendRequestsIncoming.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <button
                        type="button"
                        onClick={() => setInspectUid(req.fromUid)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <AthleteAvatar label={req.fromDisplayName} />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {req.fromDisplayName}
                          </p>
                          <p className="text-xs text-[#8F96A8] truncate">@{req.fromUsername}</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void respondFriendRequest(req, true)}
                          aria-label={t.friends.accept}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full bg-[#10B981] text-[#051B14] hover:bg-[#34D399]"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void respondFriendRequest(req, false)}
                          aria-label={t.friends.reject}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] hover:text-white"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {friendRequestsOutgoing.length > 0 && (
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold uppercase tracking-widest text-[#8F96A8]">
                {t.friends.outgoingRequests}
              </h2>
              <div className="rounded-3xl border border-white/[0.08] bg-[#121722] divide-y divide-white/[0.06] overflow-hidden">
                {friendRequestsOutgoing.map((req) => {
                  const lb = leaderboardByUid.get(req.toUid);
                  const displayName = lb?.displayName || `@${req.toUid.slice(0, 6)}`;
                  return (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <AthleteAvatar photoURL={lb?.photoURL} label={displayName} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{displayName}</p>
                          <p className="text-xs text-[#8F96A8] truncate">
                            {lb ? `@${lb.username}` : t.friends.requestSent}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyUid === req.toUid || isOfflineState}
                        onClick={() => void handleCancelRequest(req.id, req.toUid)}
                        className="min-h-[36px] shrink-0 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-white disabled:opacity-50"
                      >
                        {t.friends.cancelRequest}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 4: TEAMS & CHALLENGES */}
      {tab === 'teams' && (
        <div className="space-y-5">
          <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#38BDF8]" />
              <h2 className="font-display text-xl font-bold text-white">
                {t.friends.teamsSection}
              </h2>
            </div>

            {myTeam ? (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#10B981]/50 bg-[#0E131D]">
                      {resolveMediaUrl(myTeam.photoURL) ? (
                        <img
                          src={resolveMediaUrl(myTeam.photoURL)}
                          alt={myTeam.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-lg font-bold text-[#34D399]">
                          {myTeam.tag.slice(0, 2)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-white truncate">
                        {myTeam.name}{' '}
                        <span className="font-mono text-xs text-[#34D399]">[{myTeam.tag}]</span>
                      </h3>
                      {myTeam.description && (
                        <p className="text-xs text-[#8F96A8] mt-1">{myTeam.description}</p>
                      )}
                      <p className="mt-1.5 font-mono-tabular text-xs text-[#CBD5E1]">
                        {myTeam.memberCount} {t.friends.membersCount} ·{' '}
                        {teamStats[myTeam.id]?.weeklyReps ?? 0} {t.common.repsShort}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void leaveTeam()}
                    className="min-h-[38px] shrink-0 rounded-full border border-white/15 px-3.5 text-xs font-medium text-[#CBD5E1] hover:text-white"
                  >
                    {t.friends.leaveTeam}
                  </button>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {myTeamMembers.map((m) => (
                    <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => setInspectUid(m.uid)}
                        className="font-medium text-white hover:text-[#38BDF8] transition-colors text-left"
                      >
                        @{m.username}
                      </button>
                      <span className="text-[#8F96A8]">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={`flex gap-6 ${createTeamFirst ? 'flex-col-reverse' : 'flex-col'}`}>
                {teams.length === 0 ? (
                  <p className="text-xs text-[#8F96A8]">{t.friends.noTeamsYet}</p>
                ) : (
                  <div className={`divide-y divide-white/[0.06] ${createTeamFirst ? 'border-t border-white/[0.08] pt-4' : ''}`}>
                    {teams.map((tm) => (
                      <div key={tm.id} className="flex items-center justify-between py-3 gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#0E131D]">
                            {resolveMediaUrl(tm.photoURL) ? (
                              <img
                                src={resolveMediaUrl(tm.photoURL)}
                                alt={tm.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="font-display text-sm font-bold text-[#34D399]">
                                {tm.tag.slice(0, 2)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-white truncate">
                              {tm.name}{' '}
                              <span className="font-mono text-xs text-[#34D399]">[{tm.tag}]</span>
                            </p>
                            <p className="text-xs text-[#8F96A8] font-mono-tabular">
                              {tm.memberCount} {t.friends.membersCount}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isOfflineState}
                          onClick={() => void joinTeam(tm)}
                          className="min-h-[38px] shrink-0 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-white hover:border-[#10B981] disabled:opacity-45"
                        >
                          {t.friends.joinTeam}
                        </button>
                      </div>
                    ))}
                    {hasMoreTeams && (
                      <div className="pt-3 text-center">
                        <button
                          type="button"
                          disabled={loadingMoreTeams || isOfflineState}
                          onClick={() => void loadMoreTeams()}
                          className="min-h-[38px] rounded-full border border-white/15 bg-[#0E131D] px-5 text-xs font-semibold text-[#CBD5E1] hover:border-[#10B981] hover:text-white disabled:opacity-50"
                        >
                          {loadingMoreTeams ? t.common.loading : t.common.loadMore}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <form
                  ref={createTeamFormRef}
                  onSubmit={handleCreateTeam}
                  className={`space-y-4 ${createTeamFirst ? '' : 'border-t border-white/[0.08] pt-5'}`}
                >
                  <h3 className="font-display text-lg font-bold text-white">
                    {t.friends.createTeam}
                  </h3>

                  {/* Clan Emblem Preview + Picker + Custom Upload */}
                  <div className="space-y-3 rounded-2xl border border-white/[0.08] bg-[#0E131D] p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#10B981] bg-[#121722]">
                          {resolveMediaUrl(teamPhoto) ? (
                            <img
                              src={resolveMediaUrl(teamPhoto)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Users className="h-6 w-6 text-[#34D399]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {teamName.trim() || t.friends.teamName}
                          </p>
                          <p className="font-mono text-xs text-[#34D399]">
                            [{teamTag || 'TAG'}]
                          </p>
                        </div>
                      </div>

                      <input
                        ref={teamFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleTeamPhotoChange(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={isOfflineState}
                        onClick={() => teamFileInputRef.current?.click()}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-[#121722] px-3.5 text-xs font-semibold text-white hover:border-[#10B981]/60 disabled:opacity-45"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#34D399]" />
                        <span>
                          {language === 'en' ? 'Upload' : language === 'tg' ? 'Боркунӣ' : 'Своё фото'}
                        </span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {PRESET_CLAN_EMBLEMS.map((emblem) => {
                        const active = teamPhoto === emblem.id;
                        const label =
                          language === 'en'
                            ? emblem.labelEn
                            : language === 'tg'
                              ? emblem.labelTg
                              : emblem.labelRu;
                        return (
                          <button
                            key={emblem.id}
                            type="button"
                            onClick={() => setTeamPhoto(emblem.id)}
                            className={`flex flex-col items-center gap-1.5 rounded-xl border p-1.5 transition-colors ${
                              active
                                ? 'border-[#10B981] bg-[#10B981]/10'
                                : 'border-white/10 bg-[#121722] hover:border-white/25'
                            }`}
                          >
                            <div className="aspect-square w-full overflow-hidden rounded-lg">
                              <img
                                src={emblem.src}
                                alt={label}
                                className="h-full w-full object-cover"
                              />
                            </div>
                            <span className="truncate text-[11px] font-semibold text-white">
                              {label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <input
                      ref={teamNameInputRef}
                      type="text"
                      required
                      minLength={2}
                      maxLength={40}
                      disabled={isOfflineState}
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder={t.friends.teamName}
                      className="col-span-2 min-h-[44px] rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none disabled:opacity-50"
                    />
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={6}
                      pattern="[A-Z0-9]{2,6}"
                      title={t.friends.teamTag}
                      disabled={isOfflineState}
                      value={teamTag}
                      onChange={(e) => {
                        setTeamTag(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
                        );
                        setTeamError(null);
                      }}
                      placeholder="TAG"
                      className="min-h-[44px] rounded-xl border border-white/10 bg-[#0E131D] px-3 font-mono text-sm text-white uppercase placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none disabled:opacity-50"
                    />
                  </div>
                  <input
                    type="text"
                    maxLength={240}
                    disabled={isOfflineState}
                    value={teamDesc}
                    onChange={(e) => setTeamDesc(e.target.value)}
                    placeholder={t.friends.teamDescription}
                    className="min-h-[44px] w-full rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none disabled:opacity-50"
                  />
                  {teamError && <p className="text-xs text-amber-300">{teamError}</p>}
                  <label className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                    <input
                      type="checkbox"
                      disabled={isOfflineState}
                      checked={teamOpen}
                      onChange={(e) => setTeamOpen(e.target.checked)}
                      className="accent-[#10B981]"
                    />
                    <span>{t.friends.openTeam}</span>
                  </label>
                  <button
                    type="submit"
                    disabled={creatingTeam || isOfflineState}
                    className="min-h-[44px] w-full rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#34D399] disabled:opacity-45"
                  >
                    {t.friends.createTeam}
                  </button>
                </form>
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-white/[0.08] bg-[#121722] p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">
              {t.friends.challengesSection}
            </h2>
            <div className="divide-y divide-white/[0.06]">
              {SAFE_CHALLENGES.map((ch) => {
                const prog =
                  ch.scope === 'community'
                    ? communityTotals[ch.exercise] || 0
                    : challengeProgress[ch.id]?.progressReps ?? 0;
                const pct = Math.min(100, Math.round((prog / ch.targetReps) * 100));
                return (
                  <div key={ch.id} className="py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">
                        {t.exercises[ch.exercise].name} · {ch.scope}
                      </span>
                      <span className="font-mono-tabular text-[#CBD5E1]">
                        {prog} / {ch.targetReps}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0E131D]">
                      <div className="h-full bg-[#10B981]" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="text-[11px] text-[#8F96A8]">
                      {t.friends.safeCapLabel}: {ch.dailySafeCap}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Report Modal */}
      {reportTargetUid && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#121722] p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-white">{t.friends.reportUser}</h3>
            <div>
              <label
                htmlFor="report-reason"
                className="block text-xs font-medium text-[#CBD5E1] mb-1"
              >
                {t.friends.reportReason}
              </label>
              <select
                id="report-reason"
                value={reportReason}
                onChange={(e) =>
                  setReportReason(
                    e.target.value as 'suspicious_reps' | 'harassment' | 'impersonation' | 'other'
                  )
                }
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#0E131D] px-3 text-sm text-white focus:border-[#10B981] focus:outline-none"
              >
                <option value="suspicious_reps">Suspicious reps</option>
                <option value="harassment">Harassment</option>
                <option value="impersonation">Impersonation</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="report-details"
                className="block text-xs font-medium text-[#CBD5E1] mb-1"
              >
                {t.friends.reportDetails}
              </label>
              <textarea
                id="report-details"
                required
                minLength={4}
                maxLength={400}
                rows={3}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#0E131D] p-3 text-sm text-white focus:border-[#10B981] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTargetUid(null)}
                className="min-h-[42px] rounded-full border border-white/15 px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#34D399]"
              >
                {t.friends.submitReport}
              </button>
            </div>
          </form>
        </div>
      )}

      <AthleteProfileModal uid={inspectUid} onClose={() => setInspectUid(null)} />
    </div>
  );
};
