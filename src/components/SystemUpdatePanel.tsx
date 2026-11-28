import React from 'react';
import { CheckCircle2, Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { SystemRelease } from '../types';
import { formatDateTimeForLanguage, useLanguage } from '../utils/i18n';
import { SYSTEM_RELEASE_VERSION } from '../version';

interface SystemUpdatePanelProps {
  variant: 'card' | 'bar';
  updateAvailable: boolean;
  isCheckingUpdates: boolean;
  isCloudConnected: boolean;
  cloudRelease: SystemRelease | null;
  lastCheckedAt: string | null;
  onRequestUpdate: () => void;
}

export const SystemUpdatePanel: React.FC<SystemUpdatePanelProps> = ({
  variant,
  updateAvailable,
  isCheckingUpdates,
  isCloudConnected,
  cloudRelease,
  lastCheckedAt,
  onRequestUpdate,
}) => {
  const { lang, t } = useLanguage();

  const latestKnownVersion =
    cloudRelease?.releaseVersion && cloudRelease.releaseVersion !== SYSTEM_RELEASE_VERSION
      ? cloudRelease.releaseVersion
      : SYSTEM_RELEASE_VERSION;

  if (variant === 'bar') {
    return (
      <section
        className={`rounded-2xl border px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 transition-colors ${
          updateAvailable
            ? 'bg-indigo-50/95 backdrop-blur-xs border-indigo-300 text-indigo-950'
            : 'bg-white/95 backdrop-blur-xs border-teal-200/80 text-slate-900'
        }`}
      >
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-bold flex items-center gap-1.5">
              {updateAvailable ? (
                <Download className="w-4 h-4 text-indigo-700 shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              )}
              <span>{t.sysUpdateTitle}</span>
            </h2>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${
                updateAvailable
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}
            >
              {updateAvailable ? t.sysUpdateAvailableBadge : t.sysUpdateUpToDateBadge}
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              v{SYSTEM_RELEASE_VERSION}
            </span>
          </div>
          <p className="text-xs text-slate-600">{t.sysUpdateLegacyCompatNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {lastCheckedAt && (
            <span className="text-[11px] text-slate-500 tabular-nums">
              {t.sysUpdateLastSyncedLabel} {formatDateTimeForLanguage(lastCheckedAt, lang)}
            </span>
          )}
          <button
            type="button"
            onClick={onRequestUpdate}
            disabled={isCheckingUpdates}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              updateAvailable
                ? 'bg-indigo-700 hover:bg-indigo-800 text-white'
                : 'bg-teal-700 hover:bg-teal-800 text-white'
            } disabled:bg-slate-400`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
            <span>{isCheckingUpdates ? t.sysUpdateApplyingBtn : t.sysUpdateRequestBtn}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      className={`w-full max-w-md rounded-2xl border overflow-hidden shadow-xs transition-colors ${
        updateAvailable
          ? 'bg-indigo-50/95 backdrop-blur-xs border-indigo-300'
          : 'bg-white/95 backdrop-blur-xs border-slate-200'
      }`}
    >
      <div
        className={`px-5 py-3.5 border-b flex items-center justify-between gap-2 ${
          updateAvailable
            ? 'bg-indigo-100/80 border-indigo-200'
            : 'bg-slate-50/90 border-slate-200'
        }`}
      >
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          {updateAvailable ? (
            <Download className="w-4 h-4 text-indigo-700 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <span>{t.sysUpdateTitle}</span>
        </h3>
        <span
          className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border whitespace-nowrap ${
            updateAvailable
              ? 'bg-indigo-700 text-white border-indigo-700'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
          }`}
        >
          {updateAvailable ? t.sysUpdateAvailableBadge : t.sysUpdateUpToDateBadge}
        </span>
      </div>

      <div className="p-5 space-y-3.5">
        <p className="text-xs text-slate-600 leading-relaxed">{t.sysUpdateSubtitle}</p>

        <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
          <div>
            <span className="block text-slate-500">{t.sysUpdateCurrentVersion}</span>
            <strong className="font-mono text-slate-900">v{SYSTEM_RELEASE_VERSION}</strong>
          </div>
          <div>
            <span className="block text-slate-500">{t.sysUpdateLatestVersion}</span>
            <strong className="font-mono text-indigo-900">v{latestKnownVersion}</strong>
          </div>
        </div>

        <p className="text-[11px] text-teal-800 font-medium">{t.sysUpdateLegacyCompatNote}</p>

        <button
          type="button"
          onClick={onRequestUpdate}
          disabled={isCheckingUpdates}
          className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            updateAvailable
              ? 'bg-indigo-700 hover:bg-indigo-800 text-white'
              : 'bg-slate-900 hover:bg-slate-800 text-white'
          } disabled:bg-slate-400`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
          <span>{isCheckingUpdates ? t.sysUpdateApplyingBtn : t.sysUpdateRequestBtn}</span>
        </button>

        {(!isCloudConnected || lastCheckedAt) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
            {lastCheckedAt ? (
              <span className="tabular-nums">
                {t.sysUpdateLastSyncedLabel} {formatDateTimeForLanguage(lastCheckedAt, lang)}
              </span>
            ) : (
              <span />
            )}
          </div>
        )}
      </div>
    </section>
  );
};
