import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDocsFromServer,
  getDocFromServer,
  onSnapshot,
  deleteDoc,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  Account,
  Letter,
  PrimaryDeviceConfig,
  RecoveryRequest,
  SheetConfig,
  SystemRelease,
} from './types';
import { SYSTEM_SCHEMA_VERSION } from './version';

export const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback cleanly if browser blocks local persistence
});

// In-memory Google Workspace OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedGoogleAccessToken: string | null = null;
const tokenListeners = new Set<(token: string | null) => void>();

function notifyTokenListeners(token: string | null) {
  tokenListeners.forEach((listener) => listener(token));
}

export function setCachedGoogleAccessToken(token: string | null): void {
  cachedGoogleAccessToken = token;
  notifyTokenListeners(token);
}

export function getGoogleAccessToken(): string | null {
  return cachedGoogleAccessToken;
}

export function clearGoogleAccessToken(): void {
  setCachedGoogleAccessToken(null);
}

export function subscribeToGoogleAccessToken(
  listener: (token: string | null) => void
): () => void {
  tokenListeners.add(listener);
  listener(cachedGoogleAccessToken);
  return () => {
    tokenListeners.delete(listener);
  };
}

const configuredDbId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db =
  configuredDbId && configuredDbId !== '(default)'
    ? getFirestore(app, configuredDbId)
    : getFirestore(app);

// Validate connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const ACCOUNTS_COLLECTION = 'accounts';
const LETTERS_COLLECTION = 'letters';
const SETTINGS_COLLECTION = 'settings';
const DEVICE_LOCKS_COLLECTION = 'device_locks';
const SYSTEM_RELEASES_COLLECTION = 'system_releases';
const RECOVERY_REQUESTS_COLLECTION = 'recovery_requests';
export const GOOGLE_SHEETS_SETTING_ID = 'google_sheets';
export const SYSTEM_RELEASE_DOC_ID = 'current';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'agremp807@gmail.com';

export function isBootstrappedAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase() &&
      user.emailVerified
  );
}

export function subscribeToAuthState(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      clearGoogleAccessToken();
    }
    callback(user);
  });
}

function buildGoogleProvider(includeAdminHint = false): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  SCOPES.forEach((scope) => provider.addScope(scope));
  provider.setCustomParameters(
    includeAdminHint
      ? {
          prompt: 'select_account',
          login_hint: BOOTSTRAPPED_ADMIN_EMAIL,
        }
      : {
          prompt: 'select_account',
        }
  );
  return provider;
}

export function isFirestorePermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  return (
    lower.includes('permission-denied') ||
    lower.includes('missing or insufficient permissions') ||
    lower.includes('permission_denied')
  );
}

export async function signInWithGoogleForFirebase(): Promise<User> {
  const provider = buildGoogleProvider(false);
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    setCachedGoogleAccessToken(credential.accessToken);
  }
  return result.user;
}

export async function authorizeGoogleSheets(): Promise<{ user: User; accessToken: string }> {
  const provider = buildGoogleProvider(false);
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Google Sheets ප්‍රවේශ අවසරය ලබා ගැනීමට නොහැකි විය.');
  }
  setCachedGoogleAccessToken(credential.accessToken);
  return { user: result.user, accessToken: credential.accessToken };
}

export async function signOutFromFirebase(): Promise<void> {
  clearGoogleAccessToken();
  await signOut(auth);
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        cleaned[k] = stripUndefined(v);
      }
    }
    return cleaned as T;
  }
  return value;
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val : fallback;
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function prepareAccountPayload(account: Account, uid: string): Account {
  const schemaVersion =
    typeof account.schemaVersion === 'number' && Number.isInteger(account.schemaVersion)
      ? Math.max(1, Math.min(1000, account.schemaVersion))
      : SYSTEM_SCHEMA_VERSION;
  const cleaned = stripUndefined({
    ...account,
    ownerId: account.ownerId || uid,
    id: clampString(account.id, 128),
    username: clampString(account.username, 80),
    passwordHash: clampString(account.passwordHash, 300),
    fullName: clampString(account.fullName, 200),
    role: account.role,
    schemaVersion,
    createdAt: clampString(account.createdAt || new Date().toISOString(), 60),
    createdBy: clampString(account.createdBy || 'System', 128),
  });
  if (cleaned.designation !== undefined) {
    cleaned.designation = clampString(cleaned.designation, 200);
  }
  if (cleaned.updatedAt !== undefined) {
    cleaned.updatedAt = clampString(cleaned.updatedAt, 60);
  }
  return cleaned;
}

