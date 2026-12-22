import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Dumbbell,
  Flag,
  Flame,
  GripVertical,
  History,
  Link2,
  Pause,
  Pencil,
  Play,
  Plus,
  PlusCircle,
  Sparkles,
  Trash2,
  Trophy,
  Unlink2,
  X,
} from 'lucide-react';
import { MUSCLE_GROUPS } from '../data/defaults';
import {
  ActiveExercise,
  ActiveWorkout,
  CatalogExercise,
  WorkoutRecord,
  WorkoutSet,
  WorkoutTemplate,
} from '../types';
import { useBackHandler } from '../utils/useBackHandler';
import {
  calcWorkoutStats,
  formatDuration,
  getExercisePR,
  getSetMaxWeight,
  getWorkoutElapsedSec,
  makeId,
  normalizeSetParts,
} from '../utils/workout';
import { NumberInput } from './NumberInput';

interface WorkoutViewProps {
  workout: ActiveWorkout;
  templates: WorkoutTemplate[];
  history: WorkoutRecord[];
  catalog: CatalogExercise[];
  prefillFromLast: boolean;
  resetKey: number;
  onChangeWorkout: (next: ActiveWorkout) => void;
  onSelectTemplate: (tpl: WorkoutTemplate) => void;
  onTogglePrefill: () => void;
  onAddCustomExercise: (ex: CatalogExercise) => void;
  onFinishWorkout: (record: WorkoutRecord, shouldCopy: boolean) => void;
  onToast: (msg: string) => void;
}

