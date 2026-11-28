import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LetterStatus, ReceivedMedium } from '../types';

export type AppLanguage = 'si' | 'en' | 'ta';

const LANGUAGE_STORAGE_KEY = 'gad_system_language_v1';

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string; nativeLabel: string }[] = [
  { code: 'si', label: 'Sinhala', nativeLabel: 'සිංහල' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
];

export const STATUS_LABELS: Record<AppLanguage, Record<LetterStatus, string>> = {
  si: {
    'ක්‍රියා කිරීමට ඇති': 'ක්‍රියා කිරීමට ඇති',
    'ක්‍රියා කරමින් පවතී': 'ක්‍රියා කරමින් පවතී',
    'වැඩ අවසන්': 'වැඩ අවසන්',
  },
  en: {
    'ක්‍රියා කිරීමට ඇති': 'Pending Action',
    'ක්‍රියා කරමින් පවතී': 'In Progress',
    'වැඩ අවසන්': 'Completed',
  },
  ta: {
    'ක්‍රියා කිරීමට ඇති': 'நடவடிக்கை எடுக்க வேண்டியவை',
    'ක්‍රියා කරමින් පවතී': 'நடவடிக்கையில் உள்ளது',
    'වැඩ අවසන්': 'நிறைவடைந்தது',
  },
};

export const MEDIUM_LABELS: Record<AppLanguage, Record<ReceivedMedium, string>> = {
  si: {
    'සාමාන්‍ය තැපෑල': 'සාමාන්‍ය තැපෑල',
    'ලියාපදිංචි තැපෑල': 'ලියාපදිංචි තැපෑල',
    'අතින් භාරදීම': 'අතින් භාරදීම',
    'විද්‍යුත් තැපෑල (Email)': 'විද්‍යුත් තැපෑල (Email)',
    WhatsApp: 'WhatsApp',
    'ෆැක්ස් (Fax)': 'ෆැක්ස් (Fax)',
    වෙනත්: 'වෙනත්',
  },
  en: {
    'සාමාන්‍ය තැපෑල': 'Normal Post',
    'ලියාපදිංචි තැපෑල': 'Registered Post',
    'අතින් භාරදීම': 'Hand Delivered',
    'විද්‍යුත් තැපෑල (Email)': 'Email',
    WhatsApp: 'WhatsApp',
    'ෆැක්ස් (Fax)': 'Fax',
    වෙනත්: 'Other',
  },
  ta: {
    'සාමාන්‍ය තැපෑල': 'சாதாரண தபால்',
    'ලියාපදිංචි තැපෑල': 'பதிவுத் தபால்',
    'අතින් භාරදීම': 'நேரடியாகக் கையளிப்பு',
    'විද්‍යුත් තැපෑල (Email)': 'மின்னஞ்சல் (Email)',
    WhatsApp: 'WhatsApp',
    'ෆැක්ස් (Fax)': 'தொலைநகல் (Fax)',
    වෙනත්: 'ஏனையவை',
  },
};

export interface Translations {
  docTitle: string;
  departmentName: string;
  divisionName: string;
  systemSubtitle: string;
  welcomeGreeting: string;
  roleAdminLabel: string;
  roleOfficerLabel: string;
  roleAdminShort: string;
  roleOfficerShort: string;
  languageSwitcherLabel: string;
  fullscreenEnter: string;
  fullscreenExit: string;

  // TopBar & Firebase Sync
  firebaseConnected: string;
  firebaseSyncing: string;
  firebaseConnect: string;
  firebaseConnectedTooltip: (email: string) => string;
  firebaseDisconnectedTooltip: string;
  signOut: string;
  bannerSyncError: string;
  bannerAccountsPermError: string;
  bannerLettersPermError: string;
  bannerPopupBlocked: string;
  bannerPopupClosed: string;
  bannerUnauthorizedDomain: string;
  bannerConnectFailed: string;
  bannerSwitchAccountFailed: string;
  bannerWrongEmail: (currentEmail: string, expectedEmail: string) => string;
  bannerNeedsFirebase: (expectedEmail: string) => string;
  switchToEmail: (expectedEmail: string) => string;
  errMasterAdminGoogleRequired: (masterEmail: string) => string;
  connectFirebaseNow: string;
  closeNotice: string;

  // Landing Portal
  registeredOfficersCount: string;
  adminAccountsCount: string;
  loginCardTitle: string;
  loginCardSubtitle: string;
  usernameLabel: string;
  passwordLabel: string;
  usernamePlaceholder: string;
  passwordPlaceholder: string;
  togglePasswordVisibility: string;
  checkingCredentials: string;
  signInButton: string;
  noAccountsHint: string;
  errMissingCredentials: string;
  errInvalidCredentials: string;
  errLoginGeneric: string;

  regCardTitle: string;
  regCardSubtitleWithAdmin: string;
  regCardSubtitleFirstAdmin: string;
  tabAddNew: string;
  tabRemoveOfficer: string;
  accountTypeLabel: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  designationOptionalLabel: string;
  designationPlaceholder: string;
  newUsernameLabel: string;
  newUsernamePlaceholder: string;
  newPasswordLabel: string;
  passwordMinCharsPlaceholder: string;
  adminApprovalAddTitle: string;
  adminUsernamePlaceholder: string;
  adminPasswordPlaceholder: string;
  toggleAdminPasswordVisibility: string;
  savingLabel: string;
  btnAddAdmin: string;
  btnAddOfficer: string;
  btnCreateFirstAdmin: string;
  selectOfficerToRemoveLabel: string;
  selectOfficerDefaultOption: string;
  adminApprovalRemoveTitle: string;
  removingLabel: string;
  btnRemoveOfficer: string;
  errMissingRegFields: string;
  errPasswordTooShort: string;
  errDuplicateUsername: string;
  errAdminAuthRequiredAdd: string;
  errAdminAuthRequiredRemove: string;
  errSelectOfficerToRemove: string;
  errCreateAccountGeneric: string;
  errRemoveOfficerGeneric: string;
  msgAccountCreatedSuccess: (roleLabel: string, username: string) => string;
  msgOfficerRemovedSuccess: (name: string) => string;
  firstAdminSetupBy: string;

  // Officer Dashboard
  officerPersonalRegistry: string;
  totalLetters: string;
  newLetterSectionTitle: string;
  newLetterAdminEditNote: string;
  senderLabel: string;
  senderPlaceholder: string;
  letterNumberLabel: string;
  letterNumberPlaceholder: string;
  subjectLabel: string;
  subjectPlaceholder: string;
  letterDateLabel: string;
  receivedDateLabel: string;
  similarFoundHeading: string;
  useThisInfo: string;
  checkmarkEntryHint: string;
  addLetterButton: string;
  errAllLetterFieldsRequired: string;
  msgLetterAddedSuccess: string;
  errSaveLetterGeneric: string;
  filterAll: string;
  searchOfficerPlaceholder: string;
  noLettersEnteredYet: string;
  noMatchingLetters: string;
  emptyFormHint: string;
  colDaysElapsed: string;
  colStatusMark: string;
  colLetterNumber: string;
  colSender: string;
  colSubject: string;
  colLetterDate: string;
  colReceivedDate: string;
  daysLabel: (days: number) => string;
  statusChecklistAria: string;
  statusChecklistTitle: (statusLabel: string) => string;
  similarReasonExactNum: string;
  similarReasonSimilarNum: string;
  similarReasonExactSender: string;
  similarReasonSimilarSender: string;
  similarReasonRelatedSender: string;
  similarReasonExactSubject: string;
  similarReasonSimilarSubject: string;
  similarReasonRelatedWords: string;

  // Admin Dashboard
  adminConsoleTitle: string;
  adminTabLetters: string;
  adminTabUsers: string;
  adminTabSheets: string;
  selectOfficerFirst: (count: number) => string;
  selectOfficerHint: string;
  noOfficersYet: string;
  addOfficerQuickButton: string;
  lettersCountBadge: (count: number) => string;
  shortPending: string;
  shortInProgress: string;
  shortCompleted: string;
  noOfficerSelectedTitle: string;
  noOfficerSelectedHint: string;
  officerLettersHeading: (name: string) => string;
  totalCountLabel: string;
  searchAdminPlaceholder: string;
  officerHasNoLetters: string;
  noMatchingFilterLetters: string;
  colDaysShort: string;
  colStatusReadOnly: string;
  colLetterNumShort: string;
  colSenderShort: string;
  colSubjectShort: string;
  colDatesShort: string;
  colAdminActions: string;
  statusViewOnlyTooltip: string;
  letterDatePrefix: string;
  receivedDatePrefix: string;
  confirmDeleteBtn: string;
  cancelShortBtn: string;
  editDetailsBtn: string;
  deleteBtn: string;
  addOfficerOrAdminTitle: string;
  designationShortLabel: string;
  designationShortPlaceholder: string;
  addAccountBtn: string;
  registeredUsersTitle: (officersCount: number, adminsCount: number) => string;
  colNameAndDesignation: string;
  colAccountType: string;
  colLettersCount: string;
  colActions: string;
  confirmRemoveBtn: string;
  removeAccountBtn: string;
  editModalTitle: string;
  statusReadOnlyModalTitle: string;
  statusReadOnlyModalNote: string;
  cancelBtn: string;
  saveChangesBtn: string;
  msgAdminUserCreated: (roleLabel: string, username: string) => string;
  errCreateUserGeneric: string;

  // Google Sheets Integration
  sheetsTitle: string;
  sheetsSubtitle: string;
  sheetsSignInRequiredTitle: string;
  sheetsSignInRequiredDesc: string;
  sheetsNeedFirebaseNotice: string;
  sheetsLinkedBadge: string;
  sheetsUnsyncedBadge: string;
  sheetsTabLabel: string;
  sheetsLinkedByLabel: string;
  sheetsLastSyncLabel: string;
  sheetsOpenBtn: string;
  sheetsSyncAllBtn: (count: number) => string;
  sheetsUnlinkBtn: string;
  sheetsCreateOptionTitle: string;
  sheetsCreateOptionDesc: string;
  sheetsCreatingBtn: string;
  sheetsCreateBtn: string;
  sheetsLinkOptionTitle: string;
  sheetsLinkOptionDesc: string;
  sheetsLinkingBtn: string;
  sheetsLinkBtn: string;
  sheetsAuthSuccess: string;
  sheetsAuthError: string;
  sheetsCreateSuccess: string;
  sheetsCreateError: string;
  sheetsMissingUrlError: string;
  sheetsLinkSuccess: string;
  sheetsLinkError: string;
  sheetsSyncSuccess: (count: number) => string;
  sheetsSyncError: string;
  sheetsUnlinkSuccess: string;
  sheetsUnlinkError: string;
  sheetsSyncModalTitle: string;
  sheetsSyncModalBody: (count: number) => string;
  sheetsSyncModalFile: string;
  sheetsSyncModalTab: string;
  sheetsSyncModalCount: string;
  sheetsSyncingBtn: string;
  sheetsConfirmSyncBtn: string;
  sheetsUnlinkModalTitle: string;
  sheetsUnlinkModalBody: (title: string) => string;
  sheetsUnlinkingBtn: string;
  sheetsConfirmUnlinkBtn: string;
  sheetsRequireSignInError: string;
  sheetsInvalidIdError: string;
  sheetsNotLinkedError: string;
  sheetsExpiredError: string;
  sheetsSpreadsheetDefaultTitle: string;
  sheetsDefaultTabName: string;
  sheetsHeaders: string[];

  // Primary Computer Deletion Lock & Admin Reports
  adminTabReports: string;
  primaryPcActiveBadge: string;
  primaryPcRestrictedBadge: string;
  primaryPcRestrictedNote: string;
  primaryPcBindBtn: string;
  primaryPcBoundSuccess: string;
  primaryPcDeleteError: string;
  reportTitle: string;
  reportSubtitle: string;
  reportScopeLabel: string;
  reportScopeAll: string;
  reportScopeOfficer: string;
  reportSelectOfficerPlaceholder: string;
  reportAllOfficersLabel: string;
  reportDownloadCsv: string;
  reportPrintPdf: string;
  reportExportToSheets: string;
  reportLinkSheetFirst: string;
  reportGeneratedOn: string;
  reportTotalRowsLabel: string;
  reportNoRows: string;
  reportTabAllName: string;
  reportTabOfficerPrefix: string;
  reportExportConfirmTitle: string;
  reportExportConfirmBody: (count: number, tabName: string) => string;
  reportExportSuccess: (count: number, tabName: string) => string;
  reportExportError: string;

  // Client Updates Sync & File Number Workflow
  checkUpdatesBtn: string;
  updatingSystem: string;
  checkUpdatesTooltip: string;
  updateAvailableBanner: string;
  updateNowBtn: string;
  updateCompletedMsg: string;
  updateNeedFirebaseMsg: string;
  fileNumberLabel: string;
  fileNumberPlaceholder: string;
  saveFileNumberBtn: string;
  editFileNumberBtn: string;
  fileNumberPromptHint: string;
  errFileNumberRequiredForComplete: string;
  colFileNumber: string;

  // Received Medium, Reply Sent Date & Auth Simplification
  receivedMediumLabel: string;
  receivedMediumPlaceholder: string;
  colReceivedMedium: string;
  errReceivedMediumRequired: string;
  replySentDateLabel: string;
  colReplySentDate: string;
  addReplyDateBtn: string;
  completionDetailsPromptHint: string;
  errReplySentDateRequiredForComplete: string;
  errBothFileAndReplyRequired: string;
  openOfficerRegLink: string;
  backToSignInBtn: string;
  officerRegCardTitle: string;
  officerRegCardSubtitle: string;
  adminAddAdminAuthTitle: string;
  adminAddAdminAuthNote: string;
  errConfirmCurrentAdminPassword: string;

  // System Update Center & Legacy Account Sync
  sysUpdateTitle: string;
  sysUpdateSubtitle: string;
  sysUpdateCurrentVersion: string;
  sysUpdateLatestVersion: string;
  sysUpdateAvailableBadge: string;
  sysUpdateUpToDateBadge: string;
  sysUpdateRequestBtn: string;
  sysUpdateApplyingBtn: string;
  sysUpdateUpToDateMsg: string;
  sysUpdateLegacyCompatNote: string;
  sysUpdateLastSyncedLabel: string;
  adminUpgradeAccountsBtn: string;
  adminUpgradingAccounts: string;
  adminAccountsUpgradedMsg: (count: number) => string;
  adminAllAccountsUpToDateMsg: string;
  adminLegacyAccountsSummary: (upgraded: number, total: number) => string;
  adminAccountUpgradedBadge: string;
  adminAccountNeedsUpgradeBadge: string;
  adminPublishUpdateBtn: string;
  adminPublishingUpdate: string;
  adminUpdatePublishedMsg: (version: string) => string;

  // Forgot Username / Password Recovery & Admin Removal
  forgotPasswordLink: string;
  forgotCardTitle: string;
  forgotCardSubtitle: string;
  forgotAdminRoutingNote: string;
  forgotSelectAccountLabel: string;
  forgotSelectAccountPlaceholder: string;
  forgotTypeLabel: string;
  forgotTypePassword: string;
  forgotTypeUsername: string;
  forgotTypeBoth: string;
  forgotNoteLabel: string;
  forgotNotePlaceholder: string;
  forgotSubmitBtn: string;
  forgotSubmittingBtn: string;
  errForgotSelectAccount: string;
  errForgotPendingExists: string;
  errForgotSubmitGeneric: string;
  msgForgotRequestSubmitted: string;
  msgForgotAdminRequestSubmitted: string;

  recoveryPanelTitle: string;
  recoveryPanelSubtitle: string;
  recoveryNoPending: string;
  recoveryAdminEscalatedBadge: string;
  recoveryOfficerBadge: string;
  recoveryCurrentUsernameLabel: string;
  recoveryRequestedAtLabel: string;
  recoveryResetBtn: string;
  recoveryDismissBtn: string;
  recoveryNewUsernameLabel: string;
  recoveryNewPasswordLabel: string;
  recoveryNewPasswordHint: string;
  recoverySaveResetBtn: string;
  recoveryResolvingBtn: string;
  errRecoveryNeedChange: string;
  msgRecoveryResolvedSuccess: (name: string, username: string) => string;
  msgRecoveryDismissed: string;
  recoveryHistoryToggle: (count: number) => string;
  recoveryResolvedStatus: string;
  recoveryDismissedStatus: string;
  recoveryResolvedByLabel: string;
  currentAdminSelfBadge: string;
  removeAdminConfirmTitle: (name: string) => string;
  removeAdminPasswordPrompt: string;
  errConfirmAdminPasswordRemove: string;
  errCannotRemoveSelfAdmin: string;
  errCannotRemoveLastAdmin: string;
  msgAdminRemovedSuccess: (name: string) => string;

  // Completed Letter Officer Lock
  completedLockedBadge: string;
  completedLockedNote: string;
  errCompletedLetterLockedForOfficer: string;

  // Registration Step-1 Role Selection
  regSelectRoleStepTitle: string;
  regSelectRoleFirstHint: string;
  errSelectAccountRoleFirst: string;
}

const TRANSLATIONS: Record<AppLanguage, Translations> = {
  si: {
    docTitle: 'ලිපි ලේඛනගත කිරීමේ පද්ධතිය - ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව',
    departmentName: 'ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව',
    divisionName: 'ආයතන අංශය',
    systemSubtitle: 'ලිපි ලේඛනගත කිරීමේ පද්ධතිය',
    welcomeGreeting: 'ආයුබෝවන්',
    roleAdminLabel: 'පරිපාලක (Admin)',
    roleOfficerLabel: 'නිලධාරී (Officer)',
    roleAdminShort: 'Admin',
    roleOfficerShort: 'නිලධාරී',
    languageSwitcherLabel: 'භාෂාව තෝරන්න',
    fullscreenEnter: 'පූර්ණ තිරය',
    fullscreenExit: 'සාමාන්‍ය තිරය',

    firebaseConnected: 'Firebase සම්බන්ධයි',
    firebaseSyncing: 'Firebase සමමුහුර්ත වෙමින්...',
    firebaseConnect: 'Firebase සම්බන්ධ කරන්න',
    firebaseConnectedTooltip: (email) =>
      `Cloud Sync සක්‍රීයයි (${email}) - නැවත Sync කිරීමට ක්ලික් කරන්න`,
    firebaseDisconnectedTooltip:
      'සියලු පරිගණක සහ ජංගම දුරකථන අතර දත්ත සමමුහුර්ත කිරීමට ඔබගේ ඕනෑම Google ගිණුමක් සම්බන්ධ කරන්න',
    signOut: 'පිටවන්න',
    bannerSyncError: 'Firebase සමඟ සමමුහුර්ත කිරීමේදී දෝෂයක් ඇති විය. කරුණාකර නැවත උත්සාහ කරන්න.',
    bannerAccountsPermError: 'Firebase ගිණුම් දත්ත ලබාගැනීමේදී අවසර දෝෂයක් ඇති විය.',
    bannerLettersPermError: 'Firebase ලිපි දත්ත ලබාගැනීමේදී අවසර දෝෂයක් ඇති විය.',
    bannerPopupBlocked:
      'බ්‍රවුසරය විසින් Google පිවිසුම් කවුළුව (Popup) අවහිර කර ඇත. කරුණාකර Popup අවසර ලබා දී නැවත ක්ලික් කරන්න.',
    bannerPopupClosed:
      'Google පිවිසුම අතරමගදී වසා දමන ලදී. Firebase සම්බන්ධ කිරීමට නැවත උත්සාහ කරන්න.',
    bannerUnauthorizedDomain:
      'මෙම වෙබ් ලිපිනය Firebase Authorized Domains ලැයිස්තුවට එක් කර නොමැත.',
    bannerConnectFailed:
      'Firebase සම්බන්ධ කිරීම අසාර්ථක විය. කරුණාකර අන්තර්ජාල සබඳතාව පරීක්ෂා කර නැවත උත්සාහ කරන්න.',
    bannerSwitchAccountFailed: 'Google ගිණුම මාරු කිරීමේදී දෝෂයක් ඇති විය.',
    bannerWrongEmail: (currentEmail, expectedEmail) =>
      `දැනට සම්බන්ධ වී ඇත්තේ ${currentEmail} ගිණුමෙනි. Admin වෙනස්කම් සඳහා ${expectedEmail} භාවිතා කළ හැක.`,
    bannerNeedsFirebase: () =>
      'ඕනෑම පරිගණකයකින් හෝ ජංගම දුරකථනයකින් දත්ත සජීවීව ලබාගැනීමට ඔබගේ ඕනෑම Google (Gmail) ගිණුමකින් Firebase සම්බන්ධ කරන්න.',
    switchToEmail: (expectedEmail) => `${expectedEmail} වෙත මාරු වන්න`,
    errMasterAdminGoogleRequired: (masterEmail) =>
      `දැනට පවතින දත්ත වෙනස් කිරීම හෝ ඉවත් කිරීම (Admin වෙනස්කම්) Cloud වෙත සුරැකීමට ප්‍රධාන Admin Google ගිණුම (${masterEmail}) හරහා Firebase සම්බන්ධ කළ යුතුය. අනෙකුත් Google ගිණුම්වලින් නිලධාරින්ට නව ලිපි ඇතුළත් කිරීම සහ තත්වය සළකුණු කිරීම සුරක්ෂිතව සිදු කළ හැක.`,
    connectFirebaseNow: 'දැන් Firebase සම්බන්ධ කරන්න',
    closeNotice: 'සටහන වසන්න',

    registeredOfficersCount: 'ලියාපදිංචි නිලධාරින්:',
    adminAccountsCount: 'Admin ගිණුම්:',
    loginCardTitle: 'ගිණුමට ඇතුළු වීම',
    loginCardSubtitle:
      'නිලධාරින් සහ Adminවරුන් සඳහා ඔබගේ User Name සහ Password ඇතුළත් කරන්න.',
    usernameLabel: 'User Name',
    passwordLabel: 'Password',
    usernamePlaceholder: 'ඔබගේ User Name ඇතුළත් කරන්න',
    passwordPlaceholder: 'ඔබගේ Password ඇතුළත් කරන්න',
    togglePasswordVisibility: 'මුරපදය පෙන්වන්න/සඟවන්න',
    checkingCredentials: 'පරීක්ෂා කරමින්...',
    signInButton: 'ගිණුමට ඇතුළු වන්න',
    noAccountsHint:
      'තවමත් ගිණුම් කිසිවක් සකසා නොමැත. පළමුව දකුණු පස කොටසින් පළමු Admin ගිණුම සකසන්න.',
    errMissingCredentials: 'කරුණාකර User Name සහ Password ඇතුළත් කරන්න.',
    errInvalidCredentials: 'ඇතුළත් කළ User Name හෝ Password වැරදියි.',
    errLoginGeneric: 'පිවිසීමේදී දෝෂයක් ඇති විය. නැවත උත්සාහ කරන්න.',

    regCardTitle: 'නව නිලධාරින් සහ Adminවරුන් ඇතුළත් කිරීම',
    regCardSubtitleWithAdmin:
      'නව නිලධාරින් හෝ Adminවරුන් ඇතුළත් කිරීම සහ නිලධාරින් ඉවත් කිරීම සිදු කළ හැක්කේ Admin අනුමැතියෙන් පමණි.',
    regCardSubtitleFirstAdmin:
      'පද්ධතිය ආරම්භ කිරීම සඳහා පළමු Admin ගිණුම මෙහිදී සකසන්න.',
    tabAddNew: 'අලුතින් ඇතුළත් කිරීම',
    tabRemoveOfficer: 'නිලධාරියෙකු ඉවත් කිරීම',
    accountTypeLabel: 'ගිණුම් වර්ගය',
    fullNameLabel: 'සම්පූර්ණ නම',
    fullNamePlaceholder: 'උදා: කේ.ඩී. පෙරේරා',
    designationOptionalLabel: 'තනතුර / විෂය (විකල්ප)',
    designationPlaceholder: 'උදා: සංවර්ධන නිලධාරි',
    newUsernameLabel: 'නව User Name',
    newUsernamePlaceholder: 'උදා: perera01',
    newPasswordLabel: 'නව Password',
    passwordMinCharsPlaceholder: 'අවම අක්ෂර 4ක්',
    adminApprovalAddTitle:
      'Admin අනුමැතිය (දැනට සිටින Admin ගිණුමක තොරතුරු ඇතුළත් කරන්න)',
    adminUsernamePlaceholder: 'Admin User Name',
    adminPasswordPlaceholder: 'Admin Password',
    toggleAdminPasswordVisibility: 'Admin මුරපදය පෙන්වන්න/සඟවන්න',
    savingLabel: 'සුරකිමින්...',
    btnAddAdmin: 'නව Admin ඇතුළත් කරන්න',
    btnAddOfficer: 'නව නිලධාරියා ඇතුළත් කරන්න',
    btnCreateFirstAdmin: 'පළමු Admin ගිණුම සකසන්න',
    selectOfficerToRemoveLabel: 'ඉවත් කළ යුතු නිලධාරියා තෝරන්න',
    selectOfficerDefaultOption: '-- නිලධාරියා තෝරන්න --',
    adminApprovalRemoveTitle:
      'Admin අනුමැතිය (නිලධාරියා ඉවත් කිරීම තහවුරු කිරීමට)',
    removingLabel: 'ඉවත් කරමින්...',
    btnRemoveOfficer: 'නිලධාරියා ඉවත් කරන්න',
    errMissingRegFields: 'සම්පූර්ණ නම, User Name සහ Password අනිවාර්ය වේ.',
    errPasswordTooShort: 'මුරපදය (Password) අවම වශයෙන් අක්ෂර 4කින් යුක්ත විය යුතුය.',
    errDuplicateUsername:
      'මෙම User Name එක දැනටමත් භාවිතයේ පවතී. වෙනත් User Name එකක් යොදන්න.',
    errAdminAuthRequiredAdd:
      'නව නිලධාරින් හෝ Adminවරුන් ඇතුළත් කිරීමට වලංගු Admin User Name සහ Password අවශ්‍ය වේ.',
    errAdminAuthRequiredRemove:
      'නිලධාරින් ඉවත් කිරීමට වලංගු Admin User Name සහ Password අවශ්‍ය වේ.',
    errSelectOfficerToRemove: 'ඉවත් කළ යුතු නිලධාරියා තෝරන්න.',
    errCreateAccountGeneric: 'ගිණුම ඇතුළත් කිරීමේ දෝෂයක් ඇති විය.',
    errRemoveOfficerGeneric: 'නිලධාරියා ඉවත් කිරීමේ දෝෂයක් ඇති විය.',
    msgAccountCreatedSuccess: (roleLabel, username) =>
      `${roleLabel} ගිණුම (${username}) සාර්ථකව ඇතුළත් කරන ලදී. දැන් වම්පස පෝරමයෙන් පිවිසිය හැක.`,
    msgOfficerRemovedSuccess: (name) => `${name} ගිණුම පද්ධතියෙන් ඉවත් කරන ලදී.`,
    firstAdminSetupBy: 'පළමු Admin පිහිටුවීම',

    officerPersonalRegistry: 'නිලධාරී පෞද්ගලික ලිපි ලේඛනය',
    totalLetters: 'මුළු ලිපි',
    newLetterSectionTitle: 'ලැබුණු නව ලිපියක් ඇතුළත් කිරීම',
    newLetterAdminEditNote:
      'සටහන: ඇතුළත් කළ පසු තොරතුරු නැවත වෙනස් කිරීම හෝ ඉවත් කිරීම සිදු කළ හැක්කේ Adminවරුන්ට පමණි.',
    senderLabel: 'ලිපිය යොමුකර ඇති ආයතනය හෝ පුද්ගලයා',
    senderPlaceholder: 'උදා: දිස්ත්‍රික් සහකාර කොමසාරිස් කාර්යාලය - කුරුණෑගල',
    letterNumberLabel: 'ලිපියේ අංකය',
    letterNumberPlaceholder: 'උදා: DO/KUR/EST/2026/142',
    subjectLabel: 'ලිපියේ මාතෘකාව',
    subjectPlaceholder: 'ලිපියේ මාතෘකාව ඇතුළත් කරන්න',
    letterDateLabel: 'ලිපියේ දිනය',
    receivedDateLabel: 'ලිපිය ලැබුණු දිනය',
    similarFoundHeading:
      'මීට සමාන පෙර ඇතුළත් කළ තොරතුරු හමු විය — ඉක්මනින් තෝරා ගැනීමට ක්ලික් කරන්න:',
    useThisInfo: 'මෙම තොරතුරු යොදාගන්න',
    checkmarkEntryHint:
      'ලිපිය ඇතුළත් කළ පසු, කටයුතු ඉදිරියට සිදුකරගෙන යන විට පහත ලැයිස්තුවේ හරි ලකුණ (✓) යොදා තත්වය සළකුණු කළ හැක.',
    addLetterButton: 'ලිපිය ඇතුළත් කරන්න',
    errAllLetterFieldsRequired: 'කරුණාකර සියලුම ලිපි තොරතුරු සම්පූර්ණ කරන්න.',
    msgLetterAddedSuccess: 'ලිපියේ තොරතුරු සාර්ථකව ඇතුළත් කරන ලදී.',
    errSaveLetterGeneric: 'ලිපිය සුරැකීමේදී දෝෂයක් ඇති විය.',
    filterAll: 'සියල්ල',
    searchOfficerPlaceholder: 'අංකය, ආයතනය හෝ මාතෘකාව සොයන්න...',
    noLettersEnteredYet: 'ඔබ විසින් තවමත් ලිපි කිසිවක් ඇතුළත් කර නොමැත.',
    noMatchingLetters: 'තෝරාගත් පෙරහනට ගැළපෙන ලිපි හමු නොවීය.',
    emptyFormHint: 'ඉහත පෝරමය භාවිතයෙන් ලැබුණු ලිපිවල තොරතුරු ඇතුළත් කරන්න.',
    colDaysElapsed: 'ලැබී ගතවූ දින ගණන',
    colStatusMark: 'වර්තමාන තත්වය (✓ සළකුණු කරන්න)',
    colLetterNumber: 'ලිපියේ අංකය',
    colSender: 'ලිපිය යොමුකර ඇති ආයතනය / පුද්ගලයා',
    colSubject: 'ලිපියේ මාතෘකාව',
    colLetterDate: 'ලිපියේ දිනය',
    colReceivedDate: 'ලැබුණු දිනය',
    daysLabel: (days) => `දින ${days}`,
    statusChecklistAria: 'ලිපියේ ප්‍රගතිය සළකුණු කරන්න',
    statusChecklistTitle: (statusLabel) => `${statusLabel} ලෙස හරි ලකුණ යොදා සළකුණු කරන්න`,
    similarReasonExactNum: 'එකම ලිපි අංකය',
    similarReasonSimilarNum: 'සමාන ලිපි අංකය',
    similarReasonExactSender: 'එකම ආයතනය/පුද්ගලයා',
    similarReasonSimilarSender: 'සමාන ආයතනය/පුද්ගලයා',
    similarReasonRelatedSender: 'සමාන යොමුකරු',
    similarReasonExactSubject: 'එකම මාතෘකාව',
    similarReasonSimilarSubject: 'සමාන මාතෘකාව',
    similarReasonRelatedWords: 'සමාන මාතෘකා වචන',

    adminConsoleTitle: 'පරිපාලක පාලන පුවරුව (Admin Console)',
    adminTabLetters: 'නිලධාරින්ගේ ලිපි නැරඹීම',
    adminTabUsers: 'නිලධාරින් සහ Admin කළමනාකරණය',
    adminTabSheets: 'Google Sheets',
    selectOfficerFirst: (count) => `පළමුව නිලධාරියා තෝරන්න (${count})`,
    selectOfficerHint: 'ලිපි තොරතුරු බැලීමට පහත ලැයිස්තුවෙන් නිලධාරියෙකු තෝරන්න.',
    noOfficersYet: 'තවමත් නිලධාරින් ඇතුළත් කර නොමැත.',
    addOfficerQuickButton: 'නිලධාරියෙකු ඇතුළත් කරන්න',
    lettersCountBadge: (count) => `ලිපි ${count}`,
    shortPending: 'ඇති',
    shortInProgress: 'පවතී',
    shortCompleted: 'අවසන්',
    noOfficerSelectedTitle: 'නිලධාරියෙකු තෝරාගෙන නොමැත',
    noOfficerSelectedHint:
      'වම්පස ලැයිස්තුවෙන් අදාළ නිලධාරියා තෝරාගත් පසු එම නිලධාරියා ඇතුළත් කළ සියලුම ලිපි මෙහි දිස්වේ.',
    officerLettersHeading: (name) => `${name} — ඇතුළත් කළ ලිපි`,
    totalCountLabel: 'මුළු ලිපි:',
    searchAdminPlaceholder: 'ලිපි සොයන්න...',
    officerHasNoLetters: 'මෙම නිලධාරියා විසින් තවමත් ලිපි කිසිවක් ඇතුළත් කර නොමැත.',
    noMatchingFilterLetters: 'තෝරාගත් පෙරහනට ගැළපෙන ලිපි නොමැත.',
    colDaysShort: 'දින ගණන',
    colStatusReadOnly: 'වර්තමාන තත්වය',
    colLetterNumShort: 'ලිපි අංකය',
    colSenderShort: 'ආයතනය / පුද්ගලයා',
    colSubjectShort: 'මාතෘකාව',
    colDatesShort: 'දින',
    colAdminActions: 'Admin ක්‍රියා',
    statusViewOnlyTooltip: 'නිලධාරියා විසින් සළකුණු කළ තත්වය (නැරඹීමට පමණි)',
    letterDatePrefix: 'ලිපිය',
    receivedDatePrefix: 'ලැබුණු',
    confirmDeleteBtn: 'මකන්න',
    cancelShortBtn: 'නැත',
    editDetailsBtn: 'වෙනස් කරන්න',
    deleteBtn: 'ඉවත් කරන්න',
    addOfficerOrAdminTitle: 'නව නිලධාරියෙකු හෝ Admin කෙනෙකු ඇතුළත් කිරීම',
    designationShortLabel: 'තනතුර (විකල්ප)',
    designationShortPlaceholder: 'උදා: සංවර්ධන නිලධාරි',
    addAccountBtn: 'ගිණුම ඇතුළත් කරන්න',
    registeredUsersTitle: (officersCount, adminsCount) =>
      `ලියාපදිංචි නිලධාරින් (${officersCount}) සහ Adminවරුන් (${adminsCount})`,
    colNameAndDesignation: 'නම සහ තනතුර',
    colAccountType: 'වර්ගය',
    colLettersCount: 'ලිපි',
    colActions: 'ක්‍රියා',
    confirmRemoveBtn: 'තහවුරු කරන්න',
    removeAccountBtn: 'ඉවත් කරන්න',
    editModalTitle: 'ලිපියේ තොරතුරු වෙනස් කිරීම (Admin)',
    statusReadOnlyModalTitle: 'වර්තමාන තත්වය (නැරඹීමට පමණි)',
    statusReadOnlyModalNote: 'වර්තමාන තත්වය වෙනස් කළ හැක්කේ අදාළ නිලධාරියාට පමණි.',
    cancelBtn: 'අවලංගු කරන්න',
    saveChangesBtn: 'වෙනස්කම් සුරකින්න',
    msgAdminUserCreated: (roleLabel, username) =>
      `${roleLabel} ගිණුම (${username}) සාර්ථකව ඇතුළත් කරන ලදී.`,
    errCreateUserGeneric: 'ගිණුම සෑදීමේ දෝෂයක් ඇති විය.',

    sheetsTitle: 'Google Sheets සම්බන්ධතාව සහ සමමුහුර්තකරණය',
    sheetsSubtitle:
      'පද්ධතියට ඇතුළත් කරන සියලුම නිලධාරින්ගේ ලිපි තොරතුරු Google Sheet ගොනුවක් වෙත සම්බන්ධ කර තබා ගැනීම.',
    sheetsSignInRequiredTitle: 'Google Sheets ප්‍රවේශ අවසරය අවශ්‍යයි',
    sheetsSignInRequiredDesc:
      'Google Sheet එකක් සෑදීමට, සම්බන්ධ කිරීමට හෝ ලිපි තොරතුරු Google Sheet වෙත යාවත්කාලීන කිරීමට පහත "Sign in with Google" බොත්තම මඟින් ඔබගේ Google ගිණුමට අවසර ලබා දෙන්න.',
    sheetsNeedFirebaseNotice:
      'සටහන: සම්බන්ධ කරන Google Sheet සැකසුම අනෙකුත් සියලු පරිගණක හා බෙදාගැනීමට Firebase සම්බන්ධ කර තිබීම වඩාත් සුදුසුය.',
    sheetsLinkedBadge: 'සම්බන්ධිත Google Sheet',
    sheetsUnsyncedBadge: 'නව වෙනස්කම් Sync කර නොමැත',
    sheetsTabLabel: 'පිටුව (Tab):',
    sheetsLinkedByLabel: 'සම්බන්ධ කළේ:',
    sheetsLastSyncLabel: 'අවසන් Sync:',
    sheetsOpenBtn: 'Google Sheet විවෘත කරන්න',
    sheetsSyncAllBtn: (count) => `සියලු ලිපි Sheet වෙත Sync කරන්න (${count})`,
    sheetsUnlinkBtn: 'සම්බන්ධතාව ඉවත් කරන්න',
    sheetsCreateOptionTitle: 'විකල්ප 1: නව Google Sheet එකක් සාදන්න',
    sheetsCreateOptionDesc:
      'ඔබගේ Google ගිණුම තුළ "ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව - ආයතන අංශය (ලිපි ලේඛනය)" නමින් සියලු තීරු (Columns) සමඟ නව Google Sheet ගොනුවක් ස්වයංක්‍රීයව සකසා සම්බන්ධ කරයි.',
    sheetsCreatingBtn: 'සකසමින්...',
    sheetsCreateBtn: 'නව Google Sheet එකක් සාදන්න',
    sheetsLinkOptionTitle: 'විකල්ප 2: පවතින Google Sheet එකක් සම්බන්ධ කරන්න',
    sheetsLinkOptionDesc:
      'ඔබ දැනටමත් සාදා ඇති Google Sheet ගොනුවේ URL ලිපිනය හෝ Spreadsheet ID එක පහතින් ඇතුළත් කරන්න.',
    sheetsLinkingBtn: 'සම්බන්ධ කරමින්...',
    sheetsLinkBtn: 'Google Sheet සම්බන්ධ කරන්න',
    sheetsAuthSuccess: 'Google Sheets ගිණුම සාර්ථකව සම්බන්ධ කරන ලදී.',
    sheetsAuthError: 'Google Sheets සම්බන්ධ කිරීමේදී දෝෂයක් ඇති විය.',
    sheetsCreateSuccess:
      'නව Google Sheet ගොනුව සාර්ථකව සාදා සම්බන්ධ කරන ලදී. දැන් ලිපි Sync කළ හැක.',
    sheetsCreateError: 'Google Sheet සෑදීමේදී දෝෂයක් ඇති විය.',
    sheetsMissingUrlError:
      'කරුණාකර Google Sheet URL එක හෝ Spreadsheet ID එක ඇතුළත් කරන්න.',
    sheetsLinkSuccess: 'පවතින Google Sheet ගොනුව සාර්ථකව සම්බන්ධ කරන ලදී.',
    sheetsLinkError: 'Google Sheet සම්බන්ධ කිරීම අසාර්ථක විය.',
    sheetsSyncSuccess: (count) =>
      `ලිපි ${count} ක තොරතුරු සාර්ථකව Google Sheet වෙත යාවත්කාලීන කරන ලදී.`,
    sheetsSyncError: 'Google Sheet වෙත Sync කිරීමේදී දෝෂයක් ඇති විය.',
    sheetsUnlinkSuccess: 'Google Sheet සම්බන්ධතාව ඉවත් කරන ලදී.',
    sheetsUnlinkError: 'සම්බන්ධතාව ඉවත් කිරීම අසාර්ථක විය.',
    sheetsSyncModalTitle: 'Google Sheet වෙත දත්ත යාවත්කාලීන කිරීම තහවුරු කරන්න',
    sheetsSyncModalBody: (count) =>
      `පහත Google Sheet ගොනුවේ දත්ත යාවත්කාලීන කිරීමට ඔබගේ අනුමැතිය අවශ්‍ය වේ. දැනට පද්ධතියේ ඇති සියලුම නිලධාරින්ගේ ලිපි ${count} ක තොරතුරු එම පිටුවේ පවතින දත්ත වෙනුවට ලියනු ඇත.`,
    sheetsSyncModalFile: 'ගොනුව:',
    sheetsSyncModalTab: 'පිටුව (Sheet Tab):',
    sheetsSyncModalCount: 'ඇතුළත් කෙරෙන ලිපි සංඛ්‍යාව:',
    sheetsSyncingBtn: 'යාවත්කාලීන වෙමින්...',
    sheetsConfirmSyncBtn: 'තහවුරු කර Sync කරන්න',
    sheetsUnlinkModalTitle: 'Google Sheet සම්බන්ධතාව ඉවත් කිරීම',
    sheetsUnlinkModalBody: (title) =>
      `"${title}" Google Sheet ගොනුව පද්ධතියෙන් විසන්ධි කිරීමට ඔබට විශ්වාසද? (Google Drive හි ඇති ගොනුව මැකී නොයයි.)`,
    sheetsUnlinkingBtn: 'ඉවත් කරමින්...',
    sheetsConfirmUnlinkBtn: 'විසන්ධි කරන්න',
    sheetsRequireSignInError:
      'පළමුව "Sign in with Google" මඟින් Google Sheets අවසරය ලබා ගන්න.',
    sheetsInvalidIdError:
      'වලංගු Google Sheet URL එකක් හෝ Spreadsheet ID එකක් ඇතුළත් කරන්න.',
    sheetsNotLinkedError: 'පළමුව Google Sheet ගොනුවක් සම්බන්ධ කරන්න.',
    sheetsExpiredError:
      'Google Sheets අවසරය කල් ඉකුත් වී හෝ ප්‍රමාණවත් නොවේ. කරුණාකර "Sign in with Google" මඟින් නැවත පිවිසෙන්න.',
    sheetsSpreadsheetDefaultTitle:
      'ගොවිජන සංවර්ධන දෙපාර්තමේන්තුව - ආයතන අංශය (ලිපි ලේඛනය)',
    sheetsDefaultTabName: 'ලිපි ලේඛනය',
    sheetsHeaders: [
      'අනු අංකය',
      'ලැබී ගතවූ දින ගණන',
      'වර්තමාන තත්වය',
      'ගොණු අංකය',
      'පිළිතුරු ලිපිය යොමු කළ දිනය',
      'ලිපියේ අංකය',
      'ලිපිය ලැබුණු මාධ්‍යය',
      'ලිපිය යොමුකර ඇති ආයතනය හෝ පුද්ගලයා',
      'ලිපියේ මාතෘකාව',
      'ලිපියේ දිනය',
      'ලැබුණු දිනය',
      'නිලධාරියාගේ නම',
      'User Name',
      'අවසන් යාවත්කාලීනය',
      'ලිපි ID',
    ],

    adminTabReports: 'වාර්තා (Reports)',
    primaryPcActiveBadge: 'ප්‍රධාන පරිගණකය — ලිපි ඉවත් කිරීම සක්‍රීයයි',
    primaryPcRestrictedBadge: 'ලිපි ඉවත් කිරීම සීමා කර ඇත',
    primaryPcRestrictedNote:
      'ලිපි ඉවත් කිරීම සිදු කළ හැක්කේ ප්‍රධාන පරිගණකයෙන් පමණි. අනෙකුත් Adminවරුන්ට ලිපි තොරතුරු නැරඹීම සහ වෙනස් කිරීම පමණක් සිදු කළ හැක.',
    primaryPcBindBtn: 'මෙම පරිගණකය ප්‍රධාන පරිගණකය ලෙස තහවුරු කරන්න',
    primaryPcBoundSuccess: 'මෙම පරිගණකය ප්‍රධාන පරිගණකය ලෙස සාර්ථකව සුරකින ලදී.',
    primaryPcDeleteError:
      'ලිපි ඉවත් කිරීම සිදු කළ හැක්කේ ප්‍රධාන පරිගණකයෙන් පමණි.',
    reportTitle: 'Google Sheets ආකෘතියේ ලිපි වාර්තා (Admin පමණි)',
    reportSubtitle:
      'සියලුම නිලධාරින්ගේ හෝ තෝරාගත් නිලධාරියෙකුගේ ලිපි තොරතුරු Google Sheets ආකෘතියෙන් නරඹන්න, CSV ලෙස බාගත කරන්න, මුද්‍රණය කරන්න හෝ Google Sheet පිටුවකට යවන්න.',
    reportScopeLabel: 'වාර්තා විෂය පථය:',
    reportScopeAll: 'සියලුම නිලධාරින්',
    reportScopeOfficer: 'තෝරාගත් නිලධාරියා',
    reportSelectOfficerPlaceholder: '-- නිලධාරියා තෝරන්න --',
    reportAllOfficersLabel: 'සියලුම නිලධාරින්',
    reportDownloadCsv: 'CSV (Excel / Sheets) බාගත කරන්න',
    reportPrintPdf: 'මුද්‍රණය / PDF',
    reportExportToSheets: 'Google Sheet පිටුවට යවන්න',
    reportLinkSheetFirst: 'Google Sheet පිටුව සම්බන්ධ කරන්න',
    reportGeneratedOn: 'වාර්තාව සැකසූ දිනය:',
    reportTotalRowsLabel: 'වාර්තාවේ මුළු ලිපි:',
    reportNoRows: 'තෝරාගත් නිර්ණායක සඳහා වාර්තා කිරීමට ලිපි නොමැත.',
    reportTabAllName: 'වාර්තාව - සියලු නිලධාරින්',
    reportTabOfficerPrefix: 'වාර්තාව',
    reportExportConfirmTitle: 'වාර්තාව Google Sheet පිටුවට යැවීම තහවුරු කරන්න',
    reportExportConfirmBody: (count, tabName) =>
      `තෝරාගත් ලිපි ${count} ක වාර්තාව Google Sheet හි "${tabName}" නම් පිටුවට (Tab) ලියනු ලැබේ. එම පිටුව නොමැති නම් අලුතින් සාදනු ඇත. ඉදිරියට යන්නද?`,
    reportExportSuccess: (count, tabName) =>
      `ලිපි ${count} ක වාර්තාව "${tabName}" Google Sheet පිටුවට සාර්ථකව යවන ලදී.`,
    reportExportError: 'වාර්තාව Google Sheet වෙත යැවීමේදී දෝෂයක් ඇති විය.',

    checkUpdatesBtn: 'යාවත්කාලීන ලබා ගන්න',
    updatingSystem: 'යාවත්කාලීන වෙමින්...',
    checkUpdatesTooltip:
      'ප්‍රධාන පරිගණකයෙන් සිදු කළ නවතම යාවත්කාලීන හා දත්ත මෙම පරිගණකයට ලබා ගන්න',
    updateAvailableBanner:
      'ප්‍රධාන පරිගණකය මඟින් පද්ධතියට නව යාවත්කාලීනයක් සිදු කර ඇත. නවතම වෙනස්කම් ලබා ගැනීමට යාවත්කාලීන කරන්න.',
    updateNowBtn: 'දැන් යාවත්කාලීන කරන්න',
    updateCompletedMsg: 'ප්‍රධාන පරිගණකයේ නවතම යාවත්කාලීන සාර්ථකව ලබා ගන්නා ලදී.',
    updateNeedFirebaseMsg:
      'ප්‍රධාන පරිගණකයෙන් දත්ත ලබා ගැනීමට කරුණාකර Firebase සම්බන්ධ කරන්න.',
    fileNumberLabel: 'ගොණු අංකය',
    fileNumberPlaceholder: 'ලිපිය ඇතුළත් ගොණු අංකය ඇතුළත් කරන්න',
    saveFileNumberBtn: 'සුරකින්න',
    editFileNumberBtn: 'වෙනස් කරන්න',
    fileNumberPromptHint:
      'වැඩ අවසන් ලෙස සළකුණු කිරීමට පෙර ගොණු අංකය ඇතුළත් කර සුරකින්න.',
    errFileNumberRequiredForComplete:
      'ගොණු අංකය ඇතුළත් නොකර "වැඩ අවසන්" ලෙස සළකුණු කළ නොහැක.',
    colFileNumber: 'ගොණු අංකය',

    receivedMediumLabel: 'ලිපිය ලැබුණු මාධ්‍යය',
    receivedMediumPlaceholder: '-- ලැබුණු මාධ්‍යය තෝරන්න --',
    colReceivedMedium: 'ලැබුණු මාධ්‍යය',
    errReceivedMediumRequired: 'කරුණාකර ලිපිය ලැබුණු මාධ්‍යය තෝරන්න.',
    replySentDateLabel: 'පිළිතුරු ලිපිය යොමු කළ දිනය',
    colReplySentDate: 'පිළිතුරු දිනය',
    addReplyDateBtn: 'පිළිතුරු දිනය එක් කරන්න',
    completionDetailsPromptHint:
      'වැඩ අවසන් ලෙස සළකුණු කිරීමට පෙර ගොණු අංකය සහ පිළිතුරු ලිපිය යොමු කළ දිනය ඇතුළත් කර සුරකින්න.',
    errReplySentDateRequiredForComplete:
      'පිළිතුරු ලිපිය යොමු කළ දිනය ඇතුළත් නොකර "වැඩ අවසන්" ලෙස සළකුණු කළ නොහැක.',
    errBothFileAndReplyRequired:
      'වැඩ අවසන් ලෙස සළකුණු කිරීමට ගොණු අංකය සහ පිළිතුරු ලිපිය යොමු කළ දිනය යන දෙකම ඇතුළත් කළ යුතුය.',
    openOfficerRegLink: 'නව නිලධාරියෙකු හෝ Admin කෙනෙකු ලියාපදිංචි කිරීම',
    backToSignInBtn: 'ගිණුමට ඇතුළු වීම වෙත ආපසු යන්න',
    officerRegCardTitle: 'නව නිලධාරියෙකු හෝ Admin කෙනෙකු ලියාපදිංචි කිරීම',
    officerRegCardSubtitle:
      'පළමුව පත්කරනු ලබන්නේ නිලධාරියෙකු ද Admin කෙනෙකු ද යන්න සළකුණු කර Admin අනුමැතිය සහිතව ලියාපදිංචි වන්න. ලියාපදිංචි වූ පසු User Name සහ Password පමණක් යොදා පිවිසිය හැක.',
    adminAddAdminAuthTitle:
      'නව Admin ඇතුළත් කිරීම තහවුරු කිරීම (ඔබගේ වත්මන් Admin Password ඇතුළත් කරන්න)',
    adminAddAdminAuthNote:
      'නව Admin ගිණුමක් ඇතුළත් කළ හැක්කේ දැනට පද්ධතියට පිවිසී සිටින Adminවරයෙකුගේ තහවුරු කිරීමෙන් පමණි.',
    errConfirmCurrentAdminPassword:
      'නව Admin ගිණුමක් ඇතුළත් කිරීමට ඔබගේ වත්මන් Admin Password නිවැරදිව ඇතුළත් කරන්න.',

    sysUpdateTitle: 'පද්ධති යාවත්කාලීන කිරීම (System Update)',
    sysUpdateSubtitle:
      'ප්‍රධාන පරිගණකයෙන් සිදු කළ නවතම පද්ධති වෙනස්කම් සහ පෙර ලියාපදිංචි නිලධාරි ගිණුම් සඳහා වන යාවත්කාලීන මෙතැනින් ඉල්ලා ලබාගන්න.',
    sysUpdateCurrentVersion: 'දැනට පවතින අනුවාදය:',
    sysUpdateLatestVersion: 'නවතම අනුවාදය:',
    sysUpdateAvailableBadge: 'නව යාවත්කාලීන කිරීමක් ලැබී ඇත',
    sysUpdateUpToDateBadge: 'නවතම පද්ධතිය සක්‍රීයයි',
    sysUpdateRequestBtn: 'යාවත්කාලීන කිරීම ඉල්ලන්න (නව පද්ධතිය ලබාගන්න)',
    sysUpdateApplyingBtn: 'නව පද්ධතිය ලබාගනිමින්...',
    sysUpdateUpToDateMsg:
      'ඔබගේ පරිගණකය දැනටමත් නවතම පද්ධති අනුවාදයට සහ සියලු නිලධාරි ගිණුම් දත්ත වෙත යාවත්කාලීන වී ඇත.',
    sysUpdateLegacyCompatNote:
      'මෙයට පෙර ලියාපදිංචි වූ සියලුම නිලධාරි ගිණුම් සහ ලිපි දත්ත ස්වයංක්‍රීයව නව පද්ධතියට අනුකූල වේ.',
    sysUpdateLastSyncedLabel: 'අවසන් පරීක්ෂාව:',
    adminUpgradeAccountsBtn: 'පෙර නිලධාරි ගිණුම් යාවත්කාලීන කරන්න',
    adminUpgradingAccounts: 'ගිණුම් යාවත්කාලීන වෙමින්...',
    adminAccountsUpgradedMsg: (count) =>
      `පෙර ලියාපදිංචි කර තිබූ ගිණුම් ${count} ක් නවතම පද්ධති අනුවාදයට සාර්ථකව යාවත්කාලීන කරන ලදී.`,
    adminAllAccountsUpToDateMsg:
      'සියලුම ලියාපදිංචි නිලධාරි ගිණුම් දැනටමත් නවතම පද්ධතියට යාවත්කාලීන වී ඇත.',
    adminLegacyAccountsSummary: (upgraded, total) =>
      `නව පද්ධතියට යාවත්කාලීන ගිණුම්: ${upgraded} / ${total}`,
    adminAccountUpgradedBadge: 'යාවත්කාලීනයි',
    adminAccountNeedsUpgradeBadge: 'යාවත්කාලීන වේ',
    adminPublishUpdateBtn: 'නව පද්ධති යාවත්කාලීනය අනෙකුත් පරිගණක වෙත නිකුත් කරන්න',
    adminPublishingUpdate: 'නිකුත් කරමින්...',
    adminUpdatePublishedMsg: (version) =>
      `නව පද්ධති අනුවාදය (${version}) අනෙකුත් සියලු පරිගණක වෙත සාර්ථකව නිකුත් කරන ලදී.`,

    forgotPasswordLink: 'User Name හෝ Password අමතක වුණාද?',
    forgotCardTitle: 'User Name / Password නැවත ලබාගැනීමේ ඉල්ලීම',
    forgotCardSubtitle:
      'User Name හෝ Password අමතක වීම නිසා පිවිසිය නොහැකි නම් ඔබගේ නම තෝරා Admin වෙත ඉල්ලීමක් යොමු කරන්න.',
    forgotAdminRoutingNote:
      'සටහන: Admin කෙනෙකු විසින් ඉල්ලීමක් යොමු කළහොත් එය වෙනත් Admin කෙනෙකු වෙත පෙන්වනු ලබන අතර එම Admin විසින් නව User Name හෝ Password ලබා දෙනු ඇත.',
    forgotSelectAccountLabel: 'ඔබගේ ගිණුම (නම සහ තනතුර) තෝරන්න',
    forgotSelectAccountPlaceholder: '-- ඔබගේ නම තෝරන්න --',
    forgotTypeLabel: 'අමතක වූ තොරතුර කුමක්ද?',
    forgotTypePassword: 'Password පමණි',
    forgotTypeUsername: 'User Name පමණි',
    forgotTypeBoth: 'User Name සහ Password දෙකම',
    forgotNoteLabel: 'අමතර සටහනක් (විකල්ප)',
    forgotNotePlaceholder: 'උදා: නව මුරපදයක් ලබා දෙන්න',
    forgotSubmitBtn: 'Admin වෙත ඉල්ලීම යොමු කරන්න',
    forgotSubmittingBtn: 'යොමු කරමින්...',
    errForgotSelectAccount: 'කරුණාකර ඔබගේ නම ලැයිස්තුවෙන් තෝරන්න.',
    errForgotPendingExists:
      'මෙම ගිණුම සඳහා දැනටමත් විසඳීමට ඇති ඉල්ලීමක් යොමු කර ඇත. කරුණාකර Admin ප්‍රතිචාරය තෙක් රැඳී සිටින්න.',
    errForgotSubmitGeneric: 'ඉල්ලීම යොමු කිරීමේදී දෝෂයක් ඇති විය.',
    msgForgotRequestSubmitted:
      'ඔබගේ ඉල්ලීම සාර්ථකව Adminවරුන් වෙත යොමු කරන ලදී. නව User Name / Password සකසා දුන් පසු පිවිසිය හැක.',
    msgForgotAdminRequestSubmitted:
      'ඔබගේ ඉල්ලීම සාර්ථකව වෙනත් Adminවරයෙකු වෙත යොමු කරන ලදී. වෙනත් Admin කෙනෙකු විසින් නව User Name / Password සකසා දුන් පසු පිවිසිය හැක.',

    recoveryPanelTitle: 'අමතක වූ User Name / Password ඉල්ලීම්',
    recoveryPanelSubtitle:
      'නිලධාරින් හෝ වෙනත් Adminවරුන් විසින් යොමු කළ ඉල්ලීම් පරීක්ෂා කර නව User Name හෝ Password ලබා දෙන්න.',
    recoveryNoPending: 'දැනට විසඳීමට ඇති User Name / Password ඉල්ලීම් කිසිවක් නොමැත.',
    recoveryAdminEscalatedBadge: 'Admin ගිණුම් ඉල්ලීමක් (වෙනත් Admin)',
    recoveryOfficerBadge: 'නිලධාරී ඉල්ලීමක්',
    recoveryCurrentUsernameLabel: 'දැනට User Name:',
    recoveryRequestedAtLabel: 'ඉල්ලූ වේලාව:',
    recoveryResetBtn: 'නව User Name / Password ලබා දෙන්න',
    recoveryDismissBtn: 'ඉවතලන්න',
    recoveryNewUsernameLabel: 'නව User Name',
    recoveryNewPasswordLabel: 'නව Password',
    recoveryNewPasswordHint: 'වෙනස් නොකරන්නේ නම් හිස්ව තබන්න (අවම අක්ෂර 4)',
    recoverySaveResetBtn: 'නව තොරතුරු යාවත්කාලීන කරන්න',
    recoveryResolvingBtn: 'යාවත්කාලීන වෙමින්...',
    errRecoveryNeedChange:
      'කරුණාකර නව User Name එකක් හෝ නව Password එකක් (අවම අක්ෂර 4) ඇතුළත් කරන්න.',
    msgRecoveryResolvedSuccess: (name, username) =>
      `${name} ගිණුම සඳහා නව පිවිසුම් තොරතුරු (${username}) සාර්ථකව යාවත්කාලීන කරන ලදී.`,
    msgRecoveryDismissed: 'ඉල්ලීම ලැයිස්තුවෙන් ඉවත් කරන ලදී.',
    recoveryHistoryToggle: (count) => `පෙර විසඳූ ඉල්ලීම් (${count})`,
    recoveryResolvedStatus: 'විසඳා ඇත',
    recoveryDismissedStatus: 'ඉවතලන ලදී',
    recoveryResolvedByLabel: 'විසඳුවේ:',
    currentAdminSelfBadge: 'ඔබ (Current Admin)',
    removeAdminConfirmTitle: (name) => `"${name}" Admin ගිණුම ඉවත් කිරීම තහවුරු කරන්න`,
    removeAdminPasswordPrompt: 'වෙනත් Admin ගිණුමක් ඉවත් කිරීමට ඔබගේ වත්මන් Admin Password ඇතුළත් කරන්න:',
    errConfirmAdminPasswordRemove: 'Admin ගිණුම ඉවත් කිරීමට ඔබගේ වත්මන් Admin Password නිවැරදිව ඇතුළත් කරන්න.',
    errCannotRemoveSelfAdmin: 'ඔබ දැනට පිවිසී සිටින ඔබගේම Admin ගිණුම ඉවත් කළ නොහැක.',
    errCannotRemoveLastAdmin: 'පද්ධතියේ අවසාන Admin ගිණුම ඉවත් කළ නොහැක.',
    msgAdminRemovedSuccess: (name) => `${name} Admin ගිණුම පද්ධතියෙන් සාර්ථකව ඉවත් කරන ලදී.`,

    completedLockedBadge: 'අගුළු දමා ඇත',
    completedLockedNote: 'වැඩ අවසන් ලෙස සළකුණු කළ පසු නිලධාරින්ට වෙනස් කළ නොහැක.',
    errCompletedLetterLockedForOfficer:
      'මෙම ලිපිය "වැඩ අවසන්" ලෙස සළකුණු කර ඇති බැවින් නිලධාරින්ට කිසිදු වෙනස් කිරීමක් කළ නොහැක.',

    regSelectRoleStepTitle: '1. පළමුව පත්කරනු ලබන තනතුර සළකුණු කරන්න',
    regSelectRoleFirstHint:
      'අනෙකුත් තොරතුරු සම්පූර්ණ කිරීමට පෙර ඉහතින් "නිලධාරී" හෝ "Admin" යන්න සළකුණු කරන්න.',
    errSelectAccountRoleFirst:
      'කරුණාකර පළමුව පත්කරනු ලබන්නේ නිලධාරියෙකු ද Admin කෙනෙකු ද යන්න සළකුණු කරන්න.',
  },

  en: {
    docTitle: 'Letter Management System - Department of Agrarian Development',
    departmentName: 'Department of Agrarian Development',
    divisionName: 'Establishment Division',
    systemSubtitle: 'Letter Management System',
    welcomeGreeting: 'Welcome',
    roleAdminLabel: 'Administrator (Admin)',
    roleOfficerLabel: 'Officer',
    roleAdminShort: 'Admin',
    roleOfficerShort: 'Officer',
    languageSwitcherLabel: 'Select language',
    fullscreenEnter: 'Full Screen',
    fullscreenExit: 'Normal Screen',

    firebaseConnected: 'Firebase Connected',
    firebaseSyncing: 'Syncing Firebase...',
    firebaseConnect: 'Connect Firebase',
    firebaseConnectedTooltip: (email) =>
      `Cloud Sync active (${email}) - Click to sync again`,
    firebaseDisconnectedTooltip:
      'Connect any Google account to sync data across all office computers and mobile phones',
    signOut: 'Sign Out',
    bannerSyncError: 'Failed to synchronize with Firebase. Please try again.',
    bannerAccountsPermError: 'Permission error loading accounts from Firebase.',
    bannerLettersPermError: 'Permission error loading letters from Firebase.',
    bannerPopupBlocked:
      'Google Sign-In popup was blocked by the browser. Please allow popups and click again.',
    bannerPopupClosed:
      'Google Sign-In window was closed before completing. Please try connecting Firebase again.',
    bannerUnauthorizedDomain:
      'This domain is not added to the Firebase Authorized Domains list.',
    bannerConnectFailed:
      'Failed to connect to Firebase. Please check your internet connection and try again.',
    bannerSwitchAccountFailed: 'Failed to switch Google account.',
    bannerWrongEmail: (currentEmail, expectedEmail) =>
      `Currently signed in as ${currentEmail}. Use ${expectedEmail} for Admin cloud modifications.`,
    bannerNeedsFirebase: () =>
      'Connect Firebase with any Google (Gmail) account to sync department letters live across computers and mobile phones.',
    switchToEmail: (expectedEmail) => `Switch to ${expectedEmail}`,
    errMasterAdminGoogleRequired: (masterEmail) =>
      `Protected Admin changes (editing/deleting existing records or managing accounts) require connecting Firebase with the master Admin email (${masterEmail}). Other Google accounts can safely view data, add new officer letters, and mark letter progress.`,
    connectFirebaseNow: 'Connect Firebase Now',
    closeNotice: 'Dismiss notice',

    registeredOfficersCount: 'Registered Officers:',
    adminAccountsCount: 'Admin Accounts:',
    loginCardTitle: 'Account Sign In',
    loginCardSubtitle:
      'Enter your User Name and Password for Officers and Administrators.',
    usernameLabel: 'User Name',
    passwordLabel: 'Password',
    usernamePlaceholder: 'Enter your User Name',
    passwordPlaceholder: 'Enter your Password',
    togglePasswordVisibility: 'Show or hide password',
    checkingCredentials: 'Verifying...',
    signInButton: 'Sign In',
    noAccountsHint:
      'No accounts have been created yet. Create the first Admin account in the right-hand panel.',
    errMissingCredentials: 'Please enter both User Name and Password.',
    errInvalidCredentials: 'Incorrect User Name or Password.',
    errLoginGeneric: 'An error occurred during sign in. Please try again.',

    regCardTitle: 'Add Officers & Administrators',
    regCardSubtitleWithAdmin:
      'Only an authorized Admin can register new Officers/Admins or remove Officers.',
    regCardSubtitleFirstAdmin:
      'Set up the initial Admin account here to initialize the system.',
    tabAddNew: 'Add New Account',
    tabRemoveOfficer: 'Remove Officer',
    accountTypeLabel: 'Account Type',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'e.g. K.D. Perera',
    designationOptionalLabel: 'Designation / Subject (Optional)',
    designationPlaceholder: 'e.g. Development Officer',
    newUsernameLabel: 'New User Name',
    newUsernamePlaceholder: 'e.g. perera01',
    newPasswordLabel: 'New Password',
    passwordMinCharsPlaceholder: 'Minimum 4 characters',
    adminApprovalAddTitle:
      'Admin Approval (Enter an existing Admin account)',
    adminUsernamePlaceholder: 'Admin User Name',
    adminPasswordPlaceholder: 'Admin Password',
    toggleAdminPasswordVisibility: 'Show or hide Admin password',
    savingLabel: 'Saving...',
    btnAddAdmin: 'Add New Admin',
    btnAddOfficer: 'Add New Officer',
    btnCreateFirstAdmin: 'Create First Admin Account',
    selectOfficerToRemoveLabel: 'Select Officer to Remove',
    selectOfficerDefaultOption: '-- Select Officer --',
    adminApprovalRemoveTitle:
      'Admin Approval (Required to confirm officer removal)',
    removingLabel: 'Removing...',
    btnRemoveOfficer: 'Remove Officer',
    errMissingRegFields: 'Full Name, User Name, and Password are required.',
    errPasswordTooShort: 'Password must be at least 4 characters long.',
    errDuplicateUsername:
      'This User Name is already taken. Please choose another User Name.',
    errAdminAuthRequiredAdd:
      'Valid Admin User Name and Password are required to add Officers or Admins.',
    errAdminAuthRequiredRemove:
      'Valid Admin User Name and Password are required to remove an Officer.',
    errSelectOfficerToRemove: 'Please select an Officer to remove.',
    errCreateAccountGeneric: 'An error occurred while creating the account.',
    errRemoveOfficerGeneric: 'An error occurred while removing the officer.',
    msgAccountCreatedSuccess: (roleLabel, username) =>
      `${roleLabel} account (${username}) added successfully. You can now sign in on the left.`,
    msgOfficerRemovedSuccess: (name) => `${name} account has been removed from the system.`,
    firstAdminSetupBy: 'Initial Admin Setup',

    officerPersonalRegistry: 'Officer Personal Letter Registry',
    totalLetters: 'Total Letters',
    newLetterSectionTitle: 'Register New Received Letter',
    newLetterAdminEditNote:
      'Note: Once submitted, only Administrators can edit letter details or delete records.',
    senderLabel: 'Sender Institution or Person',
    senderPlaceholder: 'e.g. District Assistant Commissioner Office - Kurunegala',
    letterNumberLabel: 'Letter Number',
    letterNumberPlaceholder: 'e.g. DO/KUR/EST/2026/142',
    subjectLabel: 'Subject of Letter',
    subjectPlaceholder: 'Enter letter subject',
    letterDateLabel: 'Letter Date',
    receivedDateLabel: 'Received Date',
    similarFoundHeading:
      'Similar previously entered letters found — click to fill details quickly:',
    useThisInfo: 'Use This Info',
    checkmarkEntryHint:
      'After adding the letter, mark progress in the table below using the checkmark (✓) as work proceeds.',
    addLetterButton: 'Add Letter',
    errAllLetterFieldsRequired: 'Please fill in all letter details.',
    msgLetterAddedSuccess: 'Letter details saved successfully.',
    errSaveLetterGeneric: 'An error occurred while saving the letter.',
    filterAll: 'All',
    searchOfficerPlaceholder: 'Search letter no., sender, or subject...',
    noLettersEnteredYet: 'You have not entered any letters yet.',
    noMatchingLetters: 'No letters match the selected filter.',
    emptyFormHint: 'Use the form above to record incoming letters.',
    colDaysElapsed: 'Days Since Received',
    colStatusMark: 'Current Status (Mark ✓)',
    colLetterNumber: 'Letter Number',
    colSender: 'Sender Institution / Person',
    colSubject: 'Subject',
    colLetterDate: 'Letter Date',
    colReceivedDate: 'Received Date',
    daysLabel: (days) => `${days}d`,
    statusChecklistAria: 'Mark letter progress',
    statusChecklistTitle: (statusLabel) => `Check to mark as ${statusLabel}`,
    similarReasonExactNum: 'Exact letter number',
    similarReasonSimilarNum: 'Similar letter number',
    similarReasonExactSender: 'Same sender',
    similarReasonSimilarSender: 'Similar sender',
    similarReasonRelatedSender: 'Matching sender words',
    similarReasonExactSubject: 'Same subject',
    similarReasonSimilarSubject: 'Similar subject',
    similarReasonRelatedWords: 'Matching subject words',

    adminConsoleTitle: 'Admin Console',
    adminTabLetters: 'View Officer Letters',
    adminTabUsers: 'Manage Officers & Admins',
    adminTabSheets: 'Google Sheets',
    selectOfficerFirst: (count) => `Select an Officer First (${count})`,
    selectOfficerHint: 'Choose an officer from the list below to inspect their letters.',
    noOfficersYet: 'No officers have been added yet.',
    addOfficerQuickButton: 'Add an Officer',
    lettersCountBadge: (count) => `${count} letters`,
    shortPending: 'Pending',
    shortInProgress: 'Active',
    shortCompleted: 'Done',
    noOfficerSelectedTitle: 'No Officer Selected',
    noOfficerSelectedHint:
      'Select an officer from the left panel to view all letters entered by that officer.',
    officerLettersHeading: (name) => `${name} — Entered Letters`,
    totalCountLabel: 'Total Letters:',
    searchAdminPlaceholder: 'Search letters...',
    officerHasNoLetters: 'This officer has not entered any letters yet.',
    noMatchingFilterLetters: 'No letters match the current filter.',
    colDaysShort: 'Days',
    colStatusReadOnly: 'Current Status',
    colLetterNumShort: 'Letter No.',
    colSenderShort: 'Sender',
    colSubjectShort: 'Subject',
    colDatesShort: 'Dates',
    colAdminActions: 'Admin Actions',
    statusViewOnlyTooltip: 'Marked by the officer (View-only for Admin)',
    letterDatePrefix: 'Letter',
    receivedDatePrefix: 'Received',
    confirmDeleteBtn: 'Delete',
    cancelShortBtn: 'No',
    editDetailsBtn: 'Edit Details',
    deleteBtn: 'Remove',
    addOfficerOrAdminTitle: 'Add New Officer or Admin',
    designationShortLabel: 'Designation (Optional)',
    designationShortPlaceholder: 'e.g. Development Officer',
    addAccountBtn: 'Create Account',
    registeredUsersTitle: (officersCount, adminsCount) =>
      `Registered Officers (${officersCount}) & Admins (${adminsCount})`,
    colNameAndDesignation: 'Name & Designation',
    colAccountType: 'Role',
    colLettersCount: 'Letters',
    colActions: 'Actions',
    confirmRemoveBtn: 'Confirm',
    removeAccountBtn: 'Remove',
    editModalTitle: 'Edit Letter Details (Admin)',
    statusReadOnlyModalTitle: 'Current Status (View-Only)',
    statusReadOnlyModalNote: 'Only the assigned officer can update the letter status.',
    cancelBtn: 'Cancel',
    saveChangesBtn: 'Save Changes',
    msgAdminUserCreated: (roleLabel, username) =>
      `${roleLabel} account (${username}) created successfully.`,
    errCreateUserGeneric: 'An error occurred while creating the account.',

    sheetsTitle: 'Google Sheets Connection & Sync',
    sheetsSubtitle:
      'Connect and synchronize all officer letter records into a Google Sheet.',
    sheetsSignInRequiredTitle: 'Google Sheets Permission Required',
    sheetsSignInRequiredDesc:
      'Click "Sign in with Google" below to authorize access for creating, linking, or updating Google Sheets.',
    sheetsNeedFirebaseNotice:
      'Note: Connect Firebase so the linked Google Sheet configuration is shared across all office computers.',
    sheetsLinkedBadge: 'Linked Google Sheet',
    sheetsUnsyncedBadge: 'Unsynced Changes',
    sheetsTabLabel: 'Sheet Tab:',
    sheetsLinkedByLabel: 'Linked By:',
    sheetsLastSyncLabel: 'Last Sync:',
    sheetsOpenBtn: 'Open Google Sheet',
    sheetsSyncAllBtn: (count) => `Sync All Letters to Sheet (${count})`,
    sheetsUnlinkBtn: 'Unlink Sheet',
    sheetsCreateOptionTitle: 'Option 1: Create a New Google Sheet',
    sheetsCreateOptionDesc:
      'Automatically creates and links a new Google Sheet titled "Department of Agrarian Development - Establishment Division (Letter Registry)" with all required columns.',
    sheetsCreatingBtn: 'Creating...',
    sheetsCreateBtn: 'Create New Google Sheet',
    sheetsLinkOptionTitle: 'Option 2: Link an Existing Google Sheet',
    sheetsLinkOptionDesc:
      'Paste the URL or Spreadsheet ID of an existing Google Sheet below.',
    sheetsLinkingBtn: 'Linking...',
    sheetsLinkBtn: 'Link Google Sheet',
    sheetsAuthSuccess: 'Google Sheets account connected successfully.',
    sheetsAuthError: 'Failed to authorize Google Sheets.',
    sheetsCreateSuccess:
      'New Google Sheet created and linked successfully. You can now sync letters.',
    sheetsCreateError: 'Failed to create Google Sheet.',
    sheetsMissingUrlError: 'Please enter a Google Sheet URL or Spreadsheet ID.',
    sheetsLinkSuccess: 'Existing Google Sheet linked successfully.',
    sheetsLinkError: 'Failed to link Google Sheet.',
    sheetsSyncSuccess: (count) =>
      `Successfully updated ${count} letter(s) in Google Sheets.`,
    sheetsSyncError: 'Failed to sync letters to Google Sheets.',
    sheetsUnlinkSuccess: 'Google Sheet link removed.',
    sheetsUnlinkError: 'Failed to unlink Google Sheet.',
    sheetsSyncModalTitle: 'Confirm Google Sheet Update',
    sheetsSyncModalBody: (count) =>
      `Your confirmation is required to update the Google Sheet below. All ${count} current letter records will replace the existing rows on that sheet tab.`,
    sheetsSyncModalFile: 'Spreadsheet:',
    sheetsSyncModalTab: 'Sheet Tab:',
    sheetsSyncModalCount: 'Letters to Sync:',
    sheetsSyncingBtn: 'Syncing...',
    sheetsConfirmSyncBtn: 'Confirm & Sync',
    sheetsUnlinkModalTitle: 'Unlink Google Sheet',
    sheetsUnlinkModalBody: (title) =>
      `Are you sure you want to unlink "${title}" from this app? (Your file in Google Drive will not be deleted.)`,
    sheetsUnlinkingBtn: 'Unlinking...',
    sheetsConfirmUnlinkBtn: 'Unlink',
    sheetsRequireSignInError:
      'Please click "Sign in with Google" first to grant Google Sheets access.',
    sheetsInvalidIdError: 'Please enter a valid Google Sheet URL or Spreadsheet ID.',
    sheetsNotLinkedError: 'Please link a Google Sheet first.',
    sheetsExpiredError:
      'Google Sheets authorization expired or is insufficient. Please sign in again with "Sign in with Google".',
    sheetsSpreadsheetDefaultTitle:
      'Department of Agrarian Development - Establishment Division (Letter Registry)',
    sheetsDefaultTabName: 'Letter Registry',
    sheetsHeaders: [
      'No.',
      'Days Elapsed',
      'Current Status',
      'File Number',
      'Reply Sent Date',
      'Letter Number',
      'Received Medium',
      'Sender Institution / Person',
      'Subject',
      'Letter Date',
      'Received Date',
      'Officer Name',
      'User Name',
      'Last Updated',
      'Letter ID',
    ],

    adminTabReports: 'Reports',
    primaryPcActiveBadge: 'Primary Computer — Letter Deletion Enabled',
    primaryPcRestrictedBadge: 'Letter Deletion Restricted',
    primaryPcRestrictedNote:
      'Letter deletion is permitted ONLY on the primary computer. Other Admin computers can view and edit letter details only.',
    primaryPcBindBtn: 'Confirm This as Primary Computer',
    primaryPcBoundSuccess: 'This computer has been confirmed as the primary workstation.',
    primaryPcDeleteError: 'Letters can only be deleted from the primary computer.',
    reportTitle: 'Google Sheets Format Reports (Admin Only)',
    reportSubtitle:
      'Inspect, download as CSV, print/save as PDF, or export a Google Sheets formatted report for all officers or a selected officer.',
    reportScopeLabel: 'Report Scope:',
    reportScopeAll: 'All Officers',
    reportScopeOfficer: 'Selected Officer',
    reportSelectOfficerPlaceholder: '-- Select Officer --',
    reportAllOfficersLabel: 'All Officers',
    reportDownloadCsv: 'Download CSV (Excel / Sheets)',
    reportPrintPdf: 'Print / PDF',
    reportExportToSheets: 'Export to Google Sheet Tab',
    reportLinkSheetFirst: 'Link a Google Sheet First',
    reportGeneratedOn: 'Generated on:',
    reportTotalRowsLabel: 'Rows in Report:',
    reportNoRows: 'No letters found matching the selected report filters.',
    reportTabAllName: 'Report - All Officers',
    reportTabOfficerPrefix: 'Report',
    reportExportConfirmTitle: 'Confirm Export Report to Google Sheet',
    reportExportConfirmBody: (count, tabName) =>
      `This will write ${count} letter row(s) to the "${tabName}" tab in your linked Google Sheet (creating the tab if it does not exist). Continue?`,
    reportExportSuccess: (count, tabName) =>
      `Successfully exported ${count} letter(s) to Google Sheet tab "${tabName}".`,
    reportExportError: 'Failed to export report to Google Sheets.',

    checkUpdatesBtn: 'Get Updates',
    updatingSystem: 'Updating...',
    checkUpdatesTooltip:
      'Fetch the latest app updates and data changes from the primary computer',
    updateAvailableBanner:
      'A new system update has been published by the primary computer. Click Update Now to load the latest changes.',
    updateNowBtn: 'Update Now',
    updateCompletedMsg: 'Latest updates from the primary computer have been loaded.',
    updateNeedFirebaseMsg:
      'Please connect Firebase to retrieve the latest data from the primary computer.',
    fileNumberLabel: 'File No.',
    fileNumberPlaceholder: 'Enter the file number where letter is filed',
    saveFileNumberBtn: 'Save',
    editFileNumberBtn: 'Edit',
    fileNumberPromptHint: 'Enter and save the file number before marking Completed.',
    errFileNumberRequiredForComplete:
      'Cannot mark as Completed without entering the File Number.',
    colFileNumber: 'File No.',

    receivedMediumLabel: 'Received Medium',
    receivedMediumPlaceholder: '-- Select Received Medium --',
    colReceivedMedium: 'Medium',
    errReceivedMediumRequired: 'Please select how the letter was received.',
    replySentDateLabel: 'Reply Letter Sent Date',
    colReplySentDate: 'Reply Sent',
    addReplyDateBtn: 'Add Reply Date',
    completionDetailsPromptHint:
      'Enter and save both File No. and Reply Letter Sent Date before marking Completed.',
    errReplySentDateRequiredForComplete:
      'Cannot mark as Completed without entering the Reply Letter Sent Date.',
    errBothFileAndReplyRequired:
      'Both File Number and Reply Letter Sent Date are required before marking Completed.',
    openOfficerRegLink: 'Register a New Officer or Admin',
    backToSignInBtn: 'Back to Sign In',
    officerRegCardTitle: 'New Officer / Admin Registration',
    officerRegCardSubtitle:
      'First mark whether you are appointing an Officer or an Admin, then complete the details with existing Admin approval. Once registered, only User Name and Password are needed to sign in.',
    adminAddAdminAuthTitle:
      'Confirm New Admin Creation (Enter your current Admin Password)',
    adminAddAdminAuthNote:
      'Only an existing logged-in Admin can authorize adding another Admin account.',
    errConfirmCurrentAdminPassword:
      'Please enter your current Admin Password correctly to add a new Admin.',

    sysUpdateTitle: 'System Update Center',
    sysUpdateSubtitle:
      'Request and apply the latest system features and account updates published from the primary computer.',
    sysUpdateCurrentVersion: 'Current Version:',
    sysUpdateLatestVersion: 'Latest Available:',
    sysUpdateAvailableBadge: 'New System Update Available',
    sysUpdateUpToDateBadge: 'System Up to Date',
    sysUpdateRequestBtn: 'Request System Update',
    sysUpdateApplyingBtn: 'Updating System...',
    sysUpdateUpToDateMsg:
      'This computer is already running the latest system version with all officer accounts synchronized.',
    sysUpdateLegacyCompatNote:
      'All previously registered officer accounts and letters are automatically compatible and upgraded.',
    sysUpdateLastSyncedLabel: 'Last Checked:',
    adminUpgradeAccountsBtn: 'Upgrade Previous Officer Accounts',
    adminUpgradingAccounts: 'Upgrading Accounts...',
    adminAccountsUpgradedMsg: (count) =>
      `Successfully upgraded ${count} previously registered account(s) to the latest system version.`,
    adminAllAccountsUpToDateMsg:
      'All previously registered officer accounts are already up to date.',
    adminLegacyAccountsSummary: (upgraded, total) =>
      `Accounts on latest version: ${upgraded} / ${total}`,
    adminAccountUpgradedBadge: 'Updated',
    adminAccountNeedsUpgradeBadge: 'Pending',
    adminPublishUpdateBtn: 'Publish Update to Other Computers',
    adminPublishingUpdate: 'Publishing...',
    adminUpdatePublishedMsg: (version) =>
      `System update (${version}) published to all connected office computers.`,

    forgotPasswordLink: 'Forgot User Name or Password?',
    forgotCardTitle: 'Recover Forgotten User Name / Password',
    forgotCardSubtitle:
      'If you cannot sign in because you forgot your User Name or Password, select your name to notify Administrators.',
    forgotAdminRoutingNote:
      'Note: If an Admin submits a recovery request, it will be shown to another Admin to issue a new User Name or Password.',
    forgotSelectAccountLabel: 'Select Your Account (Name & Designation)',
    forgotSelectAccountPlaceholder: '-- Select Your Name --',
    forgotTypeLabel: 'What did you forget?',
    forgotTypePassword: 'Password only',
    forgotTypeUsername: 'User Name only',
    forgotTypeBoth: 'Both User Name & Password',
    forgotNoteLabel: 'Optional Note for Admin',
    forgotNotePlaceholder: 'e.g. Please issue a new temporary password',
    forgotSubmitBtn: 'Send Request to Admin',
    forgotSubmittingBtn: 'Sending...',
    errForgotSelectAccount: 'Please select your name from the list.',
    errForgotPendingExists:
      'A pending recovery request already exists for this account. Please wait for an Admin to update your credentials.',
    errForgotSubmitGeneric: 'Failed to submit recovery request.',
    msgForgotRequestSubmitted:
      'Your request has been sent to Administrators. You can sign in once they assign your new User Name / Password.',
    msgForgotAdminRequestSubmitted:
      'Your request has been sent to another Administrator. Once another Admin updates your credentials, you can sign in.',

    recoveryPanelTitle: 'Forgot User Name / Password Requests',
    recoveryPanelSubtitle:
      'Review requests from Officers or other Admins and assign a new User Name and/or Password.',
    recoveryNoPending: 'There are no pending User Name or Password recovery requests.',
    recoveryAdminEscalatedBadge: 'Admin Request (For Another Admin)',
    recoveryOfficerBadge: 'Officer Request',
    recoveryCurrentUsernameLabel: 'Current User Name:',
    recoveryRequestedAtLabel: 'Requested:',
    recoveryResetBtn: 'Assign New Credentials',
    recoveryDismissBtn: 'Dismiss',
    recoveryNewUsernameLabel: 'New User Name',
    recoveryNewPasswordLabel: 'New Password',
    recoveryNewPasswordHint: 'Leave blank to keep current password (min 4 chars)',
    recoverySaveResetBtn: 'Save & Update Credentials',
    recoveryResolvingBtn: 'Updating...',
    errRecoveryNeedChange:
      'Please enter a new User Name or a new Password (minimum 4 characters).',
    msgRecoveryResolvedSuccess: (name, username) =>
      `Credentials for ${name} (${username}) updated successfully.`,
    msgRecoveryDismissed: 'Recovery request dismissed.',
    recoveryHistoryToggle: (count) => `Resolved History (${count})`,
    recoveryResolvedStatus: 'Resolved',
    recoveryDismissedStatus: 'Dismissed',
    recoveryResolvedByLabel: 'Handled by:',
    currentAdminSelfBadge: 'You (Current)',
    removeAdminConfirmTitle: (name) => `Confirm removing Admin "${name}"`,
    removeAdminPasswordPrompt: 'Enter your current Admin Password to remove another Admin:',
    errConfirmAdminPasswordRemove: 'Please enter your current Admin Password correctly to remove this Admin.',
    errCannotRemoveSelfAdmin: 'You cannot remove your own currently signed-in Admin account.',
    errCannotRemoveLastAdmin: 'The last remaining Admin account cannot be removed.',
    msgAdminRemovedSuccess: (name) => `Admin account "${name}" has been removed.`,

    completedLockedBadge: 'Locked',
    completedLockedNote: 'Locked: Officers cannot make any changes after marking Completed.',
    errCompletedLetterLockedForOfficer:
      'This letter is marked Completed and cannot be modified by an Officer.',

    regSelectRoleStepTitle: '1. First mark the account role being appointed',
    regSelectRoleFirstHint:
      'Please mark either "Officer" or "Administrator (Admin)" above before filling in the remaining details.',
    errSelectAccountRoleFirst:
      'Please first mark whether you are appointing an Officer or an Admin.',
  },

  ta: {
    docTitle: 'கடிதப் பதிவு மற்றும் கண்காணிப்பு முறைமை - கமநல அபிவிருத்தித் திணைக்களம்',
    departmentName: 'கமநல அபிவிருத்தித் திணைக்களம்',
    divisionName: 'தாபனப் பிரிவு',
    systemSubtitle: 'கடிதப் பதிவு முறைமை',
    welcomeGreeting: 'நல்வரவு',
    roleAdminLabel: 'நிர்வாகி (Admin)',
    roleOfficerLabel: 'அலுவலர் (Officer)',
    roleAdminShort: 'Admin',
    roleOfficerShort: 'அலுவலர்',
    languageSwitcherLabel: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    fullscreenEnter: 'முழுத் திரை',
    fullscreenExit: 'சாதாரண திரை',

    firebaseConnected: 'Firebase இணைக்கப்பட்டது',
    firebaseSyncing: 'Firebase ஒத்திசைகிறது...',
    firebaseConnect: 'Firebase இணைக்கவும்',
    firebaseConnectedTooltip: (email) =>
      `Cloud ஒத்திசைவு செயலில் உள்ளது (${email}) - மீண்டும் ஒத்திசைக்க கிளிக் செய்யவும்`,
    firebaseDisconnectedTooltip:
      'அனைத்து கணினிகள் மற்றும் கைபேசிகளுக்கு இடையே தரவை ஒத்திசைக்க எந்தவொரு Google கணக்கையும் இணைக்கவும்',
    signOut: 'வெளியேறு',
    bannerSyncError: 'Firebase உடன் ஒத்திசைப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',
    bannerAccountsPermError: 'Firebase கணக்குத் தரவைப் பெறுவதில் அனுமதிப் பிழை.',
    bannerLettersPermError: 'Firebase கடிதத் தரவைப் பெறுவதில் அனுமதிப் பிழை.',
    bannerPopupBlocked:
      'Google உள்நுழைவு சாளரத்தை (Popup) உலாவி தடுத்துள்ளது. அனுமதி வழங்கி மீண்டும் கிளிக் செய்யவும்.',
    bannerPopupClosed:
      'Google உள்நுழைவு முழுமையடையும் முன் மூடப்பட்டது. Firebase ஐ இணைக்க மீண்டும் முயற்சிக்கவும்.',
    bannerUnauthorizedDomain:
      'இந்த இணைய முகவரி Firebase Authorized Domains பட்டியலில் சேர்க்கப்படவில்லை.',
    bannerConnectFailed:
      'Firebase இணைப்பு தோல்வியடைந்தது. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    bannerSwitchAccountFailed: 'Google கணக்கை மாற்றுவதில் பிழை ஏற்பட்டது.',
    bannerWrongEmail: (currentEmail, expectedEmail) =>
      `தற்போது ${currentEmail} கணக்கில் உள்நுழைந்துள்ளீர்கள். Admin மாற்றங்களுக்கு ${expectedEmail} பயன்படுத்தவும்.`,
    bannerNeedsFirebase: () =>
      'அனைத்து கணினிகள் மற்றும் கைபேசிகளிலிருந்தும் நேரலைத் தரவைப் பெற உங்கள் எந்தவொரு Google (Gmail) கணக்கிலும் Firebase ஐ இணைக்கவும்.',
    switchToEmail: (expectedEmail) => `${expectedEmail} க்கு மாறவும்`,
    errMasterAdminGoogleRequired: (masterEmail) =>
      `ஏற்கனவே உள்ள தரவை மாற்றவோ நீக்கவோ (Admin மாற்றங்கள்) முதன்மை Admin Google கணக்கு (${masterEmail}) மூலம் Firebase இணைக்கப்பட்டிருக்க வேண்டும். மற்ற Google கணக்குகள் மூலம் அலுவலர்கள் புதிய கடிதங்களைப் பதிவு செய்து முன்னேற்றத்தைக் குறிக்கலாம்.`,
    connectFirebaseNow: 'இப்போது Firebase இணைக்கவும்',
    closeNotice: 'அறிவிப்பை மூடு',

    registeredOfficersCount: 'பதிவுசெய்யப்பட்ட அலுவலர்கள்:',
    adminAccountsCount: 'Admin கணக்குகள்:',
    loginCardTitle: 'கணக்கில் உள்நுழைதல்',
    loginCardSubtitle:
      'அலுவலர்கள் மற்றும் நிர்வாகிகளுக்கான User Name மற்றும் Password ஐ உள்ளிடவும்.',
    usernameLabel: 'User Name',
    passwordLabel: 'Password',
    usernamePlaceholder: 'உங்கள் User Name ஐ உள்ளிடவும்',
    passwordPlaceholder: 'உங்கள் Password ஐ உள்ளிடவும்',
    togglePasswordVisibility: 'கடவுச்சொல்லைக் காட்டு / மறை',
    checkingCredentials: 'சரிபார்க்கிறது...',
    signInButton: 'உள்நுழையவும்',
    noAccountsHint:
      'இதுவரை கணக்குகள் எதுவும் உருவாக்கப்படவில்லை. வலதுபுறத்தில் முதல் Admin கணக்கை உருவாக்கவும்.',
    errMissingCredentials: 'தயவுசெய்து User Name மற்றும் Password இரண்டையும் உள்ளிடவும்.',
    errInvalidCredentials: 'உள்ளிட்ட User Name அல்லது Password தவறானது.',
    errLoginGeneric: 'உள்நுழைவதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',

    regCardTitle: 'புதிய அலுவலர்கள் மற்றும் நிர்வாகிகளைச் சேர்த்தல்',
    regCardSubtitleWithAdmin:
      'புதிய அலுவலர்கள்/நிர்வாகிகளைச் சேர்ப்பது மற்றும் அலுவலர்களை நீக்குவது Admin அனுமதியுடன் மட்டுமே செய்ய முடியும்.',
    regCardSubtitleFirstAdmin:
      'முறைமையைத் தொடங்க முதல் Admin கணக்கை இங்கே உருவாக்கவும்.',
    tabAddNew: 'புதிதாகச் சேர்க்கவும்',
    tabRemoveOfficer: 'அலுவலரை நீக்கவும்',
    accountTypeLabel: 'கணக்கு வகை',
    fullNameLabel: 'முழுப் பெயர்',
    fullNamePlaceholder: 'எ.கா: கே.டி. பெரேரா',
    designationOptionalLabel: 'பதவி / விடயம் (விருப்பத்தேர்வு)',
    designationPlaceholder: 'எ.கா: அபிவிருத்தி உத்தியோகத்தர்',
    newUsernameLabel: 'புதிய User Name',
    newUsernamePlaceholder: 'எ.கா: perera01',
    newPasswordLabel: 'புதிய Password',
    passwordMinCharsPlaceholder: 'குறைந்தது 4 எழுத்துக்கள்',
    adminApprovalAddTitle:
      'Admin அனுமதி (தற்போதுள்ள Admin கணக்கின் விவரங்களை உள்ளிடவும்)',
    adminUsernamePlaceholder: 'Admin User Name',
    adminPasswordPlaceholder: 'Admin Password',
    toggleAdminPasswordVisibility: 'Admin கடவுச்சொல்லைக் காட்டு / மறை',
    savingLabel: 'சேமிக்கிறது...',
    btnAddAdmin: 'புதிய Admin ஐச் சேர்க்கவும்',
    btnAddOfficer: 'புதிய அலுவலரைச் சேர்க்கவும்',
    btnCreateFirstAdmin: 'முதல் Admin கணக்கை உருவாக்கவும்',
    selectOfficerToRemoveLabel: 'நீக்க வேண்டிய அலுவலரைத் தேர்ந்தெடுக்கவும்',
    selectOfficerDefaultOption: '-- அலுவலரைத் தேர்ந்தெடுக்கவும் --',
    adminApprovalRemoveTitle:
      'Admin அனுமதி (அலுவலரை நீக்குவதை உறுதிப்படுத்த)',
    removingLabel: 'நீக்குகிறது...',
    btnRemoveOfficer: 'அலுவலரை நீக்கவும்',
    errMissingRegFields: 'முழுப் பெயர், User Name மற்றும் Password அவசியம்.',
    errPasswordTooShort: 'கடவுச்சொல் (Password) குறைந்தது 4 எழுத்துக்கள் இருக்க வேண்டும்.',
    errDuplicateUsername:
      'இந்த User Name ஏற்கனவே பயன்பாட்டில் உள்ளது. வேறு User Name ஐப் பயன்படுத்தவும்.',
    errAdminAuthRequiredAdd:
      'புதிய அலுவலர்கள் அல்லது நிர்வாகிகளைச் சேர்க்க சரியான Admin User Name மற்றும் Password தேவை.',
    errAdminAuthRequiredRemove:
      'அலுவலரை நீக்க சரியான Admin User Name மற்றும் Password தேவை.',
    errSelectOfficerToRemove: 'நீக்க வேண்டிய அலுவலரைத் தேர்ந்தெடுக்கவும்.',
    errCreateAccountGeneric: 'கணக்கை உருவாக்குவதில் பிழை ஏற்பட்டது.',
    errRemoveOfficerGeneric: 'அலுவலரை நீக்குவதில் பிழை ஏற்பட்டது.',
    msgAccountCreatedSuccess: (roleLabel, username) =>
      `${roleLabel} கணக்கு (${username}) வெற்றிகரமாகச் சேர்க்கப்பட்டது. இப்போது இடதுபுறத்தில் உள்நுழையலாம்.`,
    msgOfficerRemovedSuccess: (name) => `${name} கணக்கு முறைமையிலிருந்து நீக்கப்பட்டது.`,
    firstAdminSetupBy: 'முதல் Admin அமைப்பு',

    officerPersonalRegistry: 'அலுவலர் தனிப்பட்ட கடிதப் பதிவேடு',
    totalLetters: 'மொத்த கடிதங்கள்',
    newLetterSectionTitle: 'புதிய கடிதத்தைப் பதிவு செய்தல்',
    newLetterAdminEditNote:
      'குறிப்பு: பதிவு செய்த பிறகு கடித விவரங்களை மாற்றவோ நீக்கவோ நிர்வாகிகளுக்கு (Admin) மட்டுமே அனுமதி உண்டு.',
    senderLabel: 'கடிதம் அனுப்பிய நிறுவனம் அல்லது நபர்',
    senderPlaceholder: 'எ.கா: மாவட்ட உதவி ஆணையாளர் அலுவலகம் - குருநாகல்',
    letterNumberLabel: 'கடித இலக்கம்',
    letterNumberPlaceholder: 'எ.கா: DO/KUR/EST/2026/142',
    subjectLabel: 'கடிதத்தின் தலைப்பு / விடயம்',
    subjectPlaceholder: 'கடிதத்தின் விடயத்தை உள்ளிடவும்',
    letterDateLabel: 'கடிதத் திகதி',
    receivedDateLabel: 'கிடைக்கப்பெற்ற திகதி',
    similarFoundHeading:
      'இதைப் போன்ற முந்தைய கடிதங்கள் கண்டறியப்பட்டன — விரைவாக நிரப்ப கிளிக் செய்யவும்:',
    useThisInfo: 'இந்த விவரத்தைப் பயன்படுத்து',
    checkmarkEntryHint:
      'கடிதத்தைப் பதிவு செய்த பிறகு, பணிகள் முன்னேறும்போது கீழே உள்ள பட்டியலில் சரி அடையாளத்தை (✓) இட்டு நிலையைக் குறிக்கலாம்.',
    addLetterButton: 'கடிதத்தைச் சேர்க்கவும்',
    errAllLetterFieldsRequired: 'தயவுசெய்து அனைத்து கடித விவரங்களையும் பூர்த்தி செய்யவும்.',
    msgLetterAddedSuccess: 'கடித விவரங்கள் வெற்றிகரமாகச் சேமிக்கப்பட்டன.',
    errSaveLetterGeneric: 'கடிதத்தைச் சேமிப்பதில் பிழை ஏற்பட்டது.',
    filterAll: 'அனைத்தும்',
    searchOfficerPlaceholder: 'இலக்கம், அனுப்புநர் அல்லது விடயத்தைத் தேடு...',
    noLettersEnteredYet: 'நீங்கள் இதுவரை கடிதங்கள் எதையும் பதிவு செய்யவில்லை.',
    noMatchingLetters: 'தேர்ந்தெடுத்த வடிகட்டிக்குப் பொருந்தும் கடிதங்கள் இல்லை.',
    emptyFormHint: 'கிடைக்கப்பெற்ற கடிதங்களைப் பதிவு செய்ய மேலே உள்ள படிவத்தைப் பயன்படுத்தவும்.',
    colDaysElapsed: 'கடந்த நாட்கள்',
    colStatusMark: 'தற்போதைய நிலை (✓ குறிக்கவும்)',
    colLetterNumber: 'கடித இலக்கம்',
    colSender: 'அனுப்பிய நிறுவனம் / நபர்',
    colSubject: 'தலைப்பு / விடயம்',
    colLetterDate: 'கடிதத் திகதி',
    colReceivedDate: 'கிடைத்த திகதி',
    daysLabel: (days) => `${days} நாட்கள்`,
    statusChecklistAria: 'கடித முன்னேற்றத்தைக் குறிக்கவும்',
    statusChecklistTitle: (statusLabel) => `${statusLabel} எனச் சரி அடையாளமிடவும்`,
    similarReasonExactNum: 'ஒரே கடித இலக்கம்',
    similarReasonSimilarNum: 'ஒத்த கடித இலக்கம்',
    similarReasonExactSender: 'ஒரே அனுப்புநர்',
    similarReasonSimilarSender: 'ஒத்த அனுப்புநர்',
    similarReasonRelatedSender: 'தொடர்புடைய அனுப்புநர்',
    similarReasonExactSubject: 'ஒரே விடயம்',
    similarReasonSimilarSubject: 'ஒத்த விடயம்',
    similarReasonRelatedWords: 'பொருந்தும் சொற்கள்',

    adminConsoleTitle: 'நிர்வாகக் கட்டுப்பாட்டுப் பலகம் (Admin Console)',
    adminTabLetters: 'அலுவலர் கடிதங்கள்',
    adminTabUsers: 'அலுவலர்கள் & Admin மேலாண்மை',
    adminTabSheets: 'Google Sheets',
    selectOfficerFirst: (count) => `முதலில் அலுவலரைத் தேர்ந்தெடுக்கவும் (${count})`,
    selectOfficerHint: 'கடித விவரங்களைப் பார்க்க கீழே உள்ள பட்டியலிலிருந்து அலுவலரைத் தேர்ந்தெடுக்கவும்.',
    noOfficersYet: 'இதுவரை அலுவலர்கள் யாரும் சேர்க்கப்படவில்லை.',
    addOfficerQuickButton: 'அலுவலரைச் சேர்க்கவும்',
    lettersCountBadge: (count) => `${count} கடிதங்கள்`,
    shortPending: 'நிலுவை',
    shortInProgress: 'நடப்பில்',
    shortCompleted: 'முடிந்தது',
    noOfficerSelectedTitle: 'அலுவலர் தேர்ந்தெடுக்கப்படவில்லை',
    noOfficerSelectedHint:
      'இடதுபுறப் பட்டியலிலிருந்து அலுவலரைத் தேர்ந்தெடுத்தால் அவர் பதிவு செய்த அனைத்து கடிதங்களும் இங்கே தோன்றும்.',
    officerLettersHeading: (name) => `${name} — பதிவு செய்த கடிதங்கள்`,
    totalCountLabel: 'மொத்த கடிதங்கள்:',
    searchAdminPlaceholder: 'கடிதங்களைத் தேடு...',
    officerHasNoLetters: 'இந்த அலுவலர் இதுவரை கடிதங்கள் எதையும் பதிவு செய்யவில்லை.',
    noMatchingFilterLetters: 'தேர்ந்தெடுத்த வடிகட்டிக்குப் பொருந்தும் கடிதங்கள் இல்லை.',
    colDaysShort: 'நாட்கள்',
    colStatusReadOnly: 'தற்போதைய நிலை',
    colLetterNumShort: 'கடித இல.',
    colSenderShort: 'நிறுவனம் / நபர்',
    colSubjectShort: 'விடயம்',
    colDatesShort: 'திகதிகள்',
    colAdminActions: 'Admin செயல்கள்',
    statusViewOnlyTooltip: 'அலுவலரால் குறிக்கப்பட்ட நிலை (பார்வையிட மட்டுமே)',
    letterDatePrefix: 'கடிதம்',
    receivedDatePrefix: 'கிடைத்தது',
    confirmDeleteBtn: 'நீக்கு',
    cancelShortBtn: 'இல்லை',
    editDetailsBtn: 'திருத்து',
    deleteBtn: 'நீக்கு',
    addOfficerOrAdminTitle: 'புதிய அலுவலர் அல்லது Admin ஐச் சேர்த்தல்',
    designationShortLabel: 'பதவி (விருப்பத்தேர்வு)',
    designationShortPlaceholder: 'எ.கா: அபிவிருத்தி உத்தியோகத்தர்',
    addAccountBtn: 'கணக்கைச் சேர்க்கவும்',
    registeredUsersTitle: (officersCount, adminsCount) =>
      `பதிவுசெய்யப்பட்ட அலுவலர்கள் (${officersCount}) மற்றும் நிர்வாகிகள் (${adminsCount})`,
    colNameAndDesignation: 'பெயர் மற்றும் பதவி',
    colAccountType: 'வகை',
    colLettersCount: 'கடிதங்கள்',
    colActions: 'செயல்கள்',
    confirmRemoveBtn: 'உறுதிப்படுத்து',
    removeAccountBtn: 'நீக்கு',
    editModalTitle: 'கடித விவரங்களைத் திருத்துதல் (Admin)',
    statusReadOnlyModalTitle: 'தற்போதைய நிலை (பார்வையிட மட்டுமே)',
    statusReadOnlyModalNote: 'தற்போதைய நிலையைச் சம்பந்தப்பட்ட அலுவலரால் மட்டுமே மாற்ற முடியும்.',
    cancelBtn: 'ரத்து செய்',
    saveChangesBtn: 'மாற்றங்களைச் சேமி',
    msgAdminUserCreated: (roleLabel, username) =>
      `${roleLabel} கணக்கு (${username}) வெற்றிகரமாகச் சேர்க்கப்பட்டது.`,
    errCreateUserGeneric: 'கணக்கை உருவாக்குவதில் பிழை ஏற்பட்டது.',

    sheetsTitle: 'Google Sheets இணைப்பு மற்றும் ஒத்திசைவு',
    sheetsSubtitle:
      'முறைமையில் பதிவு செய்யப்படும் அனைத்து அலுவலர்களின் கடித விவரங்களையும் Google Sheet உடன் இணைத்தல்.',
    sheetsSignInRequiredTitle: 'Google Sheets அணுகல் அனுமதி தேவை',
    sheetsSignInRequiredDesc:
      'Google Sheet உருவாக்க, இணைக்க அல்லது கடித விவரங்களை Google Sheet இல் புதுப்பிக்க கீழே உள்ள "Sign in with Google" பொத்தான் மூலம் அனுமதி வழங்கவும்.',
    sheetsNeedFirebaseNotice:
      'குறிப்பு: இணைக்கப்பட்ட Google Sheet அமைப்பை அனைத்து கணினிகளுக்கும் பகிர Firebase இணைக்கப்பட்டிருக்க வேண்டும்.',
    sheetsLinkedBadge: 'இணைக்கப்பட்ட Google Sheet',
    sheetsUnsyncedBadge: 'புதிய மாற்றங்கள் Sync செய்யப்படவில்லை',
    sheetsTabLabel: 'தாள் (Tab):',
    sheetsLinkedByLabel: 'இணைத்தவர்:',
    sheetsLastSyncLabel: 'கடைசி Sync:',
    sheetsOpenBtn: 'Google Sheet திறக்கவும்',
    sheetsSyncAllBtn: (count) => `அனைத்து கடிதங்களையும் Sync செய்க (${count})`,
    sheetsUnlinkBtn: 'இணைப்பை நீக்கு',
    sheetsCreateOptionTitle: 'விருப்பம் 1: புதிய Google Sheet உருவாக்குக',
    sheetsCreateOptionDesc:
      'உங்கள் Google கணக்கில் "கமநல அபிவிருத்தித் திணைக்களம் - தாபனப் பிரிவு (கடிதப் பதிவேடு)" என்ற பெயரில் அனைத்து நிரல்களுடனும் புதிய Google Sheet தானாக உருவாக்கப்படும்.',
    sheetsCreatingBtn: 'உருவாக்குகிறது...',
    sheetsCreateBtn: 'புதிய Google Sheet உருவாக்குக',
    sheetsLinkOptionTitle: 'விருப்பம் 2: ஏற்கனவே உள்ள Google Sheet ஐ இணைக்கவும்',
    sheetsLinkOptionDesc:
      'ஏற்கனவே உள்ள Google Sheet இன் URL அல்லது Spreadsheet ID ஐக் கீழே உள்ளிடவும்.',
    sheetsLinkingBtn: 'இணைக்கிறது...',
    sheetsLinkBtn: 'Google Sheet இணைக்கவும்',
    sheetsAuthSuccess: 'Google Sheets கணக்கு வெற்றிகரமாக இணைக்கப்பட்டது.',
    sheetsAuthError: 'Google Sheets இணைப்பில் பிழை ஏற்பட்டது.',
    sheetsCreateSuccess:
      'புதிய Google Sheet வெற்றிகரமாக உருவாக்கப்பட்டு இணைக்கப்பட்டது. இப்போது கடிதங்களை Sync செய்யலாம்.',
    sheetsCreateError: 'Google Sheet உருவாக்குவதில் பிழை ஏற்பட்டது.',
    sheetsMissingUrlError:
      'தயவுசெய்து Google Sheet URL அல்லது Spreadsheet ID ஐ உள்ளிடவும்.',
    sheetsLinkSuccess: 'ஏற்கனவே உள்ள Google Sheet வெற்றிகரமாக இணைக்கப்பட்டது.',
    sheetsLinkError: 'Google Sheet இணைப்பது தோல்வியடைந்தது.',
    sheetsSyncSuccess: (count) =>
      `${count} கடித விவரங்கள் Google Sheet இல் வெற்றிகரமாகப் புதுப்பிக்கப்பட்டன.`,
    sheetsSyncError: 'Google Sheet இல் Sync செய்வதில் பிழை ஏற்பட்டது.',
    sheetsUnlinkSuccess: 'Google Sheet இணைப்பு நீக்கப்பட்டது.',
    sheetsUnlinkError: 'இணைப்பை நீக்குவது தோல்வியடைந்தது.',
    sheetsSyncModalTitle: 'Google Sheet புதுப்பிப்பை உறுதிப்படுத்தவும்',
    sheetsSyncModalBody: (count) =>
      `கீழே உள்ள Google Sheet தரவைப் புதுப்பிக்க உங்கள் அனுமதி தேவை. தற்போது முறைமையில் உள்ள அனைத்து அலுவலர்களின் ${count} கடித விவரங்களும் அந்தத் தாளில் உள்ள தரவிற்குப் பதிலாக எழுதப்படும்.`,
    sheetsSyncModalFile: 'கோப்பு:',
    sheetsSyncModalTab: 'தாள் (Sheet Tab):',
    sheetsSyncModalCount: 'சேர்க்கப்படும் கடிதங்கள்:',
    sheetsSyncingBtn: 'புதுப்பிக்கிறது...',
    sheetsConfirmSyncBtn: 'உறுதிப்படுத்தி Sync செய்க',
    sheetsUnlinkModalTitle: 'Google Sheet இணைப்பை நீக்குதல்',
    sheetsUnlinkModalBody: (title) =>
      `"${title}" Google Sheet கோப்பை இந்த முறைமையிலிருந்து துண்டிக்க விரும்புகிறீர்களா? (Google Drive இல் உள்ள கோப்பு நீக்கப்படாது.)`,
    sheetsUnlinkingBtn: 'நீக்குகிறது...',
    sheetsConfirmUnlinkBtn: 'இணைப்பை நீக்கு',
    sheetsRequireSignInError:
      'முதலில் "Sign in with Google" மூலம் Google Sheets அனுமதியைப் பெறவும்.',
    sheetsInvalidIdError:
      'சரியான Google Sheet URL அல்லது Spreadsheet ID ஐ உள்ளிடவும்.',
    sheetsNotLinkedError: 'முதலில் ஒரு Google Sheet கோப்பை இணைக்கவும்.',
    sheetsExpiredError:
      'Google Sheets அனுமதி காலாவதியாகிவிட்டது. "Sign in with Google" மூலம் மீண்டும் உள்நுழையவும்.',
    sheetsSpreadsheetDefaultTitle:
      'கமநல அபிவிருத்தித் திணைக்களம் - தாபனப் பிரிவு (கடிதப் பதிவேடு)',
    sheetsDefaultTabName: 'கடிதப் பதிவேடு',
    sheetsHeaders: [
      'இல.',
      'கடந்த நாட்கள்',
      'தற்போதைய நிலை',
      'கோப்பு இலக்கம்',
      'பதில் கடிதம் அனுப்பிய திகதி',
      'கடித இலக்கம்',
      'கடிதம் கிடைத்த ஊடகம்',
      'அனுப்பிய நிறுவனம் / நபர்',
      'தலைப்பு / விடயம்',
      'கடிதத் திகதி',
      'கிடைத்த திகதி',
      'அலுவலர் பெயர்',
      'User Name',
      'கடைசி புதுப்பிப்பு',
      'கடித ID',
    ],

    adminTabReports: 'அறிக்கைகள் (Reports)',
    primaryPcActiveBadge: 'முதன்மை கணினி — கடித நீக்கம் செயலில் உள்ளது',
    primaryPcRestrictedBadge: 'கடித நீக்கம் கட்டுப்படுத்தப்பட்டுள்ளது',
    primaryPcRestrictedNote:
      'கடிதங்களை நீக்குவது முதன்மை கணினியிலிருந்து மட்டுமே செய்ய முடியும். மற்ற Admin கணினிகளில் விவரங்களைப் பார்க்கவும் திருத்தவும் மட்டுமே முடியும்.',
    primaryPcBindBtn: 'இதை முதன்மை கணினியாக உறுதிப்படுத்து',
    primaryPcBoundSuccess: 'இந்தக் கணினி முதன்மை கணினியாக வெற்றிகரமாகப் பதிவு செய்யப்பட்டது.',
    primaryPcDeleteError: 'முதன்மை கணினியிலிருந்து மட்டுமே கடிதங்களை நீக்க முடியும்.',
    reportTitle: 'Google Sheets வடிவ அறிக்கைகள் (Admin மட்டும்)',
    reportSubtitle:
      'அனைத்து அலுவலர்கள் அல்லது தேர்ந்தெடுத்த ஒரு அலுவலரின் கடிதங்களை Google Sheets வடிவத்தில் பார்க்க, CSV ஆகப் பதிவிறக்க, அச்சிட அல்லது Google Sheet தாளில் ஏற்றுமதி செய்யவும்.',
    reportScopeLabel: 'அறிக்கை வரம்பு:',
    reportScopeAll: 'அனைத்து அலுவலர்கள்',
    reportScopeOfficer: 'தேர்ந்தெடுத்த அலுவலர்',
    reportSelectOfficerPlaceholder: '-- அலுவலரைத் தேர்ந்தெடுக்கவும் --',
    reportAllOfficersLabel: 'அனைத்து அலுவலர்கள்',
    reportDownloadCsv: 'CSV (Excel / Sheets) பதிவிறக்கு',
    reportPrintPdf: 'அச்சிடு / PDF',
    reportExportToSheets: 'Google Sheet தாளில் ஏற்றுமதி செய்',
    reportLinkSheetFirst: 'முதலில் Google Sheet இணைக்கவும்',
    reportGeneratedOn: 'உருவாக்கப்பட்ட நேரம்:',
    reportTotalRowsLabel: 'அறிக்கையில் உள்ள கடிதங்கள்:',
    reportNoRows: 'தேர்ந்தெடுத்த வடிகட்டிகளுக்குப் பொருந்தும் கடிதங்கள் இல்லை.',
    reportTabAllName: 'அறிக்கை - அனைத்து அலுவலர்கள்',
    reportTabOfficerPrefix: 'அறிக்கை',
    reportExportConfirmTitle: 'Google Sheet தாளில் அறிக்கையை ஏற்றுமதி செய்வதை உறுதிப்படுத்தவும்',
    reportExportConfirmBody: (count, tabName) =>
      `தேர்ந்தெடுக்கப்பட்ட ${count} கடிதங்களின் அறிக்கை உங்கள் Google Sheet இல் "${tabName}" என்ற தாளில் (Tab) எழுதப்படும் (அந்தத் தாள் இல்லையெனில் புதிதாக உருவாக்கப்படும்). தொடரலாமா?`,
    reportExportSuccess: (count, tabName) =>
      `${count} கடிதங்களின் அறிக்கை "${tabName}" Google Sheet தாளில் வெற்றிகரமாக ஏற்றுமதி செய்யப்பட்டது.`,
    reportExportError: 'அறிக்கையை Google Sheets இல் ஏற்றுமதி செய்வதில் பிழை ஏற்பட்டது.',

    checkUpdatesBtn: 'புதுப்பிப்புகளைப் பெறுக',
    updatingSystem: 'புதுப்பிக்கிறது...',
    checkUpdatesTooltip:
      'முதன்மை கணினியிலிருந்து செய்யப்பட்ட சமீபத்திய மாற்றங்கள் மற்றும் தரவைப் பெறுக',
    updateAvailableBanner:
      'முதன்மை கணினியில் புதிய முறைமை புதுப்பிப்பு வெளியிடப்பட்டுள்ளது. சமீபத்திய மாற்றங்களைப் பெற புதுப்பிக்கவும்.',
    updateNowBtn: 'இப்போது புதுப்பி',
    updateCompletedMsg: 'முதன்மை கணினியின் சமீபத்திய புதுப்பிப்புகள் வெற்றிகரமாகப் பெறப்பட்டன.',
    updateNeedFirebaseMsg:
      'முதன்மை கணினியிலிருந்து தரவைப் பெற Firebase ஐ இணைக்கவும்.',
    fileNumberLabel: 'கோப்பு இல.',
    fileNumberPlaceholder: 'கடிதம் வைக்கப்பட்ட கோப்பு இலக்கத்தை உள்ளிடவும்',
    saveFileNumberBtn: 'சேமி',
    editFileNumberBtn: 'திருத்து',
    fileNumberPromptHint:
      'நிறைவடைந்தது எனக் குறிப்பதற்கு முன் கோப்பு இலக்கத்தை உள்ளிட்டுச் சேமிக்கவும்.',
    errFileNumberRequiredForComplete:
      'கோப்பு இலக்கத்தை உள்ளிடாமல் "நிறைவடைந்தது" எனக் குறிக்க முடியாது.',
    colFileNumber: 'கோப்பு இல.',

    receivedMediumLabel: 'கடிதம் கிடைத்த ஊடகம்',
    receivedMediumPlaceholder: '-- ஊடகத்தைத் தேர்ந்தெடுக்கவும் --',
    colReceivedMedium: 'ஊடகம்',
    errReceivedMediumRequired: 'கடிதம் கிடைத்த ஊடகத்தைத் தேர்ந்தெடுக்கவும்.',
    replySentDateLabel: 'பதில் கடிதம் அனுப்பிய திகதி',
    colReplySentDate: 'பதில் திகதி',
    addReplyDateBtn: 'பதில் திகதியைச் சேர்க்கவும்',
    completionDetailsPromptHint:
      'நிறைவடைந்தது எனக் குறிப்பதற்கு முன் கோப்பு இலக்கத்தையும் பதில் கடிதம் அனுப்பிய திகதியையும் உள்ளிட்டுச் சேமிக்கவும்.',
    errReplySentDateRequiredForComplete:
      'பதில் கடிதம் அனுப்பிய திகதியை உள்ளிடாமல் "நிறைவடைந்தது" எனக் குறிக்க முடியாது.',
    errBothFileAndReplyRequired:
      'நிறைவடைந்தது எனக் குறிக்க கோப்பு இலக்கம் மற்றும் பதில் கடிதம் அனுப்பிய திகதி இரண்டும் அவசியம்.',
    openOfficerRegLink: 'புதிய அலுவலர் அல்லது Admin ஐப் பதிவு செய்க',
    backToSignInBtn: 'உள்நுழைவுக்குத் திரும்பு',
    officerRegCardTitle: 'புதிய அலுவலர் / Admin பதிவு',
    officerRegCardSubtitle:
      'முதலில் நியமிக்கப்படுவது அலுவலரா அல்லது Admin ஆ என்பதைக் குறித்த பிறகு Admin அனுமதியுடன் விவரங்களைப் பூர்த்தி செய்யவும். பதிவு செய்த பிறகு User Name மற்றும் Password மூலம் உள்நுழையலாம்.',
    adminAddAdminAuthTitle:
      'புதிய Admin சேர்ப்பதை உறுதிப்படுத்தவும் (உங்கள் Admin Password ஐ உள்ளிடவும்)',
    adminAddAdminAuthNote:
      'தற்போது உள்நுழைந்துள்ள Admin இன் உறுதிப்படுத்தலுடன் மட்டுமே புதிய Admin கணக்கைச் சேர்க்க முடியும்.',
    errConfirmCurrentAdminPassword:
      'புதிய Admin ஐச் சேர்க்க உங்கள் தற்போதைய Admin Password ஐச் சரியாக உள்ளிடவும்.',

    sysUpdateTitle: 'முறைமை புதுப்பிப்பு மையம் (System Update)',
    sysUpdateSubtitle:
      'முதன்மை கணினியிலிருந்து வெளியிடப்பட்ட புதிய மாற்றங்கள் மற்றும் முன்பே பதிவுசெய்த அலுவலர் கணக்குகளுக்கான புதுப்பிப்புகளை இங்கிருந்து கோரிப் பெறுங்கள்.',
    sysUpdateCurrentVersion: 'தற்போதைய பதிப்பு:',
    sysUpdateLatestVersion: 'சமீபத்திய பதிப்பு:',
    sysUpdateAvailableBadge: 'புதிய புதுப்பிப்பு உள்ளது',
    sysUpdateUpToDateBadge: 'சமீபத்திய பதிப்பில் உள்ளது',
    sysUpdateRequestBtn: 'முறைமை புதுப்பிப்பைக் கோருக',
    sysUpdateApplyingBtn: 'புதுப்பிக்கிறது...',
    sysUpdateUpToDateMsg:
      'இந்தக் கணினி ஏற்கனவே சமீபத்திய முறைமை பதிப்பிலும் அனைத்து அலுவலர் கணக்குகளுடனும் ஒத்திசைக்கப்பட்டுள்ளது.',
    sysUpdateLegacyCompatNote:
      'முன்பே பதிவுசெய்யப்பட்ட அனைத்து அலுவலர் கணக்குகளும் கடிதங்களும் தானாகவே புதிய முறைமைக்கு ஏற்ப மேம்படுத்தப்படுகின்றன.',
    sysUpdateLastSyncedLabel: 'கடைசி சோதனை:',
    adminUpgradeAccountsBtn: 'பழைய அலுவலர் கணக்குகளைப் புதுப்பிக்கவும்',
    adminUpgradingAccounts: 'கணக்குகள் புதுப்பிக்கப்படுகின்றன...',
    adminAccountsUpgradedMsg: (count) =>
      `முன்பே பதிவுசெய்யப்பட்ட ${count} கணக்கு(கள்) சமீபத்திய முறைமை பதிப்பிற்கு வெற்றிகரமாக மேம்படுத்தப்பட்டன.`,
    adminAllAccountsUpToDateMsg:
      'முன்பே பதிவுசெய்யப்பட்ட அனைத்து அலுவலர் கணக்குகளும் ஏற்கனவே சமீபத்திய பதிப்பில் உள்ளன.',
    adminLegacyAccountsSummary: (upgraded, total) =>
      `புதிய பதிப்பில் உள்ள கணக்குகள்: ${upgraded} / ${total}`,
    adminAccountUpgradedBadge: 'புதுப்பிக்கப்பட்டது',
    adminAccountNeedsUpgradeBadge: 'நிலுவையில்',
    adminPublishUpdateBtn: 'மற்ற கணினிகளுக்குப் புதுப்பிப்பை வெளியிடு',
    adminPublishingUpdate: 'வெளியிடுகிறது...',
    adminUpdatePublishedMsg: (version) =>
      `புதிய முறைமை பதிப்பு (${version}) இணைக்கப்பட்ட அனைத்து கணினிகளுக்கும் வெளியிடப்பட்டது.`,

    forgotPasswordLink: 'User Name அல்லது Password மறந்துவிட்டதா?',
    forgotCardTitle: 'மறந்த User Name / Password மீட்டெடுப்புக் கோரிக்கை',
    forgotCardSubtitle:
      'User Name அல்லது Password மறந்ததால் உள்நுழைய முடியவில்லை எனில் உங்கள் பெயரைத் தேர்ந்தெடுத்து Admin க்குக் கோரிக்கை அனுப்பவும்.',
    forgotAdminRoutingNote:
      'குறிப்பு: ஒரு Admin கோரிக்கை அனுப்பினால் அது மற்றொரு Admin க்குக் காட்டப்படும்; அந்த Admin புதிய User Name அல்லது Password வழங்குவார்.',
    forgotSelectAccountLabel: 'உங்கள் கணக்கைத் தேர்ந்தெடுக்கவும் (பெயர் & பதவி)',
    forgotSelectAccountPlaceholder: '-- உங்கள் பெயரைத் தேர்ந்தெடுக்கவும் --',
    forgotTypeLabel: 'எது மறந்துவிட்டது?',
    forgotTypePassword: 'Password மட்டும்',
    forgotTypeUsername: 'User Name மட்டும்',
    forgotTypeBoth: 'User Name மற்றும் Password இரண்டும்',
    forgotNoteLabel: 'கூடுதல் குறிப்பு (விருப்பத்தேர்வு)',
    forgotNotePlaceholder: 'எ.கா: புதிய கடவுச்சொல் வழங்கவும்',
    forgotSubmitBtn: 'Admin க்குக் கோரிக்கை அனுப்புக',
    forgotSubmittingBtn: 'அனுப்புகிறது...',
    errForgotSelectAccount: 'பட்டியலிலிருந்து உங்கள் பெயரைத் தேர்ந்தெடுக்கவும்.',
    errForgotPendingExists:
      'இந்தக் கணக்கிற்கு ஏற்கனவே நிலுவையில் உள்ள கோரிக்கை உள்ளது. Admin நடவடிக்கை எடுக்கும் வரை காத்திருக்கவும்.',
    errForgotSubmitGeneric: 'கோரிக்கையை அனுப்புவதில் பிழை ஏற்பட்டது.',
    msgForgotRequestSubmitted:
      'உங்கள் கோரிக்கை நிர்வாகிகளுக்கு (Admin) அனுப்பப்பட்டது. புதிய User Name / Password வழங்கப்பட்டதும் உள்நுழையலாம்.',
    msgForgotAdminRequestSubmitted:
      'உங்கள் கோரிக்கை மற்றொரு நிர்வாகிக்கு (Admin) அனுப்பப்பட்டது. அவர் புதிய விவரங்களைப் புதுப்பித்ததும் உள்நுழையலாம்.',

    recoveryPanelTitle: 'மறந்த User Name / Password கோரிக்கைகள்',
    recoveryPanelSubtitle:
      'அலுவலர்கள் அல்லது மற்ற நிர்வாகிகள் அனுப்பிய கோரிக்கைகளைப் பார்த்து புதிய User Name அல்லது Password வழங்கவும்.',
    recoveryNoPending: 'தற்போது நிலுவையில் உள்ள User Name / Password கோரிக்கைகள் எதுவும் இல்லை.',
    recoveryAdminEscalatedBadge: 'Admin கோரிக்கை (மற்ற Admin க்கு)',
    recoveryOfficerBadge: 'அலுவலர் கோரிக்கை',
    recoveryCurrentUsernameLabel: 'தற்போதைய User Name:',
    recoveryRequestedAtLabel: 'கோரிய நேரம்:',
    recoveryResetBtn: 'புதிய User Name / Password வழங்கு',
    recoveryDismissBtn: 'நிராகரி',
    recoveryNewUsernameLabel: 'புதிய User Name',
    recoveryNewPasswordLabel: 'புதிய Password',
    recoveryNewPasswordHint: 'மாற்றாவிட்டால் காலியாக விடவும் (குறைந்தது 4 எழுத்துக்கள்)',
    recoverySaveResetBtn: 'புதிய விவரங்களைப் புதுப்பிக்கவும்',
    recoveryResolvingBtn: 'புதுப்பிக்கிறது...',
    errRecoveryNeedChange:
      'புதிய User Name அல்லது புதிய Password (குறைந்தது 4 எழுத்துக்கள்) உள்ளிடவும்.',
    msgRecoveryResolvedSuccess: (name, username) =>
      `${name} கணக்கிற்கான புதிய உள்நுழைவு விவரங்கள் (${username}) வெற்றிகரமாகப் புதுப்பிக்கப்பட்டன.`,
    msgRecoveryDismissed: 'கோரிக்கை பட்டியலிலிருந்து நீக்கப்பட்டது.',
    recoveryHistoryToggle: (count) => `தீர்க்கப்பட்ட கோரிக்கைகள் (${count})`,
    recoveryResolvedStatus: 'தீர்க்கப்பட்டது',
    recoveryDismissedStatus: 'நிராகரிக்கப்பட்டது',
    recoveryResolvedByLabel: 'கையாண்டவர்:',
    currentAdminSelfBadge: 'நீங்கள் (Current)',
    removeAdminConfirmTitle: (name) => `"${name}" Admin கணக்கை நீக்குவதை உறுதிப்படுத்தவும்`,
    removeAdminPasswordPrompt: 'மற்றொரு Admin கணக்கை நீக்க உங்கள் தற்போதைய Admin Password ஐ உள்ளிடவும்:',
    errConfirmAdminPasswordRemove: 'Admin கணக்கை நீக்க உங்கள் தற்போதைய Admin Password ஐச் சரியாக உள்ளிடவும்.',
    errCannotRemoveSelfAdmin: 'தற்போது உள்நுழைந்துள்ள உங்கள் சொந்த Admin கணக்கை நீக்க முடியாது.',
    errCannotRemoveLastAdmin: 'முறைமையில் உள்ள கடைசி Admin கணக்கை நீக்க முடியாது.',
    msgAdminRemovedSuccess: (name) => `Admin கணக்கு "${name}" முறைமையிலிருந்து நீக்கப்பட்டது.`,

    completedLockedBadge: 'பூட்டப்பட்டது',
    completedLockedNote: 'நிறைவடைந்தது எனக் குறிக்கப்பட்ட பிறகு அலுவலர்கள் எந்த மாற்றமும் செய்ய முடியாது.',
    errCompletedLetterLockedForOfficer:
      'இந்தக் கடிதம் "நிறைவடைந்தது" எனக் குறிக்கப்பட்டுள்ளதால் அலுவலரால் எந்த மாற்றமும் செய்ய முடியாது.',

    regSelectRoleStepTitle: '1. முதலில் நியமிக்கப்படும் பதவியைக் குறிக்கவும்',
    regSelectRoleFirstHint:
      'மற்ற விவரங்களைப் பூர்த்தி செய்வதற்கு முன் மேலே "அலுவலர்" அல்லது "நிர்வாகி (Admin)" என்பதைக் குறிக்கவும்.',
    errSelectAccountRoleFirst:
      'தயவுசெய்து முதலில் நியமிக்கப்படுவது அலுவலரா அல்லது Admin ஆ என்பதைக் குறிக்கவும்.',
  },
};

export function getStatusLabel(status: LetterStatus, lang: AppLanguage): string {
  return STATUS_LABELS[lang]?.[status] ?? status;
}

export function getMediumLabel(medium: ReceivedMedium, lang: AppLanguage): string {
  return MEDIUM_LABELS[lang]?.[medium] ?? medium;
}

export function formatDateTimeForLanguage(iso: string, lang: AppLanguage): string {
  const locale = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-LK' : 'en-LK';
  try {
    return new Date(iso).toLocaleString(locale);
  } catch {
    return iso;
  }
}

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved === 'si' || saved === 'en' || saved === 'ta') {
        return saved;
      }
    } catch {
      // Ignore storage failures
    }
    return 'si';
  });

  const setLang = (nextLang: AppLanguage) => {
    setLangState(nextLang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures
    }
  };

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = t.docTitle;
  }, [lang, t.docTitle]);

  const value = useMemo(() => ({ lang, setLang, t }), [lang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
