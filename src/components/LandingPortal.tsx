import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Maximize2,
  Minimize2,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import {
  Account,
  AccountRole,
  RecoveryForgotType,
  RecoveryRequest,
  SystemRelease,
} from '../types';
import { authenticateAccount } from '../utils/authCrypto';
import { useFullscreen } from '../utils/fullscreen';
import { useLanguage } from '../utils/i18n';
import { SystemUpdatePanel } from './SystemUpdatePanel';
import agrarianBackdrop from '../assets/images/agrarian_office_backdrop_1795773827824.jpg';

interface LandingPortalProps {
  accounts: Account[];
  recoveryRequests: RecoveryRequest[];
  isCloudConnected: boolean;
  updateAvailable: boolean;
  isCheckingUpdates: boolean;
  cloudRelease: SystemRelease | null;
  lastCheckedAt: string | null;
  onLoginSuccess: (account: Account) => void;
  onCreateAccount: (payload: {
    fullName: string;
    designation: string;
    username: string;
    password: string;
    role: AccountRole;
    createdBy: string;
  }) => Promise<void>;
  onSubmitRecoveryRequest: (payload: {
    accountId: string;
    forgotType: RecoveryForgotType;
    note?: string;
  }) => Promise<void>;
  onConnectCloud: () => void;
  onRequestUpdate: () => void;
}

