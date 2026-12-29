import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  Ban,
  Clock,
  Flag,
  Lock,
  Shield,
  Swords,
  Trophy,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COLLECTIBLE_CATALOG } from '../lib/collectibles';
import { resolveMediaUrl } from '../lib/mediaAssets';
import { EXERCISE_ORDER, getLevelTierStyle } from '../lib/competition';
import type { PublicAthleteProfileView } from '../types/app';
import { CollectibleArtwork } from './CollectibleArtwork';

interface AthleteProfileModalProps {
  uid: string | null;
  onClose: () => void;
}

export const AthleteProfileModal: React.FC<AthleteProfileModalProps> = ({ uid, onClose }) => {
  const {
    t,
    profile,
    friendships,
    friendRequestsIncoming,
    friendRequestsOutgoing,
    sendFriendRequest,
    respondFriendRequest,
    cancelFriendRequest,
    fetchPublicAthleteProfile,
    sendMatchInvite,
    blockUser,
    submitReport,
    setActiveNav,
  } = useApp();

  const [loading, setLoading] = useState(false);
  const [athlete, setAthlete] = useState<PublicAthleteProfileView | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [invited, setInvited] = useState(false);
  const [friendBusy, setFriendBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!uid) {
      setAthlete(null);
      setErrorCode(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setErrorCode(null);
    setInvited(false);
    setReportOpen(false);
    setReported(false);
    void fetchPublicAthleteProfile(uid).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setAthlete(res.athlete);
      } else {
        setAthlete(null);
        setErrorCode(res.error);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [uid, fetchPublicAthleteProfile]);

  useEffect(() => {
    if (!uid) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [uid, onClose]);

  if (!uid) return null;

  const isSelf = profile?.uid === uid;
  const isFriend = friendships.some((f) => f.friendUid === uid);
  const incomingReq = friendRequestsIncoming.find((r) => r.fromUid === uid);
  const outgoingReq = friendRequestsOutgoing.find((r) => r.toUid === uid);
  const equippedItem = athlete?.equippedCollectible
    ? COLLECTIBLE_CATALOG.find((c) => c.id === athlete.equippedCollectible) || null
    : null;
  const levelStyle = getLevelTierStyle(athlete?.level ?? 1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.competitions.viewProfileBtn}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/15 bg-[#121722] p-5 sm:p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <h2 className="font-display text-xl font-bold text-white">
            {t.competitions.viewProfileBtn}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#0E131D] text-[#CBD5E1] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#8F96A8]">{t.common.loading}</div>
        ) : errorCode || !athlete ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0E131D] p-6 text-center space-y-2">
            {errorCode === 'profile_private' ? (
              <>
                <Lock className="mx-auto h-6 w-6 text-[#F59E0B]" />
                <p className="text-sm text-[#CBD5E1]">{t.competitions.privateProfileMsg}</p>
              </>
            ) : (
              <>
                <AlertCircle className="mx-auto h-6 w-6 text-[#8F96A8]" />
                <p className="text-sm text-[#CBD5E1]">{t.auth.errors.generic}</p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Athlete Identity */}
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#38BDF8] bg-[#0E131D] overflow-hidden">
                {resolveMediaUrl(athlete.photoURL) ? (
                  <img
                    src={resolveMediaUrl(athlete.photoURL)}
                    alt={athlete.displayName}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-display text-xl font-bold text-white">
                    {(athlete.displayName || athlete.username).slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-2xl font-bold text-white truncate">
                    {athlete.displayName}
                  </h3>
                  <span
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                    style={{
                      borderColor: `${levelStyle.accentHex}66`,
                      color: levelStyle.accentHex,
                    }}
                  >
                    {t.rankings.levelPrefix} {athlete.level} · {t.levels.tiers[levelStyle.tierKey]}
                  </span>
                </div>
                <p className="text-xs text-[#8F96A8]">
                  @{athlete.username} ·{' '}
                  <span className="text-[#38BDF8] font-semibold">
                    {t.leagues[athlete.league]}
                  </span>{' '}
                  · {athlete.rating} Elo
                </p>
              </div>

              {equippedItem && (
                <CollectibleArtwork
                  id={equippedItem.id}
                  rarity={equippedItem.rarity}
                  className="h-12 w-12 shrink-0"
                />
              )}
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-white/[0.08] bg-[#0E131D] p-3.5 text-center">
              <div>
                <p className="font-mono-tabular text-lg font-bold text-[#34D399]">
                  {athlete.wins}/{athlete.losses}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.home.winLossRecord}</p>
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-[#38BDF8]">
                  {athlete.weeklyReps}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.rankings.weeklyRepsCol}</p>
              </div>
              <div>
                <p className="font-mono-tabular text-lg font-bold text-[#F59E0B]">
                  {athlete.xp.toLocaleString()}
                </p>
                <p className="text-[11px] text-[#8F96A8]">{t.quest.xpLabel}</p>
              </div>
            </div>

            {/* Verified Discipline Breakdown */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#8F96A8]">
                {t.profile.allTimeRepsSection}
              </h4>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {EXERCISE_ORDER.map((ex) => (
                  <div
                    key={ex}
                    className="rounded-xl border border-white/[0.06] bg-[#0E131D] px-3 py-2 flex items-center justify-between text-xs"
                  >
                    <span className="text-[#CBD5E1] truncate">{t.exercises[ex].name}</span>
                    <span className="font-mono-tabular font-bold text-white ml-2">
                      {athlete.exerciseReps?.[ex] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Collectibles Showcase */}
            {athlete.collectibles.length > 0 && (
              <div className="space-y-2">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8F96A8]">
                  <Award className="h-3.5 w-3.5 text-[#F59E0B]" />
                  <span>
                    {t.collectibles.title} ({athlete.collectibles.length}/{COLLECTIBLE_CATALOG.length})
                  </span>
                </h4>
                <div className="flex flex-wrap gap-2">
                  {athlete.collectibles.map((cid) => {
                    const def = COLLECTIBLE_CATALOG.find((c) => c.id === cid);
                    if (!def) return null;
                    return (
                      <div
                        key={cid}
                        title={t.collectibles.items[cid]?.name || cid}
                        className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#0E131D] px-2.5 py-1.5"
                      >
                        <CollectibleArtwork id={def.id} rarity={def.rarity} className="h-7 w-7" />
                        <span className="text-xs font-semibold text-white">
                          {t.collectibles.items[cid]?.name || cid}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Recent Matches */}
            {athlete.recentMatches.length > 0 && (
              <div className="space-y-2">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#8F96A8]">
                  <Trophy className="h-3.5 w-3.5 text-[#38BDF8]" />
                  <span>{t.home.recentMatches}</span>
                </h4>
                <div className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.08] bg-[#0E131D] px-3.5">
                  {athlete.recentMatches.slice(0, 4).map((m) => {
                    const won = m.winnerUid === athlete.uid;
                    return (
                      <div key={m.matchId} className="flex items-center justify-between py-2 text-xs">
                        <span className="text-[#CBD5E1]">
                          {t.exercises[m.exercise].name} · @{m.player1.username} vs @{m.player2.username}
                        </span>
                        <span
                          className={`font-mono-tabular font-bold ${
                            m.isDraw
                              ? 'text-[#CBD5E1]'
                              : won
                                ? 'text-[#34D399]'
                                : 'text-[#FB7185]'
                          }`}
                        >
                          {m.player1.verifiedReps}:{m.player2.verifiedReps}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Actions (add friend / challenge / block / report) */}
            {!isSelf && (
              <div className="space-y-3 border-t border-white/[0.08] pt-3.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {/* Friend Request Smart CTA */}
                  {isFriend ? (
                    <span className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#0F261F] px-4 text-xs font-bold text-[#34D399]">
                      <UserCheck className="h-4 w-4" />
                      <span>{t.friends.alreadyFriends}</span>
                    </span>
                  ) : incomingReq ? (
                    <button
                      type="button"
                      disabled={friendBusy}
                      onClick={async () => {
                        setFriendBusy(true);
                        try {
                          await respondFriendRequest(incomingReq, true);
                        } finally {
                          setFriendBusy(false);
                        }
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#059669] disabled:opacity-50"
                    >
                      <UserCheck className="h-4 w-4" />
                      <span>{t.friends.accept}</span>
                    </button>
                  ) : outgoingReq ? (
                    <button
                      type="button"
                      disabled={friendBusy}
                      onClick={async () => {
                        setFriendBusy(true);
                        try {
                          await cancelFriendRequest(outgoingReq.id);
                        } finally {
                          setFriendBusy(false);
                        }
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full border border-white/20 bg-[#0E131D] px-4 text-xs font-semibold text-[#CBD5E1] hover:border-red-400/60 hover:text-red-300 disabled:opacity-50"
                    >
                      <Clock className="h-4 w-4 text-[#F59E0B]" />
                      <span>{t.friends.requestSent} · {t.friends.cancelRequest}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={friendBusy}
                      onClick={async () => {
                        setFriendBusy(true);
                        try {
                          await sendFriendRequest({
                            uid: athlete.uid,
                            username: athlete.username,
                            displayName: athlete.displayName,
                          });
                        } finally {
                          setFriendBusy(false);
                        }
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14] hover:bg-[#059669] disabled:opacity-50"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>{t.friends.sendRequest}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={invited}
                    onClick={() => {
                      sendMatchInvite(athlete.uid, 'pushups', 'sprint_60');
                      setInvited(true);
                      onClose();
                      setActiveNav('arena');
                    }}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F59E0B] px-4 text-xs font-bold text-[#1A1205] hover:bg-[#D97706] disabled:opacity-50"
                  >
                    <Swords className="h-4 w-4" />
                    <span>{invited ? t.arena.inviteSent : t.friends.challengeFriend}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen((v) => !v)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-amber-300"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{t.friends.reportUser}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void blockUser(athlete.uid);
                      onClose();
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0E131D] px-3.5 text-xs font-semibold text-[#CBD5E1] hover:text-red-400"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>{t.friends.blockUser}</span>
                  </button>
                </div>

                {reportOpen && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (reportText.trim().length < 4) return;
                      await submitReport(athlete.uid, 'suspicious_reps', reportText);
                      setReported(true);
                      setReportOpen(false);
                      setReportText('');
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      required
                      minLength={4}
                      maxLength={300}
                      value={reportText}
                      onChange={(e) => setReportText(e.target.value)}
                      placeholder={t.friends.reportDetails}
                      className="min-h-[38px] flex-1 rounded-xl border border-white/15 bg-[#0E131D] px-3 text-xs text-white focus:border-[#10B981] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[38px] rounded-full bg-[#10B981] px-4 text-xs font-bold text-[#051B14]"
                    >
                      {t.friends.submitReport}
                    </button>
                  </form>
                )}

                {reported && (
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#34D399]">
                    <Shield className="h-3.5 w-3.5" />
                    <span>{t.friends.reportSubmitted}</span>
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
