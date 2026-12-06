/**
 * Replies for the birthday invitation, saved to this Google Sheet.
 *
 * Paste this whole file into Extensions > Apps Script of the sheet and
 * deploy it as a web app (README, "Turn on replies"). The invitation page
 * posts one reply at a time here; each reply is one row on the "Replies"
 * tab. A guest who sends again replaces their own row.
 *
 * Anyone with the web app's address can add rows, up to MAX_ROWS. Nobody
 * can read them through it: there is no doGet, and every answer is only
 * {"ok":true,"updated":…} or {"ok":false,"reason":…}.
 *
 * The checks below match the page's own (logic.js). test/contract.test.js
 * runs both against the same sample replies.
 *
 * @OnlyCurrentDoc  Google then asks for access to this spreadsheet only,
 *                  not to all of the owner's spreadsheets.
 */

var SHEET_NAME = 'Replies';
var HEADER = ['Хүлээн авсан (УБ цаг)', 'Хариуны дугаар', 'Нэр', 'Хариу', 'Том хүн', 'Хүүхэд'];
var ANSWERS = { yes: 'Ирнэ', no: 'Ирж чадахгүй' };

var LIMITS = { name: 60, people: 20 };
var MAX_BODY = 4096; // characters in one reply; a real one is under 300
var MAX_ROWS = 300; // replies kept; a new reply after that answers "full"
var LOCK_WAIT_MS = 10000;
// The page's reply id: 32 random hex digits (storage.js, ID_RE).
var ID_RE = /^[0-9a-f]{32}$/;
// Ulaanbaatar is UTC+8 all year (no summer time since 2017).
var UB_OFFSET_MS = 8 * 3600 * 1000;

function doPost(e) {
  var answer;
  try {
    answer = receive_(e && e.postData ? e.postData.contents : '');
  } catch (err) {
    answer = { ok: false, reason: 'error' };
  }
  return ContentService.createTextOutput(JSON.stringify(answer))
    .setMimeType(ContentService.MimeType.JSON);
}

// Checks one reply and writes its row. Returns the answer for the page.
function receive_(raw) {
  var check = checkReply_(raw);
  if (!check.ok) return check;

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(LOCK_WAIT_MS)) return { ok: false, reason: 'busy' };
  try {
    var sheet = repliesSheet_();
    var last = sheet.getLastRow();
    // Ids are written with a leading apostrophe (asText_); Sheets reads it
    // back without it, but strip one anyway so a match never depends on it.
    var ids = last > 1 ? sheet.getRange(2, 2, last - 1, 1).getValues().map(function (r) { return String(r[0]).replace(/^'/, ''); }) : [];
    var place = placeReply_(ids, check.value.id, MAX_ROWS);
    if (place.action === 'full') return { ok: false, reason: 'full' };
    var row = rowFor_(check.value, Date.now());
    var at = place.action === 'replace' ? place.index + 2 : last + 1;
    sheet.getRange(at, 1, 1, row.length).setValues([row]);
    SpreadsheetApp.flush();
    return { ok: true, updated: place.action === 'replace' };
  } finally {
    lock.releaseLock();
  }
}

// The "Replies" tab, made with its header row when it is missing.
function repliesSheet_() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADER.length).setValues([HEADER]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Where a reply goes, given the reply ids already in the sheet (in row
// order): replace the row with the same id, add a row, or refuse when the
// sheet is full. A guest who changes their answer is never refused.
function placeReply_(ids, id, maxRows) {
  var index = ids.indexOf(String(id));
  if (index >= 0) return { action: 'replace', index: index };
  if (ids.length >= maxRows) return { action: 'full' };
  return { action: 'append' };
}

// ---------- checks, the same as the page's validateRsvp ----------

// Soft hyphen, bidi marks, overrides and isolates, zero-width space, word
// joiner, BOM and tag characters can flip or hide text, and none of them is
// part of a name in Mongolian, Cyrillic or Latin script. The zero-width
// joiners stay, for emoji, and so does the Mongolian vowel separator
// (U+180E), for names in traditional script. Written as escapes, the same
// list as logic.js.
var INVISIBLE_RE = /[\u00AD\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

function cleanText_(value, max) {
  var s = String(value === null || value === undefined ? '' : value).normalize('NFC').replace(INVISIBLE_RE, '');
  s = s.replace(/[\u0000-\u0008\u000E-\u001F\u007F-\u009F]/g, '').replace(/\s+/g, ' ');
  s = s.trim();
  return Array.from(s).slice(0, max).join('').trim();
}

function count_(value) {
  if (value === '' || value === null || value === undefined) return 0;
  var n = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isInteger(n) && n >= 0 && n <= LIMITS.people ? n : null;
}

// The raw POST body → { ok: true, value: { id, coming, adults, children, name } }
// or { ok: false, reason } with reason one of too_big, bad_json, trap,
// bad_id, invalid (with errors: { field: code }, the page's codes).
function checkReply_(raw) {
  var text = typeof raw === 'string' ? raw : '';
  if (text.length > MAX_BODY) return { ok: false, reason: 'too_big' };
  var input;
  try {
    input = JSON.parse(text);
  } catch (err) {
    return { ok: false, reason: 'bad_json' };
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { ok: false, reason: 'bad_json' };
  // The page has a hidden field that people never see or fill in.
  if (input.trap !== undefined && input.trap !== null && String(input.trap) !== '') return { ok: false, reason: 'trap' };
  if (typeof input.id !== 'string' || !ID_RE.test(input.id)) return { ok: false, reason: 'bad_id' };

  var errors = {};
  var name = typeof input.name === 'string' ? cleanText_(input.name, LIMITS.name) : '';
  var c = input.coming;
  var coming = c === true || c === 'yes' ? true : c === false || c === 'no' ? false : null;
  if (coming === null) errors.coming = 'required';
  var adults = 0;
  var children = 0;
  if (coming) {
    adults = count_(input.adults);
    children = count_(input.children);
    if (adults === null) errors.adults = 'range';
    if (children === null) errors.children = 'range';
    if (adults === 0 && children === 0) errors.adults = 'none';
  }
  if (!name) errors.name = 'required';
  if (Object.keys(errors).length) return { ok: false, reason: 'invalid', errors: errors };
  return { ok: true, value: { id: input.id, coming: coming, adults: adults, children: children, name: name } };
}

// ---------- the row ----------

// "2026-12-19 18:05:00", Ulaanbaatar wall-clock time.
function ubTime_(ms) {
  var d = new Date(ms + UB_OFFSET_MS);
  var p = function (n) { return (n < 10 ? '0' : '') + n; };
  return d.getUTCFullYear() + '-' + p(d.getUTCMonth() + 1) + '-' + p(d.getUTCDate()) + ' ' +
    p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds());
}

// A leading apostrophe makes Sheets store the cell as plain text: a name
// such as "=IMPORTDATA(…)", "+976…" or "12-19" is never read as a formula,
// a number or a date. The apostrophe itself is not shown.
function asText_(s) {
  return "'" + s;
}

// The sheet row: time received, reply id, name, answer, adults, children.
function rowFor_(value, receivedMs) {
  return [
    asText_(ubTime_(receivedMs)),
    asText_(value.id),
    asText_(value.name),
    asText_(value.coming ? ANSWERS.yes : ANSWERS.no),
    value.adults,
    value.children,
  ];
}
