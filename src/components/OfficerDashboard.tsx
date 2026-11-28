import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, CopyCheck, Maximize2, Minimize2, Plus, Search } from 'lucide-react';
import { Account, Letter, LetterStatus, ReceivedMedium, SystemRelease } from '../types';
import { useFullscreen } from '../utils/fullscreen';
import { getMediumLabel, getStatusLabel, useLanguage } from '../utils/i18n';
import { StatusChecklistCell, StatusCompletionDetails } from './StatusChecklistCell';
import { SystemUpdatePanel } from './SystemUpdatePanel';
import agrarianBackdrop from '../assets/images/agrarian_office_backdrop_1795773827824.jpg';
import {
  calculateDaysSinceReceived,
  findSimilarLetters,
  getTodayIsoDate,
  LETTER_STATUSES,
  RECEIVED_MEDIUMS,
  STATUS_STYLES,
} from '../utils/letterHelpers';

interface OfficerDashboardProps {
  officer: Account;
  letters: Letter[];
  isCloudConnected: boolean;
  updateAvailable: boolean;
  isCheckingUpdates: boolean;
  cloudRelease: SystemRelease | null;
  lastCheckedAt: string | null;
  onRequestUpdate: () => void;
  onAddLetter: (data: {
    sender: string;
    letterDate: string;
    letterNumber: string;
    subject: string;
    receivedDate: string;
    receivedMedium: ReceivedMedium;
  }) => Promise<void>;
  onUpdateLetterStatus: (
    letterId: string,
    newStatus: LetterStatus,
    details?: StatusCompletionDetails
  ) => Promise<void>;
}

