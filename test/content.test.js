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
