import { WorkoutRecord } from '../types';

export function isValidSheetsUrl(url: string): boolean {
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test((url || '').trim());
}

type SheetsResponse =
  | { ok: true; addedRows?: number; updatedRows?: number; deletedRows?: number }
  | { ok: false; error: string };

async function sendPost(url: string, body: Record<string, unknown>): Promise<SheetsResponse> {
  if (!isValidSheetsUrl(url)) {
    return { ok: false, error: 'Укажите корректную ссылку Apps Script (.../exec)' };
  }
  try {
    const res = await fetch(url.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data || !data.ok) return { ok: false, error: data?.error || 'Ошибка ответа таблицы' };
    return data as { ok: true; addedRows?: number; updatedRows?: number; deletedRows?: number };
  } catch {
    return { ok: false, error: 'Нет доступа к таблице. Проверьте URL и доступ «Все» в Apps Script.' };
  }
}

export function pushRecordsToSheets(url: string, records: WorkoutRecord[]) {
  return sendPost(url, { records });
}

export function updateRecordInSheets(url: string, record: WorkoutRecord) {
  return sendPost(url, { action: 'update', record });
}

export function deleteRecordFromSheets(url: string, id: string) {
  return sendPost(url, { action: 'delete', id });
}

export async function pullRecordsFromSheets(url: string): Promise<{ ok: boolean; records?: WorkoutRecord[]; error?: string }> {
  if (!isValidSheetsUrl(url)) {
    return { ok: false, error: 'Укажите корректную ссылку Apps Script (.../exec)' };
  }
  try {
    const res = await fetch(url.trim(), { method: 'GET' });
    const data = await res.json();
    if (!data || !data.ok || !Array.isArray(data.records)) {
      return { ok: false, error: data?.error || 'Не удалось прочитать данные' };
    }
    return { ok: true, records: data.records as WorkoutRecord[] };
  } catch {
    return { ok: false, error: 'Нет доступа к таблице. Проверьте URL и доступ «Все» в Apps Script.' };
  }
}

