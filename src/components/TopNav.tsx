import { Info, Moon, Settings, Sun } from 'lucide-react';
import { PageRoute } from '../types';

interface TopNavProps {
  route: PageRoute;
  theme: 'dark' | 'light';
  onGoHome: () => void;
  onGoSimulations: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export function TopNav({
  route,
  theme,
  onGoHome,
  onGoSimulations,
  onToggleTheme,
  onOpenSettings,
  onOpenAbout,
}: TopNavProps) {
  return (
    <header className="relative z-30 flex items-center justify-between gap-6 px-6 md:px-10 h-16 shrink-0 border-b border-slate-900/10 dark:border-white/10 bg-white/70 dark:bg-[#050811]/70 backdrop-blur-md">
      <button
        type="button"
        onClick={onGoHome}
        className="font-display text-lg md:text-xl font-bold tracking-[0.14em] text-slate-900 dark:text-white hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-sm"
      >
        COSMIC LAB
      </button>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {route !== 'simulations' && (
          <button
            type="button"
            onClick={onGoSimulations}
            className="hidden sm:inline-flex items-center px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-md"
          >
            Simulations
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <Settings className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenAbout}
          aria-label="About Cosmic Lab"
          title="About"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-900/10 dark:border-white/12 bg-white/70 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 hover:text-cyan-600 dark:hover:text-cyan-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