export function normalizeAccountRecord(raw: Partial<Account> | null | undefined): Account | null {
  if (!raw || !raw.id || !raw.username || !raw.role || !raw.passwordHash) return null;
  if (raw.role !== 'admin' && raw.role !== 'officer') return null;
  return {
    ...raw,
    id: String(raw.id).trim(),
    username: String(raw.username).trim(),
    passwordHash: String(raw.passwordHash),
    fullName: String(raw.fullName || raw.username).trim(),
    role: raw.role,
    createdAt: raw.createdAt || new Date().toISOString(),
    createdBy: raw.createdBy || 'System',
  };
}

function prepareLetterPayload(
  letter: Letter,
  uid: string,
  assignOwnerIfMissing = true
): Letter {
  const resolvedOwnerId = letter.ownerId || (assignOwnerIfMissing ? uid : undefined);
  const cleaned = stripUndefined({
    ...letter,
    ownerId: resolvedOwnerId,
    id: clampString(letter.id, 128),
    officerId: clampString(letter.officerId, 128),
    officerUsername: clampString(letter.officerUsername, 80),
    officerName: clampString(letter.officerName, 200),
    sender: clampString(letter.sender, 300),
    letterDate: clampString(letter.letterDate, 40),
    letterNumber: clampString(letter.letterNumber, 120),
    subject: clampString(letter.subject, 500),
    receivedDate: clampString(letter.receivedDate, 40),
    status: letter.status,
    createdAt: clampString(letter.createdAt, 60),
  });
  if (cleaned.fileNumber !== undefined) cleaned.fileNumber = clampString(cleaned.fileNumber, 120);
  if (cleaned.replySentDate !== undefined) cleaned.replySentDate = clampString(cleaned.replySentDate, 40);
  if (cleaned.updatedAt !== undefined) cleaned.updatedAt = clampString(cleaned.updatedAt, 60);
  if (cleaned.updatedBy !== undefined) cleaned.updatedBy = clampString(cleaned.updatedBy, 200);
  return cleaned;
}