export function WorkoutView({
  workout,
  templates,
  history,
  catalog,
  prefillFromLast,
  resetKey,
  onChangeWorkout,
  onSelectTemplate,
  onTogglePrefill,
  onAddCustomExercise,
  onFinishWorkout,
  onToast,
}: WorkoutViewProps) {
  const [elapsedSec, setElapsedSec] = useState(() => getWorkoutElapsedSec(workout));
  const [renaming, setRenaming] = useState(false);
  const [renameVal, setRenameVal] = useState(workout.name);
  const [addingEx, setAddingEx] = useState(false);
  const [exQuery, setExQuery] = useState('');
  const [exGroup, setExGroup] = useState('Все');
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState('Грудь');
  const [finishing, setFinishing] = useState(false);
  const [finishNote, setFinishNote] = useState('');

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRenaming(false);
    setAddingEx(false);
    setFinishing(false);
  }, [resetKey]);

  useBackHandler(renaming, () => setRenaming(false));
  useBackHandler(addingEx, () => setAddingEx(false));
  useBackHandler(finishing, () => setFinishing(false));

  useEffect(() => {
    setElapsedSec(getWorkoutElapsedSec(workout));
    if (!workout.isRunning) return;
    const id = window.setInterval(() => setElapsedSec(getWorkoutElapsedSec(workout)), 1000);
    return () => window.clearInterval(id);
  }, [workout.isRunning, workout.startedAt, workout.pausedElapsedSec, workout.elapsedSec]);

  const stats = calcWorkoutStats(workout.exercises);
  const pct = stats.totalSets ? Math.round((stats.doneSets / stats.totalSets) * 100) : 0;

  const updateExercise = (exId: string, updater: (ex: ActiveExercise) => ActiveExercise) => {
    onChangeWorkout({
      ...workout,
      exercises: workout.exercises.map((ex) => (ex.id === exId ? updater(ex) : ex)),
    });
  };

  const reorderExercises = (from: number, to: number) => {
    if (from === to || from < 0 || to < 0 || from >= workout.exercises.length || to >= workout.exercises.length) return;
    const next = [...workout.exercises];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChangeWorkout({ ...workout, exercises: next });
  };

  const handleToggleTimer = () => {
    if (workout.isRunning) {
      const snap = getWorkoutElapsedSec(workout);
      onChangeWorkout({ ...workout, isRunning: false, startedAt: null, pausedElapsedSec: snap, elapsedSec: snap });
    } else {
      onChangeWorkout({ ...workout, isRunning: true, startedAt: new Date().toISOString() });
    }
  };

  const handleToggleSetDone = (exId: string, setId: string) => {
    let becameDone = false;
    const exercises = workout.exercises.map((ex) => {
      if (ex.id !== exId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          becameDone = !s.done;
          return { ...s, done: !s.done };
        }),
      };
    });
    let nextW: ActiveWorkout = { ...workout, exercises };
    if (becameDone && !workout.isRunning && !workout.startedAt) {
      nextW = {
        ...nextW,
        isRunning: true,
        startedAt: new Date().toISOString(),
        pausedElapsedSec: Number(workout.pausedElapsedSec ?? workout.elapsedSec) || 0,
      };
    }
    onChangeWorkout(nextW);
  };

  const handleUpdatePart = (
    exId: string,
    setId: string,
    pIdx: number,
    field: 'weight' | 'reps',
    val: number | null
  ) => {
    updateExercise(exId, (ex) => ({
      ...ex,
      sets: ex.sets.map((s) => {
        if (s.id !== setId) return s;
        const parts = normalizeSetParts(s);
        if (parts.length > 1) {
          const drops = parts.map((p, i) => (i === pIdx ? { ...p, [field]: val } : p));
          return { ...s, drops, weight: drops[0].weight, reps: drops[0].reps };
        }
        return { ...s, [field]: val };
      }),
    }));
  };

  const handleAddSubPart = (exId: string, setId: string) => {
    updateExercise(exId, (cur) => ({
      ...cur,
      sets: cur.sets.map((st) => {
        if (st.id !== setId) return st;
        const parts = normalizeSetParts(st);
        const last = parts[parts.length - 1] || { weight: 0, reps: 10 };
        const nextParts = [...parts, { weight: last.weight, reps: last.reps }];
        return { ...st, drops: nextParts, weight: nextParts[0].weight, reps: nextParts[0].reps };
      }),
    }));
  };

  const hasEmptyDoneSet = () => {
    for (const ex of workout.exercises) {
      for (const s of ex.sets) {
        if (!s.done) continue;
        const parts = normalizeSetParts(s);
        for (const p of parts) {
          if (p.weight === null || p.reps === null) return true;
        }
      }
    }
    return false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (dragIdx === null || !listRef.current || !e.touches[0]) return;
    const y = e.touches[0].clientY;
    const cards = Array.from(listRef.current.querySelectorAll<HTMLElement>('[data-ex-idx]'));
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) {
        setHoverIdx(Number(c.dataset.exIdx));
        break;
      }
    }
  };

  const handleTouchEnd = () => {
    if (dragIdx !== null && hoverIdx !== null && dragIdx !== hoverIdx) {
      reorderExercises(dragIdx, hoverIdx);
    }
    setDragIdx(null);
    setHoverIdx(null);
  };

  const newPRs = finishing
    ? workout.exercises
        .map((ex) => {
          const prev = getExercisePR(history, ex.name);
          const sessionMax = Math.max(
            0,
            ...ex.sets.filter((s) => s.done && !s.warmup).map((s) => getSetMaxWeight(s))
          );
          return sessionMax > 0 && sessionMax > prev ? { name: ex.name, weight: sessionMax, prev } : null;
        })
        .filter((x): x is { name: string; weight: number; prev: number } => x !== null)
    : [];

  const finalize = (shouldCopy: boolean) => {
    if (hasEmptyDoneSet()) {
      onToast('Заполните вес и повторения во всех отмеченных подходах');
      return;
    }
    const record: WorkoutRecord = {
      id: makeId(),
      name: workout.name,
      date: new Date().toISOString(),
      durationSec: getWorkoutElapsedSec(workout),
      note: finishNote.trim(),
      stats,
      exercises: workout.exercises
        .map((ex) => ({
          name: ex.name,
          group: ex.group,
          weightMode: ex.weightMode,
          sets: ex.sets
            .filter((s) => s.done)
            .map((s) => {
              const out: WorkoutRecord['exercises'][number]['sets'][number] = {
                weight: s.weight ?? 0,
                reps: s.reps ?? 0,
                done: true,
                warmup: !!s.warmup,
              };
              if (s.drops && s.drops.length > 1) {
                out.drops = s.drops.map((d) => ({ weight: d.weight ?? 0, reps: d.reps ?? 0 }));
              }
              return out;
            }),
        }))
        .filter((ex) => ex.sets.length > 0),
    };
    setFinishing(false);
    setFinishNote('');
    onFinishWorkout(record, shouldCopy);
  };

  const addExList = catalog.filter(
    (ex) => (exGroup === 'Все' || ex.group === exGroup) && (!exQuery || ex.name.toLowerCase().includes(exQuery.toLowerCase()))
  );

  const pushExercise = (name: string, group: string) => {
    const sets: WorkoutSet[] = Array.from({ length: 4 }, () => ({
      id: makeId(),
      weight: 0,
      reps: 10,
      done: false,
      warmup: false,
    }));
    onChangeWorkout({
      ...workout,
      exercises: [
        ...workout.exercises,
        { id: makeId(), name, group, weightMode: 'total', targetReps: '8–12', note: '', sets },
      ],
    });
    setAddingEx(false);
    setExQuery('');
    setCustomName('');
    onToast(`Добавлено: ${name}`);
  };

  return (
    <div className="space-y-4">
      {/* Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-sky-600 via-blue-600 to-indigo-700 text-white p-4 shadow-lg shadow-blue-900/25">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wider text-sky-100/80 font-semibold">
              Текущая тренировка
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <h2 className="text-xl font-extrabold truncate">{workout.name}</h2>
              <button
                type="button"
                onClick={() => {
                  setRenameVal(workout.name);
                  setRenaming(true);
                }}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 transition shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleTimer}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold tabular-nums transition shrink-0"
          >
            {workout.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{formatDuration(elapsedSec)}</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4">
          <div className="rounded-2xl bg-white/12 px-3 py-2 backdrop-blur-xs">
            <div className="text-[10px] text-sky-100/80">Подходы</div>
            <div className="text-base font-bold tabular-nums">
              {stats.doneSets}/{stats.totalSets}
            </div>
          </div>
          <div className="rounded-2xl bg-white/12 px-3 py-2 backdrop-blur-xs">
            <div className="text-[10px] text-sky-100/80">Тоннаж</div>
            <div className="text-base font-bold tabular-nums">{stats.volume.toLocaleString('ru-RU')} кг</div>
          </div>
          <div className="rounded-2xl bg-white/12 px-3 py-2 backdrop-blur-xs">
            <div className="text-[10px] text-sky-100/80">Прогресс</div>
            <div className="text-base font-bold tabular-nums">{pct}%</div>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
          <div className="h-full rounded-full bg-emerald-300 transition-all duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Quick Split Switcher */}
      <div className="grid grid-cols-3 gap-2">
        {templates.slice(0, 3).map((tpl) => {
          const active = workout.templateId === tpl.id || workout.name === tpl.name;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onSelectTemplate(tpl)}
              className={`py-2 px-2.5 rounded-2xl border text-center transition ${
                active
                  ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-tg-accent shadow-xs'
                  : 'bg-white dark:bg-tg-card border-slate-200 dark:border-tg-border text-slate-600 dark:text-tg-muted hover:border-sky-400'
              }`}
            >
              <div className="text-xs font-bold leading-tight">{tpl.shortLabel || tpl.name}</div>
              <div className="text-[10px] opacity-80 mt-0.5">{tpl.dayLabel || `${tpl.exercises.length} упр.`}</div>
            </button>
          );
        })}
      </div>

      {/* Prefill toggle */}
      <div className="flex items-center justify-between px-3.5 py-2 rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border text-xs">
        <span className="text-slate-600 dark:text-slate-300 font-medium flex items-center gap-1.5">
          <History className="w-3.5 h-3.5 text-sky-500" />
          Веса из прошлой тренировки
        </span>
        <button
          type="button"
          onClick={onTogglePrefill}
          className={`px-2.5 py-1 rounded-xl font-bold text-[11px] transition ${
            prefillFromLast
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/35'
              : 'bg-slate-100 dark:bg-tg-card2 text-slate-400 border border-slate-200 dark:border-tg-border'
          }`}
        >
          {prefillFromLast ? 'ВКЛ' : 'ВЫКЛ'}
        </button>
      </div>

      {/* Exercises */}
      <div ref={listRef} className="space-y-3" onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}>
        {workout.exercises.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-tg-border p-8 text-center">
            <Dumbbell className="w-8 h-8 mx-auto text-slate-400 dark:text-tg-muted mb-2" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Упражнений пока нет</p>
          </div>
        ) : (
          workout.exercises.map((ex, exIdx) => {
            const pr = getExercisePR(history, ex.name);
            let warmCounter = 0;
            let workCounter = 0;
            return (
              <div
                key={ex.id}
                data-ex-idx={exIdx}
                draggable
                onDragStart={() => setDragIdx(exIdx)}
                onDragEnd={() => {
                  setDragIdx(null);
                  setHoverIdx(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setHoverIdx(exIdx);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null) reorderExercises(dragIdx, exIdx);
                  setDragIdx(null);
                  setHoverIdx(null);
                }}
                className={`rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border overflow-hidden shadow-xs transition ${
                  dragIdx === exIdx ? 'ex-card-dragging' : ''
                } ${hoverIdx === exIdx && dragIdx !== null && dragIdx !== exIdx ? 'ex-card-drop-target' : ''}`}
              >
                <div className="px-3 py-3 flex items-center justify-between gap-2 border-b border-slate-100 dark:border-tg-border/70">
                  <button
                    type="button"
                    onTouchStart={() => {
                      setDragIdx(exIdx);
                      setHoverIdx(exIdx);
                    }}
                    title="Перетащить"
                    className="drag-handle p-1.5 -ml-1 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 shrink-0"
                  >
                    <GripVertical className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-sky-500">{exIdx + 1}.</span>
                      <h3 className="text-sm font-bold truncate">{ex.name}</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500 dark:text-tg-muted">
                      <span>{ex.group}</span>
                      {ex.targetReps && (
                        <span className="px-1.5 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300 font-semibold text-[10px]">
                          {ex.sets.filter((s) => !s.warmup).length}×{ex.targetReps}
                        </span>
                      )}
                      {ex.sets.some((s) => s.warmup) && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold text-[10px]">
                          +{ex.sets.filter((s) => s.warmup).length} разм.
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateExercise(ex.id, (cur) => ({
                            ...cur,
                            weightMode: cur.weightMode === 'per_hand' ? 'total' : 'per_hand',
                          }))
                        }
                        className={`px-1.5 py-0.5 rounded-md font-semibold text-[10px] border transition ${
                          ex.weightMode === 'per_hand'
                            ? 'bg-violet-500/15 border-violet-500/40 text-violet-600 dark:text-violet-300'
                            : 'bg-slate-100 dark:bg-tg-card2 border-slate-200 dark:border-tg-border text-slate-500 dark:text-tg-muted'
                        }`}
                      >
                        {ex.weightMode === 'per_hand' ? '1 рука (×2)' : 'Общий вес'}
                      </button>
                      {pr > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-500 font-semibold">
                          <Trophy className="w-3 h-3" /> PR: {pr} кг
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeWorkout({ ...workout, exercises: workout.exercises.filter((x) => x.id !== ex.id) })
                    }
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 space-y-2">
                  <div className="grid grid-cols-12 gap-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-tg-muted">
                    <div className="col-span-2 text-center">Сет</div>
                    <div className="col-span-4 text-center">{ex.weightMode === 'per_hand' ? 'Вес / руку' : 'Вес (кг)'}</div>
                    <div className="col-span-3 text-center">Повт.</div>
                    <div className="col-span-3 text-center">Готово</div>
                  </div>

                  {ex.sets.map((s, sIdx) => {
                    const label = s.warmup ? `Р${++warmCounter}` : String(++workCounter);
                    const parts = normalizeSetParts(s);
                    const isMerged = parts.length > 1;
                    const rowClass = s.done
                      ? s.warmup
                        ? 'set-row-warmup-done'
                        : 'set-row-done'
                      : s.warmup
                      ? 'border-amber-500/35 bg-amber-500/5'
                      : 'border-slate-100 dark:border-tg-border/60 bg-slate-50/70 dark:bg-tg-bg/40';
                    return (
                      <div key={s.id} className={`p-1.5 rounded-xl border transition space-y-1.5 ${rowClass}`}>
                        {parts.map((part, pIdx) => (
                          <div key={pIdx} className="grid grid-cols-12 gap-2 items-center">
                            <div className="col-span-2 flex items-center justify-center gap-0.5">
                              {pIdx === 0 ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateExercise(ex.id, (cur) => ({
                                        ...cur,
                                        sets: cur.sets.map((st) =>
                                          st.id === s.id ? { ...st, warmup: !st.warmup } : st
                                        ),
                                      }))
                                    }
                                    className={`min-w-[26px] h-7 px-1 rounded-lg text-[11px] font-bold tabular-nums transition ${
                                      s.warmup
                                        ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-tg-card2'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                  {ex.sets.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateExercise(ex.id, (cur) => ({
                                          ...cur,
                                          sets: cur.sets.filter((st) => st.id !== s.id),
                                        }))
                                      }
                                      className="text-slate-300 dark:text-slate-600 hover:text-red-400 p-0.5"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </>
                              ) : (
                                <span className="text-[10px] font-bold text-sky-500">+</span>
                              )}
                            </div>
                            <div className="col-span-4">
                              <NumberInput
                                inputMode="decimal"
                                step="0.5"
                                min={0}
                                value={part.weight}
                                placeholder="кг"
                                onChangeValue={(val) => handleUpdatePart(ex.id, s.id, pIdx, 'weight', val)}
                                className={`w-full text-center py-1.5 px-2 rounded-lg bg-white dark:bg-tg-card2 border text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 ${
                                  part.weight === null && s.done
                                    ? 'border-red-400 focus:ring-red-400/50'
                                    : 'border-slate-200 dark:border-tg-border focus:ring-sky-500/50'
                                }`}
                              />
                            </div>
                            <div className="col-span-3">
                              <NumberInput
                                inputMode="numeric"
                                step="1"
                                min={0}
                                value={part.reps}
                                placeholder="повт."
                                onChangeValue={(val) => handleUpdatePart(ex.id, s.id, pIdx, 'reps', val)}
                                className={`w-full text-center py-1.5 px-2 rounded-lg bg-white dark:bg-tg-card2 border text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 ${
                                  part.reps === null && s.done
                                    ? 'border-red-400 focus:ring-red-400/50'
                                    : 'border-slate-200 dark:border-tg-border focus:ring-sky-500/50'
                                }`}
                              />
                            </div>
                            <div className="col-span-3 flex items-center justify-center gap-1">
                              {pIdx === 0 ? (
                                <>
                                  <button
                                    type="button"
                                    title="Добавить часть (дроп-сет) в этот подход"
                                    onClick={() => handleAddSubPart(ex.id, s.id)}
                                    className="w-7 h-7 rounded-lg bg-slate-200/70 dark:bg-tg-card2 text-slate-500 dark:text-tg-muted hover:text-sky-500 flex items-center justify-center transition"
                                  >
                                    <Link2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSetDone(ex.id, s.id)}
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                                      s.done
                                        ? s.warmup
                                          ? 'bg-amber-500 text-white shadow-sm'
                                          : 'bg-emerald-500 text-white shadow-sm'
                                        : 'bg-slate-200 dark:bg-tg-card2 text-slate-400 hover:bg-slate-300 dark:hover:bg-slate-600'
                                    }`}
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                </>
                              ) : (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Убрать часть"
                                    onClick={() =>
                                      updateExercise(ex.id, (cur) => ({
                                        ...cur,
                                        sets: cur.sets.map((st) => {
                                          if (st.id !== s.id) return st;
                                          const nextParts = normalizeSetParts(st).filter((_, i) => i !== pIdx);
                                          if (nextParts.length <= 1) {
                                            return {
                                              id: st.id,
                                              weight: nextParts[0].weight,
                                              reps: nextParts[0].reps,
                                              done: st.done,
                                              warmup: st.warmup,
                                            };
                                          }
                                          return {
                                            ...st,
                                            drops: nextParts,
                                            weight: nextParts[0].weight,
                                            reps: nextParts[0].reps,
                                          };
                                        }),
                                      }))
                                    }
                                    className="p-1 rounded-lg text-slate-400 hover:text-red-500"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                  {pIdx === parts.length - 1 && (
                                    <button
                                      type="button"
                                      title="Разъединить все"
                                      onClick={() =>
                                        updateExercise(ex.id, (cur) => {
                                          const sets = [...cur.sets];
                                          const split = normalizeSetParts(s).map((pt) => ({
                                            id: makeId(),
                                            weight: pt.weight,
                                            reps: pt.reps,
                                            done: s.done,
                                            warmup: s.warmup,
                                          }));
                                          sets.splice(sIdx, 1, ...split);
                                          return { ...cur, sets };
                                        })
                                      }
                                      className="p-1 rounded-lg text-slate-400 hover:text-sky-500"
                                    >
                                      <Unlink2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                        {isMerged && (
                          <div className="px-2 flex items-center justify-between text-[10px]">
                            <span className="text-sky-600 dark:text-sky-400 font-medium">
                              Объединённый подход · {parts.length} {parts.length < 5 ? 'части' : 'частей'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleAddSubPart(ex.id, s.id)}
                              className="text-sky-500 font-bold hover:underline"
                            >
                              + часть
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateExercise(ex.id, (cur) => {
                          const sets = [...cur.sets];
                          let insertAt = 0;
                          while (insertAt < sets.length && sets[insertAt].warmup) insertAt += 1;
                          const firstWork = sets[insertAt];
                          const fwWeight = firstWork?.weight ?? 0;
                          const sug = fwWeight > 0 ? Math.max(0, Math.round((fwWeight * 0.5) / 2.5) * 2.5) : 0;
                          sets.splice(insertAt, 0, {
                            id: makeId(),
                            weight: sug,
                            reps: 12,
                            done: false,
                            warmup: true,
                          });
                          return { ...cur, sets };
                        })
                      }
                      className="py-2 rounded-xl border border-dashed border-amber-500/45 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition flex items-center justify-center gap-1.5"
                    >
                      <Flame className="w-3.5 h-3.5" /> Разминка
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateExercise(ex.id, (cur) => {
                          const work = cur.sets.filter((x) => !x.warmup);
                          const last = work[work.length - 1] || cur.sets[cur.sets.length - 1] || { weight: 20, reps: 10 };
                          return {
                            ...cur,
                            sets: [
                              ...cur.sets,
                              { id: makeId(), weight: last.weight, reps: last.reps, done: false, warmup: false },
                            ],
                          };
                        })
                      }
                      className="py-2 rounded-xl border border-dashed border-slate-300 dark:border-tg-border text-xs font-semibold text-sky-600 dark:text-tg-accent hover:bg-sky-500/10 transition flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Подход
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => setAddingEx(true)}
          className="py-3 px-4 rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border hover:border-sky-500 text-sm font-semibold flex items-center justify-center gap-2 transition"
        >
          <PlusCircle className="w-4 h-4 text-sky-500" /> Упражнение
        </button>
        <button
          type="button"
          onClick={() => {
            if (stats.doneSets === 0) return onToast('Отметьте хотя бы один выполненный подход');
            if (hasEmptyDoneSet()) return onToast('Заполните вес и повторения во всех отмеченных подходах');
            setFinishing(true);
          }}
          className="py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition"
        >
          <Flag className="w-4 h-4" /> Завершить
        </button>
      </div>

      {/* Rename Modal */}
      {renaming && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setRenaming(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRenaming(false)}
                  title="Назад"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h3 className="text-base font-bold">Название тренировки</h3>
              </div>
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={renameVal}
              onChange={(e) => setRenameVal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRenaming(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={() => {
                  if (renameVal.trim()) onChangeWorkout({ ...workout, name: renameVal.trim() });
                  setRenaming(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-sky-500 text-white text-sm font-bold"
              >
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Exercise Modal */}
      {addingEx && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setAddingEx(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[85dvh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddingEx(false)}
                  title="Назад"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h3 className="text-base font-bold">Добавить упражнение</h3>
              </div>
              <button
                type="button"
                onClick={() => setAddingEx(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] space-y-3 overflow-y-auto flex-1">
              <input
                type="text"
                value={exQuery}
                onChange={(e) => setExQuery(e.target.value)}
                placeholder="Поиск или своё название..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm"
              />
              <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1">
                {MUSCLE_GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setExGroup(g)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold shrink-0 transition ${
                      exGroup === g ? 'bg-sky-500 text-white' : 'bg-slate-100 dark:bg-tg-card2 text-slate-600 dark:text-tg-muted'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                {addExList.map((ex, i) => (
                  <button
                    key={`${ex.name}_${i}`}
                    type="button"
                    onClick={() => pushExercise(ex.name, ex.group)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-tg-bg/60 hover:bg-sky-500/10 border border-slate-200/70 dark:border-tg-border flex items-center justify-between text-left transition"
                  >
                    <div>
                      <div className="text-sm font-semibold">{ex.name}</div>
                      <div className="text-[11px] text-slate-400">{ex.group}</div>
                    </div>
                    <Plus className="w-4 h-4 text-sky-500" />
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-tg-border">
                <div className="text-xs font-semibold text-slate-500 mb-2">Своё упражнение</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Жим Арнольда"
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm"
                  />
                  <select
                    value={customGroup}
                    onChange={(e) => setCustomGroup(e.target.value)}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs"
                  >
                    {MUSCLE_GROUPS.slice(1).map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!customName.trim()) return;
                      onAddCustomExercise({ name: customName.trim(), group: customGroup });
                      pushExercise(customName.trim(), customGroup);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-sky-500 text-white text-xs font-bold shrink-0"
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Finish Modal */}
      {finishing && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setFinishing(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFinishing(false)}
                  title="Назад"
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold leading-tight">Завершить тренировку?</h3>
                  <p className="text-[11px] text-slate-500">{workout.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFinishing(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-tg-bg">
                <div className="text-[10px] text-slate-500">Время</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">
                  {formatDuration(getWorkoutElapsedSec(workout))}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-tg-bg">
                <div className="text-[10px] text-slate-500">Подходы</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">{stats.doneSets}</div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-100 dark:bg-tg-bg">
                <div className="text-[10px] text-slate-500">Тоннаж</div>
                <div className="text-sm font-bold tabular-nums mt-0.5">{stats.volume.toLocaleString('ru-RU')} кг</div>
              </div>
            </div>
            {newPRs.length > 0 && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                <div className="text-xs font-bold text-amber-500 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Новые личные рекорды!
                </div>
                {newPRs.map((pr) => (
                  <div key={pr.name} className="text-xs">
                    {pr.name}: <b>{pr.weight} кг</b> {pr.prev > 0 ? `(было ${pr.prev} кг)` : ''}
                  </div>
                ))}
              </div>
            )}
            <textarea
              rows={2}
              value={finishNote}
              onChange={(e) => setFinishNote(e.target.value)}
              placeholder="Заметка о самочувствии..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm resize-none"
            />
            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFinishing(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold"
                >
                  Продолжить
                </button>
                <button
                  type="button"
                  onClick={() => finalize(false)}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold"
                >
                  Сохранить
                </button>
              </div>
              <button
                type="button"
                onClick={() => finalize(true)}
                className="w-full py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-tg-accent text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" /> Сохранить и скопировать отчёт
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
