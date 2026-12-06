// Loads apps-script/Code.gs into a Node vm context with the Apps Script
// globals it uses stubbed: an in-memory spreadsheet, a lock and the Content
// service. The tests and the local stand-in both use it, so they run the
// very file the owner pastes into Apps Script.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const CODE = readFileSync(new URL('../../apps-script/Code.gs', import.meta.url), 'utf8');

// A sheet as Apps Script shows it: rows of cells, 1-based ranges.
// A text cell written with a leading apostrophe reads back without it, as
// in Sheets (keepApostrophe: true reads it back as written, in case Sheets
// ever does), and `written` keeps exactly what the script wrote.
function fakeSheet(name, { keepApostrophe = false } = {}) {
  const rows = [];
  const written = [];
  let frozen = 0;
  const sheet = {
    name,
    rows,
    written,
    get frozen() { return frozen; },
    getName: () => name,
    getLastRow: () => rows.length,
    setFrozenRows: (n) => { frozen = n; },
    getRange(row, col, numRows = 1, numCols = 1) {
      return {
        getValues() {
          const out = [];
          for (let r = 0; r < numRows; r++) {
            const line = rows[row - 1 + r] ?? [];
            const cells = [];
            for (let c = 0; c < numCols; c++) {
              const v = line[col - 1 + c];
              cells.push(v === undefined ? '' : typeof v === 'string' && !keepApostrophe ? v.replace(/^'/, '') : v);
            }
            out.push(cells);
          }
          return out;
        },
        setValues(values) {
          values.forEach((line, r) => {
            const at = row - 1 + r;
            while (rows.length <= at) rows.push([]);
            line.forEach((v, c) => { rows[at][col - 1 + c] = v; });
            written.push({ row: row + r, values: [...line] });
          });
        },
      };
    },
  };
  return sheet;
}

export function loadCodeGs({ now = () => Date.now(), keepApostrophe = false } = {}) {
  const sheets = new Map();
  const spreadsheet = {
    getSheetByName: (n) => sheets.get(n) ?? null,
    insertSheet: (n) => { const s = fakeSheet(n, { keepApostrophe }); sheets.set(n, s); return s; },
  };
  const lock = { held: false, busy: false, waits: 0 };
  const LockService = {
    getScriptLock: () => ({
      tryLock: () => { lock.waits++; if (lock.busy) return false; lock.held = true; return true; },
      releaseLock: () => { lock.held = false; },
    }),
  };
  const ContentService = {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (text) => {
      const out = { text, mime: 'text/plain', setMimeType(m) { out.mime = m; return out; }, getContent: () => out.text };
      return out;
    },
  };
  let flushes = 0;
  const SpreadsheetApp = {
    getActiveSpreadsheet: () => spreadsheet,
    flush: () => { flushes++; },
  };
  const ctx = vm.createContext({
    SpreadsheetApp, LockService, ContentService,
    Date: class extends Date { static now() { return now(); } },
    JSON, Math, Object, String, Number, Array, RegExp, Error,
  });
  vm.runInContext(CODE, ctx, { filename: 'Code.gs' });
  return { gs: ctx, sheets, lock, flushes: () => flushes };
}

// Calls doPost the way Apps Script does for a text/plain POST and returns
// the parsed answer and its MIME type.
export function post(gs, body) {
  const contents = typeof body === 'string' ? body : JSON.stringify(body);
  const out = gs.doPost({ postData: { contents, length: contents.length, type: 'text/plain', name: 'postData' }, contentLength: contents.length, parameter: {}, parameters: {}, queryString: '' });
  return { answer: JSON.parse(out.getContent()), mime: out.mime };
}
