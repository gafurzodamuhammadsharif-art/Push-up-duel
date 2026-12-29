import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Mail, MailCheck, RefreshCw, UserCheck, WifiOff, X } from 'lucide-react';
import heroAthleteImg from '../assets/images/hero_athlete_pushup_1797143803093.jpg';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../i18n/translations';
import { consumeAccountSwitchHint, type RecentAccountEntry } from '../lib/accountSwitcher';
import { auth, googleProvider } from '../lib/firebase';
import { resolveMediaUrl } from '../lib/mediaAssets';
import type { AgeGroup } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';
import { ThemeBackdrop, ThemeQuickBar } from './ThemeDecorations';
import { THEME_META } from '../lib/themes';

export const AuthGate: React.FC = () => {
  const {
    t,
    theme,
    setAccountTheme,
    recentAccounts,
    forgetRecentAccount,
    language,
    setLanguage,
    firebaseUser,
    profile,
    profileLoading,
    refreshUserFromAuth,
    createAthleteProfile,
    signOut,
    hasCachedAccount,
    cachedAccountMeta,
    enterCachedOfflineMode,
    enterGuestOfflineMode,
  } = useApp();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authInfo, setAuthInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Onboarding state
  const [username, setUsername] = useState('');
  const [onboardName, setOnboardName] = useState(firebaseUser?.displayName || '');
  const [ageGroup, setAgeGroup] = useState<AgeGroup>('adult');
  const [onboardError, setOnboardError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  React.useEffect(() => {
    if (firebaseUser?.displayName && !onboardName) {
      setOnboardName(firebaseUser.displayName);
    }
  }, [firebaseUser?.displayName, onboardName]);

  React.useEffect(() => {
    if (firebaseUser) return;
    const hint = consumeAccountSwitchHint();
    if (!hint) return;
    if (hint.email) {
      setEmail(hint.email);
      setAuthTab('login');
    }
    if (hint.provider === 'google') {
      setAuthInfo(t.profile.switchHintGoogle);
    } else if (hint.email) {
      setAuthInfo(t.profile.switchHintEmail);
    }
  }, [firebaseUser, t.profile.switchHintEmail, t.profile.switchHintGoogle]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSubmitting(true);
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/popup-blocked') setAuthError(t.auth.errors.popupBlocked);
      else setAuthError(t.auth.errors.generic);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePickRecentAccount = (entry: RecentAccountEntry) => {
    setAuthError(null);
    if (entry.preferredTheme) {
      void setAccountTheme(entry.preferredTheme);
    }
    if (entry.provider === 'google') {
      setAuthInfo(t.profile.switchHintGoogle);
      void handleGoogleSignIn();
      return;
    }
    setAuthTab('login');
    setEmail(entry.email || '');
    setPassword('');
    setAuthInfo(t.profile.switchHintEmail);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthInfo(null);
    setSubmitting(true);
    try {
      if (authTab === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else if (authTab === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 48) });
        }
        await sendEmailVerification(cred.user);
      } else {
        await sendPasswordResetEmail(auth, email.trim());
        setAuthInfo(t.auth.resetSent);
      }
    } catch (err) {
      const code = (err as { code?: string }).code || '';
      if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setAuthError(t.auth.errors.invalidCredentials);
      } else if (code === 'auth/invalid-email') {
        setAuthError(t.auth.errors.invalidEmail);
      } else if (code === 'auth/email-already-in-use') {
        setAuthError(t.auth.errors.emailInUse);
      } else if (code === 'auth/weak-password') {
        setAuthError(t.auth.errors.weakPassword);
      } else if (code === 'auth/too-many-requests') {
        setAuthError(t.auth.errors.tooManyRequests);
      } else if (code === 'auth/network-request-failed') {
        setAuthError(t.auth.errors.networkFailed);
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(t.auth.emailAuthDisabledHint);
      } else {
        setAuthError(t.auth.errors.generic);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardError(null);
    const clean = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
      setOnboardError(t.auth.usernameInvalid);
      return;
    }
    setSubmitting(true);
    try {
      const res = await createAthleteProfile({
        username: clean,
        displayName: onboardName.trim() || firebaseUser?.displayName || clean,
        ageGroup,
      });
      if (!res.ok) {
        if (res.error === 'taken') setOnboardError(t.auth.usernameTaken);
        else if (res.error === 'invalid') setOnboardError(t.auth.usernameInvalid);
        else setOnboardError(t.auth.errors.generic);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const switchTab = (next: 'login' | 'register' | 'reset') => {
    setAuthTab(next);
    setAuthError(null);
    setAuthInfo(null);
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-hidden text-[#F3F5F8] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: THEME_META[theme].canvasBg }}
    >
      {/* Subtle atmospheric backdrop matching the active theme */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {!heroImgFailed && !THEME_META[theme].isLight && (
          <img
            src={heroAthleteImg}
            alt=""
            onError={() => setHeroImgFailed(true)}
            className="h-full w-full object-cover object-center opacity-22"
          />
        )}
        {THEME_META[theme].isLight ? (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-[#F2F5F9]/90 to-[#E8EEF5]" />
            <div className="absolute left-1/2 top-0 h-[360px] w-[600px] -translate-x-1/2 rounded-full bg-[#38BDF8]/[0.14] blur-[110px]" />
          </>
        ) : (
          <>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0A0D12]/80 via-[#0A0D12]/90 to-[#0A0D12]" />
            <div className="absolute left-1/2 top-0 h-[380px] w-[620px] -translate-x-1/2 rounded-full bg-[#10B981]/[0.07] blur-[110px]" />
          </>
        )}
      </div>

      <ThemeBackdrop theme={theme} />

      {/* Minimal Top Bar */}
      <header className="relative z-20 w-full">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <span className="font-display text-xl font-bold tracking-wider text-white whitespace-nowrap shrink-0">
            {t.brand}
          </span>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#121722]/90 p-1">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    language === lang.code
                      ? 'bg-[#10B981]/20 text-[#34D399]'
                      : 'text-[#8F96A8] hover:text-white'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <PWAInstallButton t={t} compact />
          </div>
        </div>
        <div className="mx-auto flex max-w-5xl justify-center px-4 pb-2 sm:justify-end sm:px-6">
          <ThemeQuickBar
            value={theme}
            onSelect={(id) => void setAccountTheme(id)}
            labels={t.profile.themes}
          />
        </div>
      </header>

      {/* Centered Focused Auth Experience */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-4 pb-10 pt-2 sm:px-6">
        <div className="w-full max-w-[420px] space-y-6">
          {/* Compact Hero Heading (only on main login/register state) */}
          {!firebaseUser && (
            <div className="text-center space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#34D399]">
                {t.tagline}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-white [text-wrap:balance]">
                {t.auth.welcomeTitle}
              </h1>
            </div>
          )}

          {/* Main Elevated Surface Card (identical language to Profile/Home cards) */}
          <section className="rounded-3xl border border-white/[0.08] bg-[#121722]/95 p-6 sm:p-7 backdrop-blur-md">
            {firebaseUser && !firebaseUser.emailVerified ? (
              <div className="space-y-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0E131D] text-[#34D399]">
                  <MailCheck className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-2xl font-bold text-white">
                    {t.auth.verifyEmailTitle}
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">
                    {t.auth.verifyEmailBody}
                  </p>
                </div>
                {authInfo && (
                  <p className="rounded-xl border border-[#10B981]/30 bg-[#0F231C] px-3 py-2 text-xs text-[#34D399]">
                    {authInfo}
                  </p>
                )}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => void refreshUserFromAuth()}
                    className="min-h-[46px] w-full rounded-full bg-[#10B981] px-4 text-sm font-bold text-[#051B14] transition-colors hover:bg-[#34D399]"
                  >
                    {t.auth.refreshStatus}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await sendEmailVerification(firebaseUser);
                      setAuthInfo(t.auth.verificationSent);
                    }}
                    className="min-h-[44px] w-full rounded-full border border-white/15 bg-[#0E131D] px-4 text-sm font-medium text-white hover:border-white/30"
                  >
                    {t.auth.resendVerification}
                  </button>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="min-h-[40px] w-full text-xs font-medium text-[#8F96A8] hover:text-white"
                  >
                    {t.nav.signOut}
                  </button>
                </div>
              </div>
            ) : firebaseUser && profileLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-3 text-[#8F96A8]">
                <RefreshCw className="h-6 w-6 animate-spin text-[#34D399]" />
                <span className="text-sm">{t.common.loading}</span>
              </div>
            ) : firebaseUser && !profile ? (
              <form onSubmit={handleOnboardingSubmit} className="space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-bold text-white">
                    {t.auth.completeProfileTitle}
                  </h2>
                  <p className="text-sm text-[#8F96A8]">{t.auth.completeProfileSubtitle}</p>
                </div>

                <div>
                  <label
                    htmlFor="onboard-username"
                    className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
                  >
                    {t.auth.usernameLabel}
                  </label>
                  <input
                    id="onboard-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="alex_fit"
                    className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
                  />
                  <p className="mt-1 text-xs text-[#8F96A8]">{t.auth.usernameHint}</p>
                </div>

                <div>
                  <label
                    htmlFor="onboard-name"
                    className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
                  >
                    {t.auth.displayNameLabel}
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    required
                    maxLength={48}
                    value={onboardName}
                    onChange={(e) => setOnboardName(e.target.value)}
                    className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white focus:border-[#10B981] focus:outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                    {t.auth.ageGroupLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAgeGroup('adult')}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        ageGroup === 'adult'
                          ? 'border-[#10B981] bg-[#10B981]/15 text-[#34D399]'
                          : 'border-white/10 bg-[#0E131D] text-[#8F96A8]'
                      }`}
                    >
                      {t.auth.ageAdult}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAgeGroup('youth')}
                      className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        ageGroup === 'youth'
                          ? 'border-[#10B981] bg-[#10B981]/15 text-[#34D399]'
                          : 'border-white/10 bg-[#0E131D] text-[#8F96A8]'
                      }`}
                    >
                      {t.auth.ageYouth}
                    </button>
                  </div>
                  {ageGroup === 'youth' && (
                    <p className="mt-2 text-xs text-[#8F96A8]">{t.auth.youthSafetyNote}</p>
                  )}
                </div>

                {onboardError && (
                  <p className="rounded-xl border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-300">
                    {onboardError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[48px] w-full rounded-full bg-[#10B981] px-4 text-sm font-bold text-[#051B14] transition-colors hover:bg-[#34D399] disabled:opacity-50"
                >
                  {submitting ? t.common.loading : t.auth.createProfileBtn}
                </button>
              </form>
            ) : (
              <div className="space-y-5">
                {/* Segmented Tabs or Reset Header */}
                {authTab === 'reset' ? (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      aria-label={t.auth.backToSignIn}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#0E131D] text-[#CBD5E1] hover:text-white"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {t.auth.forgotPassword}
                    </h2>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#0E131D] p-1">
                    <button
                      type="button"
                      onClick={() => switchTab('login')}
                      className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                        authTab === 'login'
                          ? 'bg-[#10B981]/20 text-[#34D399]'
                          : 'text-[#8F96A8] hover:text-white'
                      }`}
                    >
                      {t.auth.signIn}
                    </button>
                    <button
                      type="button"
                      onClick={() => switchTab('register')}
                      className={`min-h-[40px] rounded-lg text-xs font-bold transition-colors ${
                        authTab === 'register'
                          ? 'bg-[#10B981]/20 text-[#34D399]'
                          : 'text-[#8F96A8] hover:text-white'
                      }`}
                    >
                      {t.auth.register}
                    </button>
                  </div>
                )}

                {/* Google CTA */}
                {authTab !== 'reset' && (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleGoogleSignIn()}
                      className={`min-h-[48px] w-full flex items-center justify-center gap-2.5 rounded-full px-4 text-sm font-bold transition-colors disabled:opacity-50 ${
                        THEME_META[theme].isLight
                          ? 'theme-preserve-dark bg-[#0F172A] text-white hover:bg-[#1E293B]'
                          : 'bg-white text-[#0A0D12] hover:bg-slate-200'
                      }`}
                    >
                      <span>{t.auth.continueWithGoogle}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <div className="flex items-center gap-3 text-[11px] font-medium text-[#8F96A8]">
                      <div className="h-px flex-1 bg-white/[0.1]" />
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-[#34D399]" />
                        {t.auth.orEmail}
                      </span>
                      <div className="h-px flex-1 bg-white/[0.1]" />
                    </div>
                  </>
                )}

                {/* Email Form */}
                <form onSubmit={handleEmailSubmit} className="space-y-3.5">
                  {authTab === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-display-name"
                        className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                      >
                        {t.auth.displayNameLabel}
                      </label>
                      <input
                        id="auth-display-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={48}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="ALTAIR"
                        className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-xs font-medium text-[#CBD5E1] mb-1.5"
                    >
                      {t.auth.emailLabel}
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="athlete@example.com"
                      className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E131D] px-3.5 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
                    />
                  </div>

                  {authTab !== 'reset' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-medium text-[#CBD5E1]"
                        >
                          {t.auth.passwordLabel}
                        </label>
                        {authTab === 'login' && (
                          <button
                            type="button"
                            onClick={() => switchTab('reset')}
                            className="text-xs text-[#8F96A8] hover:text-[#34D399]"
                          >
                            {t.auth.forgotPassword}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={authTab === 'login' ? 'current-password' : 'new-password'}
                          required
                          minLength={6}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E131D] pl-3.5 pr-11 text-sm text-white placeholder:text-[#64748B] focus:border-[#10B981] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#8F96A8] hover:text-white transition-colors"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {authError && (
                    <p className="rounded-xl border border-red-500/40 bg-red-950/35 px-3 py-2 text-xs text-red-300 leading-relaxed">
                      {authError}
                    </p>
                  )}
                  {authInfo && (
                    <p className="rounded-xl border border-[#10B981]/30 bg-[#0F231C] px-3 py-2 text-xs text-[#34D399]">
                      {authInfo}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-full bg-[#10B981] px-4 text-sm font-bold text-[#051B14] transition-colors hover:bg-[#34D399] disabled:opacity-50"
                  >
                    {submitting ? (
                      t.common.loading
                    ) : authTab === 'login' ? (
                      <>
                        <Mail className="h-4 w-4" />
                        <span>{t.auth.signInWithEmail}</span>
                      </>
                    ) : authTab === 'register' ? (
                      t.auth.register
                    ) : (
                      t.auth.sendResetLink
                    )}
                  </button>
                </form>
              </div>
            )}
          </section>

          {/* Recent Accounts Quick Switcher (when signed out) */}
          {!firebaseUser && recentAccounts.length > 0 && (
            <section className="rounded-3xl border border-white/[0.08] bg-[#121722]/95 p-4 space-y-2.5 backdrop-blur-md">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[#8F96A8]">
                {t.profile.accountsTitle}
              </p>
              <div className="space-y-1.5">
                {recentAccounts.slice(0, 4).map((acc) => {
                  const avatar = resolveMediaUrl(acc.photoURL);
                  return (
                    <div
                      key={acc.uid}
                      className="flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-[#0E131D] p-2"
                    >
                      <button
                        type="button"
                        onClick={() => handlePickRecentAccount(acc)}
                        className="flex flex-1 min-w-0 items-center gap-3 text-left"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#121722] border border-white/10">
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
                          <p className="text-xs font-bold text-white truncate">{acc.displayName}</p>
                          <p className="text-[11px] text-[#8F96A8] truncate">
                            @{acc.username} ·{' '}
                            {acc.provider === 'google'
                              ? t.profile.providerGoogle
                              : acc.email || t.profile.providerEmail}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#10B981]/15 px-2.5 py-1 text-[11px] font-semibold text-[#34D399]">
                          {t.profile.switchAccountBtn}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={t.profile.removeAccountBtn}
                        onClick={() => forgetRecentAccount(acc.uid)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8F96A8] hover:bg-white/5 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Compact Offline Access Bar (only on main login/register state) */}
          {!firebaseUser && (
            <div className="space-y-2 pt-1">
              {hasCachedAccount && (
                <button
                  type="button"
                  onClick={() => enterCachedOfflineMode()}
                  className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-full border border-[#10B981]/40 bg-[#0F231C]/90 px-4 text-xs font-bold text-[#34D399] transition-colors hover:bg-[#10B981]/20"
                >
                  <UserCheck className="h-4 w-4 shrink-0" />
                  <span>
                    {t.offline.enterCachedBtn}
                    {cachedAccountMeta ? ` (@${cachedAccountMeta.username})` : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => enterGuestOfflineMode()}
                className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#121722]/80 px-4 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-white/25 hover:text-white"
              >
                <WifiOff className="h-3.5 w-3.5 text-[#8F96A8] shrink-0" />
                <span>{t.offline.continueGuestBtn}</span>
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
