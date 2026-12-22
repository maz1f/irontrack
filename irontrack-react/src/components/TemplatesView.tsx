import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { CatalogExercise, WorkoutTemplate } from '../types';

interface TemplatesViewProps {
  templates: WorkoutTemplate[];
  catalog: CatalogExercise[];
  onStartTemplate: (tpl: WorkoutTemplate) => void;
  onSaveTemplate: (tpl: WorkoutTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onAddCustomExercise: (ex: CatalogExercise) => void;
  onToast: (msg: string) => void;
}

export function TemplatesView({
  templates,
  catalog,
  onStartTemplate,
  onSaveTemplate,
  onDeleteTemplate,
  onAddCustomExercise,
  onToast,
}: TemplatesViewProps) {
  const [editing, setEditing] = useState<WorkoutTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPicked, setNewPicked] = useState<Record<number, boolean>>({});
  const [addSearch, setAddSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [customExName, setCustomExName] = useState('');

  const openEdit = (tpl: WorkoutTemplate) => {
    setEditing(JSON.parse(JSON.stringify(tpl)));
    setShowAdd(false);
    setAddSearch('');
  };

  const handleSaveEdit = () => {
    if (!editing) return;
    const nm = editing.name.trim();
    if (!nm) return onToast('Введите название программы');
    if (editing.exercises.length === 0) return onToast('Добавьте хотя бы одно упражнение');
    onSaveTemplate({
      ...editing,
      name: nm,
      dayLabel: `${editing.exercises.length} упр.`,
      shortLabel: editing.custom ? nm.slice(0, 12) : editing.shortLabel || nm.slice(0, 12),
    });
    setEditing(null);
    onToast('Программа обновлена!');
  };

  const handleCreate = () => {
    const nm = newName.trim();
    if (!nm) return onToast('Введите название программы');
    const picked = catalog
      .filter((_, i) => newPicked[i])
      .map((ex) => ({
        name: ex.name,
        group: ex.group,
        defaultSets: 4,
        defaultReps: 10,
        targetReps: '8–12',
        defaultWeight: 0,
        weightMode: 'total' as const,
        note: '',
      }));
    if (picked.length === 0) return onToast('Выберите хотя бы одно упражнение');
    onSaveTemplate({
      id: 'tpl_' + Date.now().toString(36),
      name: nm,
      shortLabel: nm.slice(0, 12),
      dayLabel: `${picked.length} упр.`,
      custom: true,
      exercises: picked,
    });
    setCreating(false);
    setNewName('');
    setNewPicked({});
    onToast('Программа создана!');
  };

  const filteredCatalog = catalog.filter(
    (ex) => !addSearch || ex.name.toLowerCase().includes(addSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold">Программы тренировок</h2>
          <p className="text-xs text-slate-500 dark:text-tg-muted">Выберите сплит, чтобы загрузить упражнения</p>
        </div>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 transition"
        >
          <Plus className="w-4 h-4" /> Создать
        </button>
      </div>

      <div className="space-y-3">
        {templates.map((tpl) => (
          <div key={tpl.id} className="rounded-2xl bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold">{tpl.name}</h3>
                <p className="text-xs text-slate-500 dark:text-tg-muted">{tpl.exercises.length} упр.</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(tpl)}
                  title="Редактировать программу"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 transition"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {tpl.custom && (
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(tpl.id)}
                    title="Удалить программу"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              {tpl.exercises.map((ex, idx) => (
                <div key={`${tpl.id}_${idx}`} className="flex items-center justify-between text-xs py-1 border-b border-slate-100 dark:border-tg-border/50 last:border-0">
                  <span className="truncate pr-2">
                    {ex.name}
                    {ex.weightMode === 'per_hand' && (
                      <span className="ml-1 text-[10px] text-violet-400 font-semibold">(1 рука)</span>
                    )}
                  </span>
                  <span className="text-slate-400 dark:text-tg-muted shrink-0 tabular-nums">
                    {ex.defaultSets}×{ex.targetReps || ex.defaultReps}
                    {ex.defaultWeight > 0 ? ` · ${ex.defaultWeight} кг` : ''}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onStartTemplate(tpl)}
              className="w-full py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500 text-sky-600 dark:text-tg-accent hover:text-white text-sm font-bold transition flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" /> Начать эту тренировку
            </button>
          </div>
        ))}
      </div>

      {/* Create Template Modal */}
      {creating && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4" onClick={() => setCreating(false)}>
          <div className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between">
              <h3 className="text-base font-bold">Новая программа</h3>
              <button type="button" onClick={() => setCreating(false)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Название (например, День рук)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm"
              />
              <div className="text-xs font-semibold text-slate-500 dark:text-tg-muted">Выберите упражнения:</div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {catalog.map((ex, i) => (
                  <label key={`${ex.name}_${i}`} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border cursor-pointer">
                    <div className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={!!newPicked[i]}
                        onChange={(e) => setNewPicked((prev) => ({ ...prev, [i]: e.target.checked }))}
                        className="rounded accent-sky-500"
                      />
                      <span className="text-xs font-medium truncate">{ex.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{ex.group}</span>
                  </label>
                ))}
              </div>
              <button type="button" onClick={handleCreate} className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-bold">
                Сохранить программу
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Template Modal (zero scroll jump thanks to React reconciliation!) */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4" onClick={() => setEditing(null)}>
          <div className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between">
              <h3 className="text-base font-bold">Редактировать программу</h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto flex-1">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-500 dark:text-tg-muted">Название программы</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-sm font-semibold"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-500 dark:text-tg-muted">
                  Упражнения ({editing.exercises.length})
                </div>
                {editing.exercises.map((ex, i) => (
                  <div key={`${ex.name}_${i}`} className="p-2.5 rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border space-y-2">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="text-xs font-bold truncate flex-1">{i + 1}. {ex.name}</div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={i === 0}
                          onClick={() => {
                            const next = [...editing.exercises];
                            [next[i - 1], next[i]] = [next[i], next[i - 1]];
                            setEditing({ ...editing, exercises: next });
                          }}
                          className="p-1 rounded text-slate-400 hover:text-sky-500 disabled:opacity-30"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={i === editing.exercises.length - 1}
                          onClick={() => {
                            const next = [...editing.exercises];
                            [next[i + 1], next[i]] = [next[i], next[i + 1]];
                            setEditing({ ...editing, exercises: next });
                          }}
                          className="p-1 rounded text-slate-400 hover:text-sky-500 disabled:opacity-30"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing({ ...editing, exercises: editing.exercises.filter((_, idx) => idx !== i) })}
                          className="p-1 rounded text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-1.5 items-center text-[11px]">
                      <div className="col-span-3">
                        <span className="block text-[9px] text-slate-400 mb-0.5">Сеты</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={ex.defaultSets}
                          onChange={(e) => {
                            const next = [...editing.exercises];
                            next[i] = { ...ex, defaultSets: Math.max(1, Math.min(20, parseInt(e.target.value, 10) || 4)) };
                            setEditing({ ...editing, exercises: next });
                          }}
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border text-center font-semibold tabular-nums"
                        />
                      </div>
                      <div className="col-span-3">
                        <span className="block text-[9px] text-slate-400 mb-0.5">Повт.</span>
                        <input
                          type="text"
                          value={ex.targetReps || String(ex.defaultReps)}
                          onChange={(e) => {
                            const val = e.target.value;
                            const firstNum = parseInt(val, 10);
                            const next = [...editing.exercises];
                            next[i] = { ...ex, targetReps: val, defaultReps: Number.isFinite(firstNum) && firstNum > 0 ? firstNum : ex.defaultReps };
                            setEditing({ ...editing, exercises: next });
                          }}
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border text-center font-semibold"
                        />
                      </div>
                      <div className="col-span-3">
                        <span className="block text-[9px] text-slate-400 mb-0.5">Вес (кг)</span>
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={ex.defaultWeight}
                          onChange={(e) => {
                            const next = [...editing.exercises];
                            next[i] = { ...ex, defaultWeight: Math.max(0, parseFloat(e.target.value) || 0) };
                            setEditing({ ...editing, exercises: next });
                          }}
                          className="w-full px-2 py-1 rounded-lg bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border text-center font-semibold tabular-nums"
                        />
                      </div>
                      <div className="col-span-3">
                        <span className="block text-[9px] text-slate-400 mb-0.5">Хват</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...editing.exercises];
                            next[i] = { ...ex, weightMode: ex.weightMode === 'per_hand' ? 'total' : 'per_hand' };
                            setEditing({ ...editing, exercises: next });
                          }}
                          className={`w-full py-1 px-1 rounded-lg text-[10px] font-bold border transition ${
                            ex.weightMode === 'per_hand'
                              ? 'bg-violet-500/15 border-violet-500/40 text-violet-500'
                              : 'bg-white dark:bg-tg-card border-slate-200 dark:border-tg-border text-slate-500'
                          }`}
                        >
                          {ex.weightMode === 'per_hand' ? '1 рука' : 'Общий'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {!showAdd ? (
                <button
                  type="button"
                  onClick={() => setShowAdd(true)}
                  className="w-full py-2 rounded-xl border border-dashed border-sky-500/50 text-xs font-bold text-sky-600 dark:text-tg-accent hover:bg-sky-500/10 flex items-center justify-center gap-1.5 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Добавить упражнение
                </button>
              ) : (
                <div className="p-3 rounded-xl bg-sky-500/5 border border-sky-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-sky-600 dark:text-sky-400">Добавить в программу</span>
                    <button type="button" onClick={() => setShowAdd(false)} className="text-[11px] text-slate-400">
                      Скрыть
                    </button>
                  </div>
                  <input
                    type="text"
                    value={addSearch}
                    onChange={(e) => setAddSearch(e.target.value)}
                    placeholder="Поиск по базе..."
                    className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs"
                  />
                  <div className="max-h-36 overflow-y-auto space-y-1">
                    {filteredCatalog.map((ex, i) => (
                      <button
                        key={`${ex.name}_${i}`}
                        type="button"
                        onClick={() => {
                          setEditing({
                            ...editing,
                            exercises: [...editing.exercises, { name: ex.name, group: ex.group, defaultSets: 4, defaultReps: 10, targetReps: '8–12', defaultWeight: 0, weightMode: 'total', note: '' }],
                          });
                          setShowAdd(false);
                          setAddSearch('');
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-tg-card hover:bg-sky-500/15 border border-slate-200/70 dark:border-tg-border flex items-center justify-between text-left text-xs transition"
                      >
                        <span className="truncate pr-2 font-medium">{ex.name}</span>
                        <span className="text-[10px] text-slate-400 shrink-0">{ex.group}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5 pt-1 border-t border-slate-200/70 dark:border-tg-border">
                    <input
                      type="text"
                      value={customExName}
                      onChange={(e) => setCustomExName(e.target.value)}
                      placeholder="Или своё название..."
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nm = customExName.trim();
                        if (!nm) return;
                        onAddCustomExercise({ name: nm, group: 'Другое' });
                        setEditing({
                          ...editing,
                          exercises: [...editing.exercises, { name: nm, group: 'Другое', defaultSets: 4, defaultReps: 10, targetReps: '8–12', defaultWeight: 0, weightMode: 'total', note: '' }],
                        });
                        setCustomExName('');
                        setShowAdd(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-sky-500 text-white text-xs font-bold shrink-0"
                    >
                      OK
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-tg-border flex gap-2">
              <button type="button" onClick={() => setEditing(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 text-sm font-semibold">
                Отмена
              </button>
              <button type="button" onClick={handleSaveEdit} className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold">
                Сохранить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