export const OfficerDashboard: React.FC<OfficerDashboardProps> = ({
  officer,
  letters,
  isCloudConnected,
  updateAvailable,
  isCheckingUpdates,
  cloudRelease,
  lastCheckedAt,
  onRequestUpdate,
  onAddLetter,
  onUpdateLetterStatus,
}) => {
  const { lang, t } = useLanguage();
  const { isFullscreen, canFullscreen, toggleFullscreen } = useFullscreen();
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const myLetters = useMemo(() => {
    return letters
      .filter((l) => l.officerId === officer.id)
      .sort((a, b) => b.receivedDate.localeCompare(a.receivedDate));
  }, [letters, officer.id]);

  const [sender, setSender] = useState('');
  const [letterDate, setLetterDate] = useState(getTodayIsoDate());
  const [letterNumber, setLetterNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [receivedDate, setReceivedDate] = useState(getTodayIsoDate());
  const [receivedMedium, setReceivedMedium] = useState<ReceivedMedium | ''>('');

  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [statusFilter, setStatusFilter] = useState<'all' | LetterStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const similarSuggestions = useMemo(() => {
    return findSimilarLetters(
      myLetters,
      { sender, letterNumber, subject },
      {
        exactNum: t.similarReasonExactNum,
        similarNum: t.similarReasonSimilarNum,
        exactSender: t.similarReasonExactSender,
        similarSender: t.similarReasonSimilarSender,
        relatedSender: t.similarReasonRelatedSender,
        exactSubject: t.similarReasonExactSubject,
        similarSubject: t.similarReasonSimilarSubject,
        relatedWords: t.similarReasonRelatedWords,
      }
    );
  }, [myLetters, sender, letterNumber, subject, t]);

  const counts = useMemo(() => {
    return {
      total: myLetters.length,
      pending: myLetters.filter((l) => l.status === 'ක්‍රියා කිරීමට ඇති').length,
      inProgress: myLetters.filter((l) => l.status === 'ක්‍රියා කරමින් පවතී').length,
      completed: myLetters.filter((l) => l.status === 'වැඩ අවසන්').length,
    };
  }, [myLetters]);

  const filteredLetters = useMemo(() => {
    return myLetters.filter((l) => {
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
  }, [myLetters, statusFilter, searchQuery, lang]);

  const handleApplySuggestion = (suggested: Letter) => {
    setSender(suggested.sender);
    setSubject(suggested.subject);
    if (!letterNumber.trim()) {
      setLetterNumber(suggested.letterNumber);
    }
    if (suggested.receivedMedium) {
      setReceivedMedium(suggested.receivedMedium);
    }
    setLetterDate(suggested.letterDate);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!sender.trim() || !letterDate || !letterNumber.trim() || !subject.trim() || !receivedDate) {
      setFeedback({
        type: 'error',
        message: t.errAllLetterFieldsRequired,
      });
      return;
    }

    if (!receivedMedium) {
      setFeedback({
        type: 'error',
        message: t.errReceivedMediumRequired,
      });
      return;
    }

    setIsSaving(true);
    try {
      await onAddLetter({
        sender: sender.trim(),
        letterDate,
        letterNumber: letterNumber.trim(),
        subject: subject.trim(),
        receivedDate,
        receivedMedium,
      });

      setSender('');
      setLetterNumber('');
      setSubject('');
      setLetterDate(getTodayIsoDate());
      setReceivedDate(getTodayIsoDate());
      setReceivedMedium('');
      setFeedback({
        type: 'success',
        message: t.msgLetterAddedSuccess,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : t.errSaveLetterGeneric,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="w-full flex-1 flex flex-col px-4 sm:px-6 lg:px-10 py-6 gap-6">
      {/* Officer Header & Summary Metrics */}
      <section className="relative overflow-hidden bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-900 text-white rounded-2xl p-6 sm:p-7 shadow-sm">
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
          className="absolute inset-0 bg-gradient-to-r from-teal-950/90 via-teal-900/84 to-emerald-950/78 pointer-events-none"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-teal-200">{t.officerPersonalRegistry}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
              {officer.fullName}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-teal-100 mt-1">
              <span>{t.usernameLabel}: {officer.username}</span>
              {officer.designation && (
                <>
                  <span aria-hidden="true" className="opacity-60">·</span>
                  <span>{officer.designation}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-sm tabular-nums">
            <div>
              <span className="text-teal-200">{t.totalLetters}: </span>
              <strong className="text-white font-bold">{counts.total}</strong>
            </div>
            <span aria-hidden="true" className="text-teal-500">|</span>
            <div className="text-rose-200">
              <span>{getStatusLabel('ක්‍රියා කිරීමට ඇති', lang)}: </span>
              <strong className="text-white font-bold">{counts.pending}</strong>
            </div>
            <span aria-hidden="true" className="text-teal-500">|</span>
            <div className="text-amber-200">
              <span>{getStatusLabel('ක්‍රියා කරමින් පවතී', lang)}: </span>
              <strong className="text-white font-bold">{counts.inProgress}</strong>
            </div>
            <span aria-hidden="true" className="text-teal-500">|</span>
            <div className="text-emerald-200">
              <span>{getStatusLabel('වැඩ අවසන්', lang)}: </span>
              <strong className="text-white font-bold">{counts.completed}</strong>
            </div>
            {canFullscreen && (
              <>
                <span aria-hidden="true" className="text-teal-500">|</span>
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

      <SystemUpdatePanel
        variant="bar"
        updateAvailable={updateAvailable}
        isCheckingUpdates={isCheckingUpdates}
        isCloudConnected={isCloudConnected}
        cloudRelease={cloudRelease}
        lastCheckedAt={lastCheckedAt}
        onRequestUpdate={onRequestUpdate}
      />

      {/* New Received Letter Entry Form */}
      <section className="bg-white/95 backdrop-blur-xs border border-teal-200/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-6 py-4 bg-teal-50/75 border-b border-teal-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-teal-950">{t.newLetterSectionTitle}</h2>
            <p className="text-xs text-teal-900/75 mt-0.5">{t.newLetterAdminEditNote}</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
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

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.senderLabel}
                </label>
                <input
                  type="text"
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder={t.senderPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.letterNumberLabel}
                </label>
                <input
                  type="text"
                  value={letterNumber}
                  onChange={(e) => setLetterNumber(e.target.value)}
                  placeholder={t.letterNumberPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.subjectLabel}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.subjectPlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.receivedMediumLabel}
                </label>
                <select
                  value={receivedMedium}
                  onChange={(e) => setReceivedMedium(e.target.value as ReceivedMedium | '')}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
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
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.letterDateLabel}
                </label>
                <input
                  type="date"
                  value={letterDate}
                  onChange={(e) => setLetterDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm tabular-nums bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {t.receivedDateLabel}
                </label>
                <input
                  type="date"
                  value={receivedDate}
                  onChange={(e) => setReceivedDate(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm tabular-nums bg-slate-50/60 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 focus:bg-white"
                />
              </div>
            </div>

            {similarSuggestions.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <CopyCheck className="w-4 h-4 text-amber-700" />
                    <span>{t.similarFoundHeading}</span>
                  </p>
                </div>
                <div className="divide-y divide-amber-200/80">
                  {similarSuggestions.map(({ letter: s, reasons, isExactNumberMatch }) => (
                    <div
                      key={s.id}
                      className="py-2.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-semibold text-slate-900">
                            {s.letterNumber}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className="font-medium text-slate-800">{s.sender}</span>
                          <span aria-hidden="true" className="text-slate-400">·</span>
                          <span className={isExactNumberMatch ? 'font-bold text-rose-700' : 'text-amber-800 font-medium'}>
                            {reasons.join(', ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 truncate">{s.subject}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleApplySuggestion(s)}
                        className="px-3 py-1.5 bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.useThisInfo}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-3 border-t border-slate-100">
              <p className="text-xs text-slate-600">{t.checkmarkEntryHint}</p>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isSaving ? t.savingLabel : t.addLetterButton}</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Officer's Letters List */}
      <section className="flex-1 bg-white border border-teal-200/80 rounded-2xl overflow-hidden flex flex-col">
        <div className="p-5 bg-teal-50/50 border-b border-teal-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-lg">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === 'all' ? 'bg-teal-800 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.filterAll} ({counts.total})
            </button>
            {LETTER_STATUSES.map((st) => {
              const count =
                st === 'ක්‍රියා කිරීමට ඇති'
                  ? counts.pending
                  : st === 'ක්‍රියා කරමින් පවතී'
                  ? counts.inProgress
                  : counts.completed;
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

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchOfficerPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>
        </div>

        {filteredLetters.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">
              {myLetters.length === 0 ? t.noLettersEnteredYet : t.noMatchingLetters}
            </p>
            <p className="text-xs text-slate-500">{t.emptyFormHint}</p>
          </div>
        ) : (
          <>
            {/* Mobile-Friendly Card Layout */}
            <div className="md:hidden divide-y divide-slate-200/80">
              {filteredLetters.map((letter) => {
                const days = calculateDaysSinceReceived(letter.receivedDate);
                const style = STATUS_STYLES[letter.status];
                return (
                  <div key={letter.id} className={`p-4 space-y-3 ${style.rowTintClass}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-slate-900 break-all">
                          {letter.letterNumber}
                        </div>
                        {letter.receivedMedium && (
                          <div className="text-[11px] font-medium text-teal-800 mt-0.5">
                            {getMediumLabel(letter.receivedMedium, lang)}
                          </div>
                        )}
                      </div>
                      <span
                        className={`inline-block font-mono text-xs font-bold px-2.5 py-1 rounded-md border shrink-0 tabular-nums ${
                          letter.status === 'වැඩ අවසන්'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : days >= 7
                            ? 'bg-rose-100 text-rose-900 border-rose-300'
                            : 'bg-white text-slate-900 border-slate-300'
                        }`}
                      >
                        {t.daysLabel(days)}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {letter.sender}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{letter.subject}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                      <span>
                        {t.colLetterDate}: <strong className="text-slate-800">{letter.letterDate}</strong>
                      </span>
                      <span>
                        {t.colReceivedDate}: <strong className="text-slate-800">{letter.receivedDate}</strong>
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70">
                      <StatusChecklistCell
                        letterId={letter.id}
                        currentStatus={letter.status}
                        fileNumber={letter.fileNumber}
                        replySentDate={letter.replySentDate}
                        onChangeStatus={onUpdateLetterStatus}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-teal-50/70 border-b border-teal-100 text-xs font-semibold text-teal-950">
                    <th className="py-3 px-4 whitespace-nowrap">{t.colDaysElapsed}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.colStatusMark}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.colLetterNumber}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.colReceivedMedium}</th>
                    <th className="py-3 px-4">{t.colSender}</th>
                    <th className="py-3 px-4">{t.colSubject}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.colLetterDate}</th>
                    <th className="py-3 px-4 whitespace-nowrap">{t.colReceivedDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 text-sm">
                  {filteredLetters.map((letter) => {
                    const days = calculateDaysSinceReceived(letter.receivedDate);
                    const style = STATUS_STYLES[letter.status];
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

                        <td className="py-3.5 px-4 align-top">
                          <StatusChecklistCell
                            letterId={letter.id}
                            currentStatus={letter.status}
                            fileNumber={letter.fileNumber}
                            replySentDate={letter.replySentDate}
                            onChangeStatus={onUpdateLetterStatus}
                          />
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {letter.letterNumber}
                        </td>

                        <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                          {letter.receivedMedium ? getMediumLabel(letter.receivedMedium, lang) : '-'}
                        </td>

                        <td className="py-3.5 px-4 text-slate-800 font-medium max-w-[240px]">
                          {letter.sender}
                        </td>

                        <td className="py-3.5 px-4 text-slate-700 max-w-[320px]">
                          {letter.subject}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {letter.letterDate}
                        </td>

                        <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {letter.receivedDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </main>
  );
};
