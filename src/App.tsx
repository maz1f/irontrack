import { useEffect, useMemo, useRef, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { ProgressView } from './components/ProgressView';
import { SheetsModal } from './components/SheetsModal';
import { TemplatesView } from './components/TemplatesView';
import { WorkoutView } from './components/WorkoutView';
import { BASE_EXERCISES, createDemoHistory, DEFAULT_TEMPLATES, getDefaultTemplateForToday } from './data/defaults';
import { ActiveWorkout, CatalogExercise, TabId, ThemeMode, WorkoutRecord, WorkoutTemplate } from './types';
import { deleteRecordFromSheets, isValidSheetsUrl, pushRecordsToSheets, updateRecordInSheets } from './utils/sheets';
import { haptic, initTelegram, loadPersistedState, savePersistedState } from './utils/storage';
import { useBackHandler } from './utils/useBackHandler';
import { buildWorkoutFromTemplate, copyTextToClipboard, formatWorkoutForClipboard, makeId } from './utils/workout';

export default function App() {
  const initial = useMemo(() => loadPersistedState(), []);
  const [activeTab, setActiveTab] = useState<TabId>('workout');
  const [tabResetKey, setTabResetKey] = useState(0);
  const [theme, setTheme] = useState<ThemeMode>(initial?.theme || 'dark');
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(
    Array.isArray(initial?.templates) && initial.templates.length > 0 ? initial.templates : DEFAULT_TEMPLATES
  );
  const [history, setHistory] = useState<WorkoutRecord[]>(Array.isArray(initial?.history) ? initial.history : []);
  const [customExercises, setCustomExercises] = useState<CatalogExercise[]>(
    Array.isArray(initial?.customExercises) ? initial.customExercises : []
  );
  const [sheetsUrl, setSheetsUrl] = useState(typeof initial?.sheetsUrl === 'string' ? initial.sheetsUrl : '');
  const [sheetsAutoSync, setSheetsAutoSync] = useState(initial?.sheetsAutoSync !== false);
  const [prefillFromLast, setPrefillFromLast] = useState(initial?.prefillFromLast !== false);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout>(() => {
    if (initial?.activeWorkout) return initial.activeWorkout;
    const tplList = Array.isArray(initial?.templates) && initial.templates.length > 0 ? initial.templates : DEFAULT_TEMPLATES;
    const histList = Array.isArray(initial?.history) ? initial.history : [];
    return buildWorkoutFromTemplate(getDefaultTemplateForToday(tplList), histList, initial?.prefillFromLast !== false);
  });

  const [sheetsOpen, setSheetsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  useBackHandler(sheetsOpen, () => setSheetsOpen(false));

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2300);
  };

  useEffect(() => {
    initTelegram();
    const syncH = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if (vh > 0) document.documentElement.style.setProperty('--app-h', `${vh}px`);
    };
    syncH();
    window.addEventListener('resize', syncH);
    window.addEventListener('orientationchange', () => window.setTimeout(syncH, 150));
    return () => window.removeEventListener('resize', syncH);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') html.classList.add('dark');
    else html.classList.remove('dark');
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', theme === 'dark' ? '#0b1120' : '#ffffff');
  }, [theme]);

  useEffect(() => {
    savePersistedState({
      theme,
      activeWorkout,
      templates,
      history,
      customExercises,
      sheetsUrl,
      sheetsAutoSync,
      prefillFromLast,
    });
  }, [theme, activeWorkout, templates, history, customExercises, sheetsUrl, sheetsAutoSync, prefillFromLast]);

  const catalog = useMemo(() => [...BASE_EXERCISES, ...customExercises], [customExercises]);

  const handleSelectTab = (tab: TabId) => {
    if (tab !== activeTab) {
      setActiveTab(tab);
      if (mainRef.current) mainRef.current.scrollTop = 0;
    } else {
      setTabResetKey((k) => k + 1);
      if (mainRef.current) mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    haptic('light');
  };

  const handleStartTemplate = (tpl: WorkoutTemplate) => {
    setActiveWorkout(buildWorkoutFromTemplate(tpl, history, prefillFromLast));
    haptic('success');
    showToast(`Загружено: ${tpl.name}`);
    handleSelectTab('workout');
  };

  const handleFinishWorkout = async (record: WorkoutRecord, shouldCopy: boolean) => {
    setHistory((prev) => [record, ...prev]);
    setActiveWorkout({
      ...activeWorkout,
      id: makeId(),
      startedAt: null,
      pausedElapsedSec: 0,
      elapsedSec: 0,
      isRunning: false,
      exercises: activeWorkout.exercises.map((ex) => ({
        ...ex,
        id: makeId(),
        sets: ex.sets.map((s) => ({ ...s, id: makeId(), done: false })),
      })),
    });
    haptic('success');
    if (shouldCopy) {
      const ok = await copyTextToClipboard(formatWorkoutForClipboard(record));
      showToast(ok ? 'Сохранено и скопировано в буфер!' : 'Сохранено в историю');
    } else {
      showToast('Тренировка сохранена в историю!');
    }
    if (isValidSheetsUrl(sheetsUrl) && sheetsAutoSync) {
      const res = await pushRecordsToSheets(sheetsUrl, [record]);
      if (res.ok) showToast('Также отправлено в Google Таблицу');
      else showToast('Сохранено локально (ошибка таблицы)');
    }
    handleSelectTab('history');
  };

  const handleUpdateRecord = async (record: WorkoutRecord, syncToSheets: boolean) => {
    setHistory((prev) => prev.map((x) => (x.id === record.id ? record : x)));
    haptic('success');
    if (syncToSheets) {
      showToast('Сохранено. Обновление Google Таблицы...');
      const res = await updateRecordInSheets(sheetsUrl, record);
      showToast(res.ok ? 'Обновлено на устройстве и в таблице' : 'Сохранено локально (ошибка таблицы)');
    } else {
      showToast('Изменения сохранены');
    }
  };

  const handleDeleteRecord = async (id: string, removeFromSheets: boolean) => {
    setHistory((prev) => prev.filter((x) => x.id !== id));
    if (removeFromSheets) {
      showToast('Удаление из Google Таблицы...');
      const res = await deleteRecordFromSheets(sheetsUrl, id);
      showToast(res.ok ? 'Удалено везде' : 'Удалено локально (ошибка таблицы)');
    } else {
      showToast('Запись удалена с устройства');
    }
  };

  const handleSaveTemplate = (tpl: WorkoutTemplate) => {
    setTemplates((prev) => {
      const idx = prev.findIndex((x) => x.id === tpl.id);
      if (idx >= 0) return prev.map((x) => (x.id === tpl.id ? tpl : x));
      return [...prev, tpl];
    });
    haptic('success');
  };

  const handleMergeRecords = (incoming: WorkoutRecord[]) => {
    const existing = new Set(history.map((h) => h.id));
    const toAdd = incoming.filter((r) => !existing.has(r.id));
    if (toAdd.length > 0) {
      setHistory((prev) => [...prev, ...toAdd].sort((a, b) => (b.date || '').localeCompare(a.date || '')));
    }
    return toAdd.length;
  };

  return (
    <div id="app-shell" className="mx-auto max-w-lg w-full flex flex-col bg-slate-100 dark:bg-tg-bg">
      <Header
        theme={theme}
        hasSheets={isValidSheetsUrl(sheetsUrl)}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSheets={() => setSheetsOpen(true)}
      />

      <main ref={mainRef} className="flex-1 min-h-0 overflow-y-auto app-scroll px-4 pt-4 pb-6">
        {activeTab === 'workout' && (
          <WorkoutView
            workout={activeWorkout}
            templates={templates}
            history={history}
            catalog={catalog}
            prefillFromLast={prefillFromLast}
            resetKey={tabResetKey}
            onChangeWorkout={setActiveWorkout}
            onSelectTemplate={(tpl) => {
              if (activeWorkout.templateId === tpl.id) return;
              setActiveWorkout(buildWorkoutFromTemplate(tpl, history, prefillFromLast));
              haptic('light');
              showToast(`Выбран ${tpl.shortLabel || tpl.name}`);
            }}
            onTogglePrefill={() => {
              setPrefillFromLast((p) => {
                showToast(!p ? 'Веса из прошлой тренировки: ВКЛ' : 'Веса из прошлой тренировки: ВЫКЛ');
                return !p;
              });
            }}
            onAddCustomExercise={(ex) => setCustomExercises((prev) => [...prev, ex])}
            onFinishWorkout={handleFinishWorkout}
            onToast={showToast}
          />
        )}
        {activeTab === 'templates' && (
          <TemplatesView
            templates={templates}
            catalog={catalog}
            resetKey={tabResetKey}
            onStartTemplate={handleStartTemplate}
            onSaveTemplate={handleSaveTemplate}
            onDeleteTemplate={(id) => setTemplates((prev) => prev.filter((x) => x.id !== id))}
            onAddCustomExercise={(ex) => setCustomExercises((prev) => [...prev, ex])}
            onToast={showToast}
          />
        )}
        {activeTab === 'history' && (
          <HistoryView
            history={history}
            sheetsUrl={sheetsUrl}
            resetKey={tabResetKey}
            onGoWorkout={() => handleSelectTab('workout')}
            onLoadDemo={() => { setHistory(createDemoHistory()); showToast('Загружены демо-данные (6 тренировок)'); }}
            onRepeatWorkout={(h) => {
              setActiveWorkout({
                id: makeId(),
                name: h.name,
                startedAt: null,
                pausedElapsedSec: 0,
                elapsedSec: 0,
                isRunning: false,
                exercises: h.exercises.map((ex) => ({
                  id: makeId(),
                  name: ex.name,
                  group: ex.group || 'Другое',
                  weightMode: ex.weightMode === 'per_hand' ? 'per_hand' : 'total',
                  sets: ex.sets.map((s) => ({
                    id: makeId(),
                    weight: s.weight,
                    reps: s.reps,
                    done: false,
                    warmup: !!s.warmup,
                    ...(s.drops && s.drops.length > 1 ? { drops: s.drops } : {}),
                  })),
                })),
              });
              handleSelectTab('workout');
            }}
            onUpdateRecord={handleUpdateRecord}
            onDeleteRecord={handleDeleteRecord}
            onToast={showToast}
          />
        )}
        {activeTab === 'progress' && (
          <ProgressView
            history={history}
            templates={templates}
            theme={theme}
            onLoadDemo={() => { setHistory(createDemoHistory()); showToast('Загружены демо-данные (6 тренировок)'); }}
            onToast={showToast}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={handleSelectTab} />

      {sheetsOpen && (
        <SheetsModal
          sheetsUrl={sheetsUrl}
          sheetsAutoSync={sheetsAutoSync}
          prefillFromLast={prefillFromLast}
          history={history}
          onSaveSettings={(url, auto, pre) => {
            setSheetsUrl(url);
            setSheetsAutoSync(auto);
            setPrefillFromLast(pre);
          }}
          onMergeRecords={handleMergeRecords}
          onToast={showToast}
          onClose={() => setSheetsOpen(false)}
        />
      )}

      {toast && (
        <div className="fixed safe-top-toast left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-xl max-w-[90vw] text-center pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}