export const APPS_SCRIPT_CODE = `const SHEET_NAME = 'Тренировки';
const HEADERS = ['ID тренировки', 'Дата (ISO)', 'Дата', 'Тренировка', 'Время (сек)', 'Упражнение', 'Группа', 'Подход', 'Вес (кг)', 'Повторения', 'Тоннаж сета', 'Заметка', 'Тип сета', 'Режим веса', 'Состав сета (JSON)'];

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
  }
  return sh;
}

function deleteRowsByWorkoutId(sh, workoutId) {
  const target = String(workoutId || '');
  if (!target) return 0;
  const lastRow = sh.getLastRow();
  if (lastRow <= 1) return 0;
  const ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
  let deleted = 0;
  for (let i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === target) {
      sh.deleteRow(i + 2);
      deleted++;
    }
  }
  return deleted;
}

function buildRowsForRecord(h) {
  const rows = [];
  const dateShort = h.date ? String(h.date).slice(0, 10) : '';
  (h.exercises || []).forEach(ex => {
    const isPerHand = ex.weightMode === 'per_hand';
    const mult = isPerHand ? 2 : 1;
    let warmIdx = 0;
    let workIdx = 0;
    (ex.sets || []).forEach(st => {
      const isWarmup = !!st.warmup;
      const setLabel = isWarmup ? ('Р' + (++warmIdx)) : String(++workIdx);
      const parts = Array.isArray(st.drops) && st.drops.length > 0
        ? st.drops.map(p => ({ weight: Number(p.weight) || 0, reps: Number(p.reps) || 0 }))
        : [{ weight: Number(st.weight) || 0, reps: Number(st.reps) || 0 }];
      const firstW = parts[0].weight;
      const totalReps = parts.reduce((sum, p) => sum + p.reps, 0);
      const setVol = Math.round(parts.reduce((sum, p) => sum + p.weight * mult * p.reps, 0));
      const dropsJson = parts.length > 1 ? JSON.stringify(parts) : '';
      rows.push([
        h.id, h.date || '', dateShort, h.name || '', Number(h.durationSec) || 0,
        ex.name || '', ex.group || '', setLabel, firstW, totalReps, setVol, h.note || '',
        isWarmup ? 'Разминка' : 'Рабочий',
        isPerHand ? 'На руку' : 'Общий',
        dropsJson
      ]);
    });
  });
  return rows;
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || '{}');
    const sh = getSheet();
    const action = payload.action || 'append';
    if (action === 'delete') {
      return ContentService.createTextOutput(JSON.stringify({ ok: true, deletedRows: deleteRowsByWorkoutId(sh, payload.id) })).setMimeType(ContentService.MimeType.JSON);
    }
    if (action === 'update' && payload.record && payload.record.id) {
      deleteRowsByWorkoutId(sh, payload.record.id);
      const rows = buildRowsForRecord(payload.record);
      if (rows.length > 0) sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, updatedRows: rows.length })).setMimeType(ContentService.MimeType.JSON);
    }
    const records = Array.isArray(payload.records) ? payload.records : (payload.record ? [payload.record] : []);
    const existingIds = new Set();
    const lastRow = sh.getLastRow();
    if (lastRow > 1) sh.getRange(2, 1, lastRow - 1, 1).getValues().forEach(r => { if (r[0]) existingIds.add(String(r[0])); });
    let allRows = [];
    records.forEach(h => { if (!h || !h.id || existingIds.has(String(h.id))) return; allRows = allRows.concat(buildRowsForRecord(h)); });
    if (allRows.length > 0) sh.getRange(sh.getLastRow() + 1, 1, allRows.length, HEADERS.length).setValues(allRows);
    return ContentService.createTextOutput(JSON.stringify({ ok: true, addedRows: allRows.length })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  try {
    const sh = getSheet();
    const lastRow = sh.getLastRow();
    if (lastRow <= 1) return ContentService.createTextOutput(JSON.stringify({ ok: true, records: [] })).setMimeType(ContentService.MimeType.JSON);
    const maxCols = Math.max(sh.getLastColumn(), HEADERS.length);
    const values = sh.getRange(2, 1, lastRow - 1, maxCols).getValues();
    const map = {};
    values.forEach(row => {
      const id = String(row[0] || '');
      if (!id) return;
      if (!map[id]) map[id] = { id, date: row[1] instanceof Date ? row[1].toISOString() : String(row[1] || ''), name: String(row[3] || ''), durationSec: Number(row[4]) || 0, note: String(row[11] || ''), exercisesMap: {} };
      const exName = String(row[5] || '');
      if (!exName) return;
      const wMode = String(row[13] || '').trim().toLowerCase() === 'на руку' ? 'per_hand' : 'total';
      if (!map[id].exercisesMap[exName]) map[id].exercisesMap[exName] = { name: exName, group: String(row[6] || 'Другое'), weightMode: wMode, sets: [] };
      const isWarmup = String(row[12] || '').trim().toLowerCase() === 'разминка' || String(row[7] || '').toUpperCase().startsWith('Р');
      const dropsRaw = String(row[14] || '').trim();
      let drops = null;
      if (dropsRaw) { try { const parsed = JSON.parse(dropsRaw); if (Array.isArray(parsed) && parsed.length > 0) drops = parsed; } catch (e) {} }
      const st = { weight: Number(row[8]) || 0, reps: Number(row[9]) || 0, done: true, warmup: isWarmup };
      if (drops) st.drops = drops;
      map[id].exercisesMap[exName].sets.push(st);
    });
    const records = Object.values(map).map(item => {
      const exercises = Object.values(item.exercisesMap);
      let doneSets = 0, warmupDoneSets = 0, volume = 0;
      exercises.forEach(ex => {
        const mult = ex.weightMode === 'per_hand' ? 2 : 1;
        ex.sets.forEach(s => {
          doneSets += 1;
          if (s.warmup) warmupDoneSets += 1;
          const parts = Array.isArray(s.drops) && s.drops.length > 0 ? s.drops : [{ weight: s.weight, reps: s.reps }];
          parts.forEach(p => { volume += (Number(p.weight) || 0) * mult * (Number(p.reps) || 0); });
        });
      });
      return { id: item.id, name: item.name, date: item.date, durationSec: item.durationSec, note: item.note, stats: { exercises: exercises.length, totalSets: doneSets, doneSets, warmupDoneSets, volume: Math.round(volume) }, exercises };
    }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    return ContentService.createTextOutput(JSON.stringify({ ok: true, records })).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(ContentService.MimeType.JSON);
  }
}`;
