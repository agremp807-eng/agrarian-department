import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { Account, Letter, LetterStatus, SheetConfig } from '../types';
import { formatDateTimeForLanguage, getStatusLabel, useLanguage } from '../utils/i18n';
import { calculateDaysSinceReceived, LETTER_STATUSES, STATUS_STYLES } from '../utils/letterHelpers';
import { buildLetterSheetRows, sanitizeSheetTabTitle } from '../utils/googleSheets';
import { downloadLettersCsv } from '../utils/reportExport';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminReportPanelProps {
  officers: Account[];
  letters: Letter[];
  sheetConfig: SheetConfig | null;
  hasGoogleToken: boolean;
  onAuthorizeGoogle: () => Promise<void>;
  onExportReportToSheet: (
    tabTitle: string,
    reportLetters: Letter[]
  ) => Promise<{ updatedRows: number; sheetName: string }>;
  onGoToSheetsTab: () => void;
}

export const AdminReportPanel: React.FC<AdminReportPanelProps> = ({
  officers,
  letters,
  sheetConfig,
  hasGoogleToken,
  onAuthorizeGoogle,
  onExportReportToSheet,
  onGoToSheetsTab,
}) => {
  const { lang, t } = useLanguage();

  const [scope, setScope] = useState<'all' | 'officer'>('all');
  const [selectedOfficerId, setSelectedOfficerId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('all');
  const [isBusy, setIsBusy] = useState(false);
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const selectedOfficer = useMemo(
    () => officers.find((o) => o.id === selectedOfficerId) || null,
    [officers, selectedOfficerId]
  );

  const scopedLetters = useMemo(() => {
    const base =
      scope === 'all'
        ? letters
        : selectedOfficer
        ? letters.filter((l) => l.officerId === selectedOfficer.id)
        : [];
    return [...base].sort((a, b) => b.receivedDate.localeCompare(a.receivedDate));
  }, [letters, scope, selectedOfficer]);

  const reportLetters = useMemo(() => {
    if (statusFilter === 'all') return scopedLetters;
    return scopedLetters.filter((l) => l.status === statusFilter);
  }, [scopedLetters, statusFilter]);

  const counts = useMemo(() => {
    return {
      total: reportLetters.length,
      pending: reportLetters.filter((l) => l.status === 'ක්‍රියා කිරීමට ඇති').length,
      inProgress: reportLetters.filter((l) => l.status === 'ක්‍රියා කරමින් පවතී').length,
      completed: reportLetters.filter((l) => l.status === 'වැඩ අවසන්').length,
    };
  }, [reportLetters]);

  const sheetRows = useMemo(
    () => buildLetterSheetRows(reportLetters, lang),
    [reportLetters, lang]
  );

  const targetSheetTabName = useMemo(() => {
    if (scope === 'all') {
      return sanitizeSheetTabTitle(t.reportTabAllName);
    }
    if (selectedOfficer) {
      return sanitizeSheetTabTitle(
        `${t.reportTabOfficerPrefix} - ${selectedOfficer.fullName} (${selectedOfficer.username})`
      );
    }
    return sanitizeSheetTabTitle(t.reportTabAllName);
  }, [scope, selectedOfficer, t.reportTabAllName, t.reportTabOfficerPrefix]);

  const handleDownloadCsv = () => {
    const prefix =
      scope === 'all'
        ? 'all_officers_report'
        : selectedOfficer
        ? `${selectedOfficer.username}_report`
        : 'officer_report';
    downloadLettersCsv(reportLetters, lang, t.sheetsHeaders, prefix);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAuthorizeClick = async () => {
    setFeedback(null);
    setIsBusy(true);
    try {
      await onAuthorizeGoogle();
      setFeedback({ type: 'success', message: t.sheetsAuthSuccess });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.sheetsAuthError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmedExport = async () => {
    setFeedback(null);
    setIsBusy(true);
    try {
      const res = await onExportReportToSheet(targetSheetTabName, reportLetters);
      setShowExportConfirm(false);
      setFeedback({
        type: 'success',
        message: t.reportExportSuccess(res.updatedRows, res.sheetName),
      });
    } catch (err) {
      setShowExportConfirm(false);
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.reportExportError,
      });
    } finally {
      setIsBusy(false);
    }
  };

  const scopeDisplayTitle =
    scope === 'all'
      ? t.reportAllOfficersLabel
      : selectedOfficer
      ? `${selectedOfficer.fullName} (${selectedOfficer.username})`
      : t.reportSelectOfficerPlaceholder;

  const canRunActions = scope === 'all' || Boolean(selectedOfficer);

  return (
    <>
      <section className="flex-1 bg-white border border-emerald-200/90 rounded-2xl overflow-hidden flex flex-col">
        {/* Report Header + Controls (Hidden in Print) */}
        <div className="px-6 py-5 bg-emerald-50/75 border-b border-emerald-100 space-y-5 print:hidden">
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <FileSpreadsheet className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-emerald-950">{t.reportTitle}</h2>
                <p className="text-xs text-emerald-900/75 mt-0.5">{t.reportSubtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCsv}
                disabled={!canRunActions || reportLetters.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.reportDownloadCsv}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                disabled={!canRunActions || reportLetters.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t.reportPrintPdf}</span>
              </button>

              {sheetConfig ? (
                hasGoogleToken ? (
                  <button
                    type="button"
                    onClick={() => setShowExportConfirm(true)}
                    disabled={!canRunActions || reportLetters.length === 0 || isBusy}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.reportExportToSheets}</span>
                  </button>
                ) : (
                  <GoogleSignInButton
                    onClick={handleAuthorizeClick}
                    disabled={isBusy}
                    label="Sign in with Google"
                  />
                )
              ) : (
                <button
                  type="button"
                  onClick={onGoToSheetsTab}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{t.reportLinkSheetFirst}</span>
                </button>
              )}
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${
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

          {/* Scope & Status Filters */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-2 border-t border-emerald-200/70">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold text-slate-700">{t.reportScopeLabel}</span>
              <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'all' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t.reportScopeAll}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScope('officer');
                    if (!selectedOfficerId && officers.length > 0) {
                      setSelectedOfficerId(officers[0].id);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    scope === 'officer' ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {t.reportScopeOfficer}
                </button>
              </div>

              {scope === 'officer' && (
                <select
                  value={selectedOfficerId}
                  onChange={(e) => setSelectedOfficerId(e.target.value)}
                  className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value="">{t.reportSelectOfficerPlaceholder}</option>
                  {officers.map((off) => (
                    <option key={off.id} value={off.id}>
                      {off.fullName} ({off.username})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.filterAll} ({scopedLetters.length})
              </button>
              {LETTER_STATUSES.map((st) => {
                const count = scopedLetters.filter((l) => l.status === st).length;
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
          </div>
        </div>

        {/* Printable / On-screen Report Header Banner */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-emerald-800">
              {t.departmentName} · {t.divisionName}
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">
              {scopeDisplayTitle}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {t.reportGeneratedOn} {formatDateTimeForLanguage(new Date().toISOString(), lang)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
            <div>
              <span className="text-slate-500">{t.reportTotalRowsLabel} </span>
              <strong className="font-bold text-slate-900">{counts.total}</strong>
            </div>
            <span className="text-slate-300">|</span>
            <div className="text-rose-800">
              <span>{getStatusLabel('ක්‍රියා කිරීමට ඇති', lang)}: </span>
              <strong>{counts.pending}</strong>
            </div>
            <span className="text-slate-300">|</span>
            <div className="text-amber-800">
              <span>{getStatusLabel('ක්‍රියා කරමින් පවතී', lang)}: </span>
              <strong>{counts.inProgress}</strong>
            </div>
            <span className="text-slate-300">|</span>
            <div className="text-emerald-800">
              <span>{getStatusLabel('වැඩ අවසන්', lang)}: </span>
              <strong>{counts.completed}</strong>
            </div>
          </div>
        </div>

        {/* Google Sheets Exact 15-Column Preview Table */}
        {reportLetters.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">{t.reportNoRows}</div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-emerald-900 text-white font-semibold">
                  {t.sheetsHeaders.map((header, i) => (
                    <th
                      key={i}
                      className="py-2.5 px-3 border border-emerald-800 whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reportLetters.map((letter, idx) => {
                  const rowValues = sheetRows[idx];
                  const style = STATUS_STYLES[letter.status];
                  const days = calculateDaysSinceReceived(letter.receivedDate);

                  return (
                    <tr key={letter.id} className={`${style.rowTintClass} hover:bg-slate-50/90`}>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums font-mono text-slate-600 whitespace-nowrap">
                        {rowValues[0]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums font-mono font-bold whitespace-nowrap">
                        <span
                          className={
                            letter.status === 'වැඩ අවසන්'
                              ? 'text-emerald-800'
                              : days >= 7
                              ? 'text-rose-800'
                              : 'text-slate-900'
                          }
                        >
                          {rowValues[1]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 font-semibold rounded border ${style.bgClass} ${style.textClass} ${style.borderClass}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-xs ${style.barClass}`} />
                          <span>{rowValues[2]}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {rowValues[3] || '-'}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums whitespace-nowrap text-slate-700">
                        {rowValues[4] || '-'}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {rowValues[5]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-slate-700 whitespace-nowrap">
                        {rowValues[6] || '-'}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-slate-800 min-w-[180px]">
                        {rowValues[7]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 text-slate-700 min-w-[220px]">
                        {rowValues[8]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums whitespace-nowrap text-slate-600">
                        {rowValues[9]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums whitespace-nowrap text-slate-600">
                        {rowValues[10]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 font-medium text-slate-900 whitespace-nowrap">
                        {rowValues[11]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 font-mono text-slate-600 whitespace-nowrap">
                        {rowValues[12]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 tabular-nums font-mono text-slate-500 whitespace-nowrap">
                        {rowValues[13]}
                      </td>
                      <td className="py-2.5 px-3 border border-slate-200 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        {rowValues[14]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Explicit Confirmation Modal before writing to Google Sheets */}
      {showExportConfirm && sheetConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 print:hidden">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="px-5 py-4 bg-indigo-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">{t.reportExportConfirmTitle}</h3>
              <button
                type="button"
                onClick={() => setShowExportConfirm(false)}
                className="p-1 text-indigo-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {t.reportExportConfirmBody(reportLetters.length, targetSheetTabName)}
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 text-slate-700">
                <div>
                  {t.sheetsSyncModalFile}{' '}
                  <strong className="text-slate-900">{sheetConfig.spreadsheetTitle}</strong>
                </div>
                <div>
                  {t.sheetsSyncModalTab}{' '}
                  <strong className="text-indigo-900">{targetSheetTabName}</strong>
                </div>
                <div>
                  {t.sheetsSyncModalCount}{' '}
                  <strong className="text-emerald-800">{reportLetters.length}</strong>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExportConfirm(false)}
                  disabled={isBusy}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmedExport}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-400 rounded-lg cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                  <span>{isBusy ? t.sheetsSyncingBtn : t.sheetsConfirmSyncBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
