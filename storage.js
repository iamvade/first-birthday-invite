// Where RSVPs and wishes are saved.
//
// The page talks to this module only through:
//   saveRsvp(rsvp)  → Promise that resolves when saved, rejects on failure
//   saveWish(wish)  → Promise, same
//   listWishes()    → Promise of [{ name, text }], oldest first
//   REPLIES_SENT    → false while replies stay on the guest's device; the page
//                     then shows the "not sent yet" line on both forms
//
// This is the browser-only adapter: it keeps replies in this browser's
// localStorage (or in memory when that is blocked). The real adapter
// replaces this file and nothing else.

import { validateRsvp, validateWish, cleanWishList } from './logic.js';

export const REPLIES_SENT = false;

const KEYS = { rsvp: 'invite.rsvp', wishes: 'invite.wishes' };
const memory = new Map();

// The in-memory copy is the newest: when setItem failed (private mode, a full
// quota) localStorage still holds the older value, or nothing.
function read(key, fallback) {
  if (memory.has(key)) return memory.get(key);
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or blocked storage: the in-memory copy lasts this visit.
  }
}

function checked(validate, input) {
  const r = validate(input);
  if (!r.ok) throw Object.assign(new Error('invalid'), { errors: r.errors });
  return r.value;
}

export async function saveRsvp(rsvp) {
  const value = checked(validateRsvp, rsvp);
  write(KEYS.rsvp, { ...value, savedAt: new Date().toISOString() });
  return value;
}

export async function saveWish(wish) {
  const value = checked(validateWish, wish);
  const list = read(KEYS.wishes, []);
  list.push({ ...value, savedAt: new Date().toISOString() });
  write(KEYS.wishes, list);
  return value;
}

export async function listWishes() {
  // Stored data is untrusted too: re-check each entry before showing it.
  return cleanWishList(read(KEYS.wishes, []));
}
