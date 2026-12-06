// Fills the page from content.js and wires up the cover, countdown,
// calendar file, forms, tab bar and music. Every text from content.js,
// the link or a form goes on the page through textContent, never as HTML.

import content from './content.js';
import * as storage from './storage.js';
import {
  monthGrid, monthTitle, writtenDate, startTime, countdown,
  icsText, guestName, fill, LIMITS, validateRsvp, validateWish, cleanWishList, wishKey,
  thanksText, telHref, replyPrompt, noticeText,
} from './logic.js';

const T = content.text;
const vars = {
  name: content.name,
  hours: content.durationHours,
  contactName: content.contact?.name ?? '',
  contactPhone: content.contact?.phone ?? '',
};
const W = T.dateWords;
const $ = (id) => document.getElementById(id);
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const guest = guestName(window.location.search);

// Small element builder: children are strings (as text) or nodes.
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

function lookup(path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), T);
}

// A photo slot: the dashed placeholder stays until the file loads.
function photoSlot(el, src, { label, alt, eager = false, icon = null }) {
  el.classList.add('ph');
  const tag = h('span', { class: 'ph-label' }, icon, label);
  el.prepend(tag);
  if (!src) return;
  const img = h('img', { alt: alt || '', loading: eager ? 'eager' : 'lazy', decoding: 'async' });
  img.addEventListener('load', () => el.classList.add('loaded'), { once: true });
  img.addEventListener('error', () => img.remove(), { once: true });
  img.src = src;
  el.prepend(img);
}

function svgIcon(paths, size) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, v);
  for (const d of paths) {
    const p = document.createElementNS(ns, 'path');
    p.setAttribute('d', d);
    svg.append(p);
  }
  return svg;
}

// ---------- static text ----------
function fillText() {
  document.title = fill(T.pageTitle, vars);
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = fill(lookup(el.dataset.t) ?? '', vars);
  for (const el of document.querySelectorAll('[data-label]')) el.setAttribute('aria-label', fill(lookup(el.dataset.label) ?? '', vars));
}

// ---------- 1. cover ----------
function renderCover() {
  const greeting = $('greeting');
  greeting.textContent = '';
  if (guest) {
    const [before, after] = T.greetingWithName.split('{guest}');
    greeting.append(before ?? '', h('em', {}, guest), after ?? '');
  } else {
    greeting.textContent = T.greetingNoName;
  }
  photoSlot($('cover-photo'), content.photos?.cover, {
    label: T.coverPhoto, alt: '', eager: true,
    icon: svgIcon(['M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M9 13h.01M15 13h.01', 'M9.5 16a3.5 3.5 0 0 0 5 0'], 48),
  });
  $('cover-name').textContent = content.name;
  $('cover-date').textContent = writtenDate(content.start, W);
  $('cover-venue').textContent = content.venue;

  $('open').addEventListener('click', openInvite);
}

function openInvite() {
  const cover = $('cover');
  $('app').inert = false;
  document.body.classList.remove('locked');
  cover.classList.add('gone');
  cover.setAttribute('aria-hidden', 'true');
  cover.inert = true;
  $('invitation').focus({ preventScroll: true });
  window.scrollTo(0, 0);
  cover.addEventListener('transitionend', () => { cover.hidden = true; }, { once: true });
  if (reduceMotion.matches) cover.hidden = true;
}

// ---------- 2. invitation ----------
function renderInvitation() {
  photoSlot($('wide-photo'), content.photos?.wide, {
    label: T.widePhoto, alt: '',
    icon: svgIcon(['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M4 17l5-4 4 3 3-2 4 3'], 34),
  });
  $('invitation-line').textContent = fill(T.invitation, vars);
  const verse = $('verse');
  (T.verse || []).forEach((line, i) => { if (i) verse.append(h('br')); verse.append(fill(line, vars)); });
}

