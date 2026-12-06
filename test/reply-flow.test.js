// The reply form's states (logic.js replyStep and replyView): what the
// status line says and whether the send button is on, for every step a
// guest can take. app.js only feeds events in and shows what comes out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { replyStep, replyView, sameName, keptForLink } from '../logic.js';

// Words of our own, so a test fails if the code stops using the ones given.
const T = {
  sending: 'SENDING',
  sendFailed: 'FAILED-RETRY',
  sendRefused: 'REFUSED',
  changedNotSent: 'CHANGED',
  otherName: 'OTHER-NAME',
  returnSent: 'BACK-SENT',
  returnKept: 'BACK-KEPT',
  returnUnsent: 'BACK-UNSURE',
  returnNotSent: 'BACK-NOTSENT',
  thanks: {
    kept: { coming: 'KEPT-C', notComing: 'KEPT-N' },
    sent: { coming: 'SENT-C', notComing: 'SENT-N' },
    updated: { coming: 'UPD-C', notComing: 'UPD-N' },
  },
};
const sheet = { sent: true };
const run = (events, start = replyStep(undefined, { type: 'load' })) => events.reduce(replyStep, start);
const view = (s, opts = sheet) => replyView(s, T, opts);

test('a fresh form says nothing and the button is on', () => {
  assert.deepEqual(view(run([])), { text: '', bad: false, disabled: false });
});

test('while sending the line says so and the button is off', () => {
  assert.deepEqual(view(run([{ type: 'send' }])), { text: 'SENDING', bad: false, disabled: true });
});

test('a sent reply thanks the guest and keeps the button off', () => {
  assert.deepEqual(view(run([{ type: 'send' }, { type: 'ok', kind: 'coming', updated: false }])), { text: 'SENT-C', bad: false, disabled: true });
  assert.deepEqual(view(run([{ type: 'send' }, { type: 'ok', kind: 'notComing', updated: true }])), { text: 'UPD-N', bad: false, disabled: true });
});

test('a change after a send takes the thank-you away and says the change is not sent yet', () => {
  const s = run([{ type: 'send' }, { type: 'ok', kind: 'coming', updated: false }, { type: 'change' }]);
  assert.deepEqual(view(s), { text: 'CHANGED', bad: false, disabled: false });
  assert.deepEqual(view(replyStep(s, { type: 'change' })), { text: 'CHANGED', bad: false, disabled: false });
});

test('a change while sending: once the send ends, it says the change is not sent yet and the button is on', () => {
  const s = run([{ type: 'send' }, { type: 'change' }]);
  assert.deepEqual(view(s), { text: 'SENDING', bad: false, disabled: true }, 'still sending');
  assert.deepEqual(view(replyStep(s, { type: 'ok', kind: 'coming', updated: false })), { text: 'CHANGED', bad: false, disabled: false });
});

test('a change before any send says nothing', () => {
  assert.deepEqual(view(run([{ type: 'change' }])), { text: '', bad: false, disabled: false });
});

test('a failure a retry can cure asks to try again; the button is back on', () => {
  for (const reason of ['network', 'timeout', 'unreadable', 'busy', 'error']) {
    assert.deepEqual(view(run([{ type: 'send' }, { type: 'fail', reason }])), { text: 'FAILED-RETRY', bad: true, disabled: false }, reason);
  }
});

test('a refusal a retry cannot cure does not ask to try again', () => {
  for (const reason of ['full', 'trap', 'bad_id', 'invalid', 'too_big', 'bad_json', 'refused', 'anything else']) {
    assert.deepEqual(view(run([{ type: 'send' }, { type: 'fail', reason }])), { text: 'REFUSED', bad: true, disabled: false }, reason);
  }
});

test('a failure after a change while sending still says it failed', () => {
  assert.deepEqual(view(run([{ type: 'send' }, { type: 'change' }, { type: 'fail', reason: 'network' }])), { text: 'FAILED-RETRY', bad: true, disabled: false });
});

test('a change after a failure leaves the failure line until the next send', () => {
  assert.deepEqual(view(run([{ type: 'send' }, { type: 'fail', reason: 'timeout' }, { type: 'change' }])), { text: 'FAILED-RETRY', bad: true, disabled: false });
});

const load = (stored, repliesSent = true) => replyStep(undefined, { type: 'load', stored, repliesSent });

