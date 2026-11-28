export type AccountRole = 'admin' | 'officer';

export interface Account {
  id: string;
  ownerId?: string;
  username: string;
  passwordHash: string;
  fullName: string;
  designation?: string;
  role: AccountRole;
  schemaVersion?: number;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
}

export type LetterStatus =
  | 'ක්‍රියා කිරීමට ඇති'
  | 'ක්‍රියා කරමින් පවතී'
  | 'වැඩ අවසන්';

export type ReceivedMedium =
  | 'සාමාන්‍ය තැපෑල'
  | 'ලියාපදිංචි තැපෑල'
  | 'අතින් භාරදීම'
  | 'විද්‍යුත් තැපෑල (Email)'
  | 'WhatsApp'
  | 'ෆැක්ස් (Fax)'
  | 'වෙනත්';

export interface Letter {
  id: string;
  ownerId?: string;
  officerId: string;
  officerUsername: string;
  officerName: string;
  sender: string;
  letterDate: string;
  letterNumber: string;
  subject: string;
  receivedDate: string;
  receivedMedium?: ReceivedMedium;
  status: LetterStatus;
  fileNumber?: string;
  replySentDate?: string;
  createdAt: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface SheetConfig {
  id: string;
  ownerId?: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  spreadsheetUrl: string;
  linkedBy: string;
  updatedAt: string;
  lastSyncedAt?: string;
}

export interface PrimaryDeviceConfig {
  id: string;
  ownerId?: string;
  deviceTokenHash: string;
  deviceLabel: string;
  registeredBy: string;
  registeredAt: string;
}

export interface SystemRelease {
  id: string;
  ownerId?: string;
  releaseVersion: string;
  schemaVersion: number;
  publishedAt: string;
  publishedBy: string;
  notes?: string;
}

export type RecoveryForgotType = 'password' | 'username' | 'both';
export type RecoveryRequestStatus = 'pending' | 'resolved' | 'dismissed';

export interface RecoveryRequest {
  id: string;
  ownerId?: string;
  accountId: string;
  fullName: string;
  currentUsername: string;
  targetRole: AccountRole;
  forgotType: RecoveryForgotType;
  note?: string;
  status: RecoveryRequestStatus;
  requestedAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
  assignedUsername?: string;
}
