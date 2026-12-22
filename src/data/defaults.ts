import { CatalogExercise, WorkoutRecord, WorkoutTemplate } from '../types';
import { calcWorkoutStats, makeId } from '../utils/workout';

export const MUSCLE_GROUPS = ['Все', 'Грудь', 'Спина', 'Ноги', 'Ягодицы', 'Плечи', 'Руки', 'Кор'];

export const BASE_EXERCISES: CatalogExercise[] = [
  { name: 'Жим штанги лежа', group: 'Грудь' },
  { name: 'Тяга Т-грифа широким хватом', group: 'Спина' },
  { name: 'Гакк-присед', group: 'Ноги' },
  { name: 'Разведение ног в тренажере (на ягодицы)', group: 'Ягодицы' },
  { name: 'Махи гантелями в стороны (средняя дельта)', group: 'Плечи' },
  { name: 'Разгибание рук из-за головы на трицепс (EZ-штанга / гантель / блок)', group: 'Руки' },
  { name: 'Вертикальная тяга верхнего блока широким хватом', group: 'Спина' },
  { name: 'Жим гантелей на наклонной скамье (30°)', group: 'Грудь' },
  { name: 'Сгибание ног в тренажере', group: 'Ноги' },
  { name: 'Горизонтальная тяга с упором в грудь', group: 'Спина' },
  { name: 'Махи гантелями в стороны', group: 'Плечи' },
  { name: 'Сгибания рук на бицепс', group: 'Руки' },
  { name: 'Жим гантелей сидя (на плечи)', group: 'Плечи' },
  { name: 'Тяга верхнего блока узким / параллельным хватом', group: 'Спина' },
  { name: 'Разгибание ног в тренажере', group: 'Ноги' },
  { name: 'Сведение рук в тренажере («Бабочка»)', group: 'Грудь' },
  { name: '«Молотки» с гантелями', group: 'Руки' },
  { name: 'Разгибание рук на трицепс в блоке', group: 'Руки' },
  { name: 'Скручивания на пресс', group: 'Кор' },
  { name: 'Планка (сек)', group: 'Кор' },
];

