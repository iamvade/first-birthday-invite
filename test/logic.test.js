import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid } from '../logic.js';

// The date words as content.js writes them (an independent copy, so a test
// fails if the code stops using what it is given).
const WORDS = {
  weekdays: ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'],
  monthDay: '{month}-р сарын {day}',
  monthTitle: '{year} оны {month}-р сар',
  full: '{year} оны {monthDay} · {weekday} · {time}',
};
const HOURS = 2;

test('month grid for March 2027 matches the mockup calendar, week starting Sunday', () => {
  const g = monthGrid('2027-03-13T12:00:00+08:00');
  assert.equal(g.year, 2027);
  assert.equal(g.month, 3);
  assert.equal(g.day, 13);
  assert.deepEqual(g.weeks, [
    [null, 1, 2, 3, 4, 5, 6],
    [7, 8, 9, 10, 11, 12, 13],
    [14, 15, 16, 17, 18, 19, 20],
    [21, 22, 23, 24, 25, 26, 27],
    [28, 29, 30, 31, null, null, null],
  ]);
});

test('month grid runs to six weeks when the month needs it (May 2027)', () => {
  const g = monthGrid('2027-05-01T10:00:00+08:00');
  assert.equal(g.weeks.length, 6);
  assert.deepEqual(g.weeks[0], [null, null, null, null, null, null, 1]);
  assert.deepEqual(g.weeks[5], [30, 31, null, null, null, null, null]);
});

test('month grid knows leap February (2028 has 29 days)', () => {
  const g = monthGrid('2028-02-10T12:00:00+08:00');
  assert.deepEqual(g.weeks.at(-1).filter(Boolean).at(-1), 29);
  assert.deepEqual(g.weeks[0], [null, null, 1, 2, 3, 4, 5]);
});

test('month grid uses the date written in the value, not the guest timezone', () => {
  // 00:30 in Ulaanbaatar is still the previous day in UTC and in the Americas.
  const g = monthGrid('2027-03-13T00:30:00+08:00');
  assert.equal(g.day, 13);
});

import { writtenDate } from '../logic.js';

test('written date matches the mockup cover line', () => {
  assert.equal(writtenDate('2027-03-13T12:00:00+08:00', WORDS), '2027 оны 3-р сарын 13 · Бямба · 12:00');
});

test('written date names each weekday and pads the minutes', () => {
  assert.equal(writtenDate('2027-03-14T09:05:00+08:00', WORDS), '2027 оны 3-р сарын 14 · Ням · 09:05');
  assert.equal(writtenDate('2027-03-17T18:30:00+08:00', WORDS), '2027 оны 3-р сарын 17 · Лхагва · 18:30');
});

import { countdown } from '../logic.js';

const START = '2027-03-13T12:00:00+08:00';
const startMs = Date.UTC(2027, 2, 13, 4, 0, 0); // 12:00 in Ulaanbaatar

test('countdown splits the time left into days, hours, minutes, seconds', () => {
  const now = startMs - ((3 * 24 + 4) * 3600 + 5 * 60 + 6) * 1000;
  assert.deepEqual(countdown(START, now, HOURS), { state: 'before', days: 3, hours: 4, minutes: 5, seconds: 6 });
});

test('countdown rounds partial seconds down', () => {
  assert.deepEqual(countdown(START, startMs - 1500, HOURS), { state: 'before', days: 0, hours: 0, minutes: 0, seconds: 1 });
});

test('countdown shows the started state from the start time, not zeros', () => {
  assert.deepEqual(countdown(START, startMs, HOURS), { state: 'started' });
  assert.deepEqual(countdown(START, startMs + 90 * 60 * 1000, HOURS), { state: 'started' });
});

test('countdown shows the ended state once the two-hour party is over', () => {
  assert.deepEqual(countdown(START, startMs + 2 * 3600 * 1000, HOURS), { state: 'ended' });
});

import { icsText } from '../logic.js';

const EVENT = {
  start: START,
  title: 'Номин 1 нас хүрлээ',
  location: '«Солонго» танхим, 3 давхар; Улаанбаатар',
  description: 'Line one\nback\\slash',
  now: Date.UTC(2026, 11, 6, 9, 30, 15),
  hours: HOURS,
};

const unfold = (text) => text.replace(/\r\n /g, '');

