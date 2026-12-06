// Pure logic for the invitation page. No DOM, no clock, no storage:
// everything here takes its inputs as arguments so it runs the same
// in the browser and under `node --test`.

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
// Ulaanbaatar is UTC+8 all year (no summer time since 2017).
const UB_OFFSET_MS = 8 * 3600e3;

// The absolute instant of a date and time. The value must carry its own
// offset (+08:00 in content.js), so every guest's clock agrees on it.
export function startMs(iso) {
  const s = String(iso);
  const ms = DATETIME_RE.test(s) ? Date.parse(s) : NaN;
  if (Number.isNaN(ms)) throw new Error(`Not an ISO date and time with an offset: ${iso}`);
  return ms;
}

// The one place a date value is read. A date and time gives its wall-clock
// fields in Ulaanbaatar time, whatever offset it was written with and
// whatever the guest's own timezone; a date alone ('2027-03-01') gives that
// calendar day.
export function parseLocal(iso) {
  const date = DATE_RE.exec(String(iso));
  if (date) {
    const [year, month, day] = date.slice(1).map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    if (d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) throw new Error(`Not a calendar date: ${iso}`);
    return { year, month, day, hour: 0, minute: 0 };
  }
  const ub = new Date(startMs(iso) + UB_OFFSET_MS);
  return {
    year: ub.getUTCFullYear(),
    month: ub.getUTCMonth() + 1,
    day: ub.getUTCDate(),
    hour: ub.getUTCHours(),
    minute: ub.getUTCMinutes(),
  };
}

