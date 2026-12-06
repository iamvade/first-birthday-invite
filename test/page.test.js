// The page's fixed structure in index.html and its words in content.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import content from '../content.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('the tab bar points at the invitation, the place and the reply form', () => {
  const tabs = [...html.matchAll(/<a href="#([\w-]+)" data-tab="(\w+)"><span data-t="tabs\.(\w+)">/g)].map((m) => m.slice(1));
  assert.deepEqual(tabs, [['invitation', 'invitation', 'invitation'], ['place', 'place', 'place'], ['rsvp', 'rsvp', 'rsvp']]);
  assert.deepEqual(content.text.tabs, { invitation: 'Урилга', place: 'Байршил', rsvp: 'Хариу' });
});

test('her first year shows the three facts and no month-by-month photos', () => {
  assert.ok(!/id="months"/.test(html));
  assert.equal(content.firstYear, undefined);
  assert.deepEqual(content.facts.map((f) => `${f.value} ${f.label}`), ['365 өдөр', '6 шүд', '«аабаа» анхны үг']);
});

test('the hidden field robots fill in is inert, so no person or screen reader reaches it', () => {
  assert.match(html, /<p class="trap" aria-hidden="true" inert>/);
});

test('the page names its own small icon, so the browser does not ask for /favicon.ico', () => {
  assert.match(html, /<link rel="icon" href="data:image\/svg\+xml,/);
});

test('the send button names the status line, so a keyboard or screen reader user hears why it is off', () => {
  assert.match(html, /<button type="submit" class="btn" id="rsvp-send" aria-describedby="rsvp-status">/);
});

test('the submit handler returns at once while a send is running, before it reads or checks the form', () => {
  const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const handler = app.slice(app.indexOf("form.addEventListener('submit'"));
  const guard = handler.search(/if \(state\.phase === 'sending'\) return;/);
  assert.ok(guard > 0, 'app.js submit handler has the sending guard');
  assert.ok(guard < handler.indexOf('validateRsvp('), 'the guard comes before the form is checked');
  assert.ok(guard < handler.indexOf('saveRsvp('), 'the guard comes before the send');
});
