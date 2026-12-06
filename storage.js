// Where RSVPs are saved.
//
// The page talks to this module only through:
//   saveRsvp(rsvp)  → Promise that resolves when saved, rejects on failure
//   REPLIES_SENT    → false while replies stay on the guest's device; the page
//                     then shows the "not sent yet" line on the reply form
//
// This is the browser-only adapter: it keeps the reply in this browser's
// localStorage. The real adapter replaces this file and nothing else.

import { validateRsvp } from './logic.js';

export const REPLIES_SENT = false;

const KEY = 'invite.rsvp';

export async function saveRsvp(rsvp) {
  const r = validateRsvp(rsvp);
  if (!r.ok) throw Object.assign(new Error('invalid'), { errors: r.errors });
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ ...r.value, savedAt: new Date().toISOString() }));
  } catch {
    // Private mode or blocked storage: nothing to keep; the reply was never
    // going to reach the family from this adapter either way.
  }
  return r.value;
}
