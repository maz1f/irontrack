import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarCheck,
  Copy,
  Layers,
  Link2,
  List,
  Pencil,
  Trash2,
  Unlink2,
  Weight,
  X,
} from 'lucide-react';
import { WorkoutRecord } from '../types';
import { isValidSheetsUrl } from '../utils/sheets';
import { useBackHandler } from '../utils/useBackHandler';
import {
  calcWorkoutStats,
  copyTextToClipboard,
  formatDateRu,
  formatDuration,
  formatSetPartsInline,
  formatWorkoutForClipboard,
  normalizeSetParts,
} from '../utils/workout';
import { NumberInput } from './NumberInput';

interface HistoryViewProps {
  history: WorkoutRecord[];
  sheetsUrl: string;
  resetKey: number;
  onGoWorkout: () => void;
  onLoadDemo: () => void;
  onRepeatWorkout: (h: WorkoutRecord) => void;
  onUpdateRecord: (record: WorkoutRecord, syncToSheets: boolean) => void;
  onDeleteRecord: (id: string, deleteFromSheets: boolean) => void;
  onToast: (msg: string) => void;
}

export function HistoryView({
  history,
  sheetsUrl,
  resetKey,
  onGoWorkout,
  onLoadDemo,
  onRepeatWorkout,
  onUpdateRecord,
  onDeleteRecord,
  onToast,
}: HistoryViewProps) {
  const [selected, setSelected] = useState<WorkoutRecord | null>(null);
  const [editing, setEditing] = useState<WorkoutRecord | null>(null);
  const [confirmDel, setConfirmDel] = useState<WorkoutRecord | null>(null);
  const [syncOnEdit, setSyncOnEdit] = useState(true);
  const hasSheets = isValidSheetsUrl(sheetsUrl);

  useEffect(() => {
    setSelected(null);
    setEditing(null);
    setConfirmDel(null);
  }, [resetKey]);

  useBackHandler(!!selected, () => setSelected(null));
  useBackHandler(!!editing, () => setEditing(null));
  useBackHandler(!!confirmDel, () => setConfirmDel(null));

  const handleCopy = async (h: WorkoutRecord) => {
    const ok = await copyTextToClipboard(formatWorkoutForClipboard(h));
    onToast(ok ? 'Отчёт скопирован в буфер!' : 'Не удалось скопировать');
  };

  const openEdit = (h: WorkoutRecord) => {
    setEditing(JSON.parse(JSON.stringify(h)));
    setSyncOnEdit(true);
    setSelected(null);
  };

  const saveEdit = () => {
    if (!editing) return;
    for (const ex of editing.exercises) {
      for (const s of ex.sets) {
        const parts = normalizeSetParts(s);
        for (const p of parts) {
          if (p.weight === null || p.reps === null) {
            onToast('Заполните вес и повторения во всех подходах');
            return;
          }
        }
      }
    }
    const updated: WorkoutRecord = {
      ...editing,
      name: editing.name.trim() || 'Тренировка',
      note: (editing.note || '').trim(),
      stats: calcWorkoutStats(editing.exercises),
    };
    onUpdateRecord(updated, hasSheets && syncOnEdit);
    setEditing(null);
  };

  const addSubPart = (ei: number, si: number) => {
    if (!editing) return;
    const next = [...editing.exercises];
    const sets = [...next[ei].sets];
    const parts = normalizeSetParts(sets[si]);
    const last = parts[parts.length - 1] || { weight: 0, reps: 10 };
    const nextParts = [...parts, { weight: last.weight, reps: last.reps }];
    sets[si] = { ...sets[si], drops: nextParts, weight: nextParts[0].weight, reps: nextParts[0].reps };
    next[ei] = { ...next[ei], sets };
    setEditing({ ...editing, exercises: next });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold">История тренировок</h2>
          <p className="text-xs text-slate-500 dark:text-tg-muted">Завершённые сессии: {history.length}</p>
        </div>
        {history.length === 0 && (
          <button
            type="button"
            onClick={onLoadDemo}
            className="px-3 py-1.5 rounded-xl bg-sky-500/15 text-sky-600 dark:text-tg-accent text-xs font-semibold hover:bg-sky-500/25 transition"
          >
            Демо-данные
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center mx-auto">
            <CalendarCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold">Пока нет завершённых тренировок</p>
            <p className="text-xs text-slate-500 dark:text-tg-muted mt-1">
              Отметьте подходы во вкладке «Тренировка» и нажмите «Завершить».
            </p>
          </div>
          <button
            type="button"
            onClick={onGoWorkout}
            className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold"
          >
            К тренировке
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {history.map((h) => (
            <div
              key={h.id}
              className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border hover:border-sky-500 p-4 transition flex items-start justify-between gap-2"
            >
              <button type="button" onClick={() => setSelected(h)} className="flex-1 min-w-0 text-left space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold truncate">{h.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-tg-muted mt-0.5">{formatDateRu(h.date)}</p>
                  </div>
                  <span className="text-xs font-semibold text-sky-500 tabular-nums shrink-0">
                    {formatDuration(h.durationSec)}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Layers className="w-3.5 h-3.5 text-slate-400" />
                    {h.stats?.doneSets || 0} сет.
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Weight className="w-3.5 h-3.5 text-slate-400" />
                    {(h.stats?.volume || 0).toLocaleString('ru-RU')} кг
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <List className="w-3.5 h-3.5 text-slate-400" />
                    {h.exercises.length} упр.
                  </span>
                </div>
              </button>
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(h)}
                  title="Редактировать"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-tg-card2 hover:bg-amber-500/15 hover:text-amber-500 text-slate-500 dark:text-tg-muted transition"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopy(h)}
                  title="Скопировать отчёт"
                  className="p-2 rounded-xl bg-slate-100 dark:bg-tg-card2 hover:bg-sky-500/15 hover:text-sky-500 text-slate-500 dark:text-tg-muted transition"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="w-full sm:max-w-md max-h-[85dvh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  title="Назад"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h3 className="text-base font-bold truncate">{selected.name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-tg-muted">
                    {formatDateRu(selected.date)} · {formatDuration(selected.durationSec)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              {selected.note && (
                <div className="p-3 rounded-xl bg-sky-500/10 text-xs text-slate-700 dark:text-slate-200">
                  {selected.note}
                </div>
              )}
              {selected.exercises.map((ex, ei) => {
                let wi = 0;
                let ri = 0;
                return (
                  <div
                    key={`${ex.name}_${ei}`}
                    className="rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-bold">{ex.name}</div>
                      {ex.weightMode === 'per_hand' && (
                        <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-500 text-[10px] font-semibold shrink-0">
                          1 рука ×2
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ex.sets.map((s, si) => {
                        const tag = s.warmup ? `Р${++wi}` : `#${++ri}`;
                        return (
                          <span
                            key={si}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold tabular-nums ${
                              s.warmup
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400'
                                : 'bg-white dark:bg-tg-card border-slate-200 dark:border-tg-border'
                            }`}
                          >
                            {tag}: {formatSetPartsInline(s)}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200 dark:border-tg-border flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setConfirmDel(selected);
                  setSelected(null);
                }}
                className="p-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 transition shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => openEdit(selected)}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 hover:bg-amber-500/15 hover:text-amber-500 transition shrink-0"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleCopy(selected)}
                className="p-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 hover:bg-sky-500/15 hover:text-sky-500 transition shrink-0"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onRepeatWorkout(selected);
                  setSelected(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold transition"
              >
                Повторить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDel && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setConfirmDel(null)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/15 text-red-500 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold leading-tight">Удалить тренировку?</h3>
                <p className="text-xs text-slate-500 dark:text-tg-muted mt-1">
                  {confirmDel.name} · {formatDateRu(confirmDel.date)}
                </p>
              </div>
            </div>
            {hasSheets ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Удалить запись также из <b>Google Таблицы</b> или только с этого устройства?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecord(confirmDel.id, true);
                    setConfirmDel(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold"
                >
                  Удалить везде (и из таблицы)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecord(confirmDel.id, false);
                    setConfirmDel(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold"
                >
                  Только с устройства
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDel(null)}
                  className="w-full py-2 text-xs font-semibold text-slate-500"
                >
                  Отмена
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDel(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold"
                >
                  Отмена
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecord(confirmDel.id, false);
                    setConfirmDel(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-bold"
                >
                  Удалить
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit History Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full sm:max-w-md max-h-[85dvh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  title="Назад"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2 shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h3 className="text-base font-bold truncate">Редактировать</h3>
                  <p className="text-[11px] text-slate-500 dark:text-tg-muted">{formatDateRu(editing.date)}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={saveEdit}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold shrink-0"
              >
                Сохранить
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm font-semibold"
              />
              <textarea
                rows={2}
                value={editing.note || ''}
                onChange={(e) => setEditing({ ...editing, note: e.target.value })}
                placeholder="Заметка (необязательно)"
                className="w-full px-3 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs resize-none"
              />
              {editing.exercises.map((ex, ei) => (
                <div
                  key={`${ex.name}_${ei}`}
                  className="rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold truncate">{ex.name}</div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...editing.exercises];
                        next[ei] = { ...ex, weightMode: ex.weightMode === 'per_hand' ? 'total' : 'per_hand' };
                        setEditing({ ...editing, exercises: next });
                      }}
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${
                        ex.weightMode === 'per_hand'
                          ? 'bg-violet-500/15 border-violet-500/40 text-violet-500'
                          : 'bg-white dark:bg-tg-card border-slate-200 dark:border-tg-border text-slate-500'
                      }`}
                    >
                      {ex.weightMode === 'per_hand' ? '1 рука' : 'Общий'}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {ex.sets.map((s, si) => {
                      const parts = normalizeSetParts(s);
                      return (
                        <div
                          key={si}
                          className={`space-y-1 p-1.5 rounded-lg bg-white dark:bg-tg-card border ${
                            s.warmup ? 'border-amber-500/40' : 'border-slate-200 dark:border-tg-border'
                          }`}
                        >
                          {parts.map((p, pi) => (
                            <div key={pi} className="grid grid-cols-12 gap-1.5 items-center">
                              <div className="col-span-2 flex items-center justify-center">
                                {pi === 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...editing.exercises];
                                      const sets = [...next[ei].sets];
                                      sets[si] = { ...sets[si], warmup: !sets[si].warmup };
                                      next[ei] = { ...next[ei], sets };
                                      setEditing({ ...editing, exercises: next });
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                      s.warmup
                                        ? 'bg-amber-500/20 text-amber-500'
                                        : 'bg-slate-100 dark:bg-tg-card2 text-slate-500'
                                    }`}
                                  >
                                    {s.warmup ? 'Р' : si + 1}
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-sky-500 font-bold">+</span>
                                )}
                              </div>
                              <NumberInput
                                inputMode="decimal"
                                step="0.5"
                                min={0}
                                value={p.weight}
                                onChangeValue={(val) => {
                                  const next = [...editing.exercises];
                                  const sets = [...next[ei].sets];
                                  const cur = { ...sets[si] };
                                  if (parts.length > 1) {
                                    const drops = parts.map((pt, idx) => (idx === pi ? { ...pt, weight: val } : pt));
                                    cur.drops = drops;
                                    cur.weight = drops[0].weight;
                                  } else {
                                    cur.weight = val;
                                  }
                                  sets[si] = cur;
                                  next[ei] = { ...next[ei], sets };
                                  setEditing({ ...editing, exercises: next });
                                }}
                                placeholder="кг"
                                className={`col-span-4 text-center py-1 rounded-lg bg-slate-50 dark:bg-tg-bg border text-xs font-semibold tabular-nums ${
                                  p.weight === null
                                    ? 'border-red-400 focus:ring-red-400/50'
                                    : 'border-slate-200 dark:border-tg-border'
                                }`}
                              />
                              <NumberInput
                                inputMode="numeric"
                                step="1"
                                min={0}
                                value={p.reps}
                                onChangeValue={(val) => {
                                  const next = [...editing.exercises];
                                  const sets = [...next[ei].sets];
                                  const cur = { ...sets[si] };
                                  if (parts.length > 1) {
                                    const drops = parts.map((pt, idx) => (idx === pi ? { ...pt, reps: val } : pt));
                                    cur.drops = drops;
                                    cur.reps = drops[0].reps;
                                  } else {
                                    cur.reps = val;
                                  }
                                  sets[si] = cur;
                                  next[ei] = { ...next[ei], sets };
                                  setEditing({ ...editing, exercises: next });
                                }}
                                placeholder="повт."
                                className={`col-span-3 text-center py-1 rounded-lg bg-slate-50 dark:bg-tg-bg border text-xs font-semibold tabular-nums ${
                                  p.reps === null
                                    ? 'border-red-400 focus:ring-red-400/50'
                                    : 'border-slate-200 dark:border-tg-border'
                                }`}
                              />
                              <div className="col-span-3 flex justify-end gap-0.5">
                                {pi === 0 ? (
                                  <>
                                    <button
                                      type="button"
                                      title="Добавить часть (дроп-сет) в этот подход"
                                      onClick={() => addSubPart(ei, si)}
                                      className="p-1 text-slate-400 hover:text-sky-500"
                                    >
                                      <Link2 className="w-3.5 h-3.5" />
                                    </button>
                                    {ex.sets.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const next = [...editing.exercises];
                                          next[ei] = { ...next[ei], sets: next[ei].sets.filter((_, idx) => idx !== si) };
                                          setEditing({ ...editing, exercises: next });
                                        }}
                                        className="p-1 text-slate-400 hover:text-red-500"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </>
                                ) : (
                                  <div className="flex items-center gap-0.5">
                                    <button
                                      type="button"
                                      title="Убрать часть"
                                      onClick={() => {
                                        const next = [...editing.exercises];
                                        const sets = [...next[ei].sets];
                                        const remaining = parts.filter((_, idx) => idx !== pi);
                                        if (remaining.length <= 1) {
                                          sets[si] = {
                                            weight: remaining[0].weight,
                                            reps: remaining[0].reps,
                                            done: true,
                                            warmup: !!sets[si].warmup,
                                          };
                                        } else {
                                          sets[si] = {
                                            ...sets[si],
                                            drops: remaining,
                                            weight: remaining[0].weight,
                                            reps: remaining[0].reps,
                                          };
                                        }
                                        next[ei] = { ...next[ei], sets };
                                        setEditing({ ...editing, exercises: next });
                                      }}
                                      className="p-1 text-slate-400 hover:text-red-500"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                    {parts.length > 1 && pi === parts.length - 1 && (
                                      <button
                                        type="button"
                                        title="Разъединить в отдельные подходы"
                                        onClick={() => {
                                          const next = [...editing.exercises];
                                          const sets = [...next[ei].sets];
                                          const split = parts.map((pt) => ({
                                            weight: pt.weight,
                                            reps: pt.reps,
                                            done: true,
                                            warmup: !!sets[si].warmup,
                                          }));
                                          sets.splice(si, 1, ...split);
                                          next[ei] = { ...next[ei], sets };
                                          setEditing({ ...editing, exercises: next });
                                        }}
                                        className="p-1 text-slate-400 hover:text-sky-500"
                                      >
                                        <Unlink2 className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...editing.exercises];
                      const last = ex.sets[ex.sets.length - 1] || { weight: 0, reps: 10 };
                      next[ei] = {
                        ...ex,
                        sets: [...ex.sets, { weight: last.weight, reps: last.reps, done: true, warmup: false }],
                      };
                      setEditing({ ...editing, exercises: next });
                    }}
                    className="w-full py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-tg-border text-[11px] font-semibold text-sky-500 hover:bg-sky-500/10"
                  >
                    + Подход
                  </button>
                </div>
              ))}
              {hasSheets ? (
                <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs cursor-pointer">
                  <span className="font-medium text-emerald-700 dark:text-emerald-300">
                    Обновить запись в Google Таблице
                  </span>
                  <input
                    type="checkbox"
                    checked={syncOnEdit}
                    onChange={(e) => setSyncOnEdit(e.target.checked)}
                    className="rounded accent-emerald-500 w-4 h-4"
                  />
                </label>
              ) : (
                <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg text-[11px] text-slate-500 dark:text-tg-muted">
                  Чтобы обновлять тренировки в Google Таблице, укажите URL скрипта в иконке таблицы вверху экрана.
                </div>
              )}
            </div>
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200 dark:border-tg-border flex gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={saveEdit}
                className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
