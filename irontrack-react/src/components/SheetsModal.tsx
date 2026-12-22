import { useState } from 'react';
import { Copy, DownloadCloud, Sheet, UploadCloud, X } from 'lucide-react';
import { WorkoutRecord } from '../types';
import {
  APPS_SCRIPT_CODE,
  isValidSheetsUrl,
  pullRecordsFromSheets,
  pushRecordsToSheets,
} from '../utils/sheets';
import { copyTextToClipboard } from '../utils/workout';

interface SheetsModalProps {
  sheetsUrl: string;
  sheetsAutoSync: boolean;
  prefillFromLast: boolean;
  history: WorkoutRecord[];
  onSaveSettings: (url: string, autoSync: boolean, prefill: boolean) => void;
  onMergeRecords: (records: WorkoutRecord[]) => number;
  onToast: (msg: string) => void;
  onClose: () => void;
}

export function SheetsModal({
  sheetsUrl,
  sheetsAutoSync,
  prefillFromLast,
  history,
  onSaveSettings,
  onMergeRecords,
  onToast,
  onClose,
}: SheetsModalProps) {
  const [url, setUrl] = useState(sheetsUrl);
  const [autoSync, setAutoSync] = useState(sheetsAutoSync);
  const [prefill, setPrefill] = useState(prefillFromLast);
  const [feedback, setFeedback] = useState<{ msg: string; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = () => {
    const clean = url.trim();
    if (clean && !isValidSheetsUrl(clean)) {
      setFeedback({ msg: 'Ссылка должна начинаться с https://script.google.com/macros/s/ и заканчиваться на /exec', error: true });
      return;
    }
    onSaveSettings(clean, autoSync, prefill);
    setFeedback({ msg: clean ? 'Настройки Google Таблицы сохранены' : 'Подключение к таблице отключено', error: false });
  };

  const handlePush = async () => {
    const clean = url.trim();
    onSaveSettings(clean, autoSync, prefill);
    if (history.length === 0) {
      setFeedback({ msg: 'История пуста — сначала завершите тренировку или загрузите демо-данные', error: true });
      return;
    }
    setBusy(true);
    setFeedback({ msg: 'Отправка данных в Google Таблицу...', error: false });
    const res = await pushRecordsToSheets(clean, history);
    setBusy(false);
    if (res.ok) setFeedback({ msg: `Готово! Добавлено строк: ${res.addedRows ?? 0}`, error: false });
    else setFeedback({ msg: res.error || 'Не удалось отправить данные', error: true });
  };

  const handlePull = async () => {
    const clean = url.trim();
    onSaveSettings(clean, autoSync, prefill);
    setBusy(true);
    setFeedback({ msg: 'Загрузка истории из таблицы...', error: false });
    const res = await pullRecordsFromSheets(clean);
    setBusy(false);
    if (!res.ok || !res.records) {
      setFeedback({ msg: res.error || 'Ошибка загрузки', error: true });
      return;
    }
    const added = onMergeRecords(res.records);
    setFeedback({ msg: `Загружено новых тренировок: ${added} (всего в таблице: ${res.records.length})`, error: false });
  };

  const handleCopyCode = async () => {
    const ok = await copyTextToClipboard(APPS_SCRIPT_CODE);
    onToast(ok ? 'Код Apps Script скопирован!' : 'Не удалось скопировать');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-md max-h-[88vh] bg-white dark:bg-tg-card border border-slate-200 dark:border-tg-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-slate-200 dark:border-tg-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Sheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">Google Таблицы</h3>
              <p className="text-[11px] text-slate-500 dark:text-tg-muted">Настройки и синхронизация</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-tg-card2">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3.5 overflow-y-auto flex-1 text-xs">
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-600 dark:text-slate-300">URL веб-приложения Apps Script</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-tg-bg border border-slate-200 dark:border-tg-border text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
            />
          </div>

          <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border cursor-pointer">
            <span className="font-medium text-slate-700 dark:text-slate-200">Авто-отправка после завершения</span>
            <input type="checkbox" checked={autoSync} onChange={(e) => setAutoSync(e.target.checked)} className="rounded accent-emerald-500 w-4 h-4" />
          </label>

          <label className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-tg-bg/60 border border-slate-200/70 dark:border-tg-border cursor-pointer">
            <span className="font-medium text-slate-700 dark:text-slate-200">Подставлять веса из прошлой тренировки</span>
            <input
              type="checkbox"
              checked={prefill}
              onChange={(e) => {
                setPrefill(e.target.checked);
                onSaveSettings(url.trim(), autoSync, e.target.checked);
              }}
              className="rounded accent-sky-500 w-4 h-4"
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={handleSave} className="py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition disabled:opacity-50">
              Сохранить
            </button>
            <button type="button" disabled={busy} onClick={handlePush} className="py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-tg-accent font-bold flex items-center justify-center gap-1.5 transition disabled:opacity-50">
              <UploadCloud className="w-3.5 h-3.5" /> Выгрузить всё
            </button>
          </div>

          <button type="button" disabled={busy} onClick={handlePull} className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-tg-card2 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold flex items-center justify-center gap-1.5 transition disabled:opacity-50">
            <DownloadCloud className="w-3.5 h-3.5" /> Загрузить историю из таблицы
          </button>

          {feedback && (
            <div className={`p-2.5 rounded-xl text-[11px] font-medium border ${
              feedback.error
                ? 'bg-red-500/10 text-red-500 border-red-500/30'
                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
            }`}>
              {feedback.msg}
            </div>
          )}

          <div className="pt-2 border-t border-slate-200 dark:border-tg-border space-y-2">
            <button type="button" onClick={handleCopyCode} className="w-full py-2 rounded-xl border border-dashed border-emerald-500/50 text-emerald-600 dark:text-emerald-400 font-bold hover:bg-emerald-500/10 flex items-center justify-center gap-1.5 transition">
              <Copy className="w-3.5 h-3.5" /> Скопировать код Apps Script
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
