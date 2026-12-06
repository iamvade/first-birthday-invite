// Checks on the reply settings in content.js that the owner edits by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import content from '../content.js';

test('the replies address in content.js is empty or an Apps Script web app address', () => {
  const url = content.repliesUrl;
  assert.equal(typeof url, 'string', 'content.js needs repliesUrl, even if it is empty');
  if (url === '') return;
  assert.match(url, /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/\s]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/,
    'repliesUrl must be the web app address that ends in /exec, copied from Deploy in Apps Script');
});

test('content.js has the thank-you lines for a sent and an updated reply', () => {
  for (const set of ['kept', 'sent', 'updated']) {
    for (const kind of ['coming', 'notComing']) assert.ok(String(content.text.thanks[set]?.[kind] ?? '').trim(), `text.thanks.${set}.${kind}`);
  }
});

test('content.js has a line for every state of the reply form', () => {
  for (const key of ['sending', 'sendFailed', 'sendRefused', 'changedNotSent', 'otherName', 'returnSent', 'returnUnsent', 'returnNotSent', 'returnKept']) {
    assert.ok(String(content.text[key] ?? '').trim(), `text.${key}`);
  }
});

test('the refusal line never asks to try again, and no fixed line carries a phone number', () => {
  assert.ok(!/дахин/i.test(content.text.sendRefused), 'a refusal fails again on every try');
  for (const key of ['sendFailed', 'sendRefused', 'notSentYetNoPhone']) assert.ok(!/\d{4}/.test(content.text[key]), key);
});

test('the lines that send the guest to the family all ask in one register: "хэлнэ үү"', () => {
  for (const key of ['sendFailed', 'sendRefused', 'notSentYetNoPhone']) {
    assert.match(content.text[key], /хэлнэ үү\.$/, key);
    assert.ok(!/хэлээрэй/.test(content.text[key]), key);
  }
});
