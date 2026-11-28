import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Account,
  AccountRole,
  Letter,
  LetterStatus,
  ReceivedMedium,
  RecoveryRequest,
  SheetConfig,
} from '../types';
import { authenticateAccount } from '../utils/authCrypto';
import { useFullscreen } from '../utils/fullscreen';
import {
  formatDateTimeForLanguage,
  getMediumLabel,
  getStatusLabel,
  useLanguage,
} from '../utils/i18n';
import { GoogleSheetsPanel } from './GoogleSheetsPanel';
import { AdminReportPanel } from './AdminReportPanel';
import {
  calculateDaysSinceReceived,
  LETTER_STATUSES,
  RECEIVED_MEDIUMS,
  STATUS_STYLES,
} from '../utils/letterHelpers';
import { SYSTEM_RELEASE_VERSION, SYSTEM_SCHEMA_VERSION } from '../version';
import agrarianBackdrop from '../assets/images/agrarian_office_backdrop_1795773827824.jpg';

interface AdminDashboardProps {
  currentAdmin: Account;
  accounts: Account[];
  letters: Letter[];
  recoveryRequests: RecoveryRequest[];
  sheetConfig: SheetConfig | null;
  hasGoogleToken: boolean;
  hasPendingSheetSync: boolean;
  isCloudConnected: boolean;
  onUpdateLetter: (updatedLetter: Letter) => Promise<void>;
  onCreateAccount: (payload: {
    fullName: string;
    designation: string;
    username: string;
    password: string;
    role: AccountRole;
    createdBy: string;
  }) => Promise<void>;
  onRemoveAccount: (accountId: string) => Promise<void>;
  onResolveRecoveryRequest: (
    requestId: string,
    newUsername: string,
    newPassword: string
  ) => Promise<void>;
  onDismissRecoveryRequest: (requestId: string) => Promise<void>;
  onAuthorizeGoogle: () => Promise<void>;
  onCreateSheet: () => Promise<void>;
  onLinkExistingSheet: (urlOrId: string) => Promise<void>;
  onSyncLettersToSheet: () => Promise<{ updatedRows: number }>;
  onExportReportToSheet: (
    tabTitle: string,
    reportLetters: Letter[]
  ) => Promise<{ updatedRows: number; sheetName: string }>;
  onUnlinkSheet: () => Promise<void>;
  onUpgradeLegacyAccounts: () => Promise<number>;
  onPublishSystemRelease: () => Promise<void>;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentAdmin,
  accounts,
  letters,
  recoveryRequests,
  sheetConfig,
  hasGoogleToken,
  hasPendingSheetSync,
  isCloudConnected,
  onUpdateLetter,
  onCreateAccount,
  onRemoveAccount,
  onResolveRecoveryRequest,
  onDismissRecoveryRequest,
  onAuthorizeGoogle,
  onCreateSheet,
  onLinkExistingSheet,
  onSyncLettersToSheet,
  onExportReportToSheet,
  onUnlinkSheet,
  onUpgradeLegacyAccounts,
  onPublishSystemRelease,
}) => {
  const { lang, t } = useLanguage();
  const { isFullscreen, canFullscreen, toggleFullscreen } = useFullscreen();
  const [bannerImgFailed, setBannerImgFailed] = useState(false);
  const officers = useMemo(
    () => accounts.filter((a) => a.role === 'officer'),
    [accounts]
  );
  const admins = useMemo(
    () => accounts.filter((a) => a.role === 'admin'),
    [accounts]
  );

  const [activeTab, setActiveTab] = useState<'letters' | 'reports' | 'users' | 'sheets'>('letters');

  const [selectedOfficerId, setSelectedOfficerId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingLetter, setEditingLetter] = useState<Letter | null>(null);
  const [editSender, setEditSender] = useState('');
  const [editLetterDate, setEditLetterDate] = useState('');
  const [editLetterNumber, setEditLetterNumber] = useState('');
  const [editReceivedMedium, setEditReceivedMedium] = useState<ReceivedMedium | ''>('');
  const [editFileNumber, setEditFileNumber] = useState('');
  const [editReplySentDate, setEditReplySentDate] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editReceivedDate, setEditReceivedDate] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmRemoveOfficerId, setConfirmRemoveOfficerId] = useState<string | null>(null);
  const [pendingRemoveAdmin, setPendingRemoveAdmin] = useState<Account | null>(null);
  const [removeAdminPassword, setRemoveAdminPassword] = useState('');
  const [showRemoveAdminPassword, setShowRemoveAdminPassword] = useState(false);
  const [removeAdminError, setRemoveAdminError] = useState<string | null>(null);
  const [isRemovingAdmin, setIsRemovingAdmin] = useState(false);

  const [activeRecoveryId, setActiveRecoveryId] = useState<string | null>(null);
  const [recoveryNewUsername, setRecoveryNewUsername] = useState('');
  const [recoveryNewPassword, setRecoveryNewPassword] = useState('');
  const [showRecoveryNewPassword, setShowRecoveryNewPassword] = useState(false);
  const [recoveryFeedback, setRecoveryFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isResolvingRecovery, setIsResolvingRecovery] = useState(false);
  const [showRecoveryHistory, setShowRecoveryHistory] = useState(false);

  const [newRole, setNewRole] = useState<AccountRole>('officer');
  const [newFullName, setNewFullName] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminConfirmPassword, setShowAdminConfirmPassword] = useState(false);
  const [userFeedback, setUserFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [isUpgradingAccounts, setIsUpgradingAccounts] = useState(false);
  const [isPublishingUpdate, setIsPublishingUpdate] = useState(false);

  const visiblePendingRecoveryRequests = useMemo(
    () =>
      recoveryRequests.filter(
        (r) =>
          r.status === 'pending' &&
          (r.targetRole !== 'admin' || r.accountId !== currentAdmin.id)
      ),
    [recoveryRequests, currentAdmin.id]
  );

  const visibleResolvedRecoveryRequests = useMemo(
    () =>
      recoveryRequests.filter(
        (r) =>
          r.status !== 'pending' &&
          (r.targetRole !== 'admin' || r.accountId !== currentAdmin.id)
      ),
    [recoveryRequests, currentAdmin.id]
  );

  const upgradedAccountsCount = useMemo(
    () => accounts.filter((a) => (a.schemaVersion || 0) >= SYSTEM_SCHEMA_VERSION).length,
    [accounts]
  );
  const hasAccountsToUpgrade = upgradedAccountsCount < accounts.length;

  const selectedOfficer = useMemo(
    () => officers.find((o) => o.id === selectedOfficerId) || null,
    [officers, selectedOfficerId]
  );

  const selectedOfficerLetters = useMemo(() => {
    if (!selectedOfficer) return [];
    return letters
      .filter((l) => l.officerId === selectedOfficer.id)
      .sort((a, b) => b.receivedDate.localeCompare(a.receivedDate));
  }, [letters, selectedOfficer]);

  const selectedCounts = useMemo(() => {
    return {
      total: selectedOfficerLetters.length,
      pending: selectedOfficerLetters.filter((l) => l.status === 'ක්‍රියා කිරීමට ඇති').length,
      inProgress: selectedOfficerLetters.filter((l) => l.status === 'ක්‍රියා කරමින් පවතී').length,
      completed: selectedOfficerLetters.filter((l) => l.status === 'වැඩ අවසන්').length,
    };
  }, [selectedOfficerLetters]);

  const filteredLetters = useMemo(() => {
    return selectedOfficerLetters.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          l.sender.toLowerCase().includes(q) ||
          l.letterNumber.toLowerCase().includes(q) ||
          l.subject.toLowerCase().includes(q) ||
          (l.fileNumber || '').toLowerCase().includes(q) ||
          (l.replySentDate || '').toLowerCase().includes(q) ||
          (l.receivedMedium ? getMediumLabel(l.receivedMedium, lang).toLowerCase().includes(q) : false)
        );
      }
      return true;
    });
  }, [selectedOfficerLetters, statusFilter, searchQuery, lang]);

  const openEditModal = (letter: Letter) => {
    setEditError(null);
    setEditingLetter(letter);
    setEditSender(letter.sender);
    setEditLetterDate(letter.letterDate);
    setEditLetterNumber(letter.letterNumber);
    setEditReceivedMedium(letter.receivedMedium || '');
    setEditFileNumber(letter.fileNumber || '');
    setEditReplySentDate(letter.replySentDate || '');
    setEditSubject(letter.subject);
    setEditReceivedDate(letter.receivedDate);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLetter) return;
    if (!editSender.trim() || !editLetterDate || !editLetterNumber.trim() || !editSubject.trim() || !editReceivedDate) {
      return;
    }

    setEditError(null);
    setIsSavingEdit(true);
    try {
      await onUpdateLetter({
        ...editingLetter,
        sender: editSender.trim(),
        letterDate: editLetterDate,
        letterNumber: editLetterNumber.trim(),
        receivedMedium: editReceivedMedium || undefined,
        fileNumber: editFileNumber.trim() || undefined,
        replySentDate: editReplySentDate.trim() || undefined,
        subject: editSubject.trim(),
        receivedDate: editReceivedDate,
        status: editingLetter.status,
        updatedAt: new Date().toISOString(),
        updatedBy: currentAdmin.fullName,
      });
      setEditingLetter(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : t.errCreateUserGeneric);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFeedback(null);

    if (!newFullName.trim() || !newUsername.trim() || !newPassword) {
      setUserFeedback({
        type: 'error',
        message: t.errMissingRegFields,
      });
      return;
    }

    if (newPassword.length < 4) {
      setUserFeedback({
        type: 'error',
        message: t.errPasswordTooShort,
      });
      return;
    }

    const exists = accounts.some(
      (a) => a.username.trim().toLowerCase() === newUsername.trim().toLowerCase()
    );
    if (exists) {
      setUserFeedback({
        type: 'error',
        message: t.errDuplicateUsername,
      });
      return;
    }

    setIsCreatingUser(true);
    try {
      if (newRole === 'admin') {
        const verified = await authenticateAccount(
          [currentAdmin],
          currentAdmin.username,
          adminConfirmPassword
        );
        if (!verified) {
          setUserFeedback({
            type: 'error',
            message: t.errConfirmCurrentAdminPassword,
          });
          setIsCreatingUser(false);
          return;
        }
      }

      await onCreateAccount({
        fullName: newFullName.trim(),
        designation: newDesignation.trim(),
        username: newUsername.trim(),
        password: newPassword,
        role: newRole,
        createdBy: currentAdmin.fullName,
      });

      const roleLabel = newRole === 'admin' ? t.roleAdminShort : t.roleOfficerShort;
      setUserFeedback({
        type: 'success',
        message: t.msgAdminUserCreated(roleLabel, newUsername.trim()),
      });
      setNewFullName('');
      setNewDesignation('');
      setNewUsername('');
      setNewPassword('');
      setAdminConfirmPassword('');
    } catch (err) {
      setUserFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.errCreateUserGeneric,
      });
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleConfirmRemoveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRemoveAdmin) return;
    setRemoveAdminError(null);

    if (pendingRemoveAdmin.id === currentAdmin.id) {
      setRemoveAdminError(t.errCannotRemoveSelfAdmin);
      return;
    }
    if (admins.length <= 1) {
      setRemoveAdminError(t.errCannotRemoveLastAdmin);
      return;
    }

    setIsRemovingAdmin(true);
    try {
      const verified = await authenticateAccount(
        [currentAdmin],
        currentAdmin.username,
        removeAdminPassword
      );
      if (!verified) {
        setRemoveAdminError(t.errConfirmAdminPasswordRemove);
        return;
      }

      const removedName = pendingRemoveAdmin.fullName;
      await onRemoveAccount(pendingRemoveAdmin.id);
      setPendingRemoveAdmin(null);
      setRemoveAdminPassword('');
      setShowRemoveAdminPassword(false);
      setUserFeedback({
        type: 'success',
        message: t.msgAdminRemovedSuccess(removedName),
      });
    } catch (err) {
      setRemoveAdminError(err instanceof Error ? err.message : t.errRemoveOfficerGeneric);
    } finally {
      setIsRemovingAdmin(false);
    }
  };

  const handleOpenRecoveryReset = (req: RecoveryRequest) => {
    setRecoveryFeedback(null);
    setActiveRecoveryId(req.id);
    setRecoveryNewUsername(req.currentUsername);
    setRecoveryNewPassword('');
    setShowRecoveryNewPassword(false);
  };

  const handleSubmitRecoveryReset = async (e: React.FormEvent, req: RecoveryRequest) => {
    e.preventDefault();
    setRecoveryFeedback(null);

    const trimmedUsername = recoveryNewUsername.trim();
    if (!trimmedUsername) {
      setRecoveryFeedback({ type: 'error', message: t.errRecoveryNeedChange });
      return;
    }

    if (recoveryNewPassword && recoveryNewPassword.length < 4) {
      setRecoveryFeedback({ type: 'error', message: t.errPasswordTooShort });
      return;
    }

    const changedUsername = trimmedUsername !== req.currentUsername;
    const providedPassword = recoveryNewPassword.length >= 4;
    if (!changedUsername && !providedPassword) {
      setRecoveryFeedback({ type: 'error', message: t.errRecoveryNeedChange });
      return;
    }

    const duplicate = accounts.some(
      (a) =>
        a.id !== req.accountId &&
        a.username.trim().toLowerCase() === trimmedUsername.toLowerCase()
    );
    if (duplicate) {
      setRecoveryFeedback({ type: 'error', message: t.errDuplicateUsername });
      return;
    }

    setIsResolvingRecovery(true);
    try {
      await onResolveRecoveryRequest(req.id, trimmedUsername, recoveryNewPassword);
      setRecoveryFeedback({
        type: 'success',
        message: t.msgRecoveryResolvedSuccess(req.fullName, trimmedUsername),
      });
      setActiveRecoveryId(null);
      setRecoveryNewUsername('');
      setRecoveryNewPassword('');
    } catch (err) {
      setRecoveryFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.errCreateUserGeneric,
      });
    } finally {
      setIsResolvingRecovery(false);
    }
  };

  return (
    <main className="w-full flex-1 flex flex-col px-4 sm:px-6 lg:px-10 py-6 gap-6">
      {/* Admin Header & Navigation Tabs */}
      <section className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-2xl p-6 sm:p-7 shadow-sm print:hidden">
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
          className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-900/86 to-indigo-950/82 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-300">{t.adminConsoleTitle}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              {currentAdmin.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex flex-wrap items-center p-1 bg-white/10 border border-white/15 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('letters')}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'letters'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {t.adminTabLetters}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'reports'
                    ? 'bg-indigo-500 text-white shadow-xs'
                    : 'text-indigo-200 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>{t.adminTabReports}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'users'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                <span>{t.adminTabUsers}</span>
                {visiblePendingRecoveryRequests.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold rounded-full bg-amber-500 text-slate-950 tabular-nums">
                    {visiblePendingRecoveryRequests.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sheets')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'sheets'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-emerald-200 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{t.adminTabSheets}</span>
              </button>
            </div>

            {canFullscreen && (
              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? t.fullscreenExit : t.fullscreenEnter}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {activeTab === 'letters' ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Step 1: Select Officer */}
          <aside className="lg:col-span-4 xl:col-span-3 bg-white/95 backdrop-blur-xs border border-indigo-200/75 rounded-2xl overflow-hidden flex flex-col shadow-xs">
            <div className="p-4 bg-indigo-50/75 border-b border-indigo-100">
              <h2 className="text-sm font-bold text-indigo-950 flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-700" />
                <span>{t.selectOfficerFirst(officers.length)}</span>
              </h2>
              <p className="text-xs text-indigo-900/75 mt-0.5">{t.selectOfficerHint}</p>
            </div>

            {officers.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-600">{t.noOfficersYet}</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className="px-4 py-2 bg-indigo-700 text-white text-xs font-semibold rounded-lg hover:bg-indigo-800 transition-colors cursor-pointer"
                >
                  {t.addOfficerQuickButton}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 flex-1 max-h-[calc(100vh-19rem)] overflow-y-auto">
                {officers.map((off) => {
                  const offLetters = letters.filter((l) => l.officerId === off.id);
                  const pendingCount = offLetters.filter((l) => l.status === 'ක්‍රියා කිරීමට ඇති').length;
                  const inProgressCount = offLetters.filter((l) => l.status === 'ක්‍රියා කරමින් පවතී').length;
                  const completedCount = offLetters.filter((l) => l.status === 'වැඩ අවසන්').length;
                  const isSelected = selectedOfficerId === off.id;

                  return (
                    <button
                      key={off.id}
                      type="button"
                      onClick={() => {
                        setSelectedOfficerId(off.id);
                        setStatusFilter('all');
                        setSearchQuery('');
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50 ring-1 ring-inset ring-indigo-300'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className={`font-bold text-sm truncate ${isSelected ? 'text-indigo-950' : 'text-slate-900'}`}>
                            {off.fullName}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 truncate">
                            {off.username}
                            {off.designation ? ` · ${off.designation}` : ''}
                          </div>
                        </div>
                        <span className={`text-xs font-mono font-bold tabular-nums shrink-0 ${isSelected ? 'text-indigo-800' : 'text-slate-800'}`}>
                          {t.lettersCountBadge(offLetters.length)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-medium mt-2.5 tabular-nums">
                        <span className="text-rose-800">{t.shortPending}: {pendingCount}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-amber-800">{t.shortInProgress}: {inProgressCount}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-emerald-800">{t.shortCompleted}: {completedCount}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Step 2: Selected Officer's Letters */}
          <section className="lg:col-span-8 xl:col-span-9 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            {!selectedOfficer ? (
              <div className="p-16 text-center space-y-2">
                <Users className="w-8 h-8 text-indigo-300 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">{t.noOfficerSelectedTitle}</h3>
                <p className="text-sm text-slate-500">{t.noOfficerSelectedHint}</p>
              </div>
            ) : (
              <div>
                <div className="p-5 bg-slate-50/85 border-b border-slate-200 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {t.officerLettersHeading(selectedOfficer.fullName)}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {selectedOfficer.username}
                        {selectedOfficer.designation ? ` · ${selectedOfficer.designation}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 tabular-nums">
                      <div>
                        {t.totalCountLabel}{' '}
                        <strong className="text-indigo-900 font-bold">{selectedCounts.total}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          statusFilter === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.filterAll} ({selectedCounts.total})
                      </button>
                      {LETTER_STATUSES.map((st) => {
                        const count =
                          st === 'ක්‍රියා කිරීමට ඇති'
                            ? selectedCounts.pending
                            : st === 'ක්‍රියා කරමින් පවතී'
                            ? selectedCounts.inProgress
                            : selectedCounts.completed;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setStatusFilter(st)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              statusFilter === st
                                ? `${STATUS_STYLES[st].bgClass} ${STATUS_STYLES[st].textClass} shadow-xs`
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {getStatusLabel(st, lang)} ({count})
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full xl:w-64">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t.searchAdminPlaceholder}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                    </div>
                  </div>
                </div>

                {filteredLetters.length === 0 ? (
                  <div className="p-12 text-center text-sm text-slate-500">
                    {selectedOfficerLetters.length === 0
                      ? t.officerHasNoLetters
                      : t.noMatchingFilterLetters}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-indigo-50/60 border-b border-indigo-100 text-xs font-semibold text-indigo-950">
                          <th className="py-3 px-4 whitespace-nowrap">{t.colDaysShort}</th>
                          <th className="py-3 px-4 whitespace-nowrap">{t.colStatusReadOnly}</th>
                          <th className="py-3 px-4 whitespace-nowrap">{t.colLetterNumShort}</th>
                          <th className="py-3 px-4">{t.colSenderShort}</th>
                          <th className="py-3 px-4">{t.colSubjectShort}</th>
                          <th className="py-3 px-4 whitespace-nowrap">{t.colDatesShort}</th>
                          <th className="py-3 px-4 text-right whitespace-nowrap">{t.colAdminActions}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/80 text-sm">
                        {filteredLetters.map((letter) => {
                          const days = calculateDaysSinceReceived(letter.receivedDate);
                          const style = STATUS_STYLES[letter.status];
                          const statusLabel = getStatusLabel(letter.status, lang);

                          return (
                            <tr key={letter.id} className={`${style.rowTintClass} transition-colors`}>
                              <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                                <span
                                  className={`inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md border ${
                                    letter.status === 'වැඩ අවසන්'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : days >= 7
                                      ? 'bg-rose-100 text-rose-900 border-rose-300'
                                      : 'bg-white text-slate-900 border-slate-300'
                                  }`}
                                >
                                  {t.daysLabel(days)}
                                </span>
                              </td>

                              <td className="py-3.5 px-4 whitespace-nowrap">
                                <div className="space-y-1">
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${style.bgClass} ${style.textClass} ${style.borderClass}`}
                                    title={t.statusViewOnlyTooltip}
                                  >
                                    <span className={`w-2 h-2 rounded-xs ${style.barClass}`} />
                                    <span>{statusLabel}</span>
                                  </span>
                                  {letter.fileNumber && (
                                    <div className="text-[11px] text-slate-600 font-mono">
                                      {t.colFileNumber}: <strong className="text-slate-900">{letter.fileNumber}</strong>
                                    </div>
                                  )}
                                  {letter.replySentDate && (
                                    <div className="text-[11px] text-emerald-800 tabular-nums">
                                      {t.colReplySentDate}: <strong className="font-mono">{letter.replySentDate}</strong>
                                    </div>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                                <div>{letter.letterNumber}</div>
                                {letter.receivedMedium && (
                                  <div className="font-sans font-medium text-[11px] text-indigo-800 mt-0.5">
                                    {getMediumLabel(letter.receivedMedium, lang)}
                                  </div>
                                )}
                              </td>

                              <td className="py-3.5 px-4 text-slate-800 font-medium max-w-[200px]">
                                {letter.sender}
                              </td>

                              <td className="py-3.5 px-4 text-slate-700 max-w-[240px]">
                                {letter.subject}
                              </td>

                              <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                                <div>{t.letterDatePrefix}: {letter.letterDate}</div>
                                <div>{t.receivedDatePrefix}: {letter.receivedDate}</div>
                              </td>

                              <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(letter)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>{t.editDetailsBtn}</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === 'reports' ? (
        /* Tab 2: Admin-Only Google Sheets Format Reports */
        <AdminReportPanel
          officers={officers}
          letters={letters}
          sheetConfig={sheetConfig}
          hasGoogleToken={hasGoogleToken}
          onAuthorizeGoogle={onAuthorizeGoogle}
          onExportReportToSheet={onExportReportToSheet}
          onGoToSheetsTab={() => setActiveTab('sheets')}
        />
      ) : activeTab === 'users' ? (
        /* Tab 3: Manage Officers, Admins & Password/Username Recovery Requests */
        <div className="flex-1 flex flex-col gap-6">
          {/* Pending Forgot Username / Password Recovery Requests */}
          <section className="bg-white border border-amber-200/90 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 bg-amber-50/80 border-b border-amber-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  <span>{t.recoveryPanelTitle}</span>
                  {visiblePendingRecoveryRequests.length > 0 && (
                    <span className="px-2 py-0.5 text-xs font-bold bg-amber-600 text-white rounded-full tabular-nums">
                      {visiblePendingRecoveryRequests.length}
                    </span>
                  )}
                </h2>
                <p className="text-xs text-amber-900/80 mt-0.5">{t.recoveryPanelSubtitle}</p>
              </div>
              {visibleResolvedRecoveryRequests.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowRecoveryHistory((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-900 bg-white border border-amber-300 rounded-lg hover:bg-amber-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showRecoveryHistory ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>{t.recoveryHistoryToggle(visibleResolvedRecoveryRequests.length)}</span>
                </button>
              )}
            </div>

            <div className="p-5 space-y-4">
              {recoveryFeedback && (
                <div
                  className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                    recoveryFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{recoveryFeedback.message}</span>
                </div>
              )}

              {visiblePendingRecoveryRequests.length === 0 ? (
                <p className="text-xs text-slate-500">{t.recoveryNoPending}</p>
              ) : (
                <div className="space-y-3">
                  {visiblePendingRecoveryRequests.map((req) => {
                    const isResetOpen = activeRecoveryId === req.id;
                    const forgotLabel =
                      req.forgotType === 'password'
                        ? t.forgotTypePassword
                        : req.forgotType === 'username'
                        ? t.forgotTypeUsername
                        : t.forgotTypeBoth;

                    return (
                      <div
                        key={req.id}
                        className={`p-4 rounded-xl border transition-colors ${
                          req.targetRole === 'admin'
                            ? 'bg-indigo-50/50 border-indigo-200'
                            : 'bg-slate-50/80 border-slate-200'
                        }`}
                      >
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">{req.fullName}</span>
                              <span
                                className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${
                                  req.targetRole === 'admin'
                                    ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                                    : 'bg-teal-50 text-teal-800 border-teal-200'
                                }`}
                              >
                                {req.targetRole === 'admin'
                                  ? t.recoveryAdminEscalatedBadge
                                  : t.recoveryOfficerBadge}
                              </span>
                              <span className="px-2 py-0.5 text-[11px] font-semibold rounded bg-amber-100 text-amber-900 border border-amber-300">
                                {forgotLabel}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                              <span>
                                {t.recoveryCurrentUsernameLabel}{' '}
                                <strong className="font-mono text-slate-900">{req.currentUsername}</strong>
                              </span>
                              <span>
                                {t.recoveryRequestedAtLabel}{' '}
                                <span className="tabular-nums">
                                  {formatDateTimeForLanguage(req.requestedAt, lang)}
                                </span>
                              </span>
                            </div>

                            {req.note && (
                              <p className="text-xs text-slate-700 italic">“{req.note}”</p>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                isResetOpen
                                  ? setActiveRecoveryId(null)
                                  : handleOpenRecoveryReset(req)
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              <span>{isResetOpen ? t.cancelBtn : t.recoveryResetBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setRecoveryFeedback(null);
                                await onDismissRecoveryRequest(req.id);
                                if (activeRecoveryId === req.id) setActiveRecoveryId(null);
                                setRecoveryFeedback({ type: 'success', message: t.msgRecoveryDismissed });
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              {t.recoveryDismissBtn}
                            </button>
                          </div>
                        </div>

                        {isResetOpen && (
                          <form
                            onSubmit={(e) => handleSubmitRecoveryReset(e, req)}
                            autoComplete="off"
                            className="mt-4 pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                          >
                            <div className="md:col-span-4">
                              <label className="block text-xs font-medium text-slate-700 mb-1">
                                {t.recoveryNewUsernameLabel}
                              </label>
                              <input
                                type="text"
                                autoComplete="off"
                                value={recoveryNewUsername}
                                onChange={(e) => setRecoveryNewUsername(e.target.value)}
                                className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                              />
                            </div>

                            <div className="md:col-span-5">
                              <label className="block text-xs font-medium text-slate-700 mb-1">
                                {t.recoveryNewPasswordLabel}
                              </label>
                              <div className="relative">
                                <input
                                  type={showRecoveryNewPassword ? 'text' : 'password'}
                                  autoComplete="new-password"
                                  value={recoveryNewPassword}
                                  onChange={(e) => setRecoveryNewPassword(e.target.value)}
                                  placeholder={t.recoveryNewPasswordHint}
                                  className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-600"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowRecoveryNewPassword((v) => !v)}
                                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                                >
                                  {showRecoveryNewPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <div className="md:col-span-3">
                              <button
                                type="submit"
                                disabled={isResolvingRecovery}
                                className="w-full py-2 px-4 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-lg transition-colors cursor-pointer"
                              >
                                {isResolvingRecovery ? t.recoveryResolvingBtn : t.recoverySaveResetBtn}
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {showRecoveryHistory && visibleResolvedRecoveryRequests.length > 0 && (
                <div className="pt-3 border-t border-amber-200/70 space-y-2">
                  {visibleResolvedRecoveryRequests.slice(0, 15).map((req) => (
                    <div
                      key={req.id}
                      className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">{req.fullName}</span>
                        <span className="font-mono text-slate-600">
                          ({req.assignedUsername || req.currentUsername})
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${
                            req.status === 'resolved'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {req.status === 'resolved'
                            ? t.recoveryResolvedStatus
                            : t.recoveryDismissedStatus}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {req.resolvedBy ? `${t.recoveryResolvedByLabel} ${req.resolvedBy} · ` : ''}
                        {req.resolvedAt ? formatDateTimeForLanguage(req.resolvedAt, lang) : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <section className="lg:col-span-5 bg-white border border-indigo-200/75 rounded-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 bg-indigo-50/75 border-b border-indigo-100">
              <h2 className="text-base font-bold text-indigo-950 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-indigo-700" />
                <span>{t.addOfficerOrAdminTitle}</span>
              </h2>
            </div>

            <div className="p-6 space-y-5">
              {userFeedback && (
                <div
                  className={`p-3 rounded-lg border text-xs font-medium flex items-center gap-2 ${
                    userFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{userFeedback.message}</span>
                </div>
              )}

              <form onSubmit={handleCreateUserSubmit} className="space-y-4">
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    {t.accountTypeLabel}
                  </span>
                  <div className="inline-flex items-center p-1 bg-slate-100 border border-slate-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setNewRole('officer')}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        newRole === 'officer' ? 'bg-teal-700 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {t.roleOfficerLabel}
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewRole('admin')}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                        newRole === 'admin' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {t.roleAdminLabel}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.fullNameLabel}
                  </label>
                  <input
                    type="text"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    placeholder={t.fullNamePlaceholder}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.designationShortLabel}
                  </label>
                  <input
                    type="text"
                    value={newDesignation}
                    onChange={(e) => setNewDesignation(e.target.value)}
                    placeholder={t.designationShortPlaceholder}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.usernameLabel}
                  </label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder={t.usernameLabel}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.passwordLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder={t.passwordMinCharsPlaceholder}
                      className="w-full px-3 py-2 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {newRole === 'admin' && (
                  <div className="p-3.5 rounded-xl bg-slate-900/5 border border-slate-300 space-y-2">
                    <div className="text-xs font-semibold text-slate-900">
                      {t.adminAddAdminAuthTitle}
                    </div>
                    <p className="text-[11px] text-slate-600">{t.adminAddAdminAuthNote}</p>
                    <div className="relative">
                      <input
                        type={showAdminConfirmPassword ? 'text' : 'password'}
                        value={adminConfirmPassword}
                        onChange={(e) => setAdminConfirmPassword(e.target.value)}
                        placeholder={t.adminPasswordPlaceholder}
                        className="w-full px-3 py-2 pr-10 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminConfirmPassword(!showAdminConfirmPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showAdminConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isCreatingUser}
                  className="w-full py-2.5 bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isCreatingUser ? t.savingLabel : t.addAccountBtn}
                </button>
              </form>
            </div>
          </section>

          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="p-5 bg-slate-50/85 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {t.registeredUsersTitle(officers.length, admins.length)}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t.adminLegacyAccountsSummary(upgradedAccountsCount, accounts.length)} · v{SYSTEM_RELEASE_VERSION}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isUpgradingAccounts || !isCloudConnected}
                  onClick={async () => {
                    setUserFeedback(null);
                    setIsUpgradingAccounts(true);
                    try {
                      const upgraded = await onUpgradeLegacyAccounts();
                      setUserFeedback({
                        type: 'success',
                        message:
                          upgraded > 0
                            ? t.adminAccountsUpgradedMsg(upgraded)
                            : t.adminAllAccountsUpToDateMsg,
                      });
                    } catch (err) {
                      setUserFeedback({
                        type: 'error',
                        message: err instanceof Error ? err.message : t.errCreateUserGeneric,
                      });
                    } finally {
                      setIsUpgradingAccounts(false);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                    hasAccountsToUpgrade
                      ? 'bg-amber-100 text-amber-950 border-amber-300 hover:bg-amber-200'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isUpgradingAccounts ? 'animate-spin' : ''}`} />
                  <span>{isUpgradingAccounts ? t.adminUpgradingAccounts : t.adminUpgradeAccountsBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={isPublishingUpdate || !isCloudConnected}
                  onClick={async () => {
                    setUserFeedback(null);
                    setIsPublishingUpdate(true);
                    try {
                      await onPublishSystemRelease();
                      setUserFeedback({
                        type: 'success',
                        message: t.adminUpdatePublishedMsg(SYSTEM_RELEASE_VERSION),
                      });
                    } catch (err) {
                      setUserFeedback({
                        type: 'error',
                        message: err instanceof Error ? err.message : t.errCreateUserGeneric,
                      });
                    } finally {
                      setIsPublishingUpdate(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isPublishingUpdate ? t.adminPublishingUpdate : t.adminPublishUpdateBtn}</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-indigo-50/60 border-b border-indigo-100 text-xs font-semibold text-indigo-950">
                    <th className="py-3 px-4">{t.colNameAndDesignation}</th>
                    <th className="py-3 px-4">{t.usernameLabel}</th>
                    <th className="py-3 px-4">{t.colAccountType}</th>
                    <th className="py-3 px-4 text-right">{t.colLettersCount}</th>
                    <th className="py-3 px-4 text-right">{t.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {accounts.map((acc) => {
                    const count = letters.filter((l) => l.officerId === acc.id).length;
                    const isConfirming = confirmRemoveOfficerId === acc.id;
                    const isUpgraded = (acc.schemaVersion || 0) >= SYSTEM_SCHEMA_VERSION;

                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{acc.fullName}</div>
                          {acc.designation && (
                            <div className="text-xs text-slate-500">{acc.designation}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {acc.username}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {acc.role === 'admin' ? (
                              <span className="text-indigo-800">{t.roleAdminShort}</span>
                            ) : (
                              <span className="text-teal-800">{t.roleOfficerShort}</span>
                            )}
                            <span
                              className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${
                                isUpgraded
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {isUpgraded ? t.adminAccountUpgradedBadge : t.adminAccountNeedsUpgradeBadge}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-xs text-slate-600">
                          {acc.role === 'officer' ? count : '-'}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {acc.role === 'officer' ? (
                            isConfirming ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    setUserFeedback(null);
                                    try {
                                      await onRemoveAccount(acc.id);
                                      if (selectedOfficerId === acc.id) setSelectedOfficerId('');
                                      setConfirmRemoveOfficerId(null);
                                    } catch (err) {
                                      setConfirmRemoveOfficerId(null);
                                      setUserFeedback({
                                        type: 'error',
                                        message: err instanceof Error ? err.message : t.errRemoveOfficerGeneric,
                                      });
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-rose-700 text-white text-xs font-semibold rounded cursor-pointer"
                                >
                                  {t.confirmRemoveBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveOfficerId(null)}
                                  className="px-2.5 py-1 bg-slate-200 text-slate-800 text-xs font-semibold rounded cursor-pointer"
                                >
                                  {t.cancelShortBtn}
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveOfficerId(acc.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{t.removeAccountBtn}</span>
                              </button>
                            )
                          ) : acc.id === currentAdmin.id ? (
                            <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold text-indigo-800 bg-indigo-50 border border-indigo-200 rounded">
                              {t.currentAdminSelfBadge}
                            </span>
                          ) : admins.length <= 1 ? (
                            <span className="text-xs text-slate-400">{t.roleAdminShort}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setPendingRemoveAdmin(acc);
                                setRemoveAdminPassword('');
                                setShowRemoveAdminPassword(false);
                                setRemoveAdminError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 rounded hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{t.removeAccountBtn}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
          </div>
        </div>
      ) : (
        /* Tab 4: Google Sheets Sync & Link Management (Admin Only) */
        <div className="flex-1 flex flex-col gap-6">
          <GoogleSheetsPanel
            sheetConfig={sheetConfig}
            hasGoogleToken={hasGoogleToken}
            totalLettersCount={letters.length}
            hasPendingSync={hasPendingSheetSync}
            isCloudConnected={isCloudConnected}
            onAuthorizeGoogle={onAuthorizeGoogle}
            onCreateSheet={onCreateSheet}
            onLinkExistingSheet={onLinkExistingSheet}
            onSyncLetters={onSyncLettersToSheet}
            onUnlinkSheet={onUnlinkSheet}
          />
        </div>
      )}

      {/* Admin Edit Letter Modal */}
      {editingLetter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{t.editModalTitle}</h3>
              <button
                type="button"
                onClick={() => setEditingLetter(null)}
                className="p-1 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              {editError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                  {editError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.senderLabel}
                </label>
                <input
                  type="text"
                  value={editSender}
                  onChange={(e) => setEditSender(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.letterNumberLabel}
                  </label>
                  <input
                    type="text"
                    value={editLetterNumber}
                    onChange={(e) => setEditLetterNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.letterDateLabel}
                  </label>
                  <input
                    type="date"
                    value={editLetterDate}
                    onChange={(e) => setEditLetterDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.receivedDateLabel}
                  </label>
                  <input
                    type="date"
                    value={editReceivedDate}
                    onChange={(e) => setEditReceivedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.subjectLabel}
                </label>
                <input
                  type="text"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.receivedMediumLabel}
                  </label>
                  <select
                    value={editReceivedMedium}
                    onChange={(e) => setEditReceivedMedium(e.target.value as ReceivedMedium | '')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white"
                  >
                    <option value="">{t.receivedMediumPlaceholder}</option>
                    {RECEIVED_MEDIUMS.map((m) => (
                      <option key={m} value={m}>
                        {getMediumLabel(m, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.fileNumberLabel}
                  </label>
                  <input
                    type="text"
                    value={editFileNumber}
                    onChange={(e) => setEditFileNumber(e.target.value)}
                    maxLength={120}
                    placeholder={t.fileNumberPlaceholder}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.replySentDateLabel}
                  </label>
                  <input
                    type="date"
                    value={editReplySentDate}
                    onChange={(e) => setEditReplySentDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-medium text-slate-700">
                    {t.statusReadOnlyModalTitle}
                  </span>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {t.statusReadOnlyModalNote}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border ${STATUS_STYLES[editingLetter.status].bgClass} ${STATUS_STYLES[editingLetter.status].textClass} ${STATUS_STYLES[editingLetter.status].borderClass}`}
                >
                  <span className={`w-2 h-2 rounded-xs ${STATUS_STYLES[editingLetter.status].barClass}`} />
                  <span>{getStatusLabel(editingLetter.status, lang)}</span>
                </span>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingLetter(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg cursor-pointer"
                >
                  {isSavingEdit ? t.savingLabel : t.saveChangesBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm Remove Another Admin Modal */}
      {pendingRemoveAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-rose-200 rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 bg-rose-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-200" />
                <span>{t.removeAdminConfirmTitle(pendingRemoveAdmin.fullName)}</span>
              </h3>
              <button
                type="button"
                onClick={() => setPendingRemoveAdmin(null)}
                className="p-1 text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRemoveAdmin} autoComplete="off" className="p-6 space-y-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                <div>
                  <strong className="text-slate-900">{pendingRemoveAdmin.fullName}</strong>
                  {pendingRemoveAdmin.designation ? ` · ${pendingRemoveAdmin.designation}` : ''}
                </div>
                <div className="font-mono text-slate-600">
                  {t.usernameLabel}: {pendingRemoveAdmin.username}
                </div>
              </div>

              {removeAdminError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
                  {removeAdminError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.removeAdminPasswordPrompt}
                </label>
                <div className="relative">
                  <input
                    type={showRemoveAdminPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={removeAdminPassword}
                    onChange={(e) => setRemoveAdminPassword(e.target.value)}
                    placeholder={t.adminPasswordPlaceholder}
                    className="w-full px-3 py-2 pr-10 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRemoveAdminPassword((v) => !v)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRemoveAdminPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPendingRemoveAdmin(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={isRemovingAdmin}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 disabled:bg-slate-400 rounded-lg cursor-pointer"
                >
                  {isRemovingAdmin ? t.removingLabel : t.confirmRemoveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
};
