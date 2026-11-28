import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  PlusCircle,
  RefreshCw,
  Unlink,
  X,
} from 'lucide-react';
import { SheetConfig } from '../types';
import { formatDateTimeForLanguage, useLanguage } from '../utils/i18n';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GoogleSheetsPanelProps {
  sheetConfig: SheetConfig | null;
  hasGoogleToken: boolean;
  totalLettersCount: number;
  hasPendingSync: boolean;
  isCloudConnected: boolean;
  onAuthorizeGoogle: () => Promise<void>;
  onCreateSheet: () => Promise<void>;
  onLinkExistingSheet: (urlOrId: string) => Promise<void>;
  onSyncLetters: () => Promise<{ updatedRows: number }>;
  onUnlinkSheet: () => Promise<void>;
}

export const GoogleSheetsPanel: React.FC<GoogleSheetsPanelProps> = ({
  sheetConfig,
  hasGoogleToken,
  totalLettersCount,
  hasPendingSync,
  isCloudConnected,
  onAuthorizeGoogle,
  onCreateSheet,
  onLinkExistingSheet,
  onSyncLetters,
  onUnlinkSheet,
}) => {
  const { lang, t } = useLanguage();
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [showSyncConfirm, setShowSyncConfirm] = useState(false);
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false);

  const handleAuthClick = async () => {
    setFeedback(null);
    setIsBusy(true);
    try {
      await onAuthorizeGoogle();
      setFeedback({
        type: 'success',
        message: t.sheetsAuthSuccess,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsAuthError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCreateClick = async () => {
    if (!onCreateSheet) return;
    setFeedback(null);
    setIsBusy(true);
    try {
      await onCreateSheet();
      setFeedback({
        type: 'success',
        message: t.sheetsCreateSuccess,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsCreateError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onLinkExistingSheet) return;
    if (!sheetUrlInput.trim()) {
      setFeedback({
        type: 'error',
        message: t.sheetsMissingUrlError,
      });
      return;
    }

    setFeedback(null);
    setIsBusy(true);
    try {
      await onLinkExistingSheet(sheetUrlInput.trim());
      setSheetUrlInput('');
      setFeedback({
        type: 'success',
        message: t.sheetsLinkSuccess,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsLinkError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmedSync = async () => {
    setFeedback(null);
    setIsBusy(true);
    try {
      const result = await onSyncLetters();
      setShowSyncConfirm(false);
      setFeedback({
        type: 'success',
        message: t.sheetsSyncSuccess(result.updatedRows),
      });
    } catch (err) {
      setShowSyncConfirm(false);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsSyncError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmedUnlink = async () => {
    if (!onUnlinkSheet) return;
    setFeedback(null);
    setIsBusy(true);
    try {
      await onUnlinkSheet();
      setShowUnlinkConfirm(false);
      setFeedback({
        type: 'success',
        message: t.sheetsUnlinkSuccess,
      });
    } catch (err) {
      setShowUnlinkConfirm(false);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsUnlinkError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const formattedLastSync = sheetConfig?.lastSyncedAt
    ? formatDateTimeForLanguage(sheetConfig.lastSyncedAt, lang)
    : null;

  return (
    <>
      <section className="bg-white border border-emerald-200/90 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 bg-emerald-50/75 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <h2 className="text-base font-bold text-emerald-950">{t.sheetsTitle}</h2>
              <p className="text-xs text-emerald-900/75 mt-0.5">{t.sheetsSubtitle}</p>
            </div>
          </div>

          {!hasGoogleToken && (
            <GoogleSignInButton
              onClick={handleAuthClick}
              disabled={isBusy}
              label="Sign in with Google"
            />
          )}
        </div>

        <div className="p-6 space-y-6">
          {!isCloudConnected && (
            <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-950 text-xs font-medium">
              {t.sheetsNeedFirebaseNotice}
            </div>
          )}

          {feedback && (
            <div
              className={`p-3.5 rounded-lg border text-sm font-medium flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {!hasGoogleToken ? (
            <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {t.sheetsSignInRequiredTitle}
                </h3>
                <p className="text-xs text-slate-600 max-w-2xl">
                  {t.sheetsSignInRequiredDesc}
                </p>
              </div>
              <GoogleSignInButton
                onClick={handleAuthClick}
                disabled={isBusy}
                label="Sign in with Google"
              />
            </div>
          ) : null}

          {sheetConfig ? (
            <div className="p-5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-md">
                      {t.sheetsLinkedBadge}
                    </span>
                    {hasPendingSync && (
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-900 border border-amber-300 rounded-md">
                        {t.sheetsUnsyncedBadge}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 truncate">
                    {sheetConfig.spreadsheetTitle}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 tabular-nums">
                    <span>
                      {t.sheetsTabLabel}{' '}
                      <strong className="text-slate-900">{sheetConfig.sheetName}</strong>
                    </span>
                    <span>
                      {t.sheetsLinkedByLabel}{' '}
                      <strong className="text-slate-900">{sheetConfig.linkedBy}</strong>
                    </span>
                    {formattedLastSync && (
                      <span>
                        {t.sheetsLastSyncLabel}{' '}
                        <strong className="text-slate-900">{formattedLastSync}</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href={sheetConfig.spreadsheetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-950 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.sheetsOpenBtn}</span>
                  </a>

                  {hasGoogleToken && (
                    <button
                      type="button"
                      onClick={() => setShowSyncConfirm(true)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      <span>{t.sheetsSyncAllBtn(totalLettersCount)}</span>
                    </button>
                  )}

                  {onUnlinkSheet && (
                    <button
                      type="button"
                      onClick={() => setShowUnlinkConfirm(true)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>{t.sheetsUnlinkBtn}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-emerald-700" />
                    <span>{t.sheetsCreateOptionTitle}</span>
                  </h3>
                  <p className="text-xs text-slate-600">{t.sheetsCreateOptionDesc}</p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleCreateClick}
                    disabled={!hasGoogleToken || isBusy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>{isBusy ? t.sheetsCreatingBtn : t.sheetsCreateBtn}</span>
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleLinkSubmit}
                className="p-5 rounded-xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Link2 className="w-4 h-4 text-indigo-700" />
                    <span>{t.sheetsLinkOptionTitle}</span>
                  </h3>
                  <p className="text-xs text-slate-600">{t.sheetsLinkOptionDesc}</p>
                  <input
                    type="text"
                    value={sheetUrlInput}
                    onChange={(e) => setSheetUrlInput(e.target.value)}
                    disabled={!hasGoogleToken || isBusy}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <button
                    type="submit"
                    disabled={!hasGoogleToken || isBusy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Link2 className="w-4 h-4" />
                    <span>{isBusy ? t.sheetsLinkingBtn : t.sheetsLinkBtn}</span>
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>

      {showSyncConfirm && sheetConfig && (
        <SyncConfirmationModal
          sheetConfig={sheetConfig}
          totalLettersCount={totalLettersCount}
          isBusy={isBusy}
          onConfirm={handleConfirmedSync}
          onCancel={() => setShowSyncConfirm(false)}
        />
      )}

      {showUnlinkConfirm && sheetConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 bg-rose-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">{t.sheetsUnlinkModalTitle}</h3>
              <button
                type="button"
                onClick={() => setShowUnlinkConfirm(false)}
                className="p-1 text-rose-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {t.sheetsUnlinkModalBody(sheetConfig.spreadsheetTitle)}
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUnlinkConfirm(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedUnlink}
                  disabled={isBusy}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg cursor-pointer"
                >
                  {isBusy ? t.sheetsUnlinkingBtn : t.sheetsConfirmUnlinkBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface SyncConfirmationModalProps {
  sheetConfig: SheetConfig;
  totalLettersCount: number;
  isBusy: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

const SyncConfirmationModal: React.FC<SyncConfirmationModalProps> = ({
  sheetConfig,
  totalLettersCount,
  isBusy,
  onConfirm,
  onCancel,
}) => {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full overflow-hidden">
        <div className="px-5 py-4 bg-emerald-900 text-white flex items-center justify-between">
          <h3 className="text-sm font-bold">{t.sheetsSyncModalTitle}</h3>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 text-emerald-200 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            {t.sheetsSyncModalBody(totalLettersCount)}
          </p>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 text-slate-700">
            <div>
              {t.sheetsSyncModalFile}{' '}
              <strong className="text-slate-900">{sheetConfig.spreadsheetTitle}</strong>
            </div>
            <div>
              {t.sheetsSyncModalTab}{' '}
              <strong className="text-slate-900">{sheetConfig.sheetName}</strong>
            </div>
            <div>
              {t.sheetsSyncModalCount}{' '}
              <strong className="text-emerald-800">{totalLettersCount}</strong>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {t.cancelBtn}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 rounded-lg cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
              <span>{isBusy ? t.sheetsSyncingBtn : t.sheetsConfirmSyncBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