export const LandingPortal: React.FC<LandingPortalProps> = ({
  accounts,
  recoveryRequests,
  isCloudConnected,
  updateAvailable,
  isCheckingUpdates,
  cloudRelease,
  lastCheckedAt,
  onLoginSuccess,
  onCreateAccount,
  onSubmitRecoveryRequest,
  onConnectCloud,
  onRequestUpdate,
}) => {
  const { t } = useLanguage();
  const admins = accounts.filter((a) => a.role === 'admin');
  const officers = accounts.filter((a) => a.role === 'officer');
  const hasAnyAdmin = admins.length > 0;
  const { isFullscreen, canFullscreen, toggleFullscreen } = useFullscreen();
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Sub-views from Sign-In card: first-time Officer registration or Forgot Password/Username request
  const [portalView, setPortalView] = useState<'login' | 'register' | 'forgot'>('login');

  const [forgotAccountId, setForgotAccountId] = useState('');
  const [forgotType, setForgotType] = useState<RecoveryForgotType>('password');
  const [forgotNote, setForgotNote] = useState('');
  const [forgotFeedback, setForgotFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isSubmittingForgot, setIsSubmittingForgot] = useState(false);

  const [regRole, setRegRole] = useState<AccountRole | null>(null);
  const [newFullName, setNewFullName] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [adminAuthUsername, setAdminAuthUsername] = useState('');
  const [adminAuthPassword, setAdminAuthPassword] = useState('');
  const [showAdminAuthPassword, setShowAdminAuthPassword] = useState(false);

  const [regFeedback, setRegFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Ensure credentials are always blank when returning to the login screen on a shared computer
  useEffect(() => {
    setLoginUsername('');
    setLoginPassword('');
    setShowLoginPassword(false);
    setLoginError(null);
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    if (!loginUsername.trim() || !loginPassword) {
      setLoginError(t.errMissingCredentials);
      return;
    }

    setIsLoggingIn(true);
    try {
      const account = await authenticateAccount(accounts, loginUsername, loginPassword);
      if (!account) {
        setLoginError(t.errInvalidCredentials);
        return;
      }
      // Clear credentials immediately upon successful sign-in so the next officer never sees them
      setLoginUsername('');
      setLoginPassword('');
      setShowLoginPassword(false);
      setLoginError(null);
      onLoginSuccess(account);
    } catch {
      setLoginError(t.errLoginGeneric);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegFeedback(null);

    if (hasAnyAdmin && !regRole) {
      setRegFeedback({
        type: 'error',
        message: t.errSelectAccountRoleFirst,
      });
      return;
    }

    const effectiveRole: AccountRole = hasAnyAdmin ? (regRole as AccountRole) : 'admin';

    if (!newFullName.trim() || !newUsername.trim() || !newPassword) {
      setRegFeedback({
        type: 'error',
        message: t.errMissingRegFields,
      });
      return;
    }

    if (newPassword.length < 4) {
      setRegFeedback({
        type: 'error',
        message: t.errPasswordTooShort,
      });
      return;
    }

    const duplicateUser = accounts.some(
      (a) => a.username.trim().toLowerCase() === newUsername.trim().toLowerCase()
    );
    if (duplicateUser) {
      setRegFeedback({
        type: 'error',
        message: t.errDuplicateUsername,
      });
      return;
    }

    setIsSubmittingReg(true);
    try {
      let creatorName = t.firstAdminSetupBy;
      if (hasAnyAdmin) {
        const verifiedAdmin = await authenticateAccount(
          admins,
          adminAuthUsername,
          adminAuthPassword
        );
        if (!verifiedAdmin || verifiedAdmin.role !== 'admin') {
          setRegFeedback({
            type: 'error',
            message: t.errAdminAuthRequiredAdd,
          });
          setIsSubmittingReg(false);
          return;
        }
        creatorName = verifiedAdmin.fullName;
      }

      const createdUsername = newUsername.trim();
      await onCreateAccount({
        fullName: newFullName.trim(),
        designation: newDesignation.trim(),
        username: createdUsername,
        password: newPassword,
        role: effectiveRole,
        createdBy: creatorName,
      });

      const roleLabel = effectiveRole === 'admin' ? t.roleAdminShort : t.roleOfficerShort;
      setRegFeedback({
        type: 'success',
        message: t.msgAccountCreatedSuccess(roleLabel, createdUsername),
      });
      setRegRole(null);
      setNewFullName('');
      setNewDesignation('');
      setNewUsername('');
      setNewPassword('');
      setAdminAuthUsername('');
      setAdminAuthPassword('');
      setLoginUsername('');
      setLoginPassword('');
      setLoginError(null);
      setPortalView('login');
    } catch (err) {
      setRegFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.errCreateAccountGeneric,
      });
    } finally {
      setIsSubmittingReg(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotFeedback(null);

    if (!forgotAccountId) {
      setForgotFeedback({ type: 'error', message: t.errForgotSelectAccount });
      return;
    }

    const targetAccount = accounts.find((a) => a.id === forgotAccountId);
    if (!targetAccount) {
      setForgotFeedback({ type: 'error', message: t.errForgotSelectAccount });
      return;
    }

    const alreadyPending = recoveryRequests.some(
      (r) => r.accountId === forgotAccountId && r.status === 'pending'
    );
    if (alreadyPending) {
      setForgotFeedback({ type: 'error', message: t.errForgotPendingExists });
      return;
    }

    setIsSubmittingForgot(true);
    try {
      await onSubmitRecoveryRequest({
        accountId: forgotAccountId,
        forgotType,
        note: forgotNote.trim() || undefined,
      });
      setForgotFeedback({
        type: 'success',
        message:
          targetAccount.role === 'admin'
            ? t.msgForgotAdminRequestSubmitted
            : t.msgForgotRequestSubmitted,
      });
      setForgotAccountId('');
      setForgotNote('');
      setForgotType('password');
    } catch (err) {
      setForgotFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.errForgotSubmitGeneric,
      });
    } finally {
      setIsSubmittingForgot(false);
    }
  };

  return (
    <main className="w-full flex-1 flex flex-col px-4 sm:px-6 lg:px-10 py-6 sm:py-8 gap-6">
      {/* Main Greeting & Department Heading */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-2xl p-6 sm:p-8 lg:px-10 border border-emerald-950/20 shadow-sm">
        {!bannerImgFailed && (
          <img
            src={agrarianBackdrop}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-emerald-950/88 via-emerald-900/82 to-teal-950/76 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
              {t.welcomeGreeting}
            </h1>
            <h2 className="text-xl sm:text-2xl font-semibold text-emerald-100 mt-2.5">
              {t.departmentName}
            </h2>
            <p className="text-base sm:text-lg font-semibold text-amber-300 mt-1">
              {t.divisionName}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-sm text-emerald-100 tabular-nums">
            <div>
              <span className="text-emerald-200/90">{t.registeredOfficersCount} </span>
              <strong className="text-white font-bold">{officers.length}</strong>
            </div>
            <span aria-hidden="true" className="text-emerald-500">|</span>
            <div>
              <span className="text-emerald-200/90">{t.adminAccountsCount} </span>
              <strong className="text-white font-bold">{admins.length}</strong>
            </div>
            {!isCloudConnected && (
              <>
                <span aria-hidden="true" className="text-emerald-500">|</span>
                <button
                  type="button"
                  onClick={onConnectCloud}
                  className="text-amber-300 hover:text-amber-200 font-semibold underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.firebaseConnect}
                </button>
              </>
            )}
            {canFullscreen && (
              <>
                <span aria-hidden="true" className="text-emerald-500">|</span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{isFullscreen ? t.fullscreenExit : t.fullscreenEnter}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Focused Single-Panel Workspace */}
      {!hasAnyAdmin ? (
        /* Initial First-Time System Setup: Create the First Admin Account */
        <div className="flex-1 flex flex-col items-center justify-start pt-2 gap-5">
          <section className="w-full max-w-xl bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-5 bg-slate-50/90 border-b border-slate-200 space-y-1">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-700" />
                <span>{t.btnCreateFirstAdmin}</span>
              </h3>
              <p className="text-sm text-slate-600">{t.regCardSubtitleFirstAdmin}</p>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              {regFeedback && (
                <div
                  className={`p-3.5 rounded-lg border text-sm font-medium ${
                    regFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {regFeedback.message}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.fullNameLabel}
                    </label>
                    <input
                      type="text"
                      value={newFullName}
                      onChange={(e) => setNewFullName(e.target.value)}
                      placeholder={t.fullNamePlaceholder}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.designationOptionalLabel}
                    </label>
                    <input
                      type="text"
                      value={newDesignation}
                      onChange={(e) => setNewDesignation(e.target.value)}
                      placeholder={t.designationPlaceholder}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.newUsernameLabel}
                    </label>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => setNewUsername(e.target.value)}
                      placeholder={t.newUsernamePlaceholder}
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      {t.newPasswordLabel}
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.passwordMinCharsPlaceholder}
                        className="w-full px-3.5 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        aria-label={t.togglePasswordVisibility}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReg}
                  className="w-full py-2.5 px-5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isSubmittingReg ? t.savingLabel : t.btnCreateFirstAdmin}
                </button>
              </form>
            </div>
          </section>

          <SystemUpdatePanel
            variant="card"
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            isCloudConnected={isCloudConnected}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastCheckedAt}
            onRequestUpdate={onRequestUpdate}
          />
        </div>
      ) : portalView === 'login' ? (
        /* Standard Returning View: Clean Username & Password Sign-In Card + System Update Center */
        <div className="flex-1 flex flex-col items-center justify-start pt-2 gap-5">
          <section className="w-full max-w-md bg-white/95 backdrop-blur-xs border border-emerald-200/90 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-5 bg-emerald-50/80 border-b border-emerald-100 space-y-1">
              <h3 className="text-lg font-bold text-emerald-950 flex items-center gap-2">
                <LogIn className="w-5 h-5 text-emerald-700" />
                <span>{t.loginCardTitle}</span>
              </h3>
              <p className="text-sm text-emerald-900/75">{t.loginCardSubtitle}</p>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              {regFeedback?.type === 'success' && (
                <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
                  {regFeedback.message}
                </div>
              )}

              {loginError && (
                <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} autoComplete="off" className="space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    {t.usernameLabel}
                  </label>
                  <input
                    id="login-username"
                    name="gad_office_user_entry"
                    type="text"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={loginUsername}
                    onChange={(e) => setLoginUsername(e.target.value)}
                    placeholder={t.usernamePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50/70 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="gad_office_pass_entry"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder={t.passwordPlaceholder}
                      className="w-full px-3.5 py-2.5 pr-10 text-sm bg-slate-50/70 border border-slate-300 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      aria-label={t.togglePasswordVisibility}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoggingIn || accounts.length === 0}
                  className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isLoggingIn ? t.checkingCredentials : t.signInButton}
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 flex flex-col items-center gap-2.5 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setPortalView('forgot');
                    setForgotFeedback(null);
                    setRegFeedback(null);
                    setLoginError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-950 underline underline-offset-4 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{t.forgotPasswordLink}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalView('register');
                    setRegRole(null);
                    setNewFullName('');
                    setNewDesignation('');
                    setNewUsername('');
                    setNewPassword('');
                    setAdminAuthUsername('');
                    setAdminAuthPassword('');
                    setRegFeedback(null);
                    setLoginError(null);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800 hover:text-teal-950 underline underline-offset-4 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t.openOfficerRegLink}</span>
                </button>
              </div>
            </div>
          </section>

          <SystemUpdatePanel
            variant="card"
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            isCloudConnected={isCloudConnected}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastCheckedAt}
            onRequestUpdate={onRequestUpdate}
          />
        </div>
      ) : portalView === 'forgot' ? (
        /* Forgot User Name / Password Recovery Request View (For Officers & Admins) */
        <div className="flex-1 flex flex-col items-center justify-start pt-2 gap-5">
          <section className="w-full max-w-xl bg-white/95 backdrop-blur-xs border border-amber-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-5 bg-amber-50/80 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-amber-950 flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-amber-700" />
                  <span>{t.forgotCardTitle}</span>
                </h3>
                <p className="text-xs text-amber-900/80">{t.forgotCardSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPortalView('login');
                  setForgotFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backToSignInBtn}</span>
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                {t.forgotAdminRoutingNote}
              </div>

              {forgotFeedback && (
                <div
                  className={`p-3.5 rounded-lg border text-sm font-medium flex items-start gap-2 ${
                    forgotFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {forgotFeedback.type === 'success' && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  )}
                  <span>{forgotFeedback.message}</span>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t.forgotSelectAccountLabel}
                  </label>
                  <select
                    value={forgotAccountId}
                    onChange={(e) => setForgotAccountId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                  >
                    <option value="">{t.forgotSelectAccountPlaceholder}</option>
                    {accounts.map((acc) => {
                      const roleText = acc.role === 'admin' ? t.roleAdminShort : t.roleOfficerShort;
                      return (
                        <option key={acc.id} value={acc.id}>
                          {acc.fullName} — {roleText}
                          {acc.designation ? ` (${acc.designation})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <span className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t.forgotTypeLabel}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(
                      [
                        { value: 'password', label: t.forgotTypePassword },
                        { value: 'username', label: t.forgotTypeUsername },
                        { value: 'both', label: t.forgotTypeBoth },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForgotType(opt.value)}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          forgotType === opt.value
                            ? 'bg-amber-700 text-white border-amber-700 shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t.forgotNoteLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={forgotNote}
                    onChange={(e) => setForgotNote(e.target.value)}
                    placeholder={t.forgotNotePlaceholder}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingForgot}
                  className="w-full py-2.5 px-5 bg-amber-700 hover:bg-amber-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isSubmittingForgot ? t.forgotSubmittingBtn : t.forgotSubmitBtn}
                </button>
              </form>
            </div>
          </section>

          <SystemUpdatePanel
            variant="card"
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            isCloudConnected={isCloudConnected}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastCheckedAt}
            onRequestUpdate={onRequestUpdate}
          />
        </div>
      ) : (
        /* Registration with Mandatory Step-1 Role Check (Officer or Admin) + Existing Admin Approval */
        <div className="flex-1 flex flex-col items-center justify-start pt-2 gap-5">
          <section className="w-full max-w-xl bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-6 py-5 bg-slate-50/90 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-teal-700" />
                  <span>{t.officerRegCardTitle}</span>
                </h3>
                <p className="text-xs text-slate-600">{t.officerRegCardSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPortalView('login');
                  setRegRole(null);
                  setRegFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backToSignInBtn}</span>
              </button>
            </div>

            <div className="p-6 sm:p-7 space-y-5">
              {regFeedback && (
                <div
                  className={`p-3.5 rounded-lg border text-sm font-medium ${
                    regFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {regFeedback.message}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} autoComplete="off" className="space-y-5">
                {/* Step 1: Must mark whether appointing an Officer or an Admin before filling details */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="block text-sm font-semibold text-slate-800">
                    {t.regSelectRoleStepTitle}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          role: 'officer' as const,
                          label: t.roleOfficerLabel,
                          activeClass:
                            'bg-teal-50 border-teal-600 text-teal-950 ring-1 ring-teal-600',
                          boxActiveClass: 'bg-teal-700 border-teal-700 text-white',
                        },
                        {
                          role: 'admin' as const,
                          label: t.roleAdminLabel,
                          activeClass:
                            'bg-emerald-50 border-emerald-700 text-emerald-950 ring-1 ring-emerald-700',
                          boxActiveClass: 'bg-emerald-800 border-emerald-800 text-white',
                        },
                      ] as const
                    ).map((option) => {
                      const isChecked = regRole === option.role;
                      return (
                        <button
                          key={option.role}
                          type="button"
                          role="checkbox"
                          aria-checked={isChecked}
                          onClick={() => {
                            setRegRole(option.role);
                            setRegFeedback(null);
                          }}
                          className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-sm font-semibold text-left transition-all cursor-pointer ${
                            isChecked
                              ? option.activeClass
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100/80'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? option.boxActiveClass
                                : 'bg-white border-slate-400 text-transparent'
                            }`}
                          >
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </span>
                          <span>{option.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {!regRole && (
                    <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200/80 rounded-lg px-3 py-2">
                      {t.regSelectRoleFirstHint}
                    </p>
                  )}
                </div>

                <fieldset
                  disabled={!regRole}
                  className={`space-y-5 transition-opacity ${
                    !regRole ? 'opacity-50' : 'opacity-100'
                  }`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        {t.fullNameLabel}
                      </label>
                      <input
                        type="text"
                        disabled={!regRole}
                        value={newFullName}
                        onChange={(e) => setNewFullName(e.target.value)}
                        placeholder={t.fullNamePlaceholder}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        {t.designationOptionalLabel}
                      </label>
                      <input
                        type="text"
                        disabled={!regRole}
                        value={newDesignation}
                        onChange={(e) => setNewDesignation(e.target.value)}
                        placeholder={t.designationPlaceholder}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        {t.newUsernameLabel}
                      </label>
                      <input
                        type="text"
                        autoComplete="off"
                        disabled={!regRole}
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        placeholder={t.newUsernamePlaceholder}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        {t.newPasswordLabel}
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          disabled={!regRole}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder={t.passwordMinCharsPlaceholder}
                          className="w-full px-3.5 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                        />
                        <button
                          type="button"
                          disabled={!regRole}
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          aria-label={t.togglePasswordVisibility}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200/80 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-950">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      <span>{t.adminApprovalAddTitle}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <input
                        type="text"
                        autoComplete="off"
                        disabled={!regRole}
                        value={adminAuthUsername}
                        onChange={(e) => setAdminAuthUsername(e.target.value)}
                        placeholder={t.adminUsernamePlaceholder}
                        className="w-full px-3.5 py-2 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                      />
                      <div className="relative">
                        <input
                          type={showAdminAuthPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          disabled={!regRole}
                          value={adminAuthPassword}
                          onChange={(e) => setAdminAuthPassword(e.target.value)}
                          placeholder={t.adminPasswordPlaceholder}
                          className="w-full px-3.5 py-2 pr-10 text-sm bg-white border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:bg-slate-100 disabled:cursor-not-allowed"
                        />
                        <button
                          type="button"
                          disabled={!regRole}
                          onClick={() => setShowAdminAuthPassword(!showAdminAuthPassword)}
                          aria-label={t.toggleAdminPasswordVisibility}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {showAdminAuthPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!regRole || isSubmittingReg}
                    className={`w-full py-2.5 px-5 text-white text-sm font-semibold rounded-lg transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed cursor-pointer ${
                      regRole === 'admin'
                        ? 'bg-emerald-800 hover:bg-emerald-900'
                        : 'bg-teal-700 hover:bg-teal-800'
                    }`}
                  >
                    {isSubmittingReg
                      ? t.savingLabel
                      : regRole === 'admin'
                        ? t.btnAddAdmin
                        : regRole === 'officer'
                          ? t.btnAddOfficer
                          : t.addAccountBtn}
                  </button>
                </fieldset>
              </form>
            </div>
          </section>

          <SystemUpdatePanel
            variant="card"
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            isCloudConnected={isCloudConnected}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastCheckedAt}
            onRequestUpdate={onRequestUpdate}
          />
        </div>
      )}
    </main>
  );
};