test('ics text is a calendar with one two-hour event in Ulaanbaatar time', () => {
  const lines = unfold(icsText(EVENT)).split('\r\n');
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.ok(lines.includes('VERSION:2.0'));
  assert.ok(lines.includes('BEGIN:VTIMEZONE'));
  assert.ok(lines.includes('TZID:Asia/Ulaanbaatar'));
  assert.ok(lines.includes('TZOFFSETTO:+0800'));
  assert.ok(lines.includes('DTSTART;TZID=Asia/Ulaanbaatar:20270313T120000'));
  assert.ok(lines.includes('DTEND;TZID=Asia/Ulaanbaatar:20270313T140000'));
  assert.ok(lines.includes('DTSTAMP:20261206T093015Z'));
  assert.ok(lines.includes('UID:20270313T120000-first-birthday@invite'));
  assert.ok(lines.includes('SUMMARY:Номин 1 нас хүрлээ'));
  assert.equal(lines.at(-2), 'END:VCALENDAR');
  assert.equal(lines.at(-1), '', 'file ends with CRLF');
});

test('ics text uses CRLF line endings only', () => {
  const text = icsText(EVENT);
  assert.ok(!/[^\r]\n/.test(text));
});

test('ics text escapes commas, semicolons, backslashes and newlines', () => {
  const lines = unfold(icsText(EVENT)).split('\r\n');
  assert.ok(lines.includes('LOCATION:«Солонго» танхим\\, 3 давхар\\; Улаанбаатар'));
  assert.ok(lines.includes('DESCRIPTION:Line one\\nback\\\\slash'));
});

test('ics text escapes a semicolon in the title', () => {
  const lines = unfold(icsText({ ...EVENT, title: 'Номин; 1 нас' })).split('\r\n');
  assert.ok(lines.includes('SUMMARY:Номин\\; 1 нас'));
});

test('ics text turns a bare CR and a CRLF into an escaped newline, never a raw CR', () => {
  const text = icsText({ ...EVENT, location: 'x\ry', description: 'a\r\nb' });
  const lines = unfold(text).split('\r\n');
  assert.ok(lines.includes('LOCATION:x\\ny'));
  assert.ok(lines.includes('DESCRIPTION:a\\nb'));
  assert.ok(!/\r(?!\n)/.test(text), 'no CR outside a CRLF line ending');
});

test('ics end time crosses midnight correctly', () => {
  const text = unfold(icsText({ ...EVENT, start: '2027-03-13T23:00:00+08:00' }));
  assert.ok(text.includes('DTEND;TZID=Asia/Ulaanbaatar:20270314T010000'));
});

test('ics lines fold at 75 octets without splitting a Cyrillic letter', () => {
  const long = 'Өглөөний цайнаас өмнө ирж бидэнтэй хамт баяраа тэмдэглээрэй, хүүхдүүдээ дагуулаарай';
  const text = icsText({ ...EVENT, description: long });
  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8', { fatal: true });
  for (const line of text.split('\r\n')) {
    const bytes = enc.encode(line);
    assert.ok(bytes.length <= 75, `line is ${bytes.length} octets: ${line}`);
    assert.doesNotThrow(() => dec.decode(bytes));
  }
  assert.ok(unfold(text).includes(`DESCRIPTION:${long.replace(',', '\\,')}`));
});

import { guestName, LIMITS } from '../logic.js';

test('guest name comes from ?to= in the link', () => {
  assert.equal(guestName('?to=%D0%91%D0%B0%D1%82%D0%B0%D0%B0'), 'Батаа');
  assert.equal(guestName('?to=Bat+Erdene&x=1'), 'Bat Erdene');
});

test('guest name is trimmed and inner whitespace collapsed', () => {
  assert.equal(guestName('?to=%20%20Сараа%20%0A%20эгч%20'), 'Сараа эгч');
});

test('guest name drops control characters', () => {
  assert.equal(guestName('?to=Bo%00ld%1B%7F'), 'Bold');
});

test('guest name is null when missing or blank, for the greeting with no name', () => {
  assert.equal(guestName(''), null);
  assert.equal(guestName('?x=1'), null);
  assert.equal(guestName('?to='), null);
  assert.equal(guestName('?to=%20%20'), null);
});

test('guest name is capped by letters, not bytes', () => {
  const long = 'Ө'.repeat(LIMITS.guestName + 10);
  const name = guestName(`?to=${encodeURIComponent(long)}`);
  assert.equal([...name].length, LIMITS.guestName);
  const emoji = guestName(`?to=${encodeURIComponent('👶'.repeat(LIMITS.guestName + 1))}`);
  assert.equal([...emoji].length, LIMITS.guestName);
});

test('guest name keeps markup characters as plain text for the page to show as text', () => {
  assert.equal(guestName('?to=%3Cb%3EHi%3C%2Fb%3E'), '<b>Hi</b>');
});

