export type TabId = 'workout' | 'templates' | 'history' | 'progress';
export type ThemeMode = 'dark' | 'light';
export type WeightMode = 'total' | 'per_hand';

export interface SetPart {
  weight: number;
  reps: number;
}

export interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  done: boolean;
  warmup?: boolean;
  drops?: SetPart[];
}

export interface ActiveExercise {
  id: string;
  name: string;
  group: string;
  weightMode: WeightMode;
  targetReps?: string;
  note?: string;
  sets: WorkoutSet[];
}

export interface ActiveWorkout {
  id: string;
  templateId?: string | null;
  name: string;
  startedAt: string | null;
  pausedElapsedSec: number;
  elapsedSec: number;
  isRunning: boolean;
  exercises: ActiveExercise[];
}

export interface TemplateExercise {
  name: string;
  group: string;
  defaultSets: number;
  defaultReps: number;
  targetReps?: string;
  defaultWeight: number;
  weightMode?: WeightMode;
  note?: string;
}

export interface WorkoutTemplate {
  id: string;
  shortLabel?: string;
  dayLabel?: string;
  name: string;
  subtitle?: string;
  custom?: boolean;
  exercises: TemplateExercise[];
}

export interface WorkoutStats {
  exercises: number;
  totalSets: number;
  doneSets: number;
  warmupDoneSets: number;
  volume: number;
}

export interface HistoryExercise {
  name: string;
  group: string;
  weightMode?: WeightMode;
  sets: Array<{
    weight: number;
    reps: number;
    done: boolean;
    warmup?: boolean;
    drops?: SetPart[];
  }>;
}

export interface WorkoutRecord {
  id: string;
  name: string;
  date: string;
  durationSec: number;
  note: string;
  stats: WorkoutStats;
  exercises: HistoryExercise[];
}

export interface CatalogExercise {
  name: string;
  group: string;
}

export interface PersistedState {
  theme: ThemeMode;
  activeWorkout: ActiveWorkout | null;
  templates: WorkoutTemplate[];
  history: WorkoutRecord[];
  customExercises: CatalogExercise[];
  sheetsUrl: string;
  sheetsAutoSync: boolean;
  prefillFromLast: boolean;
}
