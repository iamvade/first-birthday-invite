// The cover in index.html carries plain Mongolian text for a guest whose
// browser never runs the script. It copies a few values from content.js;
// these tests fail when the two drift apart.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import content from '../content.js';
import { writtenDate } from '../logic.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

// Text of the element with this id; tags inside are dropped, entities kept.
function textOf(id) {
  const m = new RegExp(`id="${id}"[^>]*>([\\s\\S]*?)</`).exec(html);
  assert.ok(m, `index.html has no element with id="${id}"`);
  return m[1].replace(/<[^>]+>/g, '').trim();
}

test('the static cover shows her name and the date as content.js writes them', () => {
  assert.equal(textOf('cover-name'), content.name);
  assert.equal(textOf('cover-date'), writtenDate(content.start, content.text.dateWords));
});

test('the static cover shows the venue, the address and the parents from content.js', () => {
  assert.equal(textOf('cover-venue'), content.venue);
  assert.equal(textOf('fallback-address'), content.address);
  assert.equal(textOf('fallback-hosts'), content.signOff);
});

test('the static cover button and line read as content.js writes them', () => {
  assert.ok(html.includes(`<span data-t="open">${content.text.open}</span>`));
  assert.ok(html.includes(`data-t="turnsOne">${content.text.turnsOne}</p>`));
  assert.equal(textOf('greeting'), content.text.greetingNoName);
});