export function subscribeToAccounts(
  _user: User,
  onData: (accounts: Account[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, ACCOUNTS_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Account[] = [];
      snapshot.forEach((docSnap) => {
        const normalized = normalizeAccountRecord(docSnap.data() as Partial<Account>);
        if (normalized) {
          list.push(normalized);
        }
      });
      list.sort((a, b) => a.fullName.localeCompare(b.fullName, 'si'));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export function subscribeToLetters(
  _user: User,
  onData: (letters: Letter[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, LETTERS_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Letter[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as Letter;
        // Filter cleanly to valid records matching current schema
        if (data && data.id && data.officerId && data.letterNumber) {
          list.push(data);
        }
      });
      list.sort(
        (a, b) => new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime()
      );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, LETTERS_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveAccountToCloud(account: Account): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${ACCOUNTS_COLLECTION}/${account.id}`;
  try {
    await setDoc(doc(db, ACCOUNTS_COLLECTION, account.id), prepareAccountPayload(account, user.uid), {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAccountFromCloud(accountId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${ACCOUNTS_COLLECTION}/${accountId}`;
  try {
    await deleteDoc(doc(db, ACCOUNTS_COLLECTION, accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveLetterToCloud(letter: Letter, isCreate = false): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${LETTERS_COLLECTION}/${letter.id}`;
  try {
    await setDoc(
      doc(db, LETTERS_COLLECTION, letter.id),
      prepareLetterPayload(letter, user.uid, isCreate),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLetterFromCloud(letterId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${LETTERS_COLLECTION}/${letterId}`;
  try {
    await deleteDoc(doc(db, LETTERS_COLLECTION, letterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncLocalToCloud(
  user: User,
  localAccounts: Account[],
  localLetters: Letter[],
  pendingOffline?: { accountIds: string[]; letterIds: string[]; recoveryIds?: string[] },
  localRecoveryRequests: RecoveryRequest[] = []
): Promise<{ accounts: Account[]; letters: Letter[]; recoveryRequests: RecoveryRequest[] }> {
  const isAdmin = isBootstrappedAdminUser(user);

  let remoteAccounts: Account[] = [];
  let remoteLetters: Letter[] = [];
  let remoteRecoveryRequests: RecoveryRequest[] = [];

  try {
    const accountsSnap = await getDocsFromServer(collection(db, ACCOUNTS_COLLECTION));
    accountsSnap.forEach((d) => {
      const normalized = normalizeAccountRecord(d.data() as Partial<Account>);
      if (normalized) {
        remoteAccounts.push(normalized);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COLLECTION);
  }

  try {
    const lettersSnap = await getDocsFromServer(collection(db, LETTERS_COLLECTION));
    lettersSnap.forEach((d) => {
      const data = d.data() as Letter;
      if (data && data.id && data.officerId && data.letterNumber) {
        remoteLetters.push(data);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LETTERS_COLLECTION);
  }

  try {
    const recoverySnap = await getDocsFromServer(collection(db, RECOVERY_REQUESTS_COLLECTION));
    recoverySnap.forEach((d) => {
      const data = d.data() as RecoveryRequest;
      if (data && data.id && data.accountId && data.fullName) {
        remoteRecoveryRequests.push(data);
      }
    });
  } catch (error) {
    console.warn('[Sync Recovery Requests Note]:', error);
  }

  const cloudIsEmpty = remoteAccounts.length === 0 && remoteLetters.length === 0;
  const pendingAccSet = new Set(pendingOffline?.accountIds || []);
  const pendingLtrSet = new Set(pendingOffline?.letterIds || []);
  const pendingRecSet = new Set(pendingOffline?.recoveryIds || []);

  // Only push new local accounts if cloud is completely empty (master admin) or pending offline creation
  const remoteAccountIds = new Set(remoteAccounts.map((a) => a.id));
  const accountsToPush = localAccounts.filter(
    (a) =>
      !remoteAccountIds.has(a.id) &&
      ((cloudIsEmpty && isAdmin) || (pendingAccSet.has(a.id) && (isAdmin || a.role === 'officer')))
  );
  if (accountsToPush.length > 0) {
    const batch = writeBatch(db);
    accountsToPush.forEach((acc) => {
      batch.set(doc(db, ACCOUNTS_COLLECTION, acc.id), prepareAccountPayload(acc, user.uid), {
        merge: true,
      });
    });
    try {
      await batch.commit();
      remoteAccounts = [...remoteAccounts, ...accountsToPush];
    } catch (error) {
      if (isAdmin) {
        handleFirestoreError(error, OperationType.WRITE, ACCOUNTS_COLLECTION);
      } else {
        console.warn('[Sync Pending Accounts Note]:', error);
      }
    }
  }

  // Only push new or explicitly pending offline letters without ever overwriting completed or newer server data
  const remoteLetterMap = new Map(remoteLetters.map((l) => [l.id, l]));
  const lettersToPush: { letter: Letter; isCreate: boolean }[] = [];
  for (const localLetter of localLetters) {
    const remote = remoteLetterMap.get(localLetter.id);
    const isPending = (cloudIsEmpty && isAdmin) || pendingLtrSet.has(localLetter.id);
    if (!isPending) continue;

    if (!remote) {
      if (isAdmin || localLetter.status === 'ක්‍රියා කිරීමට ඇති') {
        lettersToPush.push({ letter: localLetter, isCreate: true });
      }
    } else if (localLetter.updatedAt) {
      // Never overwrite a completed cloud letter from a non-master-admin device
      if (!isAdmin && remote.status === 'වැඩ අවසන්') {
        continue;
      }
      const localMs = Date.parse(localLetter.updatedAt) || 0;
      const remoteMs = remote.updatedAt ? Date.parse(remote.updatedAt) || 0 : 0;
      if (localMs > remoteMs) {
        const candidate: Letter = isAdmin
          ? localLetter
          : {
              ...remote,
              status: localLetter.status,
              fileNumber: localLetter.fileNumber,
              replySentDate: localLetter.replySentDate,
              updatedAt: localLetter.updatedAt,
              updatedBy: localLetter.updatedBy,
            };
        lettersToPush.push({ letter: candidate, isCreate: false });
      }
    }
  }

  if (lettersToPush.length > 0) {
    const batch = writeBatch(db);
    lettersToPush.forEach(({ letter: ltr, isCreate }) => {
      batch.set(
        doc(db, LETTERS_COLLECTION, ltr.id),
        prepareLetterPayload(ltr, user.uid, isCreate),
        { merge: true }
      );
    });
    try {
      await batch.commit();
      lettersToPush.forEach(({ letter: ltr }) => {
        remoteLetterMap.set(ltr.id, ltr);
      });
      remoteLetters = Array.from(remoteLetterMap.values());
    } catch (error) {
      if (isAdmin) {
        handleFirestoreError(error, OperationType.WRITE, LETTERS_COLLECTION);
      } else {
        console.warn('[Sync Pending Letters Note]:', error);
      }
    }
  }

  // Push offline pending recovery requests if any
  const remoteRecoveryIds = new Set(remoteRecoveryRequests.map((r) => r.id));
  const recoveryToPush = localRecoveryRequests.filter(
    (r) => !remoteRecoveryIds.has(r.id) && pendingRecSet.has(r.id) && r.status === 'pending'
  );
  if (recoveryToPush.length > 0) {
    const batch = writeBatch(db);
    recoveryToPush.forEach((req) => {
      batch.set(
        doc(db, RECOVERY_REQUESTS_COLLECTION, req.id),
        prepareRecoveryRequestPayload(req, user.uid),
        { merge: true }
      );
    });
    try {
      await batch.commit();
      remoteRecoveryRequests = [...remoteRecoveryRequests, ...recoveryToPush];
    } catch (error) {
      console.warn('[Push Offline Recovery Requests Note]:', error);
    }
  }

  remoteAccounts.sort((a, b) => a.fullName.localeCompare(b.fullName, 'si'));
  remoteLetters.sort(
    (a, b) => new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime()
  );
  remoteRecoveryRequests.sort(
    (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
  );

  return {
    accounts: remoteAccounts,
    letters: remoteLetters,
    recoveryRequests: remoteRecoveryRequests,
  };
}

export async function upgradeLegacyAccountsInCloud(
  user: User,
  accountsList: Account[]
): Promise<{ upgradedCount: number; accounts: Account[] }> {
  if (!user.emailVerified || !isBootstrappedAdminUser(user)) {
    return { upgradedCount: 0, accounts: accountsList };
  }

  const now = new Date().toISOString();
  const toUpgrade = accountsList.filter(
    (acc) => (acc.schemaVersion || 0) < SYSTEM_SCHEMA_VERSION || !acc.ownerId
  );

  if (toUpgrade.length === 0) {
    return { upgradedCount: 0, accounts: accountsList };
  }

  const upgradedMap = new Map<string, Account>();
  const batch = writeBatch(db);

  toUpgrade.forEach((acc) => {
    const upgraded: Account = prepareAccountPayload(
      {
        ...acc,
        ownerId: acc.ownerId || user.uid,
        schemaVersion: SYSTEM_SCHEMA_VERSION,
        updatedAt: now,
      },
      user.uid
    );
    batch.set(doc(db, ACCOUNTS_COLLECTION, upgraded.id), upgraded, { merge: true });
    upgradedMap.set(upgraded.id, upgraded);
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, ACCOUNTS_COLLECTION);
  }

  const nextAccounts = accountsList.map((acc) => upgradedMap.get(acc.id) || acc);
  return { upgradedCount: toUpgrade.length, accounts: nextAccounts };
}

export async function pullLatestFromCloud(
  _user: User
): Promise<{
  accounts: Account[];
  letters: Letter[];
  sheetConfig: SheetConfig | null;
  systemRelease: SystemRelease | null;
  recoveryRequests: RecoveryRequest[];
}> {
  const remoteAccounts: Account[] = [];
  const remoteLetters: Letter[] = [];
  const remoteRecoveryRequests: RecoveryRequest[] = [];
  let remoteSheetConfig: SheetConfig | null = null;
  let remoteSystemRelease: SystemRelease | null = null;

  try {
    const accountsSnap = await getDocsFromServer(collection(db, ACCOUNTS_COLLECTION));
    accountsSnap.forEach((d) => {
      const normalized = normalizeAccountRecord(d.data() as Partial<Account>);
      if (normalized) {
        remoteAccounts.push(normalized);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ACCOUNTS_COLLECTION);
  }

  try {
    const lettersSnap = await getDocsFromServer(collection(db, LETTERS_COLLECTION));
    lettersSnap.forEach((d) => {
      const data = d.data() as Letter;
      if (data && data.id && data.officerId && data.letterNumber) {
        remoteLetters.push(data);
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, LETTERS_COLLECTION);
  }

  try {
    const settingsSnap = await getDocsFromServer(collection(db, SETTINGS_COLLECTION));
    settingsSnap.forEach((docSnap) => {
      if (docSnap.id === GOOGLE_SHEETS_SETTING_ID) {
        const data = docSnap.data() as SheetConfig;
        if (data && data.spreadsheetId && data.spreadsheetUrl) {
          remoteSheetConfig = data;
        }
      }
    });
  } catch (error) {
    // Non-fatal if settings not yet created
    console.warn('[Pull Settings Note]:', error);
  }

  try {
    const releaseSnap = await getDocsFromServer(collection(db, SYSTEM_RELEASES_COLLECTION));
    releaseSnap.forEach((docSnap) => {
      if (docSnap.id === SYSTEM_RELEASE_DOC_ID) {
        const data = docSnap.data() as SystemRelease;
        if (data && data.id && data.releaseVersion) {
          remoteSystemRelease = data;
        }
      }
    });
  } catch (error) {
    console.warn('[Pull SystemRelease Note]:', error);
  }

  try {
    const recoverySnap = await getDocsFromServer(collection(db, RECOVERY_REQUESTS_COLLECTION));
    recoverySnap.forEach((docSnap) => {
      const data = docSnap.data() as RecoveryRequest;
      if (data && data.id && data.accountId && data.fullName) {
        remoteRecoveryRequests.push(data);
      }
    });
  } catch (error) {
    console.warn('[Pull RecoveryRequests Note]:', error);
  }

  remoteAccounts.sort((a, b) => a.fullName.localeCompare(b.fullName, 'si'));
  remoteLetters.sort(
    (a, b) => new Date(b.receivedDate).getTime() - new Date(a.receivedDate).getTime()
  );
  remoteRecoveryRequests.sort(
    (a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()
  );

  return {
    accounts: remoteAccounts,
    letters: remoteLetters,
    sheetConfig: remoteSheetConfig,
    systemRelease: remoteSystemRelease,
    recoveryRequests: remoteRecoveryRequests,
  };
}

function prepareSheetConfigPayload(config: SheetConfig, uid: string): SheetConfig {
  const cleaned = stripUndefined({
    ...config,
    ownerId: config.ownerId || uid,
    id: clampString(config.id, 128),
    spreadsheetId: clampString(config.spreadsheetId, 200),
    spreadsheetTitle: clampString(config.spreadsheetTitle, 200),
    sheetName: clampString(config.sheetName, 120),
    spreadsheetUrl: clampString(config.spreadsheetUrl, 500),
    linkedBy: clampString(config.linkedBy, 200),
    updatedAt: clampString(config.updatedAt, 60),
  });
  if (cleaned.lastSyncedAt !== undefined) {
    cleaned.lastSyncedAt = clampString(cleaned.lastSyncedAt, 60);
  }
  return cleaned;
}

export function subscribeToSheetConfig(
  _user: User,
  onData: (config: SheetConfig | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, SETTINGS_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      let found: SheetConfig | null = null;
      snapshot.forEach((docSnap) => {
        if (docSnap.id === GOOGLE_SHEETS_SETTING_ID) {
          const data = docSnap.data() as SheetConfig;
          if (data && data.spreadsheetId && data.spreadsheetUrl) {
            found = data;
          }
        }
      });
      onData(found);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SETTINGS_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveSheetConfigToCloud(config: SheetConfig): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${SETTINGS_COLLECTION}/${config.id}`;
  try {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, config.id),
      prepareSheetConfigPayload(config, user.uid),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSheetConfigFromCloud(
  settingId = GOOGLE_SHEETS_SETTING_ID
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${SETTINGS_COLLECTION}/${settingId}`;
  try {
    await deleteDoc(doc(db, SETTINGS_COLLECTION, settingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function prepareDeviceLockPayload(
  config: PrimaryDeviceConfig,
  uid: string
): PrimaryDeviceConfig {
  return stripUndefined({
    ...config,
    ownerId: config.ownerId || uid,
    id: clampString(config.id, 128),
    deviceTokenHash: clampString(config.deviceTokenHash, 128),
    deviceLabel: clampString(config.deviceLabel, 120),
    registeredBy: clampString(config.registeredBy, 200),
    registeredAt: clampString(config.registeredAt, 60),
  });
}

export function subscribeToPrimaryDeviceConfig(
  _user: User,
  lockId: string,
  onData: (config: PrimaryDeviceConfig | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, DEVICE_LOCKS_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      let found: PrimaryDeviceConfig | null = null;
      snapshot.forEach((docSnap) => {
        if (docSnap.id === lockId) {
          const data = docSnap.data() as PrimaryDeviceConfig;
          if (data && data.id && data.deviceTokenHash) {
            found = data;
          }
        }
      });
      onData(found);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, DEVICE_LOCKS_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function savePrimaryDeviceConfigToCloud(
  config: PrimaryDeviceConfig
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${DEVICE_LOCKS_COLLECTION}/${config.id}`;
  try {
    await setDoc(
      doc(db, DEVICE_LOCKS_COLLECTION, config.id),
      prepareDeviceLockPayload(config, user.uid),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePrimaryDeviceConfigFromCloud(lockId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${DEVICE_LOCKS_COLLECTION}/${lockId}`;
  try {
    await deleteDoc(doc(db, DEVICE_LOCKS_COLLECTION, lockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function prepareSystemReleasePayload(release: SystemRelease, uid: string): SystemRelease {
  const schemaVersion =
    typeof release.schemaVersion === 'number' && Number.isInteger(release.schemaVersion)
      ? Math.max(1, Math.min(1000, release.schemaVersion))
      : SYSTEM_SCHEMA_VERSION;
  const cleaned = stripUndefined({
    ...release,
    ownerId: release.ownerId || uid,
    id: clampString(release.id, 128),
    releaseVersion: clampString(release.releaseVersion, 60),
    schemaVersion,
    publishedAt: clampString(release.publishedAt, 60),
    publishedBy: clampString(release.publishedBy, 200),
  });
  if (cleaned.notes !== undefined) {
    cleaned.notes = clampString(cleaned.notes, 500);
  }
  return cleaned;
}

export function subscribeToSystemRelease(
  _user: User,
  onData: (release: SystemRelease | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, SYSTEM_RELEASES_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      let found: SystemRelease | null = null;
      snapshot.forEach((docSnap) => {
        if (docSnap.id === SYSTEM_RELEASE_DOC_ID) {
          const data = docSnap.data() as SystemRelease;
          if (data && data.id && data.releaseVersion) {
            found = data;
          }
        }
      });
      onData(found);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SYSTEM_RELEASES_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function publishSystemReleaseToCloud(release: SystemRelease): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || !isBootstrappedAdminUser(user)) return;

  const path = `${SYSTEM_RELEASES_COLLECTION}/${release.id}`;
  try {
    await setDoc(
      doc(db, SYSTEM_RELEASES_COLLECTION, release.id),
      prepareSystemReleasePayload(release, user.uid),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function prepareRecoveryRequestPayload(req: RecoveryRequest, uid: string): RecoveryRequest {
  const cleaned = stripUndefined({
    ...req,
    ownerId: req.ownerId || uid,
    id: clampString(req.id, 128),
    accountId: clampString(req.accountId, 128),
    fullName: clampString(req.fullName, 200),
    currentUsername: clampString(req.currentUsername, 80),
    targetRole: req.targetRole,
    forgotType: req.forgotType,
    status: req.status,
    requestedAt: clampString(req.requestedAt || new Date().toISOString(), 60),
  });
  if (cleaned.note !== undefined) {
    cleaned.note = clampString(cleaned.note, 300);
  }
  if (cleaned.resolvedAt !== undefined) {
    cleaned.resolvedAt = clampString(cleaned.resolvedAt, 60);
  }
  if (cleaned.resolvedBy !== undefined) {
    cleaned.resolvedBy = clampString(cleaned.resolvedBy, 200);
  }
  if (cleaned.assignedUsername !== undefined) {
    cleaned.assignedUsername = clampString(cleaned.assignedUsername, 80);
  }
  return cleaned;
}

export function subscribeToRecoveryRequests(
  _user: User,
  onData: (requests: RecoveryRequest[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = collection(db, RECOVERY_REQUESTS_COLLECTION);

  return onSnapshot(
    q,
    (snapshot) => {
      const list: RecoveryRequest[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as RecoveryRequest;
        if (data && data.id && data.accountId && data.fullName) {
          list.push(data);
        }
      });
      list.sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime());
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, RECOVERY_REQUESTS_COLLECTION);
      } catch (wrappedErr) {
        if (onError && wrappedErr instanceof Error) {
          onError(wrappedErr);
        }
      }
    }
  );
}

export async function saveRecoveryRequestToCloud(req: RecoveryRequest): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${RECOVERY_REQUESTS_COLLECTION}/${req.id}`;
  try {
    await setDoc(
      doc(db, RECOVERY_REQUESTS_COLLECTION, req.id),
      prepareRecoveryRequestPayload(req, user.uid),
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRecoveryRequestFromCloud(requestId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;

  const path = `${RECOVERY_REQUESTS_COLLECTION}/${requestId}`;
  try {
    await deleteDoc(doc(db, RECOVERY_REQUESTS_COLLECTION, requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}




