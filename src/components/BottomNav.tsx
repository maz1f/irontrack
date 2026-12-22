import { Flame, History, LayoutList, TrendingUp } from 'lucide-react';
import { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const ITEMS: Array<{ id: TabId; label: string; Icon: typeof Flame }> = [
  { id: 'workout', label: 'Тренировка', Icon: Flame },
  { id: 'templates', label: 'Программы', Icon: LayoutList },
  { id: 'history', label: 'История', Icon: History },
  { id: 'progress', label: 'Прогресс', Icon: TrendingUp },
];

export function BottomNav({ activeTab, onSelect }: BottomNavProps) {
  return (
    <nav className="shrink-0 z-30 bg-white dark:bg-tg-card border-t border-slate-200 dark:border-tg-border nav-safe-pb">
      <div className="grid grid-cols-4 h-14 pt-1">
        {ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                active
                  ? 'text-sky-500 dark:text-tg-accent'
                  : 'text-slate-400 dark:text-tg-muted'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
