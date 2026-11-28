import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { AlertTriangle, CheckCircle2, Cloud, Download, RefreshCw, X } from 'lucide-react';
import {
  Account,
  AccountRole,
  Letter,
  LetterStatus,
  ReceivedMedium,
  RecoveryForgotType,
  RecoveryRequest,
  SheetConfig,
  SystemRelease,
} from './types';
import {
  authorizeGoogleSheets,
  BOOTSTRAPPED_ADMIN_EMAIL,
  clearGoogleAccessToken,
  deleteAccountFromCloud,
  deleteSheetConfigFromCloud,
  getGoogleAccessToken,
  GOOGLE_SHEETS_SETTING_ID,
  isBootstrappedAdminUser,
  isFirestorePermissionError,
  publishSystemReleaseToCloud,
  pullLatestFromCloud,
  saveAccountToCloud,
  saveLetterToCloud,
  saveRecoveryRequestToCloud,
  saveSheetConfigToCloud,
  signInWithGoogleForFirebase,
  subscribeToAccounts,
  subscribeToAuthState,
  subscribeToGoogleAccessToken,
  subscribeToLetters,
  subscribeToRecoveryRequests,
  subscribeToSheetConfig,
  subscribeToSystemRelease,
  syncLocalToCloud,
  SYSTEM_RELEASE_DOC_ID,
  upgradeLegacyAccountsInCloud,
} from './firebase';
import { SYSTEM_RELEASE_VERSION, SYSTEM_SCHEMA_VERSION } from './version';
import {
  createDepartmentSpreadsheet,
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  SheetsAuthError,
  syncAllLettersToSheet,
  syncReportToGoogleSheetTab,
} from './utils/googleSheets';
import { hashPasswordOnServer } from './utils/authCrypto';
import { useLanguage } from './utils/i18n';
import { TopBar } from './components/TopBar';
import { LandingPortal } from './components/LandingPortal';
import { OfficerDashboard } from './components/OfficerDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import type { StatusCompletionDetails } from './components/StatusChecklistCell';
import agrarianBackdrop from './assets/images/agrarian_office_backdrop_1795773827824.jpg';

const STORAGE_ACCOUNTS_KEY = 'gad_system_accounts_v2';
const STORAGE_LETTERS_KEY = 'gad_system_letters_v2';
const STORAGE_RECOVERY_REQUESTS_KEY = 'gad_recovery_requests_v1';
const STORAGE_PENDING_OFFLINE_KEY = 'gad_pending_offline_v1';
const SESSION_ACCOUNT_ID_KEY = 'gad_active_session_account_id_v1';

interface PendingOfflineIds {
  accountIds: string[];
  letterIds: string[];
  recoveryIds: string[];
}

function loadStored<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function saveStored<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota warnings
  }
}

function loadPendingOffline(): PendingOfflineIds {
  try {
    const raw = localStorage.getItem(STORAGE_PENDING_OFFLINE_KEY);
    if (!raw) return { accountIds: [], letterIds: [], recoveryIds: [] };
    const parsed = JSON.parse(raw) as Partial<PendingOfflineIds>;
    return {
      accountIds: Array.isArray(parsed.accountIds) ? parsed.accountIds : [],
      letterIds: Array.isArray(parsed.letterIds) ? parsed.letterIds : [],
      recoveryIds: Array.isArray(parsed.recoveryIds) ? parsed.recoveryIds : [],
    };
  } catch {
    return { accountIds: [], letterIds: [], recoveryIds: [] };
  }
}

function savePendingOffline(pending: PendingOfflineIds): void {
  try {
    localStorage.setItem(STORAGE_PENDING_OFFLINE_KEY, JSON.stringify(pending));
  } catch {
    // Ignore storage quota warnings
  }
}

function markPendingAccount(accountId: string): void {
  const curr = loadPendingOffline();
  if (!curr.accountIds.includes(accountId)) {
    curr.accountIds.push(accountId);
    savePendingOffline(curr);
  }
}

function clearPendingAccount(accountId: string): void {
  const curr = loadPendingOffline();
  if (curr.accountIds.includes(accountId)) {
    savePendingOffline({
      ...curr,
      accountIds: curr.accountIds.filter((id) => id !== accountId),
    });
  }
}

function markPendingLetter(letterId: string): void {
  const curr = loadPendingOffline();
  if (!curr.letterIds.includes(letterId)) {
    curr.letterIds.push(letterId);
    savePendingOffline(curr);
  }
}

function clearPendingLetter(letterId: string): void {
  const curr = loadPendingOffline();
  if (curr.letterIds.includes(letterId)) {
    savePendingOffline({
      ...curr,
      letterIds: curr.letterIds.filter((id) => id !== letterId),
    });
  }
}

function markPendingRecovery(requestId: string): void {
  const curr = loadPendingOffline();
  if (!curr.recoveryIds.includes(requestId)) {
    curr.recoveryIds.push(requestId);
    savePendingOffline(curr);
  }
}

function clearPendingRecovery(requestId: string): void {
  const curr = loadPendingOffline();
  if (curr.recoveryIds.includes(requestId)) {
    savePendingOffline({
      ...curr,
      recoveryIds: curr.recoveryIds.filter((id) => id !== requestId),
    });
  }
}

interface ServerAppVersionInfo {
  version: string;
  releaseVersion?: string;
  schemaVersion?: number;
}

