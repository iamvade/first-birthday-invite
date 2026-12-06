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
  assert.equal(replies.lastReply().value.name, 'Батаа');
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

// ---------- the last reply, kept in the browser ----------

test('a reply the sheet saved is kept as sent, and a return visit finds it', async () => {
  const store = memoryStore();
  await makeReplies({ url: standIn.url(), store }).saveRsvp({ ...coming, name: 'Буцаж' });
  assert.deepEqual(makeReplies({ url: standIn.url(), store }).lastReply(), { status: 'sent', value: { coming: true, adults: 2, children: 1, name: 'Буцаж' } });
});

test('a reply the sheet never confirmed is kept as unsent', async () => {
  const store = memoryStore();
  await assert.rejects(makeReplies({ url: standIn.url('drop'), store }).saveRsvp({ ...coming, name: 'Тасарсан' }));
  assert.deepEqual(makeReplies({ url: standIn.url(), store }).lastReply(), { status: 'unsent', value: { coming: true, adults: 2, children: 1, name: 'Тасарсан' } });
});

test('with no address the reply is kept as kept', async () => {
  const store = memoryStore();
  await makeReplies({ url: '', store }).saveRsvp(coming);
  assert.equal(makeReplies({ url: '', store }).lastReply().status, 'kept');
});

test('nothing kept, a broken record or blocked storage gives no last reply', () => {
  assert.equal(makeReplies({ url: '', store: memoryStore() }).lastReply(), null);
  const bad = memoryStore();
  bad.setItem('invite.rsvp', '{not json');
  assert.equal(makeReplies({ url: '', store: bad }).lastReply(), null);
  const odd = memoryStore();
  odd.setItem('invite.rsvp', JSON.stringify({ status: 'sent', value: { coming: 'yes', adults: 99, name: 'x' } }));
  assert.equal(makeReplies({ url: '', store: odd }).lastReply(), null, 'a record that is not a valid reply');
  assert.equal(makeReplies({ url: '', store: brokenStore }).lastReply(), null);
});

test('a record from before this change (no status) was never posted, so it reads as kept', () => {
  const store = memoryStore();
  store.setItem('invite.rsvp', JSON.stringify({ coming: true, adults: 1, children: 0, name: 'Хуучин', savedAt: '2026-12-01T00:00:00Z' }));
  assert.deepEqual(makeReplies({ url: standIn.url(), store }).lastReply(), { status: 'kept', value: { coming: true, adults: 1, children: 0, name: 'Хуучин' } });
});

test('a record with a status the page does not know reads as unsent, the careful choice', () => {
  const store = memoryStore();
  store.setItem('invite.rsvp', JSON.stringify({ status: 'toString', value: { coming: 'no', name: 'Сонин' } }));
  assert.equal(makeReplies({ url: standIn.url(), store }).lastReply().status, 'unsent');
});

// ---------- two people, one phone ----------

test('a second name from the same browser gets its own row, not "updated"', async () => {
  const store = memoryStore();
  const replies = makeReplies({ url: standIn.url(), store });
  await replies.saveRsvp({ ...coming, name: 'Эхний Зочин' });
  const id = store.map.get('invite.replyId');
  const second = await replies.saveRsvp({ ...coming, name: 'Хоёр дахь' });
  assert.equal(second.updated, false);
  assert.notEqual(store.map.get('invite.replyId'), id);
  assert.equal(rowsWith('Эхний Зочин').length, 1);
  assert.equal(rowsWith('Хоёр дахь').length, 1);
});

test('newGuest says whether a name would get a new id: only another name than the one sent last', async () => {
  const store = memoryStore();
  const replies = makeReplies({ url: standIn.url(), store });
  assert.equal(replies.newGuest('Анхны'), false, 'nothing sent yet: the first id is no new reply');
  await replies.saveRsvp({ ...coming, name: 'Анхны Зочин' });
  assert.equal(replies.newGuest('  анхны   зочин '), false);
  assert.equal(replies.newGuest(''), false, 'an empty field is no name yet');
  assert.equal(replies.newGuest('Өөр Хүн'), true);
  assert.equal(makeReplies({ url: standIn.url(), store }).newGuest('Өөр Хүн'), true, 'the name sent last is kept for the next visit');
  const id = store.map.get('invite.replyId');
  await replies.saveRsvp({ ...coming, name: 'Өөр Хүн' });
  assert.notEqual(store.map.get('invite.replyId'), id, 'and the send does get a new id');
});

