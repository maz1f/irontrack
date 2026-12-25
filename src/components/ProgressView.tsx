import { useMemo, useState } from 'react';
import { Download, LineChart as LineChartIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ThemeMode, WorkoutRecord, WorkoutTemplate } from '../types';
import { getExercisePR, getSetMaxWeight } from '../utils/workout';

interface ProgressViewProps {
  history: WorkoutRecord[];
  templates: WorkoutTemplate[];
  theme: ThemeMode;
  onLoadDemo: () => void;
  onToast: (msg: string) => void;
}

export function ProgressView({ history, templates, theme, onLoadDemo, onToast }: ProgressViewProps) {
  const performedNames = useMemo(
    () => Array.from(new Set(history.flatMap((h) => h.exercises.map((ex) => ex.name)))),
    [history]
  );
  const [selectedEx, setSelectedEx] = useState<string>('');
  const activeEx = performedNames.includes(selectedEx) ? selectedEx : performedNames[0] || '';

  const totalVolume = useMemo(
    () => history.reduce((sum, h) => sum + (h.stats?.volume || 0), 0),
    [history]
  );
  const currentPR = activeEx ? getExercisePR(history, activeEx) : 0;

  const weightData = useMemo(() => {
    const chrono = [...history].reverse();
    return chrono
      .map((h) => {
        const ex = h.exercises.find((x) => x.name === activeEx);
        if (!ex) return null;
        const work = ex.sets.filter((s) => !s.warmup);
        const pool = work.length > 0 ? work : ex.sets;
        return {
          date: new Date(h.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
          weight: Math.max(0, ...pool.map((s) => getSetMaxWeight(s))),
        };
      })
      .filter((x): x is { date: string; weight: number } => x !== null);
  }, [history, activeEx]);

  const volumeData = useMemo(
    () =>
      [...history]
        .reverse()
        .slice(-10)
        .map((h) => ({
          date: new Date(h.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }),
          volume: h.stats?.volume || 0,
        })),
    [history]
  );

  const axisColor = theme === 'dark' ? '#94a3b8' : '#475569';
  const gridColor = theme === 'dark' ? 'rgba(148,163,184,0.14)' : 'rgba(15,23,42,0.08)';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#131c31' : '#ffffff',
    border: `1px solid ${theme === 'dark' ? '#24324d' : '#e2e8f0'}`,
    borderRadius: '12px',
    color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
    fontSize: '11px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
  };
  const tooltipLabelStyle = { color: axisColor, fontWeight: 600, marginBottom: 2 };
  const tooltipItemStyle = { color: theme === 'dark' ? '#f1f5f9' : '#0f172a', padding: 0 };

  const handleExportJson = () => {
    try {
      const payload = JSON.stringify({ history, templates }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'irontrack-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      onToast('Резервная копия экспортирована');
    } catch {
      onToast('Не удалось экспортировать файл');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold">Прогресс и аналитика</h2>
          <p className="text-xs text-slate-500 dark:text-tg-muted">Динамика весов и тоннажа</p>
        </div>
        <button
          type="button"
          onClick={handleExportJson}
          className="px-3 py-1.5 rounded-xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border text-xs font-semibold flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> JSON
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-3">
          <div className="text-[10px] text-slate-500 dark:text-tg-muted">Тренировок</div>
          <div className="text-lg font-extrabold tabular-nums mt-0.5">{history.length}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-3">
          <div className="text-[10px] text-slate-500 dark:text-tg-muted">Общий тоннаж</div>
          <div className="text-sm font-extrabold tabular-nums mt-1">{totalVolume.toLocaleString('ru-RU')} кг</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-3">
          <div className="text-[10px] text-slate-500 dark:text-tg-muted">PR (выбр.)</div>
          <div className="text-lg font-extrabold tabular-nums text-amber-500 mt-0.5">{currentPR} кг</div>
        </div>
      </div>

      {performedNames.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-8 text-center space-y-3">
          <LineChartIcon className="w-8 h-8 mx-auto text-slate-400 dark:text-tg-muted" />
          <p className="text-sm font-bold">Недостаточно данных для графиков</p>
          <p className="text-xs text-slate-500 dark:text-tg-muted">Завершите первую тренировку или загрузите демо-набор.</p>
          <button type="button" onClick={onLoadDemo} className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold">
            Загрузить демо-данные
          </button>
        </div>
      ) : (
        <>
          <div className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-4 space-y-3 min-w-0 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">Упражнение</span>
              <select
                value={activeEx}
                onChange={(e) => setSelectedEx(e.target.value)}
                className="max-w-[65%] px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs font-semibold"
              >
                {performedNames.map((nm) => (
                  <option key={nm} value={nm}>
                    {nm}
                  </option>
                ))}
              </select>
            </div>
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weightData}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 10 }} minTickGap={24} />
                  <YAxis tick={{ fill: axisColor, fontSize: 10 }} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={tooltipItemStyle}
                    formatter={(value) => `${Number(value).toLocaleString('ru-RU')} кг`}
                    cursor={{ stroke: gridColor, strokeWidth: 1 }}
                  />
                  <Line type="monotone" dataKey="weight" name="Макс. вес" stroke="#2ea6ff" strokeWidth={2.5} dot={{ r: 4, fill: '#2ea6ff' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-4 space-y-2 min-w-0 overflow-hidden">
            <div className="text-xs font-bold">Тоннаж по тренировкам (кг)</div>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={volumeData}>
                  <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: axisColor, fontSize: 10 }} minTickGap={24} />
                  <YAxis tick={{ fill: axisColor, fontSize: 10 }} />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    labelStyle={tooltipLabelStyle}
                    itemStyle={tooltipItemStyle}
                    formatter={(value) => `${Number(value).toLocaleString('ru-RU')} кг`}
                    cursor={{ fill: gridColor }}
                  />
                  <Bar dataKey="volume" name="Тоннаж" fill="#22c55e" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
