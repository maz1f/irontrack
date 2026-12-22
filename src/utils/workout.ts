import {
  ActiveWorkout,
  HistoryExercise,
  SetPart,
  WeightMode,
  WorkoutRecord,
  WorkoutStats,
  WorkoutTemplate,
} from '../types';

export function makeId(): string {
  return 'id_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function normalizeSetParts(s: { weight: number | null; reps: number | null; drops?: SetPart[] }): { weight: number; reps: number }[] {
  if (Array.isArray(s.drops) && s.drops.length > 0) {
    return s.drops.map((p) => ({ weight: Number(p.weight) || 0, reps: Number(p.reps) || 0 }));
  }
  return [{ weight: Number(s.weight) || 0, reps: Number(s.reps) || 0 }];
}

export function calcSetVolume(
  s: { weight: number | null; reps: number | null; drops?: SetPart[] },
  weightMode?: WeightMode
): number {
  const mult = weightMode === 'per_hand' ? 2 : 1;
  return normalizeSetParts(s).reduce((sum, p) => sum + p.weight * mult * p.reps, 0);
}

export function getSetMaxWeight(s: { weight: number | null; reps: number | null; drops?: SetPart[] }): number {
  return Math.max(0, ...normalizeSetParts(s).map((p) => p.weight));
}

export function formatSetPartsInline(s: { weight: number | null; reps: number | null; drops?: SetPart[] }): string {
  return normalizeSetParts(s)
    .map((p) => `${p.weight > 0 ? p.weight + ' кг' : 'свой вес'} × ${p.reps}`)
    .join(' + ');
}

export function calcWorkoutStats(
  exercises: Array<{ weightMode?: WeightMode; sets: Array<{ weight: number | null; reps: number | null; done: boolean; warmup?: boolean; drops?: SetPart[] }> }>
): WorkoutStats {
  let totalSets = 0;
  let doneSets = 0;
  let warmupDoneSets = 0;
  let volume = 0;
  exercises.forEach((ex) => {
    ex.sets.forEach((s) => {
      totalSets += 1;
      if (s.done) {
        doneSets += 1;
        if (s.warmup) warmupDoneSets += 1;
        volume += calcSetVolume(s, ex.weightMode);
      }
    });
  });
  return {
    exercises: exercises.length,
    totalSets,
    doneSets,
    warmupDoneSets,
    volume: Math.round(volume),
  };
}

export function getExercisePR(history: WorkoutRecord[], name: string): number {
  let maxW = 0;
  history.forEach((h) => {
    h.exercises.forEach((ex) => {
      if (ex.name !== name) return;
      ex.sets.forEach((s) => {
        if (s.done && !s.warmup) {
          const mx = getSetMaxWeight(s);
          if (mx > maxW) maxW = mx;
        }
      });
    });
  });
  return maxW;
}

export function getLastExerciseData(history: WorkoutRecord[], name: string): HistoryExercise | null {
  for (let i = 0; i < history.length; i++) {
    const found = history[i].exercises.find((x) => x.name === name);
    if (found && found.sets.length > 0) return found;
  }
  return null;
}

export function buildWorkoutFromTemplate(
  tpl: WorkoutTemplate,
  history: WorkoutRecord[],
  prefillFromLast: boolean
): ActiveWorkout {
  return {
    id: makeId(),
    templateId: tpl.id || null,
    name: tpl.name,
    startedAt: null,
    pausedElapsedSec: 0,
    elapsedSec: 0,
    isRunning: false,
    exercises: tpl.exercises.map((ex) => {
      const lastEx = prefillFromLast ? getLastExerciseData(history, ex.name) : null;
      const lastWorkSets = lastEx ? lastEx.sets.filter((s) => !s.warmup) : [];
      const count = ex.defaultSets || 4;
      const sets = Array.from({ length: count }, (_, idx) => {
        const prev = lastWorkSets[idx] || lastWorkSets[lastWorkSets.length - 1] || null;
        if (prev) {
          const parts = normalizeSetParts(prev);
          return {
            id: makeId(),
            weight: parts[0].weight,
            reps: parts[0].reps,
            done: false,
            warmup: false,
          };
        }
        return {
          id: makeId(),
          weight: ex.defaultWeight ?? 0,
          reps: ex.defaultReps ?? 10,
          done: false,
          warmup: false,
        };
      });
      return {
        id: makeId(),
        name: ex.name,
        group: ex.group || 'Другое',
        weightMode:
          lastEx?.weightMode === 'per_hand'
            ? 'per_hand'
            : ex.weightMode === 'per_hand'
            ? 'per_hand'
            : 'total',
        targetReps: ex.targetReps || String(ex.defaultReps ?? 10),
        note: ex.note || '',
        sets,
      };
    }),
  };
}

export function getWorkoutElapsedSec(w: ActiveWorkout | null): number {
  if (!w) return 0;
  const base = Number(w.pausedElapsedSec ?? w.elapsedSec) || 0;
  if (w.isRunning && w.startedAt) {
    const startedMs = Date.parse(w.startedAt);
    if (Number.isFinite(startedMs)) {
      return Math.max(0, Math.floor(base + (Date.now() - startedMs) / 1000));
    }
  }
  return Math.max(0, Math.floor(base));
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
}

export function formatDateRu(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso;
  }
}

export function formatWorkoutForClipboard(h: WorkoutRecord): string {
  const lines: string[] = [];
  lines.push(h.name);
  lines.push(`Дата: ${formatDateRu(h.date)} · Время: ${formatDuration(h.durationSec)}`);
  lines.push(`Подходы: ${h.stats?.doneSets || 0} · Тоннаж: ${(h.stats?.volume || 0).toLocaleString('ru-RU')} кг`);
  lines.push('');
  h.exercises.forEach((ex, i) => {
    const modeLabel = ex.weightMode === 'per_hand' ? ' (на 1 руку, ×2 в тоннаж)' : '';
    lines.push(`${i + 1}. ${ex.name}${modeLabel}`);
    let wi = 0;
    let ri = 0;
    ex.sets.forEach((st) => {
      const text = formatSetPartsInline(st);
      if (st.warmup) lines.push(`   Р${++wi}) ${text} (разминка)`);
      else lines.push(`   ${++ri}) ${text}`);
    });
  });
  if (h.note) {
    lines.push('');
    lines.push(`Заметка: ${h.note}`);
  }
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
