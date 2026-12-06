// Where RSVPs are saved.
//
// The page talks to this module only through:
//   saveRsvp(rsvp, { trap })  → Promise that resolves with the saved reply
//                               ({ …, updated }) and rejects on any failure
//   lastReply()               → the last reply kept in this browser,
//                               { status: 'sent' | 'unsent' | 'kept', value },
//                               or null; a return visit fills the form from it
//   newGuest(name)            → true when a send under this name would make
//                               a new row, not change the one sent last
//   REPLIES_SENT              → true when replies go to the family's sheet;
//                               false while they stay on the guest's device,
//                               and the page then shows the "not sent yet" line
//
// With `repliesUrl` set in content.js, a reply is posted to the Google Sheet
// web app (apps-script/Code.gs). It resolves only when the script answered
// {"ok":true}; a refusal, a time-out, a network failure or an answer that
// cannot be read all reject, so a reply is never called sent on a guess.
// A rejection carries one fixed reason code (REASONS below, or 'network',
// 'timeout', 'unreadable', 'refused'); the page picks its line from it.
// With no address, the reply is kept in this browser only.

import content from './content.js';
import { validateRsvp, sameName } from './logic.js';

// How long to wait for the sheet. Apps Script can take several seconds to
// wake up; a reply that arrives after the page gave up is still safe,
// because sending again replaces the same row.
export const TIME_LIMIT_MS = 25000;

const RSVP_KEY = 'invite.rsvp';
const ID_KEY = 'invite.replyId';
const NAME_KEY = 'invite.replyName';
// The reply id: 32 random hex digits. apps-script/Code.gs accepts only this.
export const ID_RE = /^[0-9a-f]{32}$/;

// The script's refusal reasons, passed on to the page as they are. Any
// other answer, or a reason not in this list, becomes 'refused': nothing
// the answer says is ever shown to the guest.
const REASONS = ['too_big', 'bad_json', 'trap', 'bad_id', 'invalid', 'full', 'busy', 'error'];

function failure(reason) {
  return Object.assign(new Error(`reply not saved: ${reason}`), { reason });
}

// 32 random hex digits. crypto.getRandomValues works in every browser that
// runs the page's modules, also where randomUUID is missing.
function newId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// One reply id per guest, kept in the browser with the name it was sent
// under, so a guest who changes their answer replaces their own row. When
// the next send carries another name (another person on the same phone),
// it gets a new id and a row of its own instead of overwriting the first.
// The same name with other capitals or spaces is the same guest (sameName
// in logic.js). When storage is blocked, the id and name live for this
// visit only.

function idKeeper(store) {
  let id = null;
  let name = null;
  try {
    const kept = store?.getItem(ID_KEY);
    if (kept && ID_RE.test(kept)) {
      id = kept;
      name = store?.getItem(NAME_KEY) ?? null;
    }
  } catch {
    // Blocked storage: a fresh id for this visit.
  }
  // Would a send under this name get a new id, after an earlier send?
  const isNew = (sendName) => Boolean(id) && name !== null && !sameName(name, sendName);
  const next = (sendName) => {
    if (!id || isNew(sendName)) id = newId();
    name = sendName;
    try {
      store?.setItem(ID_KEY, id);
      store?.setItem(NAME_KEY, name);
    } catch { /* kept for this visit only */ }
    return id;
  };
  return { next, isNew };
}

// The last reply, kept so a return visit can show it. status is 'sent' once
// the sheet answered ok for it, 'unsent' while it has not, and 'kept' when
// replies stay in this browser (no address).
function keep(store, value, status) {
  try {
    store?.setItem(RSVP_KEY, JSON.stringify({ status, value, savedAt: new Date().toISOString() }));
  } catch {
    // Private mode or blocked storage: nothing to keep.
  }
}

function readKept(store) {
  let rec;
  try {
    rec = JSON.parse(store?.getItem(RSVP_KEY) ?? 'null');
  } catch {
    return null;
  }
  if (!rec || typeof rec !== 'object') return null;
  // A record from before statuses were kept is the reply itself.
  const raw = rec.value && typeof rec.value === 'object' ? rec.value : rec;
  const r = validateRsvp(raw);
  if (!r.ok) return null;
  // The old shape came from the page before it could post, so it was never
  // sent. Any other status the page does not know may have been: 'unsent'.
  const status = raw === rec ? 'kept' : ['sent', 'kept'].includes(rec.status) ? rec.status : 'unsent';
  return { status, value: r.value };
}

// Posts one reply. The body is a plain string, so the browser sends it as
// text/plain: a simple request with no preflight, which Apps Script cannot
// answer. No cookies go with it. Apps Script answers with a redirect to a
// one-time address that holds the script's JSON; fetch follows it.
async function post(fetchFn, url, body, timeoutMs) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), timeoutMs);
  try {
    let res;
    let text;
    try {
      res = await fetchFn(url, {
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
    if (answer.ok !== true) throw failure(REASONS.includes(answer.reason) ? answer.reason : 'refused');
    return { updated: answer.updated === true };
  } finally {
    clearTimeout(timer);
  }
}

// The two adapters behind one face. `store` is localStorage or a stand-in.
export function makeReplies({ url, store, timeoutMs = TIME_LIMIT_MS, fetch: fetchFn = (...a) => globalThis.fetch(...a) }) {
  const address = String(url ?? '').trim();
  const replyId = idKeeper(store);

  async function saveRsvp(rsvp, { trap = '' } = {}) {
    const r = validateRsvp(rsvp);
    if (!r.ok) throw Object.assign(failure('invalid'), { errors: r.errors });
    const v = r.value;
    if (!address) {
      // This adapter never reaches the family, and the page says so.
      keep(store, v, 'kept');
      return { ...v, updated: false };
    }
    const body = { id: replyId.next(v.name), coming: v.coming ? 'yes' : 'no', adults: v.adults, children: v.children, name: v.name, trap: String(trap ?? '') };
    keep(store, v, 'unsent');
    const { updated } = await post(fetchFn, address, body, timeoutMs);
    keep(store, v, 'sent');
    return { ...v, updated };
  }

  // True when a send under `name` would make a new row (another guest on
  // this phone) instead of replacing the row sent last. An empty name is no
  // name yet; with no address there are no rows.
  const newGuest = (name) => address !== '' && validateRsvp({ coming: 'no', name }).ok && replyId.isNew(name);

  return { sent: address !== '', saveRsvp, lastReply: () => readKept(store), newGuest };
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
export const lastReply = replies.lastReply;
export const newGuest = replies.newGuest;
