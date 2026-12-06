// storage.js over real HTTP, against the local stand-in for the web app
// (test/support/stand-in.js), which runs the real apps-script/Code.gs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { makeReplies } from '../storage.js';
import { startStandIn } from './support/stand-in.js';

let standIn;
before(async () => { standIn = await startStandIn({ slowMs: 600 }); });
after(() => standIn.close());

// A stand-in for localStorage.
function memoryStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}
const brokenStore = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };

const coming = { coming: 'yes', adults: 2, children: 1, name: 'Батаа' };
const rowsWith = (name) => standIn.rows().filter((r) => r[2] === `'${name}`);

test('with no address, replies stay in the browser and the page says so', async () => {
  const store = memoryStore();
  const replies = makeReplies({ url: '', store });
  assert.equal(replies.sent, false);
  const saved = await replies.saveRsvp(coming);
  assert.equal(saved.name, 'Батаа');
  assert.equal(JSON.parse(store.map.get('invite.rsvp')).name, 'Батаа');
});

test('a reply the script saved resolves, and its row is in the sheet', async () => {
  const replies = makeReplies({ url: standIn.url(), store: memoryStore() });
  assert.equal(replies.sent, true);
  const saved = await replies.saveRsvp({ ...coming, name: 'Сайн' });
  assert.equal(saved.updated, false);
  const rows = rowsWith('Сайн');
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].slice(3), ["'Ирнэ", 2, 1]);
});

test('it is a simple request: text/plain POST, no preflight, then the redirect is followed', async () => {
  const from = standIn.log.length;
  await makeReplies({ url: standIn.url(), store: memoryStore() }).saveRsvp({ ...coming, name: 'Энгийн' });
  const seen = standIn.log.slice(from);
  assert.deepEqual(seen.map((r) => r.method), ['POST', 'GET']);
  assert.match(seen[0].type, /^text\/plain/);
  assert.equal(seen[1].path, '/echo');
  assert.ok(!standIn.log.some((r) => r.method === 'OPTIONS'));
});

test('sending again from the same browser replaces the row and says updated', async () => {
  const replies = makeReplies({ url: standIn.url(), store: memoryStore() });
  await replies.saveRsvp({ ...coming, name: 'Дахин' });
  const again = await replies.saveRsvp({ coming: 'no', name: 'Дахин' });
  assert.equal(again.updated, true);
  const rows = rowsWith('Дахин');
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].slice(3), ["'Ирж чадахгүй", 0, 0]);
});

test('the reply id is made once and kept, so a reload still replaces the row', async () => {
  const store = memoryStore();
  await makeReplies({ url: standIn.url(), store }).saveRsvp({ ...coming, name: 'Ачаалал' });
  const id = store.map.get('invite.replyId');
  assert.match(id, /^[0-9a-f]{32}$/);
  const again = await makeReplies({ url: standIn.url(), store }).saveRsvp({ ...coming, adults: 1, name: 'Ачаалал' });
  assert.equal(again.updated, true);
  assert.equal(store.map.get('invite.replyId'), id);
  assert.equal(rowsWith('Ачаалал').length, 1);
});

test('blocked browser storage still sends, with one id for the visit', async () => {
  const replies = makeReplies({ url: standIn.url(), store: brokenStore });
  await replies.saveRsvp({ ...coming, name: 'Хаалттай' });
  assert.equal((await replies.saveRsvp({ ...coming, name: 'Хаалттай' })).updated, true);
});

test('a reply the script refused rejects with its reason', async () => {
  const replies = makeReplies({ url: standIn.url(), store: memoryStore() });
  await assert.rejects(replies.saveRsvp(coming, { trap: 'http://spam.example' }), { reason: 'trap' });
});

test('a full sheet rejects with "full"', async () => {
  const s = await startStandIn();
  try {
    s.script.gs.MAX_ROWS = 0;
    await assert.rejects(makeReplies({ url: s.url(), store: memoryStore() }).saveRsvp(coming), { reason: 'full' });
    assert.equal(s.rows().length, 0);
  } finally { await s.close(); }
});

test('an answer slower than the time limit rejects', async () => {
  const replies = makeReplies({ url: standIn.url('slow'), store: memoryStore(), timeoutMs: 150 });
  await assert.rejects(replies.saveRsvp({ ...coming, name: 'Удаан' }), { reason: 'timeout' });
});

test('a slow answer inside the time limit resolves', async () => {
  const replies = makeReplies({ url: standIn.url('slow'), store: memoryStore(), timeoutMs: 3000 });
  assert.equal((await replies.saveRsvp({ ...coming, name: 'Тэвчээр' })).updated, false);
});

test('a cut connection rejects', async () => {
  await assert.rejects(makeReplies({ url: standIn.url('drop'), store: memoryStore() }).saveRsvp(coming), { reason: 'network' });
});

test('nothing listening at the address rejects', async () => {
  const s = await startStandIn();
  const url = s.url();
  await s.close();
  await assert.rejects(makeReplies({ url, store: memoryStore() }).saveRsvp(coming), { reason: 'network' });
});

test('an HTML page instead of the script\'s answer rejects, even with status 200', async () => {
  await assert.rejects(makeReplies({ url: standIn.url('html'), store: memoryStore() }).saveRsvp(coming), { reason: 'unreadable' });
});

test('a server error rejects', async () => {
  await assert.rejects(makeReplies({ url: standIn.url('500'), store: memoryStore() }).saveRsvp(coming), { reason: 'unreadable' });
});

test('an invalid reply is refused before anything is sent', async () => {
  const from = standIn.log.length;
  await assert.rejects(makeReplies({ url: standIn.url(), store: memoryStore() }).saveRsvp({ coming: 'yes', adults: 0, name: 'Б' }), { reason: 'invalid' });
  assert.equal(standIn.log.length, from);
});