import { validateRsvp, validateWish } from '../logic.js';

test('rsvp for a family that is coming is accepted and cleaned', () => {
  const r = validateRsvp({ coming: 'yes', adults: '2', children: '1', food: '  Самрын харшилтай  ', name: ' Батаа ' });
  assert.deepEqual(r, { ok: true, value: { coming: true, adults: 2, children: 1, food: 'Самрын харшилтай', name: 'Батаа' } });
});

test('rsvp needs a name and a yes or no', () => {
  const r = validateRsvp({ coming: '', adults: 1, children: 0, food: '', name: '   ' });
  assert.equal(r.ok, false);
  assert.deepEqual(r.errors, { coming: 'required', name: 'required' });
});

test('rsvp that is coming needs at least one person, and at most the limit each', () => {
  assert.deepEqual(validateRsvp({ coming: 'yes', adults: 0, children: 0, name: 'Б' }).errors, { adults: 'none' });
  assert.deepEqual(validateRsvp({ coming: 'yes', adults: 21, children: -1, name: 'Б' }).errors, { adults: 'range', children: 'range' });
  assert.deepEqual(validateRsvp({ coming: 'yes', adults: 'two', children: 1.5, name: 'Б' }).errors, { adults: 'range', children: 'range' });
});

test('rsvp that is not coming drops the head count and food note', () => {
  const r = validateRsvp({ coming: 'no', adults: 3, children: 2, food: 'x', name: 'Б' });
  assert.deepEqual(r, { ok: true, value: { coming: false, adults: 0, children: 0, food: '', name: 'Б' } });
});

test('rsvp cuts the name and food note to their limits', () => {
  const r = validateRsvp({ coming: 'yes', adults: 1, children: 0, food: 'х'.repeat(500), name: 'Н'.repeat(100) });
  assert.equal([...r.value.name].length, LIMITS.name);
  assert.equal([...r.value.food].length, LIMITS.food);
});

test('wish needs a name and a text, cut to their limits, line breaks kept', () => {
  assert.deepEqual(validateWish({ name: '', text: ' ' }).errors, { name: 'required', text: 'required' });
  const r = validateWish({ name: ' Эмээ ', text: 'Эрүүл энх\r\n\r\n\r\n\r\nөсөөрэй ' + 'а'.repeat(600) });
  assert.equal(r.ok, true);
  assert.equal(r.value.name, 'Эмээ');
  assert.ok(r.value.text.startsWith('Эрүүл энх\n\nөсөөрэй '));
  assert.equal([...r.value.text].length, LIMITS.wish);
});

import { fill } from '../logic.js';

test('fill puts values into {placeholders} and leaves unknown ones visible', () => {
  assert.equal(fill('Бидний хайрт охин {name} нэг нас', { name: 'Номин' }), 'Бидний хайрт охин Номин нэг нас');
  assert.equal(fill('{date}-нээс өмнө', { date: '3-р сарын 1' }), '3-р сарын 1-нээс өмнө');
  assert.equal(fill('{other}', {}), '{other}');
});

import { startMs as startMsOf } from '../logic.js';

test('a start written with another offset is shown, counted and filed as the same Ulaanbaatar time', () => {
  const tokyo = '2027-03-13T13:00:00+09:00'; // the same instant as 12:00 in Ulaanbaatar
  const utc = '2027-03-13T04:00:00Z';
  for (const iso of [tokyo, utc]) {
    assert.equal(writtenDate(iso, WORDS), '2027 оны 3-р сарын 13 · Бямба · 12:00');
    assert.deepEqual(countdown(iso, startMs, HOURS), { state: 'started' });
    assert.deepEqual(countdown(iso, startMs - 1000, HOURS), { state: 'before', days: 0, hours: 0, minutes: 0, seconds: 1 });
    const lines = unfold(icsText({ ...EVENT, start: iso })).split('\r\n');
    assert.ok(lines.includes('DTSTART;TZID=Asia/Ulaanbaatar:20270313T120000'), iso);
    assert.ok(lines.includes('DTEND;TZID=Asia/Ulaanbaatar:20270313T140000'), iso);
  }
});

test('the calendar day follows Ulaanbaatar time when the start is written in UTC', () => {
  assert.equal(monthGrid('2027-03-12T16:30:00Z').day, 13); // 00:30 on the 13th in Ulaanbaatar
});

test('a start without an offset is refused, because its instant would depend on the guest', () => {
  assert.throws(() => startMsOf('2027-03-13T12:00:00'));
  assert.throws(() => writtenDate('2027-03-13T12:00:00', WORDS));
});