async function fetchServerAppVersion(): Promise<ServerAppVersionInfo | null> {
  try {
    const res = await fetch(`/api/app-version?_t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<ServerAppVersionInfo>;
    if (typeof data.version !== 'string') return null;
    return {
      version: data.version,
      releaseVersion: typeof data.releaseVersion === 'string' ? data.releaseVersion : undefined,
      schemaVersion: typeof data.schemaVersion === 'number' ? data.schemaVersion : undefined,
    };
  } catch {
    return null;
  }
}

async function performHardSystemReload(): Promise<void> {
  try {
    if ('caches' in window) {
      const cacheNames = await window.caches.keys();
      await Promise.all(cacheNames.map((name) => window.caches.delete(name)));
    }
  } catch {
    // Ignore cache API errors
  }

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('_sysupdate', String(Date.now()));
  window.location.replace(nextUrl.toString());
}

type CloudErrorKey =
  | null
  | 'sync'
  | 'accountsPerm'
  | 'lettersPerm'
  | 'popupBlocked'
  | 'popupClosed'
  | 'unauthorizedDomain'
  | 'connectFailed'
  | 'switchFailed';

export function App() {
  const { lang, t } = useLanguage();

  const [accounts, setAccounts] = useState<Account[]>(() => loadStored<Account>(STORAGE_ACCOUNTS_KEY));
  const [letters, setLetters] = useState<Letter[]>(() => loadStored<Letter>(STORAGE_LETTERS_KEY));
  const [recoveryRequests, setRecoveryRequests] = useState<RecoveryRequest[]>(() =>
    loadStored<RecoveryRequest>(STORAGE_RECOVERY_REQUESTS_KEY)
  );
  const [currentAccount, setCurrentAccountState] = useState<Account | null>(() => {
    try {
      const savedId = sessionStorage.getItem(SESSION_ACCOUNT_ID_KEY);
      if (!savedId) return null;
      const storedAccounts = loadStored<Account>(STORAGE_ACCOUNTS_KEY);
      return storedAccounts.find((a) => a.id === savedId) || null;
    } catch {
      return null;
    }
  });

  const setCurrentAccount = useCallback((account: Account | null) => {
    setCurrentAccountState(account);
    try {
      if (account) {
        sessionStorage.setItem(SESSION_ACCOUNT_ID_KEY, account.id);
      } else {
        sessionStorage.removeItem(SESSION_ACCOUNT_ID_KEY);
      }
    } catch {
      // Ignore sessionStorage failures
    }
  }, []);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [cloudErrorKey, setCloudErrorKey] = useState<CloudErrorKey>(null);
  const [dismissedBanner, setDismissedBanner] = useState(false);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(() =>
    getGoogleAccessToken()
  );
  const [sheetConfig, setSheetConfig] = useState<SheetConfig | null>(null);
  const [cloudRelease, setCloudRelease] = useState<SystemRelease | null>(null);
  const [hasPendingSheetSync, setHasPendingSheetSync] = useState(false);

  const appVersionRef = useRef<string | null>(null);
  const [loginPortalKey, setLoginPortalKey] = useState(0);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [lastUpdateCheckedAt, setLastUpdateCheckedAt] = useState<string | null>(null);
  const [updateFeedback, setUpdateFeedback] = useState<{
    type: 'info' | 'warning';
    message: string;
  } | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const cloudErrorMessage =
    cloudErrorKey === 'sync'
      ? t.bannerSyncError
      : cloudErrorKey === 'accountsPerm'
      ? t.bannerAccountsPermError
      : cloudErrorKey === 'lettersPerm'
      ? t.bannerLettersPermError
      : cloudErrorKey === 'popupBlocked'
      ? t.bannerPopupBlocked
      : cloudErrorKey === 'popupClosed'
      ? t.bannerPopupClosed
      : cloudErrorKey === 'unauthorizedDomain'
      ? t.bannerUnauthorizedDomain
      : cloudErrorKey === 'connectFailed'
      ? t.bannerConnectFailed
      : cloudErrorKey === 'switchFailed'
      ? t.bannerSwitchAccountFailed
      : null;

  useEffect(() => {
    saveStored(STORAGE_ACCOUNTS_KEY, accounts);
  }, [accounts]);

  useEffect(() => {
    saveStored(STORAGE_LETTERS_KEY, letters);
  }, [letters]);

  useEffect(() => {
    saveStored(STORAGE_RECOVERY_REQUESTS_KEY, recoveryRequests);
  }, [recoveryRequests]);

  useEffect(() => {
    try {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.has('_sysupdate')) {
        currentUrl.searchParams.delete('_sysupdate');
        window.history.replaceState({}, '', currentUrl.toString());
        setUpdateFeedback({ type: 'info', message: t.updateCompletedMsg });
      }
    } catch {
      // Ignore URL cleanup errors
    }
  }, [t.updateCompletedMsg]);

  useEffect(() => {
    if (!currentAccount) {
      try {
        const savedId = sessionStorage.getItem(SESSION_ACCOUNT_ID_KEY);
        if (savedId) {
          const restored = accounts.find((a) => a.id === savedId);
          if (restored) {
            setCurrentAccountState(restored);
          }
        }
      } catch {
        // Ignore sessionStorage errors
      }
      return;
    }
    const latest = accounts.find((a) => a.id === currentAccount.id);
    if (!latest) {
      setCurrentAccount(null);
    } else if (latest !== currentAccount) {
      setCurrentAccountState(latest);
    }
  }, [accounts, currentAccount, setCurrentAccount]);

  const checkAppVersion = useCallback(async (): Promise<boolean> => {
    const info = await fetchServerAppVersion();
    setLastUpdateCheckedAt(new Date().toISOString());
    if (!info) return false;

    const releaseMismatch =
      Boolean(info.releaseVersion) && info.releaseVersion !== SYSTEM_RELEASE_VERSION;

    if (appVersionRef.current === null) {
      appVersionRef.current = info.version;
      if (releaseMismatch) {
        setUpdateAvailable(true);
        return true;
      }
      return false;
    }

    if (appVersionRef.current !== info.version || releaseMismatch) {
      setUpdateAvailable(true);
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    checkAppVersion();
    const onFocus = () => {
      checkAppVersion();
    };
    window.addEventListener('focus', onFocus);
    const intervalId = window.setInterval(checkAppVersion, 60_000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(intervalId);
    };
  }, [checkAppVersion]);

  useEffect(() => {
    const unsubAuth = subscribeToAuthState((user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);
      if (!user) {
        setIsCloudConnected(false);
        setSheetConfig(null);
      } else {
        setCloudErrorKey(null);
      }
    });
    const unsubToken = subscribeToGoogleAccessToken((token) => {
      setGoogleAccessToken(token);
    });
    return () => {
      unsubAuth();
      unsubToken();
    };
  }, []);

  useEffect(() => {
    if (!isAuthReady || !firebaseUser || !firebaseUser.emailVerified) {
      return;
    }

    let isMounted = true;
    setIsSyncing(true);
    setCloudErrorKey(null);

    syncLocalToCloud(
      firebaseUser,
      loadStored<Account>(STORAGE_ACCOUNTS_KEY),
      loadStored<Letter>(STORAGE_LETTERS_KEY),
      loadPendingOffline(),
      loadStored<RecoveryRequest>(STORAGE_RECOVERY_REQUESTS_KEY)
    )
      .then(async (res) => {
        if (!isMounted) return;
        savePendingOffline({ accountIds: [], letterIds: [], recoveryIds: [] });
        let syncedAccounts = res.accounts;
        if (isBootstrappedAdminUser(firebaseUser)) {
          try {
            const upgraded = await upgradeLegacyAccountsInCloud(firebaseUser, res.accounts);
            syncedAccounts = upgraded.accounts;
          } catch (upgradeErr) {
            console.warn('[Legacy Account Upgrade Note]:', upgradeErr);
          }
        }
        if (!isMounted) return;
        setAccounts(syncedAccounts);
        setLetters(res.letters);
        setRecoveryRequests(res.recoveryRequests);
        setIsCloudConnected(true);
      })
      .catch((err) => {
        console.warn('[Cloud Sync] Bootstrap note:', err);
        if (isMounted) {
          setIsCloudConnected(false);
          setCloudErrorKey('sync');
        }
      })
      .finally(() => {
        if (isMounted) setIsSyncing(false);
      });

    const unsubAccounts = subscribeToAccounts(
      firebaseUser,
      (cloudAccounts) => {
        if (!isMounted) return;
        setAccounts(cloudAccounts);
        setIsCloudConnected(true);
        setCloudErrorKey(null);
      },
      () => {
        if (isMounted) {
          setIsCloudConnected(false);
          setCloudErrorKey('accountsPerm');
        }
      }
    );

    const unsubLetters = subscribeToLetters(
      firebaseUser,
      (cloudLetters) => {
        if (!isMounted) return;
        setLetters(cloudLetters);
        setIsCloudConnected(true);
        setCloudErrorKey(null);
      },
      () => {
        if (isMounted) {
          setIsCloudConnected(false);
          setCloudErrorKey('lettersPerm');
        }
      }
    );

    const unsubSheetConfig = subscribeToSheetConfig(
      firebaseUser,
      (config) => {
        if (!isMounted) return;
        setSheetConfig(config);
      },
      (err) => {
        console.warn('[Sheet Config Subscription]:', err);
      }
    );

    const unsubSystemRelease = subscribeToSystemRelease(
      firebaseUser,
      (release) => {
        if (!isMounted) return;
        setCloudRelease(release);
        if (release && release.releaseVersion !== SYSTEM_RELEASE_VERSION) {
          setUpdateAvailable(true);
        }
      },
      (err) => {
        console.warn('[System Release Subscription]:', err);
      }
    );

    const unsubRecoveryRequests = subscribeToRecoveryRequests(
      firebaseUser,
      (cloudRequests) => {
        if (!isMounted) return;
        setRecoveryRequests(cloudRequests);
      },
      (err) => {
        console.warn('[Recovery Requests Subscription]:', err);
      }
    );

    return () => {
      isMounted = false;
      unsubAccounts();
      unsubLetters();
      unsubSheetConfig();
      unsubSystemRelease();
      unsubRecoveryRequests();
    };
  }, [isAuthReady, firebaseUser]);

  const autoPublishedVersionRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      !isCloudConnected ||
      !firebaseUser ||
      !isBootstrappedAdminUser(firebaseUser) ||
      !currentAccount ||
      currentAccount.role !== 'admin'
    ) {
      return;
    }
    if (cloudRelease?.releaseVersion === SYSTEM_RELEASE_VERSION) {
      autoPublishedVersionRef.current = SYSTEM_RELEASE_VERSION;
      return;
    }
    if (autoPublishedVersionRef.current === SYSTEM_RELEASE_VERSION) return;
    autoPublishedVersionRef.current = SYSTEM_RELEASE_VERSION;

    const release: SystemRelease = {
      id: SYSTEM_RELEASE_DOC_ID,
      releaseVersion: SYSTEM_RELEASE_VERSION,
      schemaVersion: SYSTEM_SCHEMA_VERSION,
      publishedAt: new Date().toISOString(),
      publishedBy: currentAccount.fullName,
    };
    publishSystemReleaseToCloud(release)
      .then(() => setCloudRelease(release))
      .catch((err) => {
        console.warn('[Auto Publish Release Note]:', err);
      });
  }, [isCloudConnected, firebaseUser, currentAccount, cloudRelease]);

  const handleConnectCloud = async () => {
    setIsSyncing(true);
    setCloudErrorKey(null);
    setDismissedBanner(false);
    try {
      let user = firebaseUser;
      if (!user) {
        user = await signInWithGoogleForFirebase();
        setFirebaseUser(user);
      }
      if (user && user.emailVerified) {
        const res = await syncLocalToCloud(
          user,
          accounts,
          letters,
          loadPendingOffline(),
          recoveryRequests
        );
        savePendingOffline({ accountIds: [], letterIds: [], recoveryIds: [] });
        setAccounts(res.accounts);
        setLetters(res.letters);
        setRecoveryRequests(res.recoveryRequests);
        setIsCloudConnected(true);
      }
    } catch (err) {
      console.error('[Cloud Connect Error]:', err);
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-blocked')) {
        setCloudErrorKey('popupBlocked');
      } else if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setCloudErrorKey('popupClosed');
      } else if (msg.includes('unauthorized-domain')) {
        setCloudErrorKey('unauthorizedDomain');
      } else {
        setCloudErrorKey('connectFailed');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCheckForUpdates = async (forceReload = false) => {
    setIsCheckingUpdates(true);
    setUpdateFeedback(null);
    try {
      const hasNewServerBuild = await checkAppVersion();

      if (firebaseUser && firebaseUser.emailVerified) {
        const pulled = await pullLatestFromCloud(firebaseUser);
        let nextAccounts = pulled.accounts;
        if (isBootstrappedAdminUser(firebaseUser)) {
          try {
            const upgraded = await upgradeLegacyAccountsInCloud(firebaseUser, pulled.accounts);
            nextAccounts = upgraded.accounts;
          } catch (upgradeErr) {
            console.warn('[Update Legacy Accounts Note]:', upgradeErr);
          }
        }
        setAccounts(nextAccounts);
        setLetters(pulled.letters);
        setRecoveryRequests(pulled.recoveryRequests);
        if (pulled.sheetConfig !== undefined) {
          setSheetConfig(pulled.sheetConfig);
        }
        if (pulled.systemRelease !== undefined) {
          setCloudRelease(pulled.systemRelease);
        }
        setIsCloudConnected(true);
        setCloudErrorKey(null);

        const hasNewCloudRelease =
          Boolean(pulled.systemRelease?.releaseVersion) &&
          pulled.systemRelease?.releaseVersion !== SYSTEM_RELEASE_VERSION;

        if (hasNewServerBuild || hasNewCloudRelease || forceReload) {
          await performHardSystemReload();
          return;
        }
        setUpdateFeedback({ type: 'info', message: t.sysUpdateUpToDateMsg });
      } else {
        if (hasNewServerBuild || forceReload) {
          await performHardSystemReload();
          return;
        }
        setUpdateFeedback({ type: 'warning', message: t.updateNeedFirebaseMsg });
      }
    } catch (err) {
      console.error('[Check Updates Error]:', err);
      setCloudErrorKey('sync');
    } finally {
      setIsCheckingUpdates(false);
    }
  };

  const handleUpgradeLegacyAccounts = async (): Promise<number> => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error(t.updateNeedFirebaseMsg);
    }
    if (!isBootstrappedAdminUser(firebaseUser)) {
      throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
    }
    const pulled = await pullLatestFromCloud(firebaseUser);
    const res = await upgradeLegacyAccountsInCloud(firebaseUser, pulled.accounts);
    setAccounts(res.accounts);
    return res.upgradedCount;
  };

  const handlePublishSystemRelease = async (): Promise<void> => {
    if (!firebaseUser || !firebaseUser.emailVerified || !currentAccount || currentAccount.role !== 'admin') {
      throw new Error(t.updateNeedFirebaseMsg);
    }
    if (!isBootstrappedAdminUser(firebaseUser)) {
      throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
    }
    const release: SystemRelease = {
      id: SYSTEM_RELEASE_DOC_ID,
      releaseVersion: SYSTEM_RELEASE_VERSION,
      schemaVersion: SYSTEM_SCHEMA_VERSION,
      publishedAt: new Date().toISOString(),
      publishedBy: currentAccount.fullName,
    };
    await publishSystemReleaseToCloud(release);
    setCloudRelease(release);
    await handleUpgradeLegacyAccounts();
  };

  const handleCreateAccount = async (payload: {
    fullName: string;
    designation: string;
    username: string;
    password: string;
    role: AccountRole;
    createdBy: string;
  }) => {
    const passwordHash = await hashPasswordOnServer(payload.password);
    const newAccount: Account = {
      id: `acc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      username: payload.username,
      passwordHash,
      fullName: payload.fullName,
      designation: payload.designation || undefined,
      role: payload.role,
      schemaVersion: SYSTEM_SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      createdBy: payload.createdBy,
    };

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAccounts((prev) => [...prev, newAccount]);
      markPendingAccount(newAccount.id);
      return;
    }
    try {
      await saveAccountToCloud(newAccount);
      setAccounts((prev) => [...prev, newAccount]);
      clearPendingAccount(newAccount.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      setAccounts((prev) => [...prev, newAccount]);
      markPendingAccount(newAccount.id);
      throw err;
    }
  };

  const handleRemoveAccount = async (accountId: string) => {
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;

    if (target.role === 'admin') {
      if (currentAccount?.id === accountId) {
        throw new Error(t.errCannotRemoveSelfAdmin);
      }
      const adminCount = accounts.filter((a) => a.role === 'admin').length;
      if (adminCount <= 1) {
        throw new Error(t.errCannotRemoveLastAdmin);
      }
    }

    try {
      await deleteAccountFromCloud(accountId);
      setAccounts((prev) => prev.filter((a) => a.id !== accountId));
      clearPendingAccount(accountId);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      throw err;
    }
  };

  const handleSubmitRecoveryRequest = async (payload: {
    accountId: string;
    forgotType: RecoveryForgotType;
    note?: string;
  }) => {
    const target = accounts.find((a) => a.id === payload.accountId);
    if (!target) {
      throw new Error(t.errForgotSelectAccount);
    }

    const alreadyPending = recoveryRequests.some(
      (r) => r.accountId === payload.accountId && r.status === 'pending'
    );
    if (alreadyPending) {
      throw new Error(t.errForgotPendingExists);
    }

    const newRequest: RecoveryRequest = {
      id: `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      accountId: target.id,
      fullName: target.fullName,
      currentUsername: target.username,
      targetRole: target.role,
      forgotType: payload.forgotType,
      note: payload.note?.trim() || undefined,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    setRecoveryRequests((prev) => [newRequest, ...prev]);
    if (!firebaseUser || !firebaseUser.emailVerified) {
      markPendingRecovery(newRequest.id);
      return;
    }
    try {
      await saveRecoveryRequestToCloud(newRequest);
      clearPendingRecovery(newRequest.id);
    } catch (err) {
      markPendingRecovery(newRequest.id);
      throw err;
    }
  };

  const handleResolveRecoveryRequest = async (
    requestId: string,
    newUsername: string,
    newPassword: string
  ) => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const req = recoveryRequests.find((r) => r.id === requestId);
    if (!req) return;
    if (req.targetRole === 'admin' && req.accountId === currentAccount.id) {
      return;
    }

    const targetAccount = accounts.find((a) => a.id === req.accountId);
    if (!targetAccount) return;

    const trimmedUsername = newUsername.trim();
    if (!trimmedUsername) {
      throw new Error(t.errRecoveryNeedChange);
    }

    const duplicate = accounts.some(
      (a) =>
        a.id !== targetAccount.id &&
        a.username.trim().toLowerCase() === trimmedUsername.toLowerCase()
    );
    if (duplicate) {
      throw new Error(t.errDuplicateUsername);
    }

    let nextPasswordHash = targetAccount.passwordHash;
    if (newPassword) {
      if (newPassword.length < 4) {
        throw new Error(t.errPasswordTooShort);
      }
      nextPasswordHash = await hashPasswordOnServer(newPassword);
    }

    const now = new Date().toISOString();
    const updatedAccount: Account = {
      ...targetAccount,
      username: trimmedUsername,
      passwordHash: nextPasswordHash,
      schemaVersion: SYSTEM_SCHEMA_VERSION,
      updatedAt: now,
    };

    const resolvedRequest: RecoveryRequest = {
      ...req,
      status: 'resolved',
      resolvedAt: now,
      resolvedBy: currentAccount.fullName,
      assignedUsername: trimmedUsername,
    };

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setAccounts((prev) =>
        prev.map((a) => (a.id === updatedAccount.id ? updatedAccount : a))
      );
      setRecoveryRequests((prev) =>
        prev.map((r) => (r.id === resolvedRequest.id ? resolvedRequest : r))
      );
      markPendingAccount(updatedAccount.id);
      markPendingRecovery(resolvedRequest.id);
      return;
    }

    try {
      await saveAccountToCloud(updatedAccount);
      setAccounts((prev) =>
        prev.map((a) => (a.id === updatedAccount.id ? updatedAccount : a))
      );
      clearPendingAccount(updatedAccount.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      markPendingAccount(updatedAccount.id);
      throw err;
    }

    try {
      await saveRecoveryRequestToCloud(resolvedRequest);
      setRecoveryRequests((prev) =>
        prev.map((r) => (r.id === resolvedRequest.id ? resolvedRequest : r))
      );
      clearPendingRecovery(resolvedRequest.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      markPendingRecovery(resolvedRequest.id);
      throw err;
    }
  };

  const handleDismissRecoveryRequest = async (requestId: string) => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const req = recoveryRequests.find((r) => r.id === requestId);
    if (!req) return;
    if (req.targetRole === 'admin' && req.accountId === currentAccount.id) {
      return;
    }

    const dismissedRequest: RecoveryRequest = {
      ...req,
      status: 'dismissed',
      resolvedAt: new Date().toISOString(),
      resolvedBy: currentAccount.fullName,
    };

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setRecoveryRequests((prev) =>
        prev.map((r) => (r.id === dismissedRequest.id ? dismissedRequest : r))
      );
      markPendingRecovery(dismissedRequest.id);
      return;
    }

    try {
      await saveRecoveryRequestToCloud(dismissedRequest);
      setRecoveryRequests((prev) =>
        prev.map((r) => (r.id === dismissedRequest.id ? dismissedRequest : r))
      );
      clearPendingRecovery(dismissedRequest.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      markPendingRecovery(dismissedRequest.id);
      throw err;
    }
  };

  const handleAddLetter = async (data: {
    sender: string;
    letterDate: string;
    letterNumber: string;
    subject: string;
    receivedDate: string;
    receivedMedium: ReceivedMedium;
  }) => {
    if (!currentAccount || currentAccount.role !== 'officer') return;

    const newLetter: Letter = {
      id: `ltr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      officerId: currentAccount.id,
      officerUsername: currentAccount.username,
      officerName: currentAccount.fullName,
      sender: data.sender,
      letterDate: data.letterDate,
      letterNumber: data.letterNumber,
      subject: data.subject,
      receivedDate: data.receivedDate,
      receivedMedium: data.receivedMedium,
      status: 'ක්‍රියා කිරීමට ඇති',
      createdAt: new Date().toISOString(),
    };

    setLetters((prev) => [newLetter, ...prev]);
    if (sheetConfig) setHasPendingSheetSync(true);
    if (!firebaseUser || !firebaseUser.emailVerified) {
      markPendingLetter(newLetter.id);
      return;
    }
    try {
      await saveLetterToCloud(newLetter, true);
      clearPendingLetter(newLetter.id);
    } catch (err) {
      markPendingLetter(newLetter.id);
      throw err;
    }
  };

  const handleUpdateLetterStatus = async (
    letterId: string,
    newStatus: LetterStatus,
    details?: StatusCompletionDetails
  ) => {
    if (!currentAccount || currentAccount.role !== 'officer') return;
    const existing = letters.find((l) => l.id === letterId);
    if (!existing || existing.officerId !== currentAccount.id) return;

    if (existing.status === 'වැඩ අවසන්') {
      throw new Error(t.errCompletedLetterLockedForOfficer);
    }

    const incomingFile = details?.fileNumber !== undefined ? details.fileNumber.trim() : undefined;
    const incomingReply =
      details?.replySentDate !== undefined ? details.replySentDate.trim() : undefined;

    const resolvedFileNumber =
      incomingFile !== undefined ? incomingFile : (existing.fileNumber || '').trim();
    const resolvedReplySentDate =
      incomingReply !== undefined ? incomingReply : (existing.replySentDate || '').trim();

    if (newStatus === 'වැඩ අවසන්') {
      if (!resolvedFileNumber && !resolvedReplySentDate) {
        throw new Error(t.errBothFileAndReplyRequired);
      }
      if (!resolvedFileNumber) {
        throw new Error(t.errFileNumberRequiredForComplete);
      }
      if (!resolvedReplySentDate) {
        throw new Error(t.errReplySentDateRequiredForComplete);
      }
    }

    const fileChanged =
      incomingFile !== undefined && incomingFile !== (existing.fileNumber || '').trim();
    const replyChanged =
      incomingReply !== undefined && incomingReply !== (existing.replySentDate || '').trim();

    if (existing.status === newStatus && !fileChanged && !replyChanged) return;

    const updatedLetter: Letter = {
      ...existing,
      status: newStatus,
      fileNumber: resolvedFileNumber || undefined,
      replySentDate: resolvedReplySentDate || undefined,
      updatedAt: new Date().toISOString(),
      updatedBy: currentAccount.fullName,
    };

    setLetters((prev) => prev.map((l) => (l.id === letterId ? updatedLetter : l)));
    if (sheetConfig) setHasPendingSheetSync(true);
    if (!firebaseUser || !firebaseUser.emailVerified) {
      markPendingLetter(updatedLetter.id);
      return;
    }
    try {
      await saveLetterToCloud(updatedLetter, false);
      clearPendingLetter(updatedLetter.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        setLetters((prev) => prev.map((l) => (l.id === letterId ? existing : l)));
        throw err;
      }
      markPendingLetter(updatedLetter.id);
      throw err;
    }
  };

  const handleUpdateLetter = async (updatedLetter: Letter) => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const existing = letters.find((l) => l.id === updatedLetter.id);
    if (!existing) return;

    const sanitizedLetter: Letter = {
      ...updatedLetter,
      status: existing.status,
    };

    if (!firebaseUser || !firebaseUser.emailVerified) {
      setLetters((prev) => prev.map((l) => (l.id === sanitizedLetter.id ? sanitizedLetter : l)));
      if (sheetConfig) setHasPendingSheetSync(true);
      markPendingLetter(sanitizedLetter.id);
      return;
    }
    try {
      await saveLetterToCloud(sanitizedLetter, false);
      setLetters((prev) => prev.map((l) => (l.id === sanitizedLetter.id ? sanitizedLetter : l)));
      if (sheetConfig) setHasPendingSheetSync(true);
      clearPendingLetter(sanitizedLetter.id);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        throw new Error(t.errMasterAdminGoogleRequired(BOOTSTRAPPED_ADMIN_EMAIL));
      }
      markPendingLetter(sanitizedLetter.id);
      throw err;
    }
  };

  const handleAuthorizeGoogle = async () => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const { user } = await authorizeGoogleSheets();
    setFirebaseUser(user);
  };

  const handleCreateSheet = async () => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const token = getGoogleAccessToken();
    if (!token) {
      throw new Error(t.sheetsRequireSignInError);
    }

    try {
      const created = await createDepartmentSpreadsheet(token, {
        spreadsheetTitle: t.sheetsSpreadsheetDefaultTitle,
        sheetName: t.sheetsDefaultTabName,
        headers: t.sheetsHeaders,
      });
      const newConfig: SheetConfig = {
        id: GOOGLE_SHEETS_SETTING_ID,
        spreadsheetId: created.spreadsheetId,
        spreadsheetTitle: created.spreadsheetTitle,
        sheetName: created.sheetName,
        spreadsheetUrl: created.spreadsheetUrl,
        linkedBy: currentAccount.fullName,
        updatedAt: new Date().toISOString(),
      };
      setSheetConfig(newConfig);
      setHasPendingSheetSync(letters.length > 0);
      await saveSheetConfigToCloud(newConfig);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearGoogleAccessToken();
        throw new Error(t.sheetsExpiredError);
      }
      throw err;
    }
  };

  const handleLinkExistingSheet = async (urlOrId: string) => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    const token = getGoogleAccessToken();
    if (!token) {
      throw new Error(t.sheetsRequireSignInError);
    }

    const spreadsheetId = extractSpreadsheetId(urlOrId);
    if (!spreadsheetId) {
      throw new Error(t.sheetsInvalidIdError);
    }

    try {
      const metadata = await fetchSpreadsheetMetadata(token, spreadsheetId);
      const newConfig: SheetConfig = {
        id: GOOGLE_SHEETS_SETTING_ID,
        spreadsheetId: metadata.spreadsheetId,
        spreadsheetTitle: metadata.title,
        sheetName: metadata.firstSheetName,
        spreadsheetUrl: metadata.spreadsheetUrl,
        linkedBy: currentAccount.fullName,
        updatedAt: new Date().toISOString(),
      };
      setSheetConfig(newConfig);
      setHasPendingSheetSync(letters.length > 0);
      await saveSheetConfigToCloud(newConfig);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearGoogleAccessToken();
        throw new Error(t.sheetsExpiredError);
      }
      throw err;
    }
  };

  const handleSyncLettersToSheet = async (): Promise<{ updatedRows: number }> => {
    if (!currentAccount || currentAccount.role !== 'admin') {
      throw new Error(t.sheetsRequireSignInError);
    }
    if (!sheetConfig) {
      throw new Error(t.sheetsNotLinkedError);
    }
    const token = getGoogleAccessToken();
    if (!token) {
      throw new Error(t.sheetsRequireSignInError);
    }

    try {
      const res = await syncAllLettersToSheet(token, sheetConfig, letters, {
        lang,
        headers: t.sheetsHeaders,
      });
      const updatedConfig: SheetConfig = {
        ...sheetConfig,
        sheetName: res.sheetName,
        lastSyncedAt: res.syncedAt,
        updatedAt: res.syncedAt,
      };
      setSheetConfig(updatedConfig);
      setHasPendingSheetSync(false);
      await saveSheetConfigToCloud(updatedConfig);
      return { updatedRows: res.updatedRows };
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearGoogleAccessToken();
        throw new Error(t.sheetsExpiredError);
      }
      throw err;
    }
  };

  const handleExportReportToSheet = async (
    tabTitle: string,
    reportLetters: Letter[]
  ): Promise<{ updatedRows: number; sheetName: string }> => {
    if (!currentAccount || currentAccount.role !== 'admin') {
      throw new Error(t.sheetsRequireSignInError);
    }
    if (!sheetConfig) {
      throw new Error(t.sheetsNotLinkedError);
    }
    const token = getGoogleAccessToken();
    if (!token) {
      throw new Error(t.sheetsRequireSignInError);
    }

    try {
      const res = await syncReportToGoogleSheetTab(
        token,
        sheetConfig,
        tabTitle,
        reportLetters,
        {
          lang,
          headers: t.sheetsHeaders,
        }
      );
      return { updatedRows: res.updatedRows, sheetName: res.sheetName };
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        clearGoogleAccessToken();
        throw new Error(t.sheetsExpiredError);
      }
      throw err;
    }
  };

  const handleUnlinkSheet = async () => {
    if (!currentAccount || currentAccount.role !== 'admin') return;
    setSheetConfig(null);
    setHasPendingSheetSync(false);
    await deleteSheetConfigFromCloud(GOOGLE_SHEETS_SETTING_ID);
  };

  const pageBgClass = !currentAccount
    ? 'bg-gradient-to-br from-[#eef5f0] via-[#f2f6f3] to-[#e6efe9]'
    : currentAccount.role === 'officer'
    ? 'bg-gradient-to-br from-[#eaf4f2] via-[#f1f7f6] to-[#e4f0ee]'
    : 'bg-gradient-to-br from-[#edf0f6] via-[#f2f4f8] to-[#e6ebf3]';

  const pageBackdropScrimClass = !currentAccount
    ? 'bg-gradient-to-b from-[#f3f7f4]/72 via-[#f2f6f3]/78 to-[#e8f1eb]/84'
    : currentAccount.role === 'officer'
    ? 'bg-gradient-to-b from-[#f0f7f5]/76 via-[#f1f7f6]/82 to-[#e6f1ef]/86'
    : 'bg-gradient-to-b from-[#f1f3f8]/80 via-[#f2f4f8]/84 to-[#e9edf5]/88';

  return (
    <div className={`relative isolate min-h-screen w-full ${pageBgClass} text-slate-900 flex flex-col transition-colors duration-200 print:bg-white`}>
      {/* Thematic Full-Page Backdrop (Hidden in Print) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none overflow-hidden print:hidden"
      >
        {!backdropFailed && (
          <img
            src={agrarianBackdrop}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="w-full h-full object-cover object-center scale-[1.01]"
          />
        )}
        <div className={`absolute inset-0 ${pageBackdropScrimClass} backdrop-blur-[1.5px]`} />
      </div>

      <TopBar
        currentAccount={currentAccount}
        isCloudConnected={isCloudConnected}
        isSyncing={isSyncing}
        isCheckingUpdates={isCheckingUpdates}
        firebaseEmail={firebaseUser?.email || null}
        onConnectCloud={handleConnectCloud}
        onCheckForUpdates={() => handleCheckForUpdates(false)}
        onLogout={() => {
          setCurrentAccount(null);
          setLoginPortalKey((k) => k + 1);
        }}
      />

      {updateAvailable && (
        <div className="w-full px-4 sm:px-6 lg:px-10 py-2.5 bg-indigo-900 text-white border-b border-indigo-700 text-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 font-medium">
            <Download className="w-4 h-4 text-indigo-200 shrink-0" />
            <span>{t.updateAvailableBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => handleCheckForUpdates(true)}
            disabled={isCheckingUpdates}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-white text-indigo-950 hover:bg-indigo-50 font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
            <span>{isCheckingUpdates ? t.sysUpdateApplyingBtn : t.updateNowBtn}</span>
          </button>
        </div>
      )}

      {updateFeedback && (
        <div
          className={`w-full px-4 sm:px-6 lg:px-10 py-2 border-b text-xs flex items-center justify-between gap-3 print:hidden ${
            updateFeedback.type === 'info'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {updateFeedback.type === 'info' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>{updateFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setUpdateFeedback(null)}
            aria-label={t.closeNotice}
            className="p-1 opacity-75 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isAuthReady && (cloudErrorMessage || (!isCloudConnected && !dismissedBanner)) && (
        <div
          className={`w-full px-4 sm:px-6 lg:px-10 py-2.5 border-b text-xs flex flex-wrap items-center justify-between gap-3 print:hidden ${
            cloudErrorMessage
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {cloudErrorMessage ? (
              <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" />
            ) : (
              <Cloud className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>
              {cloudErrorMessage
                ? cloudErrorMessage
                : t.bannerNeedsFirebase(BOOTSTRAPPED_ADMIN_EMAIL)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleConnectCloud}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-md transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{isSyncing ? t.firebaseSyncing : t.connectFirebaseNow}</span>
            </button>
            {!cloudErrorMessage && (
              <button
                type="button"
                onClick={() => setDismissedBanner(true)}
                aria-label={t.closeNotice}
                className="p-1 text-amber-800 hover:text-amber-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 w-full flex flex-col">
        {!currentAccount ? (
          <LandingPortal
            key={loginPortalKey}
            accounts={accounts}
            recoveryRequests={recoveryRequests}
            isCloudConnected={isCloudConnected}
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastUpdateCheckedAt}
            onLoginSuccess={(acc) => setCurrentAccount(acc)}
            onCreateAccount={handleCreateAccount}
            onSubmitRecoveryRequest={handleSubmitRecoveryRequest}
            onConnectCloud={handleConnectCloud}
            onRequestUpdate={() => handleCheckForUpdates(true)}
          />
        ) : currentAccount.role === 'officer' ? (
          <OfficerDashboard
            officer={currentAccount}
            letters={letters}
            isCloudConnected={isCloudConnected}
            updateAvailable={updateAvailable}
            isCheckingUpdates={isCheckingUpdates}
            cloudRelease={cloudRelease}
            lastCheckedAt={lastUpdateCheckedAt}
            onRequestUpdate={() => handleCheckForUpdates(true)}
            onAddLetter={handleAddLetter}
            onUpdateLetterStatus={handleUpdateLetterStatus}
          />
        ) : (
          <AdminDashboard
            currentAdmin={currentAccount}
            accounts={accounts}
            letters={letters}
            recoveryRequests={recoveryRequests}
            sheetConfig={sheetConfig}
            hasGoogleToken={Boolean(googleAccessToken)}
            hasPendingSheetSync={hasPendingSheetSync}
            isCloudConnected={isCloudConnected}
            onUpdateLetter={handleUpdateLetter}
            onCreateAccount={handleCreateAccount}
            onRemoveAccount={handleRemoveAccount}
            onResolveRecoveryRequest={handleResolveRecoveryRequest}
            onDismissRecoveryRequest={handleDismissRecoveryRequest}
            onAuthorizeGoogle={handleAuthorizeGoogle}
            onCreateSheet={handleCreateSheet}
            onLinkExistingSheet={handleLinkExistingSheet}
            onSyncLettersToSheet={handleSyncLettersToSheet}
            onExportReportToSheet={handleExportReportToSheet}
            onUnlinkSheet={handleUnlinkSheet}
            onUpgradeLegacyAccounts={handleUpgradeLegacyAccounts}
            onPublishSystemRelease={handlePublishSystemRelease}
          />
        )}
      </div>
    </div>
  );
}

export default App;