// ---------- 3. date and countdown ----------
function renderDate() {
  $('month-title').textContent = monthTitle(content.start, W);
  const g = monthGrid(content.start);
  const cal = $('calendar');
  W.weekdaysShort.forEach((d) => cal.append(h('b', {}, d)));
  for (const d of g.weeks.flat()) cal.append(h('span', { class: d === g.day ? 'day' : null }, d ?? ''));
  $('date-words').textContent = writtenDate(content.start, W);
  $('start-time').textContent = startTime(content.start);

  const box = $('countdown');
  const cells = T.countdownUnits.map((unit) => {
    const strong = h('strong', {}, '00');
    box.append(h('div', {}, strong, h('small', {}, unit)));
    return strong;
  });
  let timer = null;
  const tick = () => {
    const c = countdown(content.start, Date.now(), content.durationHours);
    if (c.state !== 'before') {
      box.hidden = true;
      $('countdown-title').hidden = true;
      $('today').hidden = false;
      $('today').textContent = c.state === 'started' ? T.started : T.ended;
      if (c.state === 'ended') clearInterval(timer);
      return;
    }
    [c.days, c.hours, c.minutes, c.seconds].forEach((n, i) => {
      const v = String(n).padStart(2, '0');
      if (cells[i].textContent !== v) cells[i].textContent = v;
    });
  };
  tick();
  timer = setInterval(tick, 1000);
}

// ---------- 4. place ----------
function renderPlace() {
  $('venue').textContent = content.venue;
  $('address').textContent = content.address;
  const map = $('map-link');
  if (/^https?:\/\//i.test(content.mapUrl || '')) map.href = content.mapUrl;
  else map.hidden = true;

  $('add-calendar').addEventListener('click', () => {
    const text = icsText({
      start: content.start,
      hours: content.durationHours,
      title: fill(T.calendarTitle, vars),
      location: [content.venue, content.address].filter(Boolean).join(', '),
      description: [fill(T.invitation, vars), content.mapUrl].filter(Boolean).join('\n'),
      now: Date.now(),
    });
    // Some in-app browsers block the download without telling the page, so
    // the date, time and place also show as text the guest can copy.
    const plain = $('calendar-text');
    plain.textContent = fill(T.calendarCopy, {
      ...vars,
      date: writtenDate(content.start, W),
      place: [content.venue, content.address].filter(Boolean).join(', '),
    });
    $('calendar-copy').hidden = false;
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = h('a', { href: url, download: 'urilga.ics' });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      // The text above is the fallback.
    }
  });
}

// ---------- 5. programme ----------
function renderProgramme() {
  const list = $('programme-list');
  for (const row of content.programme || []) {
    list.append(h('li', {},
      h('time', {}, row.time),
      h('i', { 'aria-hidden': 'true' }),
      h('span', {}, fill(row.title, vars), row.note ? h('small', {}, fill(row.note, vars)) : null),
    ));
  }
  const chips = $('programme-chips');
  for (const c of T.programmeChips || []) chips.append(h('li', {}, fill(c, vars)));
}

// ---------- 6. first year ----------
function renderFirstYear() {
  const months = $('months');
  for (const m of content.firstYear || []) {
    const slot = h('div');
    photoSlot(slot, m.photo, { label: m.label, alt: m.label });
    months.append(h('li', {}, slot));
  }
  const facts = $('facts');
  for (const f of content.facts || []) facts.append(h('li', {}, h('strong', {}, f.value), h('small', {}, f.label)));
}

// ---------- forms (shared) ----------
function setupNotice() {
  if (storage.REPLIES_SENT) return;
  for (const el of document.querySelectorAll('[data-notice]')) {
    el.textContent = noticeText(T, vars);
    el.hidden = false;
  }
}

function showErrors(form, prefix, errors, messages = {}) {
  let first = null;
  for (const el of form.querySelectorAll('.err')) { el.hidden = true; el.textContent = ''; }
  for (const el of form.querySelectorAll('[aria-invalid]')) el.removeAttribute('aria-invalid');
  for (const [field, code] of Object.entries(errors)) {
    const err = $(`${prefix}-${field}-err`);
    if (!err) continue;
    err.textContent = messages[field]?.[code] ?? T.errors[code] ?? T.errors.required;
    err.hidden = false;
    const input = form.querySelector(`[name="${field}"]`);
    if (input) {
      if (input.type !== 'radio') input.setAttribute('aria-invalid', 'true');
      const ids = new Set((input.getAttribute('aria-describedby') || '').split(' ').filter(Boolean));
      ids.add(err.id);
      input.setAttribute('aria-describedby', [...ids].join(' '));
      if (!first) first = input;
    }
  }
  first?.focus();
}

