// The web app as Apps Script runs it: doPost with the sheet, the lock and
// the Content service stubbed (test/support/apps-script.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { loadCodeGs, post } from './support/apps-script.js';

const plain = (v) => JSON.parse(JSON.stringify(v));
const reply = (n, extra = {}) => ({ id: String(n).padStart(32, '0'), coming: 'yes', adults: 1, children: 0, name: `Зочин ${n}`, trap: '', ...extra });

test('the first reply makes the Replies tab with its header row, frozen', () => {
  const { gs, sheets } = loadCodeGs();
  post(gs, reply(1));
  const sheet = sheets.get('Replies');
  assert.deepEqual(sheet.rows[0], ['Хүлээн авсан (УБ цаг)', 'Хариуны дугаар', 'Нэр', 'Хариу', 'Том хүн', 'Хүүхэд']);
  assert.equal(sheet.frozen, 1);
  assert.equal(sheet.getLastRow(), 2);
});

test('answers are JSON and say only ok, updated or a reason', () => {
  const { gs } = loadCodeGs();
  const saved = post(gs, reply(1));
  assert.equal(saved.mime, 'application/json');
  assert.deepEqual(plain(saved.answer), { ok: true, updated: false });
  assert.deepEqual(plain(post(gs, reply(2, { coming: 'maybe' })).answer), { ok: false, reason: 'invalid', errors: { coming: 'required' } });
  assert.deepEqual(plain(post(gs, reply(3, { trap: 'x' })).answer), { ok: false, reason: 'trap' });
});

test('a reply is written, and flushed, before the answer says ok', () => {
  const t = loadCodeGs();
  post(t.gs, reply(1));
  assert.equal(t.sheets.get('Replies').written.at(-1).row, 2);
  assert.ok(t.flushes() >= 1);
});

test('the same reply id replaces its row even if Sheets hands back the apostrophe', () => {
  const { gs, sheets } = loadCodeGs({ keepApostrophe: true });
  post(gs, reply(1));
  assert.deepEqual(plain(post(gs, reply(1, { coming: 'no' })).answer), { ok: true, updated: true });
  assert.equal(sheets.get('Replies').getLastRow(), 2);
});

test('after the cap a new guest gets "full", and nothing is written', () => {
  const { gs, sheets } = loadCodeGs();
  gs.MAX_ROWS = 3;
  for (let n = 1; n <= 3; n++) assert.equal(post(gs, reply(n)).answer.ok, true);
  assert.deepEqual(plain(post(gs, reply(4)).answer), { ok: false, reason: 'full' });
  assert.equal(sheets.get('Replies').getLastRow(), 4);
});

test('at the cap a guest can still change their answer', () => {
  const { gs, sheets } = loadCodeGs();
  gs.MAX_ROWS = 2;
  post(gs, reply(1));
  post(gs, reply(2));
  assert.deepEqual(plain(post(gs, reply(1, { coming: 'no' })).answer), { ok: true, updated: true });
  assert.equal(sheets.get('Replies').rows[1][3], "'Ирж чадахгүй");
});

test('when the lock stays taken the answer is "busy" and nothing is written', () => {
  const t = loadCodeGs();
  post(t.gs, reply(1));
  t.lock.busy = true;
  assert.deepEqual(plain(post(t.gs, reply(2)).answer), { ok: false, reason: 'busy' });
  assert.equal(t.sheets.get('Replies').getLastRow(), 2);
});

test('the lock is released after every write, also after a refusal', () => {
  const t = loadCodeGs();
  t.gs.MAX_ROWS = 1;
  post(t.gs, reply(1));
  assert.equal(t.lock.held, false);
  post(t.gs, reply(2));
  assert.equal(t.lock.held, false);
});

test('an error inside the script answers "error", never ok', () => {
  const t = loadCodeGs();
  t.gs.SpreadsheetApp.getActiveSpreadsheet = () => { throw new Error('no sheet'); };
  assert.deepEqual(plain(post(t.gs, reply(1)).answer), { ok: false, reason: 'error' });
  assert.equal(t.lock.held, false);
});

test('a POST with no body answers bad_json', () => {
  const { gs } = loadCodeGs();
  assert.deepEqual(plain(JSON.parse(gs.doPost({}).getContent())), { ok: false, reason: 'bad_json' });
});

test('there is no doGet, so the address shows no replies', () => {
  const { gs } = loadCodeGs();
  assert.equal(typeof gs.doGet, 'undefined');
});

test('the time received is Ulaanbaatar time whatever the clock zone', () => {
  const { gs } = loadCodeGs();
  assert.equal(gs.ubTime_(Date.parse('2026-12-19T10:00:00Z')), '2026-12-19 18:00:00');
  assert.equal(gs.ubTime_(Date.parse('2026-12-31T16:30:05Z')), '2027-01-01 00:30:05');
});

test('the sheet takes at most 300 replies', () => {
  assert.equal(loadCodeGs().gs.MAX_ROWS, 300);
});

test('the script asks for this spreadsheet only and calls no other Google service', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
  assert.match(src, /@OnlyCurrentDoc/);
  for (const name of ['DriveApp', 'UrlFetchApp', 'MailApp', 'GmailApp', 'ScriptApp', 'openById', 'openByUrl',
    'DocumentApp', 'CalendarApp', 'PropertiesService', 'CacheService', 'HtmlService']) {
    assert.ok(!src.includes(name), `Code.gs names ${name}`);
  }
  assert.ok(!/\beval\b/.test(src), 'Code.gs names eval');
});

test('the repository holds no Apps Script manifest, which could ask for more than @OnlyCurrentDoc', () => {
  assert.equal(existsSync(new URL('../apps-script/appsscript.json', import.meta.url)), false);
});
