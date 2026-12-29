// The 1:1 lessons (Session, Build) are booked only by who has paid for one (Nico, 29/12: a lead booked a €190 lesson
// from /book/session without paying, because that page trusted whoever opened it). The payment is read from Stripe
// itself, by the email typed at its checkout, on the four payment links that sell a lesson. One payment, one booking:
// the payment is marked in Redis when it is used. Fail closed: no key or no answer from Stripe → nothing is booked.
import Stripe from 'stripe';
import { kv } from './store.js';
import { fixEmail } from './mail-fix.js';

/** Payment link → the lesson it sells. `upgrade` turns a paid Session into a Build. */
const LINKS = [
  { id: 'plink_1UXGCfATIF7pxfqfE1lzTl1r', sells: 'session' }, // Private lesson · Session, 60 min (€190)
  { id: 'plink_1UXGGzATIF7pxfqfO2oY0gef', sells: 'session' }, // Session for playbook readers, 60 min (€149)
  { id: 'plink_1UXGEAATIF7pxfqfHXAQ8wwA', sells: 'build' }, // Private lesson · Build, 3 hours in two calls (€490)
  { id: 'plink_1UXGKXATIF7pxfqfoq9mtMx1', sells: 'build', upgrade: true }, // Upgrade from Session to Build (€300)
];
export const needsPayment = (type) => type === 'session' || type === 'build';

const key = (id) => `omnya:lesson:${id}`;
const norm = (e) => String(fixEmail(String(e || '').trim()) || '').toLowerCase();
let stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
/** Only for the tests (scripts/prova-lezioni.mjs). */
export const useStripe = (s) => { stripe = s; };

/** The paid, not refunded lesson payments of this email, oldest first: [{ id, sells, upgrade }]. */
async function payments(email) {
  if (!stripe) throw new Error('missing STRIPE_SECRET_KEY');
  const me = norm(email);
  if (!me) return [];
  const found = await Promise.all(LINKS.map(async (l) => {
    const out = [];
    for await (const s of stripe.checkout.sessions.list({ payment_link: l.id, status: 'complete', limit: 100, expand: ['data.payment_intent.latest_charge'] })) {
      if (s.payment_status !== 'paid' || norm(s.customer_details?.email) !== me) continue;
      const ch = s.payment_intent?.latest_charge;
      if (!ch || ch.refunded || ch.amount_refunded > 0 || ch.disputed) continue;
      out.push({ id: s.id, created: s.created, sells: l.sells, upgrade: !!l.upgrade });
    }
    return out;
  }));
  return found.flat().sort((a, b) => a.created - b.created);
}

/** The payments of this email that can still book this kind of lesson. */
async function open(type, email) {
  const all = await payments(email);
  let mine = all.filter((p) => p.sells === type);
  if (!mine.length) return [];
  const used = await kv('MGET', ...mine.map((p) => key(p.id)));
  mine = mine.filter((_, i) => !used[i]);
  // a Session that was upgraded is a Build now: it can't book both
  return type === 'session' ? mine.slice(all.filter((p) => p.upgrade).length) : mine;
}

/** True when this email has a paid lesson of this kind still to book. */
export const canBook = async (type, email) => (await open(type, email)).length > 0;

/** Gives a payment back, so it can book again (the booking failed or was taken off). */
export const giveBack = (id) => kv('DEL', key(id));

/** Takes one paid lesson for this booking. Returns the id of its payment, or null when there is none. */
export async function claim(type, email, bookingId) {
  for (const p of await open(type, email)) {
    if ((await kv('SET', key(p.id), bookingId, 'NX')) === 'OK') return p.id;
  }
  return null;
}