test('month grid for a month that starts on Sunday has no empty cell before the 1st (August 2027)', () => {
  const g = monthGrid('2027-08-01T12:00:00+08:00');
  assert.deepEqual(g.weeks, [
    [1, 2, 3, 4, 5, 6, 7],
    [8, 9, 10, 11, 12, 13, 14],
    [15, 16, 17, 18, 19, 20, 21],
    [22, 23, 24, 25, 26, 27, 28],
    [29, 30, 31, null, null, null, null],
  ]);
});

test('month grid for December runs to the 31st and stays in its year (December 2026)', () => {
  const g = monthGrid('2026-12-31T23:30:00+08:00');
  assert.equal(g.year, 2026);
  assert.equal(g.month, 12);
  assert.equal(g.day, 31);
  assert.deepEqual(g.weeks[0], [null, null, 1, 2, 3, 4, 5]);
  assert.deepEqual(g.weeks.at(-1), [27, 28, 29, 30, 31, null, null]);
});

test('month grid for a 28-day February that starts on Sunday is exactly four full weeks (February 2026)', () => {
  const g = monthGrid('2026-02-14T12:00:00+08:00');
  assert.equal(g.weeks.length, 4);
  assert.deepEqual(g.weeks[0], [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(g.weeks[3], [22, 23, 24, 25, 26, 27, 28]);
});

test('countdown one millisecond before the start still counts down', () => {
  assert.deepEqual(countdown(START, startMs - 1, HOURS), { state: 'before', days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test('countdown one millisecond before the end is still the started state', () => {
  assert.deepEqual(countdown(START, startMs + 2 * 3600 * 1000 - 1, HOURS), { state: 'started' });
});

import { monthDay, monthTitle } from '../logic.js';

test('date words come from the words given, not from the code', () => {
  const words = {
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    monthDay: '{day}/{month}',
    monthTitle: '{month}/{year}',
    full: '{weekday} {monthDay}/{year} at {time}',
  };
  assert.equal(writtenDate('2027-03-13T12:00:00+08:00', words), 'Sat 13/3/2027 at 12:00');
  assert.equal(monthDay('2027-03-01', words), '1/3');
  assert.equal(monthTitle('2027-03-13T12:00:00+08:00', words), '3/2027');
});

test('the reply-by date and the calendar heading are written with the content words', () => {
  assert.equal(monthDay('2027-03-01', WORDS), '3-р сарын 1');
  assert.equal(monthTitle('2027-03-13T12:00:00+08:00', WORDS), '2027 оны 3-р сар');
});

test('the party length given sets the ended state and the calendar end time', () => {
  assert.deepEqual(countdown(START, startMs + 2 * 3600 * 1000, 3), { state: 'started' });
  assert.deepEqual(countdown(START, startMs + 3 * 3600 * 1000, 3), { state: 'ended' });
  const lines = unfold(icsText({ ...EVENT, hours: 3 })).split('\r\n');
  assert.ok(lines.includes('DTEND;TZID=Asia/Ulaanbaatar:20270313T150000'));
});

test('a half-hour party length is allowed', () => {
  const lines = unfold(icsText({ ...EVENT, hours: 1.5 })).split('\r\n');
  assert.ok(lines.includes('DTEND;TZID=Asia/Ulaanbaatar:20270313T133000'));
  assert.deepEqual(countdown(START, startMs + 90 * 60 * 1000, 1.5), { state: 'ended' });
});

import { cleanWishList, wishKey } from '../logic.js';

test('saved wishes from storage keep only valid items, cleaned', () => {
  const list = cleanWishList([
    { name: ' Эмээ ', text: ' Эрүүл энх өсөөрэй ', savedAt: 'x' },
    null,
    'text',
    { name: 'Б' },
    { text: 'нэргүй' },
    { name: 'Ах', text: 42 },
  ]);
  assert.deepEqual(list, [
    { name: 'Эмээ', text: 'Эрүүл энх өсөөрэй' },
    { name: 'Ах', text: '42' },
  ]);
});

test('saved wishes that are not a list show no wishes', () => {
  for (const bad of [null, undefined, {}, 'x', 7, { length: 1, 0: { name: 'a', text: 'b' } }]) {
    assert.deepEqual(cleanWishList(bad), []);
  }
});

test('a wish key is the same for the same name and text, after cleaning', () => {
  assert.equal(wishKey({ name: ' Эмээ', text: 'Энх ' }), wishKey({ name: 'Эмээ', text: 'Энх' }));
  assert.notEqual(wishKey({ name: 'Эмээ', text: 'Энх' }), wishKey({ name: 'Эмээ Энх', text: '' }));
  assert.notEqual(wishKey({ name: 'а', text: 'бв' }), wishKey({ name: 'аб', text: 'в' }));
});

test('guest name and wishes drop bidi and zero-width controls but keep emoji joiners', () => {
  assert.equal(guestName(`?to=${encodeURIComponent('Ба‮таа​⁦﻿')}`), 'Батаа');
  assert.equal(validateWish({ name: 'А‏х', text: '‪энх‬' }).value.text, 'энх');
  const family = '👨‍👩‍👧';
  assert.equal(validateWish({ name: 'Ах', text: family }).value.text, family);
});

test('fill ignores names that only exist on every object', () => {
  assert.equal(fill('{constructor} {toString} {name}', { name: 'Н' }), '{constructor} {toString} Н');
});

import { thanksText, telHref } from '../logic.js';

const THANKS = {
  kept: { wish: 'kept wish', coming: 'kept yes', notComing: 'kept no' },
  sent: { wish: 'sent wish', coming: 'sent yes', notComing: 'sent no' },
};

test('while replies are not sent, the thank-you says the reply is only kept on this phone', () => {
  assert.equal(thanksText(THANKS, { sent: false, kind: 'wish' }), 'kept wish');
  assert.equal(thanksText(THANKS, { sent: false, kind: 'coming' }), 'kept yes');
  assert.equal(thanksText(THANKS, { sent: false, kind: 'notComing' }), 'kept no');
});

test('once replies are sent, the warm thank-you lines show', () => {
  assert.equal(thanksText(THANKS, { sent: true, kind: 'wish' }), 'sent wish');
  assert.equal(thanksText(THANKS, { sent: true, kind: 'coming' }), 'sent yes');
  assert.equal(thanksText(THANKS, { sent: true, kind: 'notComing' }), 'sent no');
});

test('a phone number becomes a tel: link of its digits and a leading plus', () => {
  assert.equal(telHref('+976 0000-0000'), 'tel:+97600000000');
  assert.equal(telHref('(0000) 00 00'), 'tel:00000000');
  assert.equal(telHref('javascript:alert(1)'), null, 'too few digits to be a number');
  assert.equal(telHref('нэг'), null);
  assert.equal(telHref(null), null);
});

test('a phone value with letters, commas or semicolons gives no tel: link', () => {
  assert.equal(telHref('+976 0000 0000 ext=9'), null, 'letters would be glued onto the digits');
  assert.equal(telHref('+976 0000 0000 дотуур 9'), null, 'Cyrillic letters too');
  assert.equal(telHref('+976 0000 0000,9'), null, 'a comma is a dial pause');
  assert.equal(telHref('+976 0000 0000;9'), null, 'a semicolon is a dial wait');
  assert.equal(telHref(''), null, 'no number set');
});

import { replyPrompt, noticeText } from '../logic.js';

test('the reply prompt names the reply-by date when there is one', () => {
  const p = { rsvpBy: '2026-12-16', withDate: 'Хариугаа {date} хүртэл өгнө үү.', withoutDate: 'Хариугаа өгнө үү.' };
  assert.equal(replyPrompt(p, WORDS, {}), 'Хариугаа 12-р сарын 16 хүртэл өгнө үү.');
});

test('with no reply-by date the reply prompt has no date in it', () => {
  const p = { withDate: 'Хариугаа {date} хүртэл өгнө үү.', withoutDate: 'Хариугаа өгнө үү.' };
  assert.equal(replyPrompt({ ...p, rsvpBy: '' }, WORDS, {}), 'Хариугаа өгнө үү.');
  assert.equal(replyPrompt({ ...p, rsvpBy: '  ' }, WORDS, {}), 'Хариугаа өгнө үү.');
  assert.equal(replyPrompt({ ...p, rsvpBy: null }, WORDS, {}), 'Хариугаа өгнө үү.');
});

test('the "not sent yet" line names the contact only when a phone is set', () => {
  const T = { notSentYet: 'Залгана уу: {contactName}, {contactPhone}.', notSentYetNoPhone: 'Бидэнд очихгүй.' };
  assert.equal(noticeText(T, { contactName: 'ээж Сарнай', contactPhone: '+976 1' }), 'Залгана уу: ээж Сарнай, +976 1.');
  assert.equal(noticeText(T, { contactName: 'ээж Сарнай', contactPhone: '' }), 'Бидэнд очихгүй.');
  assert.equal(noticeText(T, { contactName: 'ээж Сарнай', contactPhone: '   ' }), 'Бидэнд очихгүй.');
});