// 0 = Sunday … 6 = Saturday, for a calendar date (timezone free).
function weekday(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Weeks of the event's month, Sunday first; empty cells are null.
export function monthGrid(iso) {
  const { year, month, day } = parseLocal(iso);
  const cells = Array(weekday(year, month, 1)).fill(null);
  for (let d = 1; d <= daysInMonth(year, month); d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return { year, month, day, weeks };
}

const pad2 = (n) => String(n).padStart(2, '0');

// Dates are written with the words in content.js (text.dateWords):
//   weekdays    seven names, Sunday first
//   monthDay    '{month}-р сарын {day}'
//   monthTitle  '{year} оны {month}-р сар'
//   full        '{year} оны {monthDay} · {weekday} · {time}'
function dateValues(iso, words) {
  const { year, month, day, hour, minute } = parseLocal(iso);
  const values = { year, month, day, weekday: words.weekdays[weekday(year, month, day)], time: `${pad2(hour)}:${pad2(minute)}` };
  values.monthDay = fill(words.monthDay, values);
  return values;
}

// "3-р сарын 13": month and day in words, no year.
export function monthDay(iso, words) {
  return dateValues(iso, words).monthDay;
}

// "2027 оны 3-р сарын 13 · Бямба · 12:00"
export function writtenDate(iso, words) {
  return fill(words.full, dateValues(iso, words));
}

// "12:00"
export function startTime(iso) {
  const { hour, minute } = parseLocal(iso);
  return `${pad2(hour)}:${pad2(minute)}`;
}

// "2027 оны 3-р сар", the calendar heading.
export function monthTitle(iso, words) {
  return fill(words.monthTitle, dateValues(iso, words));
}

// { state: 'before', days, hours, minutes, seconds } until the start,
// then { state: 'started' } for the party's length in hours, then { state: 'ended' }.
export function countdown(iso, nowMs, hours) {
  const start = startMs(iso);
  if (nowMs >= start + hours * 3600e3) return { state: 'ended' };
  if (nowMs >= start) return { state: 'started' };
  const s = Math.floor((start - nowMs) / 1000);
  return {
    state: 'before',
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

// Ulaanbaatar wall-clock time plus some hours, as "YYYYMMDDTHHMMSS" (no zone).
function icsLocal(iso, plusHours = 0) {
  const { year, month, day, hour, minute } = parseLocal(iso);
  const d = new Date(Date.UTC(year, month - 1, day, hour, minute + Math.round(plusHours * 60)));
  return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}00`;
}

function icsUtc(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function icsEscape(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

const utf8 = new TextEncoder();

// RFC 5545 folding: at most 75 octets a line, continuation lines start with
// a space, and a multi-byte letter is never split.
function icsFold(line) {
  const out = [];
  let current = '';
  let size = 0;
  let limit = 75;
  for (const ch of line) {
    const n = utf8.encode(ch).length;
    if (size + n > limit) {
      out.push(current);
      current = ' ';
      size = 1;
      limit = 75;
    }
    current += ch;
    size += n;
  }
  out.push(current);
  return out.join('\r\n');
}

// The .ics calendar file for the party, `hours` long, in Ulaanbaatar time
// (UTC+8 all year since 2017, so one STANDARD rule is enough).
export function icsText({ start, hours, title, location, description, now }) {
  const stamp = icsLocal(start);
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//first-birthday-invite//MN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Ulaanbaatar',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:+08',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${stamp}-first-birthday@invite`,
    `DTSTAMP:${icsUtc(now)}`,
    `DTSTART;TZID=Asia/Ulaanbaatar:${stamp}`,
    `DTEND;TZID=Asia/Ulaanbaatar:${icsLocal(start, hours)}`,
    `SUMMARY:${icsEscape(title)}`,
    `LOCATION:${icsEscape(location)}`,
    `DESCRIPTION:${icsEscape(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

// Input limits, counted in letters (code points).
export const LIMITS = {
  guestName: 40,
  name: 60,
  people: 20,
};

// Trim, collapse whitespace, drop control and invisible characters, cap by letters.
// The soft hyphen, bidi marks, overrides and isolates, zero-width space,
// word joiner, BOM and tag characters can flip or hide text, and none of
// them is part of a name in Mongolian, Cyrillic or Latin script. Kept: the
// zero-width joiners (U+200C, U+200D), because emoji such as a family are
// built with them, and the Mongolian vowel separator (U+180E), which names
// in traditional script use. apps-script/Code.gs has the same list.
const INVISIBLE_RE = /[\u00AD\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF\u{E0000}-\u{E007F}]/gu;

export function cleanText(value, max) {
  let s = String(value ?? '').normalize('NFC').replace(INVISIBLE_RE, '');
  s = s.replace(/[\u0000-\u0008\u000E-\u001F\u007F-\u009F]/g, '').replace(/\s+/g, ' ');
  s = s.trim();
  return [...s].slice(0, max).join('').trim();
}

// The guest's name from the link's query string (`?to=<name>`), or null.
// The result is plain text: the page must show it with textContent.
export function guestName(search) {
  let raw;
  try {
    raw = new URLSearchParams(search).get('to');
  } catch {
    return null;
  }
  const name = cleanText(raw, LIMITS.guestName);
  return name || null;
}

// Two names belong to the same guest when they match once cleaned the way a
// sent name is, with capitals and spaces ignored. The reply id (storage.js),
// the "new reply" hint and the link's name all use this one comparison.
const foldName = (name) => cleanText(name, LIMITS.name).toLowerCase();
export function sameName(a, b) {
  return foldName(a) === foldName(b);
}

// The reply kept in this browser, unless the link names someone else: a
// link for another guest opens as a first visit, with the link's name.
export function keptForLink(kept, guest) {
  if (!kept) return null;
  return guest && !sameName(guest, kept.value?.name) ? null : kept;
}

function count(value) {
  if (value === '' || value === null || value === undefined) return 0;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  return Number.isInteger(n) && n >= 0 && n <= LIMITS.people ? n : null;
}

function result(errors, value) {
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

// RSVP form → { ok, value } or { ok: false, errors: { field: code } }.
// Codes: 'required', 'range' (not a whole number 0–20), 'none' (no one coming).
export function validateRsvp(input = {}) {
  const errors = {};
  const name = typeof input.name === 'string' ? cleanText(input.name, LIMITS.name) : '';
  const c = input.coming;
  const coming = c === true || c === 'yes' ? true : c === false || c === 'no' ? false : null;
  if (coming === null) errors.coming = 'required';

  let adults = 0;
  let children = 0;
  if (coming) {
    adults = count(input.adults);
    children = count(input.children);
    if (adults === null) errors.adults = 'range';
    if (children === null) errors.children = 'range';
    if (adults === 0 && children === 0) errors.adults = 'none';
  }
  if (!name) errors.name = 'required';
  return result(errors, { coming, adults, children, name });
}

// "Охин {name}" + { name: 'Охин' } → "Охин Охин". Plain text in, plain text out.
export function fill(template, values) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (m, key) => (Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : m));
}

// The thank-you line after a send. `thanks` has three sets in content.js:
// `kept` while replies stay on the guest's phone, `sent` once the sheet has
// saved the reply, and `updated` when that reply replaced the guest's
// earlier one. kind: 'coming' or 'notComing'.
export function thanksText(thanks, { sent, updated = false, kind }) {
  if (!sent) return thanks.kept[kind];
  return (updated ? thanks.updated : thanks.sent)[kind];
}

// "+976 0000-0000" → "tel:+97600000000"; null when it is not a phone number.
// A value with letters, commas or semicolons ("ext=9", a dial pause) gives
// null, so a wrong value in content.js is shown as text and never dialled.
export function telHref(phone) {
  const s = String(phone ?? '').trim();
  if (/[\p{L},;]/u.test(s)) return null;
  const digits = s.replace(/\D/g, '');
  if (digits.length < 4) return null;
  return `tel:${s.startsWith('+') ? '+' : ''}${digits}`;
}

// The line under the RSVP heading. With a reply-by date (YEAR-MONTH-DAY)
// it is `withDate` with {date} as "12-р сарын 16"; with none, `withoutDate`.
export function replyPrompt({ rsvpBy, withDate, withoutDate }, words, values) {
  const by = String(rsvpBy ?? '').trim();
  if (!by) return fill(withoutDate, values);
  return fill(withDate, { ...values, date: monthDay(by, words) });
}

// The "not sent yet" line on the reply form. It names the contact and the number
// only when a phone is set; otherwise the line without them.
export function noticeText(text, values) {
  const phone = String(values.contactPhone ?? '').trim();
  return fill(phone ? text.notSentYet : text.notSentYetNoPhone, values);
}

// ---------- the reply form ----------
// Failures that sending again can cure: the connection, the time limit, an
// answer the browser could not read, a busy sheet, an error in the script.
// Every other reason (full, trap, bad_id, invalid, …) fails again however
// often the guest presses send.
export const RETRY_REASONS = ['network', 'timeout', 'unreadable', 'busy', 'error'];

// The form's state, moved on by one event at a time:
//   { type: 'load', stored, repliesSent }  the page opens; `stored` is the
//                     last reply kept in this browser ({ status: 'sent' |
//                     'kept' | 'unsent' }) or null
//   { type: 'send' }  the guest pressed send and the form was valid
//   { type: 'ok', kind, updated, otherName }  saved; kind 'coming' or
//                     'notComing'
//   { type: 'fail', reason }  not saved; reason is storage.js's fixed code
//   { type: 'change', otherName }  the guest changed anything in the form
// otherName is true when the name in the form would make a new reply (a new
// row) rather than change the one sent last (storage.js newGuest).
// A send while a send is running changes nothing.
// Phases: idle, sending, sent, changed (after a send, not sent yet),
// failed, back (a return visit with a reply kept in this browser).
export function replyStep(state = { phase: 'idle' }, event = {}) {
  switch (event.type) {
    case 'load': {
      const kept = event.stored;
      if (!kept || typeof kept !== 'object') return { phase: 'idle' };
      if (!event.repliesSent) return { phase: 'back', saved: 'kept' };
      if (kept.status === 'sent') return { phase: 'back', saved: 'sent' };
      // 'kept': kept before the sheet was turned on, so no request was made.
      if (kept.status === 'kept') return { phase: 'back', saved: 'notSent' };
      // 'unsent' (or anything else): a request may have reached the sheet.
      return { phase: 'back', saved: 'unsure' };
    }
    case 'send':
      if (state.phase === 'sending') return state;
      return { phase: 'sending', changedWhileSending: false };
    case 'ok':
      if (state.changedWhileSending) return { phase: 'changed', otherName: event.otherName === true };
      return { phase: 'sent', kind: event.kind, updated: event.updated === true };
    case 'fail':
      return { phase: 'failed', retry: RETRY_REASONS.includes(event.reason) };
    case 'change':
      if (state.phase === 'sending') return { ...state, changedWhileSending: true };
      if (state.phase === 'sent' || state.phase === 'changed') return { phase: 'changed', otherName: event.otherName === true };
      if (state.phase === 'back' && (state.saved === 'sent' || state.saved === 'kept')) return { phase: 'changed', otherName: event.otherName === true };
      return state;
    default:
      return state;
  }
}

// What the status line says and whether the send button is on.
// `T` is content.text; `sent` is true when replies go to the sheet.
export function replyView(state, T, { sent }) {
  switch (state.phase) {
    case 'sending':
      return { text: T.sending, bad: false, disabled: true };
    case 'sent':
      return { text: thanksText(T.thanks, { sent, updated: state.updated, kind: state.kind }), bad: false, disabled: true };
    case 'changed':
      return { text: state.otherName ? T.otherName : T.changedNotSent, bad: false, disabled: false };
    case 'back':
      if (state.saved === 'unsure') return { text: T.returnUnsent, bad: false, disabled: false };
      if (state.saved === 'notSent') return { text: T.returnNotSent, bad: false, disabled: false };
      return { text: state.saved === 'sent' ? T.returnSent : T.returnKept, bad: false, disabled: true };
    case 'failed':
      return { text: state.retry ? T.sendFailed : T.sendRefused, bad: true, disabled: false };
    default:
      return { text: '', bad: false, disabled: false };
  }
}
