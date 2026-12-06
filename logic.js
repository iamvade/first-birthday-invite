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
  wish: 500,
  food: 200,
  people: 20,
};

// Trim, collapse whitespace, drop control and invisible characters, cap by letters.
// Bidi overrides and isolates, zero-width space and marks, and the BOM can
// flip or hide text. The zero-width joiners (U+200C, U+200D) stay, because
// emoji such as a family are built with them.
const INVISIBLE_RE = /[\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function cleanText(value, max, { multiline = false } = {}) {
  let s = String(value ?? '').normalize('NFC').replace(INVISIBLE_RE, '');
  if (multiline) {
    s = s.replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g, '')
      .replace(/[ \t ]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .replace(/\n{3,}/g, '\n\n');
  } else {
    s = s.replace(/[\u0000-\u0008\u000E-\u001F\u007F-\u009F]/g, '').replace(/\s+/g, ' ');
  }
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
  const name = cleanText(input.name, LIMITS.name);
  const c = input.coming;
  const coming = c === true || c === 'yes' ? true : c === false || c === 'no' ? false : null;
  if (coming === null) errors.coming = 'required';

  let adults = 0;
  let children = 0;
  let food = '';
  if (coming) {
    adults = count(input.adults);
    children = count(input.children);
    if (adults === null) errors.adults = 'range';
    if (children === null) errors.children = 'range';
    if (adults === 0 && children === 0) errors.adults = 'none';
    food = cleanText(input.food, LIMITS.food, { multiline: true });
  }
  if (!name) errors.name = 'required';
  return result(errors, { coming, adults, children, food, name });
}

// Wish form → { ok, value } or { ok: false, errors }.
export function validateWish(input = {}) {
  const errors = {};
  const name = cleanText(input.name, LIMITS.name);
  const text = cleanText(input.text, LIMITS.wish, { multiline: true });
  if (!name) errors.name = 'required';
  if (!text) errors.text = 'required';
  return result(errors, { name, text });
}

// Saved wishes from any storage adapter are untrusted: anything that is not
// a list gives no wishes, and each item must pass validateWish.
export function cleanWishList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((w) => w !== null && typeof w === 'object')
    .map((w) => validateWish(w))
    .filter((r) => r.ok)
    .map((r) => r.value);
}

// One key per name and text, so a wish shown once is not shown twice.
export function wishKey(wish) {
  return JSON.stringify([
    cleanText(wish?.name, LIMITS.name),
    cleanText(wish?.text, LIMITS.wish, { multiline: true }),
  ]);
}

// "Охин {name}" + { name: 'Номин' } → "Охин Номин". Plain text in, plain text out.
export function fill(template, values) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (m, key) => (Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : m));
}

// The thank-you line after a send. `thanks` has two sets in content.js:
// `kept` while replies stay on the guest's phone, `sent` once they reach the
// family. kind: 'wish', 'coming' or 'notComing'.
export function thanksText(thanks, { sent, kind }) {
  return (sent ? thanks.sent : thanks.kept)[kind];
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

// The "not sent yet" line on the forms. It names the contact and the number
// only when a phone is set; otherwise the line without them.
export function noticeText(text, values) {
  const phone = String(values.contactPhone ?? '').trim();
  return fill(phone ? text.notSentYet : text.notSentYetNoPhone, values);
}
