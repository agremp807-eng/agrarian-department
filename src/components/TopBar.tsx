import React from 'react';
import { Cloud, Globe, LogOut, RefreshCw } from 'lucide-react';
import { Account } from '../types';
import { LANGUAGE_OPTIONS, useLanguage } from '../utils/i18n';

interface TopBarProps {
  currentAccount: Account | null;
  isCloudConnected: boolean;
  isSyncing: boolean;
  isCheckingUpdates?: boolean;
  firebaseEmail: string | null;
  onConnectCloud: () => void;
  onCheckForUpdates?: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentAccount,
  isCloudConnected,
  isSyncing,
  isCheckingUpdates = false,
  firebaseEmail,
  onConnectCloud,
  onCheckForUpdates,
  onLogout,
}) => {
  const { lang, setLang, t } = useLanguage();

  const headerThemeClass = !currentAccount
    ? 'bg-emerald-950 border-emerald-900 text-white'
    : currentAccount.role === 'officer'
    ? 'bg-teal-950 border-teal-900 text-white'
    : 'bg-slate-900 border-slate-800 text-white';

  const subtextClass = !currentAccount
    ? 'text-emerald-200'
    : currentAccount.role === 'officer'
    ? 'text-teal-200'
    : 'text-slate-300';

  return (
    <header className={`${headerThemeClass} border-b w-full transition-colors duration-200 print:hidden`}>
      <div className="w-full px-4 sm:px-6 lg:px-10 min-h-16 py-2 flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1: Single-line Brand Title */}
        <span className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          {t.departmentName}
        </span>

        {/* Zone 2: Clean Contextual Information */}
        <div className={`hidden xl:flex items-center gap-2 text-sm ${subtextClass} truncate`}>
          <span>{t.divisionName}</span>
          {currentAccount ? (
            <>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span className="font-semibold text-white truncate">
                {currentAccount.fullName}
              </span>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span className="opacity-90">
                {currentAccount.role === 'admin' ? t.roleAdminLabel : t.roleOfficerLabel}
              </span>
            </>
          ) : (
            <>
              <span aria-hidden="true" className="opacity-60">·</span>
              <span>{t.systemSubtitle}</span>
            </>
          )}
        </div>

        {/* Zone 3: Language Switcher + Primary Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            className="inline-flex items-center p-0.5 bg-white/10 border border-white/15 rounded-lg shrink-0"
            role="group"
            aria-label={t.languageSwitcherLabel}
          >
            <Globe className="w-3.5 h-3.5 text-white/75 mx-1.5 hidden sm:block shrink-0" />
            {LANGUAGE_OPTIONS.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => setLang(opt.code)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  lang === opt.code
                    ? 'bg-white text-slate-950 shadow-2xs'
                    : 'text-white/85 hover:text-white hover:bg-white/10'
                }`}
              >
                {opt.nativeLabel}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onConnectCloud}
            disabled={isSyncing}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCloudConnected
                ? 'bg-emerald-500/20 text-emerald-100 border-emerald-400/40 hover:bg-emerald-500/30'
                : 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
            }`}
            title={
              isCloudConnected
                ? t.firebaseConnectedTooltip(firebaseEmail || '')
                : t.firebaseDisconnectedTooltip
            }
          >
            {isSyncing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>
              {isSyncing
                ? t.firebaseSyncing
                : isCloudConnected
                ? t.firebaseConnected
                : t.firebaseConnect}
            </span>
          </button>

          {onCheckForUpdates && (
            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={isCheckingUpdates}
              title={t.checkUpdatesTooltip}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
              <span>{isCheckingUpdates ? t.updatingSystem : t.checkUpdatesBtn}</span>
            </button>
          )}

          {currentAccount && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-white/10 border border-white/20 rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.signOut}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
