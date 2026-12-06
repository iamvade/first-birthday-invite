// Where RSVPs are saved.
//
// The page talks to this module only through:
//   saveRsvp(rsvp, { trap })  → Promise that resolves with the saved reply
//                               ({ …, updated }) and rejects on any failure
//   REPLIES_SENT              → true when replies go to the family's sheet;
//                               false while they stay on the guest's device,
//                               and the page then shows the "not sent yet" line
//
// With `repliesUrl` set in content.js, a reply is posted to the Google Sheet
// web app (apps-script/Code.gs). It resolves only when the script answered
// {"ok":true}; a refusal, a time-out, a network failure or an answer that
// cannot be read all reject, so a reply is never called sent on a guess.
// With no address, the reply is kept in this browser only.

import content from './content.js';
import { validateRsvp } from './logic.js';

// How long to wait for the sheet. Apps Script can take several seconds to
// wake up; a reply that arrives after the page gave up is still safe,
// because sending again replaces the same row.
export const TIME_LIMIT_MS = 25000;

const RSVP_KEY = 'invite.rsvp';
const ID_KEY = 'invite.replyId';
const ID_RE = /^[0-9a-f]{32}$/;

function failure(reason) {
  return Object.assign(new Error(`reply not saved: ${reason}`), { reason });
}

// 32 random hex digits. crypto.getRandomValues works in every browser that
// runs the page's modules, also where randomUUID is missing.
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// One reply id per browser, kept, so a guest who changes their answer
// replaces their row. When storage is blocked, one id for this visit.
function idKeeper(store) {
  let id = null;
  return () => {
    if (id) return id;
    try {
      const kept = store?.getItem(ID_KEY);
      if (kept && ID_RE.test(kept)) return (id = kept);
    } catch {
      // Blocked storage: fall through to a fresh id for this visit.
    }
    id = newId();
    try { store?.setItem(ID_KEY, id); } catch { /* kept for this visit only */ }
    return id;
  };
}

// Posts one reply. The body is a plain string, so the browser sends it as
// text/plain: a simple request with no preflight, which Apps Script cannot
// answer. No cookies go with it. Apps Script answers with a redirect to a
// one-time address that holds the script's JSON; fetch follows it.
async function post(url, body, timeoutMs) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    let res;
    let text;
    try {
      res = await fetch(url, {
        method: 'POST',
        body: JSON.stringify(body),
        redirect: 'follow',
        credentials: 'omit',
        cache: 'no-store',
        signal: stop.signal,
      });
      text = await res.text();
    } catch {
      throw failure(stop.signal.aborted ? 'timeout' : 'network');
    }
    let answer = null;
    try { answer = JSON.parse(text); } catch { /* not the script's answer */ }
    if (!res.ok || !answer || typeof answer !== 'object') throw failure('unreadable');
    if (answer.ok !== true) throw failure(typeof answer.reason === 'string' ? answer.reason : 'refused');
    return { updated: answer.updated === true };
  } finally {
    clearTimeout(timer);
  }
}

// The two adapters behind one face. `store` is localStorage or a stand-in.
export function makeReplies({ url, store, timeoutMs = TIME_LIMIT_MS }) {
  const address = String(url ?? '').trim();
  const replyId = idKeeper(store);

  async function saveRsvp(rsvp, { trap = '' } = {}) {
    const r = validateRsvp(rsvp);
    if (!r.ok) throw Object.assign(failure('invalid'), { errors: r.errors });
    if (!address) {
      try {
        store?.setItem(RSVP_KEY, JSON.stringify({ ...r.value, savedAt: new Date().toISOString() }));
      } catch {
        // Private mode or blocked storage: nothing to keep; this adapter
        // never reaches the family either way, and the page says so.
      }
      return { ...r.value, updated: false };
    }
    const v = r.value;
    const body = { id: replyId(), coming: v.coming ? 'yes' : 'no', adults: v.adults, children: v.children, name: v.name, trap: String(trap ?? '') };
    const { updated } = await post(address, body, timeoutMs);
    return { ...v, updated };
  }

  return { sent: address !== '', saveRsvp };
}

function browserStore() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const replies = makeReplies({ url: content.repliesUrl, store: browserStore() });

export const REPLIES_SENT = replies.sent;
export const saveRsvp = replies.saveRsvp;
