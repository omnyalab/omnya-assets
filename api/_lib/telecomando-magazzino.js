// The storage of the remote: an Upstash database of ITS OWN (added from Vercel with the prefix TELECOMANDO_), not the one of the bots and
// bookings, which is the one free database of the account and already ran out of requests once (16/11).
// Unlike api/_lib/store.js there is no memory copy to fall back on: a change is either written here or the answer is "not saved".
export class Fermo extends Error {}
export function magazzino(url = process.env.TELECOMANDO_KV_REST_API_URL || process.env.TELECOMANDO_REDIS_URL, token = process.env.TELECOMANDO_KV_REST_API_TOKEN || process.env.TELECOMANDO_REDIS_TOKEN, ms = 4000) {
  return async (...cmd) => {
    if (!url || !token) throw new Fermo('no storage');
    let j;
    try {
      const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd.map(String)), signal: AbortSignal.timeout(ms) });
      j = await r.json();
    } catch (e) { throw new Fermo(String(e && e.message)); }
    if (j.error) throw new Fermo(j.error);
    return j.result;
  };
}