test('back after a reply the sheet confirmed: it says the reply is saved, the button waits for a change', () => {
  const s = load({ status: 'sent' });
  assert.deepEqual(view(s), { text: 'BACK-SENT', bad: false, disabled: true });
  assert.deepEqual(view(replyStep(s, { type: 'change' })), { text: 'CHANGED', bad: false, disabled: false });
});

test('back after a send whose answer never came: it says the reply may not have reached us, the button is on', () => {
  assert.deepEqual(view(load({ status: 'unsent' })), { text: 'BACK-UNSURE', bad: false, disabled: false });
  assert.deepEqual(view(load({})), { text: 'BACK-UNSURE', bad: false, disabled: false }, 'a record with no status the page knows');
  assert.deepEqual(view(replyStep(load({ status: 'unsent' }), { type: 'change' })), { text: 'BACK-UNSURE', bad: false, disabled: false });
});

test('back after a reply kept before the sheet was turned on: no request was made, so it plainly says not sent', () => {
  assert.deepEqual(view(load({ status: 'kept' })), { text: 'BACK-NOTSENT', bad: false, disabled: false });
  assert.deepEqual(view(replyStep(load({ status: 'kept' }), { type: 'change' })), { text: 'BACK-NOTSENT', bad: false, disabled: false });
});

test('back with replies kept only in the browser: it says so and never says sent', () => {
  for (const status of ['kept', 'sent', 'unsent']) {
    assert.deepEqual(view(load({ status }, false), { sent: false }), { text: 'BACK-KEPT', bad: false, disabled: true }, status);
  }
  assert.deepEqual(view(replyStep(load({ status: 'kept' }, false), { type: 'change' }), { sent: false }), { text: 'CHANGED', bad: false, disabled: false });
});

test('a first visit with nothing kept is a fresh form', () => {
  assert.deepEqual(view(load(null)), { text: '', bad: false, disabled: false });
});

test('a send from a return visit thanks as any send does', () => {
  const s = [{ type: 'change' }, { type: 'send' }, { type: 'ok', kind: 'coming', updated: false }].reduce(replyStep, load({ status: 'sent' }));
  assert.deepEqual(view(s), { text: 'SENT-C', bad: false, disabled: true });
});

// ---------- another name on the same phone ----------

test('after a send, a change to another name says it will be a new reply; back to the kept name, the plain changed line', () => {
  const sent = run([{ type: 'send' }, { type: 'ok', kind: 'coming', updated: false }]);
  const other = replyStep(sent, { type: 'change', otherName: true });
  assert.deepEqual(view(other), { text: 'OTHER-NAME', bad: false, disabled: false });
  assert.deepEqual(view(replyStep(other, { type: 'change', otherName: false })), { text: 'CHANGED', bad: false, disabled: false });
  assert.deepEqual(view(replyStep(load({ status: 'sent' }), { type: 'change', otherName: true })), { text: 'OTHER-NAME', bad: false, disabled: false }, 'on a return visit');
});

test('a name changed while sending: once the send ends, it says the other name will be a new reply', () => {
  const s = run([{ type: 'send' }, { type: 'change', otherName: true }]);
  assert.deepEqual(view(replyStep(s, { type: 'ok', kind: 'coming', updated: false, otherName: true })), { text: 'OTHER-NAME', bad: false, disabled: false });
});

// ---------- a second press while sending ----------

test('a second send while a send is running changes nothing: an edit made meanwhile is still remembered', () => {
  const s = run([{ type: 'send' }, { type: 'change' }]);
  assert.equal(replyStep(s, { type: 'send' }), s);
  assert.deepEqual(view(replyStep(replyStep(s, { type: 'send' }), { type: 'ok', kind: 'coming', updated: false })), { text: 'CHANGED', bad: false, disabled: false });
});

// ---------- the link's name against the kept reply ----------

test('the same name, whatever the capitals and spaces, is the same guest', () => {
  assert.equal(sameName('Том Үсэг', '  том   үсэг '), true);
  assert.equal(sameName('Bat', 'BAT'), true);
  assert.equal(sameName('Батаа', 'Нямаа'), false);
  assert.equal(sameName('Номин', 'Номин​'), true, 'cleaned the way a sent name is');
});

test('a link for another name does not open on the kept reply; the same name or no name in the link does', () => {
  const kept = { status: 'sent', value: { coming: true, adults: 1, children: 0, name: 'Батаа' } };
  assert.equal(keptForLink(kept, 'Нямаа'), null);
  assert.equal(keptForLink(kept, 'батаа'), kept);
  assert.equal(keptForLink(kept, null), kept);
  assert.equal(keptForLink(null, 'Нямаа'), null);
});