// Focuses a status line and scrolls it fully into view above the fixed tab
// bar. A plain focus() does not scroll a line that is already partly on
// screen, and the line grows when its text changes, so this measures it
// after the text is set and scrolls by what is still hidden.
function reveal(el) {
  if (document.activeElement !== el) el.focus({ preventScroll: true });
  const gap = 12;
  const bar = $('tabs').getBoundingClientRect().top;
  const box = el.getBoundingClientRect();
  let by = 0;
  if (box.bottom > bar - gap) by = box.bottom - (bar - gap);
  if (box.top - by < gap) by = box.top - gap;
  if (by) window.scrollBy({ top: by, behavior: 'instant' });
}

// Disables the button while saving; keeps what was typed when saving fails.
// Resolves true when saved, false when the save failed. The button is
// disabled, so it loses focus: focus moves to the status line instead, which
// then holds the thank-you or the error. After a save the button is left
// off when offAfterSave is set; after a failed save it is always back on.
async function submitWith(button, status, save, { offAfterSave = false } = {}) {
  const hadFocus = document.activeElement === button;
  button.disabled = true;
  status.classList.remove('bad');
  status.textContent = T.sending;
  if (hadFocus) reveal(status);
  let saved = false;
  try {
    await save();
    saved = true;
    status.textContent = '';
  } catch {
    status.classList.add('bad');
    status.textContent = T.sendFailed;
    reveal(status);
  }
  button.disabled = saved && offAfterSave;
  return saved;
}

// Puts the thank-you in the status line and keeps focus there.
function thank(status, kind) {
  status.textContent = thanksText(T.thanks, { sent: storage.REPLIES_SENT, kind });
  reveal(status);
}

function counter(input, out, max) {
  input.maxLength = max;
  const update = () => { out.textContent = `${[...input.value].length} / ${max}`; };
  input.addEventListener('input', update);
  update();
}

// ---------- 8. wishes ----------
function wishItem(w) {
  return h('li', { class: 'card' }, h('p', {}, `“${w.text}”`), h('small', {}, w.name));
}

function renderWishes() {
  const list = $('wish-list');
  // Each wish shows once, even when a remote list arrives after the guest's own.
  const shown = new Set();
  const show = (wishes) => {
    for (const w of cleanWishList(wishes)) {
      const key = wishKey(w);
      if (shown.has(key)) continue;
      shown.add(key);
      list.append(wishItem(w));
    }
  };
  show(content.wishes);

  const form = $('wish-form');
  form.elements.name.maxLength = LIMITS.name;
  counter(form.elements.text, $('wish-text-count'), LIMITS.wish);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = { name: form.elements.name.value, text: form.elements.text.value };
    const check = validateWish(input);
    showErrors(form, 'wish', check.ok ? {} : check.errors, {
      name: { required: T.errors.name },
      text: { required: T.errors.wishText },
    });
    if (!check.ok) return;
    const status = $('wish-status');
    if (!(await submitWith($('wish-send'), status, () => storage.saveWish(check.value)))) return;
    show([check.value]);
    // Clear the form only if the guest did not type more while it was sending.
    if (form.elements.name.value === input.name && form.elements.text.value === input.text) {
      form.reset();
      form.elements.text.dispatchEvent(new Event('input'));
    }
    thank(status, 'wish');
  });

  // Saved wishes load in the background; the form works meanwhile.
  storage.listWishes()
    .then(show)
    .catch(() => { /* Saved wishes could not be read; the examples still show. */ });
}

