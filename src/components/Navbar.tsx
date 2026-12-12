import React from 'react';
import { Volume2, VolumeX, BarChart2, ShieldCheck, Sun, Moon, Monitor, Lock, LogOut } from 'lucide-react';
import { sounds } from '../utils/audio.ts';

interface NavbarProps {
  viewMode: 'survey' | 'presenter';
  onToggleView: (mode: 'survey' | 'presenter') => void;
  theme: 'light' | 'dark' | 'projector';
  onCycleTheme: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
  onLogoutAdmin: () => void;
  totalSubmissions?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  viewMode,
  onToggleView,
  theme,
  onCycleTheme,
  isMuted,
  onToggleMute,
  isAdmin,
  onOpenAdminLogin,
  onLogoutAdmin,
  totalSubmissions = 0,
}) => {
  return (
    <header className="w-full border-b border-[#EAEAEA] dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 transition-colors">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-2 h-2 rounded-full bg-[#059669]" />
          <span className="text-sm font-semibold tracking-tight text-[#111827] dark:text-slate-100 whitespace-nowrap">
            Halal &amp; Tourist Pricing
          </span>
          {isAdmin && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800/60">
              <ShieldCheck className="w-3 h-3" />
              <span>Admin</span>
            </span>
          )}
        </div>

        {isAdmin ? (
          <div className="flex items-center gap-1 p-0.5 bg-gray-100 dark:bg-slate-800 rounded-lg border border-gray-200/80 dark:border-slate-700">
            <button
              type="button"
              onClick={() => onToggleView('survey')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                viewMode === 'survey'
                  ? 'bg-white dark:bg-slate-700 text-gray-900 dark:text-white shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Survey
            </button>
            <button
              type="button"
              onClick={() => onToggleView('presenter')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                viewMode === 'presenter'
                  ? 'bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Live Results</span>
              {totalSubmissions > 0 && (
                <span className="font-mono text-[10px] px-1 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-semibold">
                  {totalSubmissions}
                </span>
              )}
            </button>
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              onToggleMute();
              sounds.playSelect();
            }}
            title={isMuted ? 'Unmute sounds' : 'Mute sounds'}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-rose-500" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            title={`Mode: ${theme}`}
            aria-label="Toggle theme"
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'light' && <Sun className="w-4 h-4 text-amber-500" />}
            {theme === 'dark' && <Moon className="w-4 h-4 text-indigo-400" />}
            {theme === 'projector' && <Monitor className="w-4 h-4 text-emerald-500" />}
          </button>

          {isAdmin ? (
            <button
              type="button"
              onClick={onLogoutAdmin}
              title="Exit Presenter Mode"
              aria-label="Exit Presenter Mode"
              className="p-1.5 rounded-md text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdminLogin}
              title="Presenter Login"
              aria-label="Presenter Login"
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