export const DEFAULT_TEMPLATES: WorkoutTemplate[] = [
  {
    id: 'tpl_day_a',
    shortLabel: 'Трен. А',
    dayLabel: '6 упр.',
    name: 'Тренировка А',
    subtitle: 'База: 6–10 · Изоляция: 12–20',
    custom: false,
    exercises: [
      { name: 'Жим штанги лежа', group: 'Грудь', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Тяга Т-грифа широким хватом', group: 'Спина', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Гакк-присед', group: 'Ноги', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Разведение ног в тренажере (на ягодицы)', group: 'Ягодицы', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Махи гантелями в стороны (средняя дельта)', group: 'Плечи', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'per_hand', note: '' },
      { name: 'Разгибание рук из-за головы на трицепс (EZ-штанга / гантель / блок)', group: 'Руки', defaultSets: 4, defaultReps: 12, targetReps: '12–15', defaultWeight: 0, weightMode: 'total', note: '' },
    ],
  },
  {
    id: 'tpl_day_b',
    shortLabel: 'Трен. Б',
    dayLabel: '6 упр.',
    name: 'Тренировка Б',
    subtitle: 'База: 6–10 · Изоляция: 12–20',
    custom: false,
    exercises: [
      { name: 'Вертикальная тяга верхнего блока широким хватом', group: 'Спина', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Жим гантелей на наклонной скамье (30°)', group: 'Грудь', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'per_hand', note: '' },
      { name: 'Сгибание ног в тренажере', group: 'Ноги', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Горизонтальная тяга с упором в грудь', group: 'Спина', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Махи гантелями в стороны', group: 'Плечи', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'per_hand', note: '' },
      { name: 'Сгибания рук на бицепс', group: 'Руки', defaultSets: 4, defaultReps: 12, targetReps: '12–15', defaultWeight: 0, weightMode: 'total', note: '' },
    ],
  },
  {
    id: 'tpl_day_c',
    shortLabel: 'Трен. В',
    dayLabel: '6 упр.',
    name: 'Тренировка В',
    subtitle: 'База: 6–10 · Изоляция: 12–20',
    custom: false,
    exercises: [
      { name: 'Жим гантелей сидя (на плечи)', group: 'Плечи', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'per_hand', note: '' },
      { name: 'Тяга верхнего блока узким / параллельным хватом', group: 'Спина', defaultSets: 4, defaultReps: 8, targetReps: '6–10', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Разгибание ног в тренажере', group: 'Ноги', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: 'Сведение рук в тренажере («Бабочка»)', group: 'Грудь', defaultSets: 4, defaultReps: 15, targetReps: '12–20', defaultWeight: 0, weightMode: 'total', note: '' },
      { name: '«Молотки» с гантелями', group: 'Руки', defaultSets: 4, defaultReps: 12, targetReps: '12–15', defaultWeight: 0, weightMode: 'per_hand', note: '' },
      { name: 'Разгибание рук на трицепс в блоке', group: 'Руки', defaultSets: 4, defaultReps: 12, targetReps: '12–15', defaultWeight: 0, weightMode: 'total', note: '' },
    ],
  },
];

export function getDefaultTemplateForToday(templates: WorkoutTemplate[]): WorkoutTemplate {
  const wd = new Date().getDay();
  if (wd === 3 && templates[1]) return templates[1];
  if (wd === 5 && templates[2]) return templates[2];
  return templates[0] || DEFAULT_TEMPLATES[0];
}

export function createDemoHistory(): WorkoutRecord[] {
  const now = Date.now();
  const day = 86400000;
  const samples = [
    { daysAgo: 21, name: 'Тренировка А', dur: 3120, bench: 60, tbar: 40, hack: 70 },
    { daysAgo: 17, name: 'Тренировка Б', dur: 3300, pulldown: 50, incline: 20, chestRow: 45 },
    { daysAgo: 14, name: 'Тренировка В', dur: 3000, ohp: 18, narrowPull: 50, fly: 35 },
    { daysAgo: 10, name: 'Тренировка А', dur: 3240, bench: 62.5, tbar: 42.5, hack: 75 },
    { daysAgo: 7, name: 'Тренировка Б', dur: 3360, pulldown: 52.5, incline: 22, chestRow: 47.5 },
    { daysAgo: 3, name: 'Тренировка А', dur: 3180, bench: 65, tbar: 45, hack: 80 },
  ];

  return samples
    .map((s) => {
      const exercises = s.bench
        ? [
            { name: 'Жим штанги лежа', group: 'Грудь', weightMode: 'total' as const, sets: [{ weight: s.bench, reps: 8, done: true }, { weight: s.bench, reps: 8, done: true }, { weight: s.bench, reps: 7, done: true }, { weight: s.bench, reps: 6, done: true }] },
            { name: 'Тяга Т-грифа широким хватом', group: 'Спина', weightMode: 'total' as const, sets: [{ weight: s.tbar!, reps: 10, done: true }, { weight: s.tbar!, reps: 9, done: true }, { weight: s.tbar!, reps: 8, done: true }, { weight: s.tbar!, reps: 8, done: true }] },
            { name: 'Гакк-присед', group: 'Ноги', weightMode: 'total' as const, sets: [{ weight: s.hack!, reps: 8, done: true }, { weight: s.hack!, reps: 8, done: true }, { weight: s.hack!, reps: 7, done: true }, { weight: s.hack!, reps: 6, done: true }] },
          ]
        : s.pulldown
        ? [
            { name: 'Вертикальная тяга верхнего блока широким хватом', group: 'Спина', weightMode: 'total' as const, sets: [{ weight: s.pulldown, reps: 10, done: true }, { weight: s.pulldown, reps: 9, done: true }, { weight: s.pulldown, reps: 8, done: true }, { weight: s.pulldown, reps: 8, done: true }] },
            { name: 'Жим гантелей на наклонной скамье (30°)', group: 'Грудь', weightMode: 'per_hand' as const, sets: [{ weight: s.incline!, reps: 10, done: true }, { weight: s.incline!, reps: 9, done: true }, { weight: s.incline!, reps: 8, done: true }, { weight: s.incline!, reps: 8, done: true }] },
            { name: 'Горизонтальная тяга с упором в грудь', group: 'Спина', weightMode: 'total' as const, sets: [{ weight: s.chestRow!, reps: 10, done: true }, { weight: s.chestRow!, reps: 9, done: true }, { weight: s.chestRow!, reps: 8, done: true }, { weight: s.chestRow!, reps: 8, done: true }] },
          ]
        : [
            { name: 'Жим гантелей сидя (на плечи)', group: 'Плечи', weightMode: 'per_hand' as const, sets: [{ weight: s.ohp!, reps: 10, done: true }, { weight: s.ohp!, reps: 9, done: true }, { weight: s.ohp!, reps: 8, done: true }, { weight: s.ohp!, reps: 8, done: true }] },
            { name: 'Тяга верхнего блока узким / параллельным хватом', group: 'Спина', weightMode: 'total' as const, sets: [{ weight: s.narrowPull!, reps: 10, done: true }, { weight: s.narrowPull!, reps: 9, done: true }, { weight: s.narrowPull!, reps: 8, done: true }, { weight: s.narrowPull!, reps: 8, done: true }] },
            { name: 'Сведение рук в тренажере («Бабочка»)', group: 'Грудь', weightMode: 'total' as const, sets: [{ weight: s.fly!, reps: 15, done: true }, { weight: s.fly!, reps: 15, done: true }, { weight: s.fly!, reps: 14, done: true }, { weight: s.fly!, reps: 12, done: true }] },
          ];
      return {
        id: makeId(),
        name: s.name,
        date: new Date(now - s.daysAgo * day).toISOString(),
        durationSec: s.dur,
        note: 'Демо-запись для проверки графиков',
        stats: calcWorkoutStats(exercises),
        exercises,
      };
    })
    .reverse();
}