test('with no address there are no rows, so no name is a new reply', async () => {
  const replies = makeReplies({ url: '', store: memoryStore() });
  await replies.saveRsvp(coming);
  assert.equal(replies.newGuest('Өөр Хүн'), false);
});

test('the same name with other capitals or spaces is the same guest', async () => {
  const store = memoryStore();
  await makeReplies({ url: standIn.url(), store }).saveRsvp({ ...coming, name: 'Том Үсэг' });
  const again = await makeReplies({ url: standIn.url(), store }).saveRsvp({ coming: 'no', name: '  том   үсэг ' });
  assert.equal(again.updated, true);
});

test('the name counts from the moment it is sent, even when the answer never comes back', async () => {
  const store = memoryStore();
  await assert.rejects(makeReplies({ url: `${standIn.url('slow')}?ms=300`, store, timeoutMs: 50 }).saveRsvp({ ...coming, name: 'Удаан Нэг' }), { reason: 'timeout' });
  await new Promise((r) => setTimeout(r, 500)); // the first reply lands in the sheet after all
  const second = await makeReplies({ url: standIn.url(), store }).saveRsvp({ ...coming, name: 'Дараагийн' });
  assert.equal(second.updated, false);
  assert.equal(rowsWith('Удаан Нэг').length, 1);
  assert.equal(rowsWith('Дараагийн').length, 1);
});

// ---------- what the page makes of the answer (a fake fetch) ----------

// A fetch that records what it was asked and answers with `text`.
function fakeFetch(text, status = 200) {
  const calls = [];
  const fn = async (url, init) => { calls.push({ url, init }); return new Response(text, { status }); };
  return Object.assign(fn, { calls });
}
const fake = (text) => makeReplies({ url: 'https://example.invalid/exec', store: memoryStore(), fetch: fakeFetch(text) });

test('only {"ok":true} counts as saved; any other JSON is refused', async () => {
  for (const text of ['{}', '{"ok":"true"}', '{"ok":null}', '{"ok":1}', '{"updated":true}', '{"ok":"yes"}']) {
    await assert.rejects(fake(text).saveRsvp(coming), { reason: 'refused' }, text);
  }
  assert.equal((await fake('{"ok":true}').saveRsvp(coming)).updated, false);
});

test('the reason passed on is one of the fixed codes; anything else from the answer is "refused"', async () => {
  for (const reason of ['full', 'trap', 'bad_id', 'invalid', 'too_big', 'bad_json', 'busy', 'error']) {
    await assert.rejects(fake(JSON.stringify({ ok: false, reason })).saveRsvp(coming), { reason }, reason);
  }
  for (const reason of ['<b>hi</b>', 'network', 'toString', 'Full', 42, null]) {
    const err = await fake(JSON.stringify({ ok: false, reason })).saveRsvp(coming).catch((e) => e);
    assert.equal(err.reason, 'refused', String(reason));
    assert.ok(!String(err.message).includes('<b>'), 'nothing from the answer in the message');
  }
});

test('the request goes without cookies, follows the redirect and is not cached', async () => {
  const f = fakeFetch('{"ok":true}');
  await makeReplies({ url: 'https://example.invalid/exec', store: memoryStore(), fetch: f }).saveRsvp(coming);
  const { init } = f.calls[0];
  assert.equal(init.method, 'POST');
  assert.equal(init.credentials, 'omit');
  assert.equal(init.redirect, 'follow');
  assert.equal(init.cache, 'no-store');
  assert.equal(typeof init.body, 'string', 'a string body is sent as text/plain, with no preflight');
});

test('the body the page builds passes the script\'s own check, field for field', async () => {
  const { loadCodeGs } = await import('./support/apps-script.js');
  const { gs } = loadCodeGs();
  for (const rsvp of [coming, { coming: 'no', name: '  Үгүй ' }, { coming: 'yes', adults: 0, children: 20, name: '=1+1 Батаа' }]) {
    const f = fakeFetch('{"ok":true}');
    const saved = await makeReplies({ url: 'https://example.invalid/exec', store: memoryStore(), fetch: f }).saveRsvp(rsvp);
    const r = JSON.parse(JSON.stringify(gs.checkReply_(f.calls[0].init.body)));
    assert.equal(r.ok, true, JSON.stringify(r));
    const { id, ...value } = r.value;
    assert.match(id, /^[0-9a-f]{32}$/);
    assert.deepEqual(value, { coming: saved.coming, adults: saved.adults, children: saved.children, name: saved.name });
  }
});