// ---------- 9. RSVP ----------
function renderRsvp() {
  const prompt = replyPrompt({ rsvpBy: content.rsvpBy, withDate: content.rsvpPrompt, withoutDate: content.rsvpPromptNoDate }, W, vars);
  $('rsvp-prompt').textContent = prompt;
  $('rsvp-prompt').hidden = !prompt;

  // No line without a number; a number that cannot be dialled shows as text.
  const contact = $('contact');
  const phone = String(content.contact?.phone ?? '').trim();
  if (phone) {
    const tel = telHref(phone);
    contact.append(fill(T.contactLabel, vars), ' ', tel ? h('a', { href: tel }, phone) : phone);
    contact.hidden = false;
  }

  const form = $('rsvp-form');
  const els = form.elements;
  els.name.maxLength = LIMITS.name;
  if (guest) els.name.value = [...guest].slice(0, LIMITS.name).join('');
  counter(els.food, $('rsvp-food-hint'), LIMITS.food);
  els.food.placeholder = T.foodHint;

  $('rsvp-adults-hint').textContent = `(${T.adultsHint})`;
  for (const b of form.querySelectorAll('.step-btn')) {
    const input = $(b.dataset.for);
    const what = input.id === 'rsvp-adults' ? T.adults : T.children;
    b.querySelector('[data-step-label]').textContent = `${what}: ${b.dataset.step < 0 ? T.less : T.more}`;
    b.addEventListener('click', () => {
      const n = Math.min(LIMITS.people, Math.max(0, (parseInt(input.value, 10) || 0) + Number(b.dataset.step)));
      input.value = String(n);
    });
  }

  const whenComing = $('when-coming');
  const sync = () => { whenComing.hidden = els.coming.value === 'no'; };
  for (const r of form.querySelectorAll('input[name="coming"]')) r.addEventListener('change', sync);
  sync();

  // One reply per answer: after a send the button stays off until the guest
  // changes something, so a second press does not send the same reply twice.
  const send = $('rsvp-send');
  let sent = false;
  const changed = () => {
    if (!sent) return;
    sent = false;
    send.disabled = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = {
      coming: els.coming.value,
      adults: els.adults.value,
      children: els.children.value,
      food: els.food.value,
      name: els.name.value,
    };
    const check = validateRsvp(input);
    showErrors(form, 'rsvp', check.ok ? {} : check.errors, {
      coming: { required: T.errors.choose },
      name: { required: T.errors.name },
    });
    if (!check.ok) return;
    const status = $('rsvp-status');
    if (!(await submitWith(send, status, () => storage.saveRsvp(check.value), { offAfterSave: true }))) return;
    thank(status, check.value.coming ? 'coming' : 'notComing');
    sent = true;
  });
  form.addEventListener('input', changed);
  form.addEventListener('change', changed);
  for (const b of form.querySelectorAll('.step-btn')) b.addEventListener('click', changed);
}

// ---------- 10. sign-off ----------
function renderSignOff() {
  $('signoff-names').textContent = content.signOff;
}

// ---------- tab bar ----------
function setupTabs() {
  const tabFor = {
    invitation: 'invitation', date: 'invitation', place: 'invitation', programme: 'invitation',
    'first-year': 'photos', gift: 'wishes', wishes: 'wishes', rsvp: 'rsvp', signoff: 'rsvp',
  };
  const sections = Object.keys(tabFor).map((id) => $(id));
  const links = [...document.querySelectorAll('#tabs a')];

  for (const a of links) {
    a.addEventListener('click', (e) => {
      const target = $(a.getAttribute('href').slice(1));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      history.replaceState(null, '', `#${target.id}`);
    });
  }

  let queued = false;
  const mark = () => {
    queued = false;
    const line = window.innerHeight * 0.35;
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) current = s;
    // At the very bottom, the last section counts even if it is short.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = sections[sections.length - 1];
    const tab = tabFor[current.id];
    for (const a of links) {
      if (a.dataset.tab === tab) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  mark();
}

// ---------- music ----------
// Off until the guest turns it on; no button when content.js names no file.
function setupMusic() {
  if (!content.music) return;
  const button = $('music');
  const label = $('music-label');
  const audio = h('audio', { src: content.music, loop: true, preload: 'none' });
  const sync = () => {
    const on = !audio.paused;
    button.setAttribute('aria-pressed', String(on));
    label.textContent = on ? T.musicOff : T.musicOn;
  };
  button.hidden = false;
  button.addEventListener('click', () => {
    if (audio.paused) audio.play().catch(() => {}); else audio.pause();
  });
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  audio.addEventListener('error', () => { button.hidden = true; });
  sync();
}

// ---------- start ----------
// The HTML alone shows a readable cover (name, date, place, hosts) for a
// browser where this script never runs or stops part-way. The page is locked
// under the cover first; the open button appears and the no-script lines go
// only once everything below has run, so a failure anywhere leaves the
// readable cover, not a dead button.
document.body.classList.add('locked');
$('app').inert = true;

fillText();
renderCover();
renderInvitation();
renderDate();
renderPlace();
renderProgramme();
renderFirstYear();
setupNotice();
renderWishes();
renderRsvp();
renderSignOff();
setupTabs();
setupMusic();

$('open').hidden = false;
$('fallback').remove();
