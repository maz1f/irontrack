import { Dumbbell, Moon, Sheet, Sun } from 'lucide-react';
import { ThemeMode } from '../types';

interface HeaderProps {
  theme: ThemeMode;
  hasSheets: boolean;
  onToggleTheme: () => void;
  onOpenSheets: () => void;
}

export function Header({ theme, hasSheets, onToggleTheme, onOpenSheets }: HeaderProps) {
  return (
    <header className="shrink-0 z-30 bg-white/95 dark:bg-tg-bg/95 backdrop-blur-md border-b border-slate-200 dark:border-tg-border px-4 pb-3 safe-pt-header flex items-center justify-between">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center shadow-lg shadow-sky-500/20 shrink-0">
          <Dumbbell className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <h1 className="text-base font-bold leading-tight tracking-tight truncate">IronTrack</h1>
          <p className="text-[11px] text-slate-500 dark:text-tg-muted truncate">Тренировки А · Б · В</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenSheets}
          title="Google Таблицы"
          className="relative p-2 rounded-xl border border-slate-200 dark:border-tg-border bg-slate-100 dark:bg-tg-card hover:bg-slate-200 dark:hover:bg-tg-card2 transition"
        >
          <Sheet className="w-4 h-4 text-emerald-500" />
          {hasSheets && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-tg-card" />
          )}
        </button>
        <button
          type="button"
          onClick={onToggleTheme}
          title="Сменить тему"
          className="p-2 rounded-xl border border-slate-200 dark:border-tg-border bg-slate-100 dark:bg-tg-card hover:bg-slate-200 dark:hover:bg-tg-card2 transition"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
