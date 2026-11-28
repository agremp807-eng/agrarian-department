import React, { useEffect, useRef, useState } from 'react';
import { CalendarCheck2, Check, Edit3, FolderOpen, Lock } from 'lucide-react';
import { LetterStatus } from '../types';
import { getStatusLabel, useLanguage } from '../utils/i18n';
import { LETTER_STATUSES, STATUS_STYLES } from '../utils/letterHelpers';

export interface StatusCompletionDetails {
  fileNumber?: string;
  replySentDate?: string;
}

interface StatusChecklistCellProps {
  letterId: string;
  currentStatus: LetterStatus;
  fileNumber?: string;
  replySentDate?: string;
  onChangeStatus: (
    letterId: string,
    newStatus: LetterStatus,
    details?: StatusCompletionDetails
  ) => Promise<void>;
}

export const StatusChecklistCell: React.FC<StatusChecklistCellProps> = ({
  letterId,
  currentStatus,
  fileNumber,
  replySentDate,
  onChangeStatus,
}) => {
  const { lang, t } = useLanguage();
  const [updatingStatus, setUpdatingStatus] = useState<LetterStatus | null>(null);
  const [draftFileNumber, setDraftFileNumber] = useState(fileNumber || '');
  const [draftReplySentDate, setDraftReplySentDate] = useState(replySentDate || '');
  const [isEditingDetails, setIsEditingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replyDateInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraftFileNumber(fileNumber || '');
  }, [fileNumber]);

  useEffect(() => {
    setDraftReplySentDate(replySentDate || '');
  }, [replySentDate]);

  const savedFileNumber = (fileNumber || '').trim();
  const savedReplySentDate = (replySentDate || '').trim();
  const isLocked = currentStatus === 'වැඩ අවසන්';

  const showDetailsInput =
    !isLocked && (isEditingDetails || (currentStatus === 'ක්‍රියා කරමින් පවතී' && !savedFileNumber));

  const focusField = (target: 'file' | 'replyDate') => {
    window.setTimeout(() => {
      if (target === 'file') {
        fileInputRef.current?.focus();
      } else {
        replyDateInputRef.current?.focus();
      }
    }, 20);
  };

  const handleSelect = async (st: LetterStatus) => {
    if (updatingStatus || isLocked) return;

    if (st === 'ක්‍රියා කරමින් පවතී') {
      setDetailsError(null);
      setIsEditingDetails(true);
      focusField(savedFileNumber ? 'replyDate' : 'file');
      if (st === currentStatus) return;

      setUpdatingStatus(st);
      try {
        await onChangeStatus(letterId, st, {
          fileNumber: savedFileNumber || undefined,
          replySentDate: savedReplySentDate || undefined,
        });
      } finally {
        setUpdatingStatus(null);
      }
      return;
    }

    if (st === 'වැඩ අවසන්') {
      const effectiveFile = (isEditingDetails ? draftFileNumber : savedFileNumber).trim();
      const effectiveReply = (isEditingDetails ? draftReplySentDate : savedReplySentDate).trim();

      if (!effectiveFile && !effectiveReply) {
        setIsEditingDetails(true);
        setDetailsError(t.errBothFileAndReplyRequired);
        focusField('file');
        return;
      }

      if (!effectiveFile) {
        setIsEditingDetails(true);
        setDetailsError(t.errFileNumberRequiredForComplete);
        focusField('file');
        return;
      }

      if (!effectiveReply) {
        setIsEditingDetails(true);
        setDetailsError(t.errReplySentDateRequiredForComplete);
        focusField('replyDate');
        return;
      }

      if (
        st === currentStatus &&
        effectiveFile === savedFileNumber &&
        effectiveReply === savedReplySentDate
      ) {
        return;
      }

      setDetailsError(null);
      setUpdatingStatus(st);
      try {
        await onChangeStatus(letterId, st, {
          fileNumber: effectiveFile,
          replySentDate: effectiveReply,
        });
        setIsEditingDetails(false);
      } catch (err) {
        setDetailsError(
          err instanceof Error ? err.message : t.errBothFileAndReplyRequired
        );
      } finally {
        setUpdatingStatus(null);
      }
      return;
    }

    if (st === currentStatus) return;
    setDetailsError(null);
    setUpdatingStatus(st);
    try {
      await onChangeStatus(letterId, st, {
        fileNumber: savedFileNumber || undefined,
        replySentDate: savedReplySentDate || undefined,
      });
    } finally {
      setUpdatingStatus(null);
    }
  };

  const handleSaveDetails = async () => {
    if (isLocked) return;
    const trimmedFile = draftFileNumber.trim();
    const trimmedReply = draftReplySentDate.trim();

    if (currentStatus === 'වැඩ අවසන්') {
      if (!trimmedFile) {
        setDetailsError(t.errFileNumberRequiredForComplete);
        focusField('file');
        return;
      }
      if (!trimmedReply) {
        setDetailsError(t.errReplySentDateRequiredForComplete);
        focusField('replyDate');
        return;
      }
    } else if (!trimmedFile && !trimmedReply) {
      setDetailsError(t.errFileNumberRequiredForComplete);
      focusField('file');
      return;
    }

    setDetailsError(null);
    setUpdatingStatus(currentStatus);
    try {
      await onChangeStatus(letterId, currentStatus, {
        fileNumber: trimmedFile || undefined,
        replySentDate: trimmedReply || undefined,
      });
      setIsEditingDetails(false);
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : t.errBothFileAndReplyRequired
      );
    } finally {
      setUpdatingStatus(null);
    }
  };

  return (
    <div className="space-y-2">
      <div
        className="flex flex-wrap xl:flex-nowrap items-center gap-1.5"
        role="radiogroup"
        aria-label={t.statusChecklistAria}
      >
        {LETTER_STATUSES.map((st) => {
          const isChecked = currentStatus === st;
          const style = STATUS_STYLES[st];
          const statusLabel = getStatusLabel(st, lang);

          return (
            <button
              key={st}
              type="button"
              role="radio"
              aria-checked={isChecked}
              disabled={updatingStatus !== null || isLocked}
              onClick={() => handleSelect(st)}
              title={isLocked ? t.completedLockedNote : t.statusChecklistTitle(statusLabel)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                isLocked
                  ? isChecked
                    ? `${style.bgClass} ${style.textClass} ${style.borderClass} shadow-2xs cursor-default`
                    : 'bg-slate-100/80 text-slate-400 border-slate-200 opacity-60 cursor-not-allowed'
                  : isChecked
                  ? `${style.bgClass} ${style.textClass} ${style.borderClass} shadow-2xs cursor-pointer`
                  : 'bg-white/90 text-slate-600 border-slate-300 hover:bg-slate-50 hover:text-slate-900 cursor-pointer'
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded-[3px] flex items-center justify-center border shrink-0 transition-colors ${
                  isChecked
                    ? `${style.barClass} border-transparent text-white`
                    : isLocked
                    ? 'bg-slate-100 border-slate-300 text-transparent'
                    : 'bg-white border-slate-400 text-transparent'
                }`}
              >
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
              <span>{statusLabel}</span>
            </button>
          );
        })}

        {isLocked && (
          <span
            title={t.completedLockedNote}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-emerald-900 bg-emerald-100/80 border border-emerald-300 rounded whitespace-nowrap shrink-0"
          >
            <Lock className="w-3 h-3 text-emerald-700" />
            <span>{t.completedLockedBadge}</span>
          </span>
        )}
      </div>

      {showDetailsInput ? (
        <div className="p-2.5 rounded-lg bg-amber-50/90 border border-amber-200 space-y-2 max-w-md">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-amber-950 mb-1">
                <FolderOpen className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>{t.fileNumberLabel}</span>
              </label>
              <input
                ref={fileInputRef}
                type="text"
                value={draftFileNumber}
                onChange={(e) => {
                  setDraftFileNumber(e.target.value);
                  if (detailsError) setDetailsError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveDetails();
                  }
                }}
                maxLength={120}
                placeholder={t.fileNumberPlaceholder}
                className="w-full px-2.5 py-1 text-xs font-mono bg-white border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-amber-950 mb-1">
                <CalendarCheck2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span>{t.replySentDateLabel}</span>
              </label>
              <input
                ref={replyDateInputRef}
                type="date"
                value={draftReplySentDate}
                onChange={(e) => {
                  setDraftReplySentDate(e.target.value);
                  if (detailsError) setDetailsError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveDetails();
                  }
                }}
                className="w-full px-2.5 py-1 text-xs tabular-nums bg-white border border-amber-300 rounded-md focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSaveDetails}
              disabled={updatingStatus !== null}
              className="px-2.5 py-1 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.saveFileNumberBtn}
            </button>
            {(savedFileNumber || savedReplySentDate) && (
              <button
                type="button"
                onClick={() => {
                  setDraftFileNumber(savedFileNumber);
                  setDraftReplySentDate(savedReplySentDate);
                  setIsEditingDetails(false);
                  setDetailsError(null);
                }}
                className="px-2 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.cancelShortBtn}
              </button>
            )}
          </div>

          {!detailsError && (
            <p className="text-[11px] text-amber-900/85 leading-snug">
              {t.completionDetailsPromptHint}
            </p>
          )}
        </div>
      ) : (savedFileNumber || savedReplySentDate) ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          {savedFileNumber && (
            <span className="inline-flex items-center gap-1">
              <FolderOpen className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>
                {t.fileNumberLabel}:{' '}
                <strong className="font-mono font-semibold text-slate-900">
                  {savedFileNumber}
                </strong>
              </span>
            </span>
          )}
          {savedReplySentDate ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                {t.colReplySentDate}:{' '}
                <strong className="font-mono font-semibold text-slate-900">
                  {savedReplySentDate}
                </strong>
              </span>
            </span>
          ) : !isLocked ? (
            <button
              type="button"
              onClick={() => {
                setIsEditingDetails(true);
                setDetailsError(null);
                focusField('replyDate');
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold text-amber-900 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded transition-colors cursor-pointer"
            >
              <CalendarCheck2 className="w-3 h-3" />
              <span>{t.addReplyDateBtn}</span>
            </button>
          ) : null}
          {!isLocked && (
            <button
              type="button"
              onClick={() => {
                setIsEditingDetails(true);
                setDetailsError(null);
                focusField(savedFileNumber ? 'replyDate' : 'file');
              }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800 hover:bg-teal-50 rounded transition-colors cursor-pointer"
            >
              <Edit3 className="w-3 h-3" />
              <span>{t.editFileNumberBtn}</span>
            </button>
          )}
        </div>
      ) : null}

      {isLocked && (
        <p className="text-[11px] text-emerald-800/90 font-medium">{t.completedLockedNote}</p>
      )}

      {detailsError && (
        <p className="text-[11px] font-semibold text-rose-700">{detailsError}</p>
      )}
    </div>
  );
};
