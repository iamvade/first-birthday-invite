// The reply contract: the page and the Apps Script must agree on every
// sample in replies.contract.json. The page side is validateRsvp from
// logic.js; the script side is apps-script/Code.gs, loaded with its Apps
// Script globals stubbed (test/support/apps-script.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateRsvp, LIMITS, cleanText } from '../logic.js';
import { loadCodeGs, post } from './support/apps-script.js';

const contract = JSON.parse(readFileSync(new URL('./replies.contract.json', import.meta.url), 'utf8'));
const receivedAt = Date.parse(contract.receivedAt);
// Values from the vm context have that context's prototypes; compare as plain data.
const plain = (v) => JSON.parse(JSON.stringify(v));
const raw = (c) => ('raw' in c ? c.raw : JSON.stringify(c.body));

for (const c of contract.cases.filter((c) => !c.scriptOnly)) {
  test(`page: ${c.name}`, () => {
    const r = validateRsvp(c.body);
    if (c.expect.ok) assert.deepEqual(r, { ok: true, value: c.expect.value });
    else assert.deepEqual(r, { ok: false, errors: c.expect.errors });
  });
}

for (const c of contract.cases) {
  test(`script: ${c.name}`, () => {
    const { gs } = loadCodeGs();
    const r = plain(gs.checkReply_(raw(c)));
    if (c.expect.ok) {
      assert.equal(r.ok, true, JSON.stringify(r));
      const { id, ...value } = r.value;
      assert.equal(id, c.body.id);
      assert.deepEqual(value, c.expect.value);
      assert.deepEqual(plain(gs.rowFor_(r.value, receivedAt)), c.expect.row);
    } else {
      const expected = { ok: false, reason: c.expect.reason };
      if (c.expect.errors) expected.errors = c.expect.errors;
      assert.deepEqual(r, expected);
    }
  });
}

test('script: the same reply id twice replaces the row; another id adds one', () => {
  const { gs, sheets } = loadCodeGs({ now: () => receivedAt });
  for (const step of contract.sameIdTwice.steps) {
    assert.deepEqual(plain(post(gs, step.body).answer), step.expect);
    assert.equal(sheets.get('Replies').getLastRow() - 1, step.rows);
  }
  assert.deepEqual(sheets.get('Replies').rows.slice(1), contract.sameIdTwice.finalRows);
});

test('script and page use the same limits', () => {
  const { gs } = loadCodeGs();
  assert.equal(gs.LIMITS.name, LIMITS.name);
  assert.equal(gs.LIMITS.people, LIMITS.people);
});

test('script and page use the same reply id pattern: 32 hex digits', async () => {
  const { ID_RE } = await import('../storage.js');
  const { gs } = loadCodeGs();
  assert.equal(gs.ID_RE.source, ID_RE.source);
  assert.equal(ID_RE.source, '^[0-9a-f]{32}$');
});

test('script and page clean a name the same way, over every code point from U+0000 to U+3000 and the tags block', () => {
  const { gs } = loadCodeGs();
  const points = [];
  for (let i = 0; i < 0x3000; i++) if (i < 0xD800 || i > 0xDFFF) points.push(i);
  for (let i = 0xFE00; i < 0xFF00; i++) points.push(i);
  for (let i = 0xE0000; i < 0xE0080; i++) points.push(i);
  const text = String.fromCodePoint(...points);
  assert.equal(gs.cleanText_(text, 1e6), cleanText(text, 1e6));
});
