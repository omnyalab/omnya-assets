// POST /api/book { type, starts: [ms], name, email, note, lang, tz, website }
// Checks again that every slot is free, takes it in Redis, sends the invites, saves the booking.
// A lesson (session, build) first needs a payment on Stripe with that email (29/12, _lib/lessons.js): without it → 402.
// { type, email, check: true } only answers whether that email has a paid lesson still to book.
import { randomUUID } from 'node:crypto';
import { types } from './_lib/config.js';
import { freeSlots } from './_lib/slots.js';
import { hold, unhold, record, unrecord } from './_lib/store.js';
import { sendBooking } from './_lib/mail.js';
import { needsPayment, canBook, claim, giveBack } from './_lib/lessons.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const validTz = (tz) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

// DELETE /api/book { id }, header x-key: IG_ADMIN_KEY → takes a booking off (29/12): the times are free again and a paid
// lesson can be booked again. No email leaves: the client is told by hand. The id is in the UID of /api/calendar.
export async function DELETE(request) {
  const key = process.env.IG_ADMIN_KEY;
  if (!key || request.headers.get('x-key') !== key) return new Response('Not found', { status: 404 });
  const { id } = await request.json().catch(() => ({}));
  if (!/^[a-z0-9-]{8,40}$/i.test(String(id || ''))) return json({ error: 'bad' }, 400);
  try {
    const b = await unrecord(id);
    if (!b) return json({ error: 'no booking' }, 404);
    if (b.lesson) await giveBack(b.lesson);
    return json({ ok: true, type: b.type, name: b.name, ranges: b.ranges });
  } catch (e) {
    console.error('[book] cancel', e.message);
    return json({ error: 'store' }, 502);
  }
}

export async function POST(request) {
  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: 'bad' }, 400);
  }
  // the hidden "website" field is only ever filled in by bots
  if (b.website) return json({ ok: true });
  const type = types[b.type] ? b.type : null;
  const name = String(b.name || '').trim().slice(0, 100);
  const email = String(b.email || '').trim().slice(0, 200);
  const note = String(b.note || '').trim().slice(0, 1500);
  const lang = b.lang === 'it' ? 'it' : 'en';
  const tz = typeof b.tz === 'string' && validTz(b.tz) ? b.tz : 'Europe/Rome';
  if (b.check === true) {
    if (!type || !needsPayment(type) || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'bad' }, 400);
    try {
      return (await canBook(type, email)) ? json({ ok: true }) : json({ error: 'unpaid' }, 402);
    } catch (e) {
      console.error('[book] payment', e.message);
      return json({ error: 'payment' }, 503);
    }
  }
  const starts = Array.isArray(b.starts) ? [...new Set(b.starts.map(Number))].sort((x, y) => x - y) : [];
  if (!type || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || starts.length !== types[type].calls) return json({ error: 'bad' }, 400);

  const len = types[type].minutes * 60_000;
  const ranges = starts.map((s) => [s, s + len]);
  if (ranges.some(([s], i) => i && s < ranges[i - 1][1])) return json({ error: 'bad' }, 400);

  // no payment, no booking: before anything is held or sent
  if (needsPayment(type)) {
    try {
      if (!(await canBook(type, email))) return json({ error: 'unpaid' }, 402);
    } catch (e) {
      console.error('[book] payment', e.message);
      return json({ error: 'payment' }, 503);
    }
  }

  try {
    const free = new Set(await freeSlots(type));
    if (!starts.every((s) => free.has(s))) return json({ error: 'taken' }, 409);
  } catch (e) {
    console.error('[book] calendar', e);
    return json({ error: 'calendar' }, 503);
  }

  const id = randomUUID().slice(0, 13);
  if (!(await hold(ranges, id))) return json({ error: 'taken' }, 409);

  // the payment is used up here: two bookings at the same moment can't share it
  let lesson = null;
  if (needsPayment(type)) {
    try {
      lesson = await claim(type, email, id);
    } catch (e) {
      console.error('[book] claim', e.message);
      await unhold(ranges);
      return json({ error: 'payment' }, 503);
    }
    if (!lesson) {
      await unhold(ranges);
      return json({ error: 'unpaid' }, 402);
    }
  }

  const booking = { id, type, typeName: types[type].name[lang], ranges, name, email, note, lang, tz };
  try {
    await sendBooking(booking);
  } catch (e) {
    console.error('[book] mail', e);
    await unhold(ranges);
    if (lesson) await giveBack(lesson);
    return json({ error: 'mail' }, 502);
  }
  try {
    await record(ranges, id, { ...booking, ...(lesson ? { lesson } : {}), at: Date.now() });
  } catch (e) {
    console.error('[book] record', e);
  }
  return json({ ok: true, starts });
}
