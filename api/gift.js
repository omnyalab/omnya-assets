// /api/gift, the Christmas wheel (word GIFT). The prize is drawn HERE, never in the page: the page only shows what this answers.
//   POST {a:'spin'}    draws one guide with the odds in ODDS, gives the visitor a ticket (HttpOnly cookie). The same ticket never draws twice.
//   POST {a:'change'}  the one free change spin: the first guide goes back, the other seven are drawn with the same proportions.
//   POST {a:'claim', name, email, nl, company}  one guide per mailbox, for ever. The signed link goes ONLY by email, so a made-up address gets
//                      nothing. If our mail does not leave, the link comes back to the page: nobody who won stays without the guide.
//                      Before the first open the same visitor can ask again (or fix a typo in the address), MAILS times in all.
//   POST {a:'buy', k}  opens the Stripe page at the Christmas price: one Full at 3.99, everything ('tutto') at 39, or the Wheel Builder skill alone at 49. Only here, only until ENDS:
//                      the prices are made on the spot on the products that already exist, so the webhook delivers as always and nothing is left on.
//   GET  ?t=&e=&s=     the PDF, stamped on every page with the name and the email of who won it. A few opens, a few days, then it closes.
// The PDFs are in private/learn/en/ (never in public/), bundled only with this function (vercel.json, includeFiles).
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import Stripe from 'stripe';
import { kv as redis } from './_lib/store.js';
import { CONSENT_TEXTS, OFF_KEY, unsubUrl } from './_lib/newsletter.js';
import { sendFreeMail, sendResend, hasResend } from './_lib/mail.js';
import { host } from './_lib/config.js';

// out of 100. Written on the page too (#reg): if a number changes here, it changes there.
export const ODDS = { casa: 16, aereo: 16, roma: 16, riyadh: 16, miami: 17, torri: 16, stadio: 2, waha: 1 };
const NAMES = { casa: 'House', aereo: 'Plane', roma: 'Ancient Rome', riyadh: 'Riyadh Tower', miami: 'Miami', torri: 'Three Towers', stadio: 'Stadium', waha: 'Dubai Tower' };
const SITE = 'https://www.omnyalab.com';
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
// the Stripe products of the guides (the delivery reads their names) and the pack «Christmas · Everything we teach»
const SHOP = {
  casa: ['prod_Vb49zlp3x5BqB4', 399], aereo: ['prod_VeVeI4G7W68ojp', 399], roma: ['prod_VhBKK4qnv5zKyC', 399], riyadh: ['prod_Ve3aldbdVukeNB', 399],
  miami: ['prod_Vdm0H9ykCVnpbg', 399], torri: ['prod_VbBPzgehHDqpAh', 399], stadio: ['prod_VdO4h1RXKJKsew', 399], waha: ['prod_VictZGFXGFtU6W', 399], tutto: ['prod_Vid0s45ZyRgFb2', 3900],
  skill: ['The Wheel Builder skill', 4900],   // no product on Stripe yet: made on the spot with this name, which learn-files.js delivers
};
const ENDS = Date.parse('2026-12-31T23:59:59+01:00');
// open since 23/12 at 15:00 (Nico: «mettila già online»); the tests before that hour carry a token whose sha256 is here (the token is not in the repo)
const OPENS_AT = Date.parse('2026-12-23T15:00:00+01:00'), TEST = '9d91b97f24046c702329c5e58c01755a4d8f15f64148067e2a8c2352f7820846';
const testing = (b) => typeof b.test === 'string' && b.test.length > 20 && createHash('sha256').update(b.test).digest('hex') === TEST;
const DAY = 86_400, KEEP = 30 * DAY, LINK = 7 * DAY, OPENS = 40, MAILS = 3;   // 28/12 (Nico): was 8, and winners who opened it a few times on the phone found it closed
// a day, for one address AND one kind of phone together: on mobile networks thousands of people share the same address, so the address alone would shut out real followers
const SPINS = 5000, CLAIMS = 2000;   // 24/12 (Nico: «anche di più di 200»): were 12 and 5, but thousands open a reel from the same mobile network. One guide per mailbox is the real lock
const THROWAWAY = /(^|\.)(mailinator|guerrillamail|guerrillamailblock|sharklasers|grr|10minutemail|10minutesmail|temp-mail|tempmail|tempmailo|tempr|yopmail|trashmail|getnada|nada|maildrop|dispostable|throwawaymail|mintemail|mohmal|fakeinbox|emailondeck|moakt|mail-temp|minuteinbox|tmpmail|spamgourmet|burnermail|inboxkitten|mailnesia|mytemp|discard|33mail|1secmail|dropmail|emailfake|linshiyouxiang)\.[a-z.]{2,10}$/i;
const P = 'omnya:gift26:';
const ORIGINS = new Set(['https://www.omnyalab.com', 'https://omnyalab.com', ...(process.env.GIFT_ORIGIN ? [process.env.GIFT_ORIGIN] : [])]);

const key = () => {
  const b = process.env.FILES_SECRET || process.env.STRIPE_WEBHOOK_SECRET || '';
  if (!b) throw new Error('no key for the gift tickets');
  return createHmac('sha256', b).update('omnya-gift26').digest();
};
const mac = (s) => createHmac('sha256', key()).update(s).digest('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const hash = (s) => createHash('sha256').update('gift26|' + s).digest('hex').slice(0, 32);
const json = (o, status = 200, more = {}) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...more } });

export function draw(without = '') {
  const list = Object.entries(ODDS).filter(([k]) => k !== without);
  let n = randomInt(list.reduce((s, [, w]) => s + w, 0));
  for (const [k, w] of list) { if (n < w) return k; n -= w; }
}
// one mailbox = one guide: dots and +tags of Gmail are the same person
const mailbox = (m) => { let [u, d] = m.split('@'); u = u.split('+')[0]; if (d === 'gmail.com' || d === 'googlemail.com') { u = u.replaceAll('.', ''); d = 'gmail.com'; } return u + '@' + d; };
// the ticket comes back from the cookie or, if the cookie is gone, from what the page kept on the phone (b.tk)
const ticketOf = async (request, tk = '') => {
  const c = ((request.headers.get('cookie') || '').match(/(?:^|;\s*)omnya_g26=([^;]+)/) || [])[1] || '';
  for (const x of [c, String(tk || '')]) {
    const [id, s] = x.split('.');
    if (!id || !s || !same(s, mac('c|' + id))) continue;
    const raw = await redis('GET', P + 't:' + id);
    if (raw) return { id, ...JSON.parse(raw) };
  }
  return null;
};
const over = async (request, what, max) => {
  const k = P + what + ':' + hash((request.headers.get('x-forwarded-for') || '').split(',')[0].trim() + '|' + (request.headers.get('user-agent') || ''));
  const n = await redis('INCR', k); if (n === 1) await redis('EXPIRE', k, DAY);
  return n > max;
};
const cookie = (id) => `omnya_g26=${id}.${mac('c|' + id)}; Path=/api/gift; Max-Age=${KEEP}; HttpOnly; Secure; SameSite=Lax`;
const save = ({ id, ...t }) => redis('SET', P + 't:' + id, JSON.stringify(t), 'EX', KEEP);
const link = (id) => { const e = Math.floor(Date.now() / 1000) + LINK; return `/api/gift?t=${id}&e=${e}&s=${mac(`f|${id}|${e}`)}`; };
const seen = (t) => ({ k: t.k, change: t.c, tk: t.id + '.' + mac('c|' + t.id), ...(t.mail ? { sent: true } : {}) });

const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// tables and inline styles only: Gmail, Outlook and the iPhone show it the same. The Skool card at the end is the one of every free guide mail (Nico, 11/12).
// Resend first (about a second), up to RESEND_MAX a day and RESEND_ALL in all, so the mails of who paid always have room in the plan (50,000 a month); then info@ on Microsoft 365.
// If both say no the page itself hands over the link
const RESEND_MAX = 6000, RESEND_ALL = 25_000;
async function post(m) {
  if (hasResend()) {
    const day = P + 'rs:' + new Date().toISOString().slice(0, 10), n = await redis('INCR', day); if (n === 1) await redis('EXPIRE', day, 2 * DAY);
    const all = n <= RESEND_MAX ? await redis('INCR', P + 'rs:all') : 0; if (all === 1) await redis('EXPIRE', P + 'rs:all', KEEP);
    if (n <= RESEND_MAX && all <= RESEND_ALL) {
      const { fromName, ...r } = m;
      try { return await sendResend(r); } catch (e) { console.error('[gift] resend', e.message); }
    }
  }
  return sendFreeMail(m);
}
export function mail(t) {
  const g = `Full ${NAMES[t.k]} Guide`, n = t.name.split(/\s+/)[0], S = 'https://www.omnyalab.com', url = S + link(t.id), a = esc(url);
  const F = "font-family:'Arial Black',Impact,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif", B = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
  const row = (h, st = '') => `<tr><td align="center" style="padding:0 26px;${st}">${h}</td></tr>`;
  return {
    to: `${t.name.replace(/[",;:<>]/g, ' ')} <${t.mail}>`, replyTo: host.email, fromName: 'Omnya Lab', subject: `${n}, your ${g} is here 🎁`,
    headers: { 'List-Unsubscribe': `<${unsubUrl(t.mail)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: `Merry Christmas ${n},\n\nthe wheel stopped on ${NAMES[t.k]}, so the ${g} is yours:\n\n${url}\n\nOpen it and save it on your phone or computer, the link works for 7 days.\n\nThe Omnya Lab team\n\nWhen you want to build more, our step-by-step video courses are in our community on Skool: https://www.skool.com/the-3d-future/about`,
    html: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head><body style="margin:0;padding:0;background:#f7ecec"><div style="display:none;max-height:0;overflow:hidden">The wheel stopped on ${NAMES[t.k]}. Open your guide and save it.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7ecec"><tr><td align="center" style="padding:22px 10px 34px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#b0050e;border-radius:26px;overflow:hidden">
<tr><td height="14" style="height:14px;line-height:14px;font-size:0;background:#d3101d;background-image:repeating-linear-gradient(-45deg,#fff6ee 0 14px,#d3101d 14px 28px)">&nbsp;</td></tr>
${row(`<p style="margin:0;font:italic 30px/1.1 Georgia,'Times New Roman',serif;color:#fff">Merry Christmas ${esc(n)},</p>`, 'padding-top:34px')}
${row(`<h1 style="margin:0;${F};font-weight:900;font-size:44px;line-height:1.02;letter-spacing:-1px;text-transform:uppercase;color:#ffd154">It's yours</h1>`, 'padding-top:6px')}
${row(`<a href="${a}"><img src="${S}/wheel/img/m_${t.k}.jpg" width="240" alt="The ${g}" style="display:block;width:240px;max-width:70%;height:auto;border:0;border-radius:6px 10px 10px 6px;box-shadow:-5px 6px 0 -1px #fff6e6,0 26px 40px rgba(50,0,4,.6)"></a>`, 'padding-top:26px')}
${row(`<p style="margin:0;${B};font-size:18px;line-height:1.5;color:#fff">The wheel stopped on ${NAMES[t.k]}, so the ${g} is all yours, with every prompt inside.</p>`, 'padding-top:32px')}
${row(`<a href="${a}" style="display:block;max-width:360px;background:#ffd154;border-radius:16px;padding:20px 16px;${F};font-weight:900;font-size:19px;line-height:1.1;text-transform:uppercase;text-decoration:none;color:#4a0a00">Open my full guide &rarr;</a>`, 'padding-top:24px')}
${row(`<p style="margin:0;${B};font-size:15px;line-height:1.5;color:#ffdcdc">Save it on your phone or computer, the link works for 7 days.</p>`, 'padding-top:16px;padding-bottom:36px')}
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px"><tr><td style="padding:26px 6px 0"><a href="https://www.skool.com/the-3d-future/about"><img src="${S}/learn/skool/mail.jpg" width="528" alt="Join our community on Skool" style="display:block;width:100%;height:auto;border:0;border-radius:18px"></a>
<p style="margin:14px 4px 0;${B};font-size:15px;line-height:1.5;color:#4b2f31">When you want to build more, our step-by-step video courses are in our community on Skool.</p><p style="margin:14px 4px 0;${B};font-size:15px;color:#4b2f31">The Omnya Lab team</p></td></tr></table>
</td></tr></table></body></html>`,
  };
}

export async function POST(request) {
  if (!ORIGINS.has(request.headers.get('origin') || '')) return json({ error: 'closed' }, 403);   // a copy of the page on another site gets nothing
  let b; try { b = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  if (b.a === 'buy') {
    const p = Object.hasOwn(SHOP, String(b.k)) ? SHOP[b.k] : null;
    if (!p) return json({ error: 'bad request' }, 400);
    if (Date.now() > ENDS) return json({ error: 'over' }, 410);
    if (!stripe) return json({ error: 'busy' }, 503);
    const reel = ((request.headers.get('cookie') || '').match(/(?:^|;\s*)omnya_ig=([A-Za-z0-9_-]{1,60})/) || [])[1] || '';
    try {
      const ses = await stripe.checkout.sessions.create({
        mode: 'payment', adaptive_pricing: { enabled: true },
        line_items: [{ price_data: { currency: 'eur', ...(p[0].startsWith('prod_') ? { product: p[0] } : { product_data: { name: p[0] } }), unit_amount: p[1] }, quantity: 1 }],
        success_url: `${SITE}/wheel/thanks/?session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${SITE}/wheel`,
        ...(reel ? { client_reference_id: `ig_${reel}` } : {}), metadata: { from: 'wheel', ...(reel ? { reel } : {}) },
      });
      return json({ url: ses.url });
    } catch (e) { console.error('[gift] buy', b.k, e.message); return json({ error: 'busy' }, 503); }
  }
  let t = await ticketOf(request, b.tk);

  if (b.a === 'spin') {
    if (t) return json({ ...seen(t), again: true }, 200, { 'Set-Cookie': cookie(t.id) });
    if (Date.now() < OPENS_AT && !testing(b)) return json({ error: 'soon' }, 425);
    if (Date.now() > ENDS) return json({ error: 'over' }, 410);
    if (!testing(b) && (await over(request, 'ip', SPINS))) return json({ error: 'limit' }, 429);
    t = { id: randomUUID(), k: draw(), c: 1, at: Date.now() };
    await save(t);
    return json(seen(t), 200, { 'Set-Cookie': cookie(t.id) });
  }
  if (!t) return json({ error: 'spin first' }, 403);

  if (b.a === 'change') {
    if (t.mail || t.c < 1 || !(await redis('SET', P + 'ch:' + t.id, '1', 'NX', 'EX', KEEP))) return json({ ...seen(t), error: 'used' }, 409);
    t.k = draw(t.k); t.c = 0; await save(t);
    return json(seen(t));
  }
  if (b.a === 'claim') {
    const name = String(b.name || '').replace(/[\r\n<>]/g, ' ').trim().slice(0, 60), email = String(b.email || '').trim().toLowerCase().slice(0, 120);
    if (b.company) return json({ ok: true });
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'name and email needed' }, 400);
    if (THROWAWAY.test(email.split('@')[1])) return json({ error: 'real email' }, 400);
    if (t.mail && ((t.m || 0) >= MAILS || Number(await redis('GET', P + 'o:' + t.id)) > 0)) return json({ ...seen(t), error: 'already sent' }, 409);
    const first = !t.mail, box = P + 'm:' + hash(mailbox(email));
    if (first && !testing(b) && (await over(request, 'cl', CLAIMS))) return json({ error: 'limit' }, 429);
    if (!(await redis('SET', box, t.id, 'NX', 'EX', KEEP * 12)) && (await redis('GET', box)) !== t.id) return json({ error: 'email used' }, 409);
    const moved = t.mail && mailbox(t.mail) !== mailbox(email);
    if (moved) await redis('DEL', P + 'm:' + hash(mailbox(t.mail)));   // a typo fixed: the wrong address is free again
    t.mail = email; t.name = name; t.m = (t.m || 0) + 1; await save(t);
    // the same list and the same consent record as /api/optin
    const nl = b.nl === true, C = CONSENT_TEXTS.v3, reel = ((request.headers.get('cookie') || '').match(/(?:^|;\s*)omnya_ig=([A-Za-z0-9_-]{1,60})/) || [])[1] || '';
    if (first || moved) await redis('LPUSH', 'omnya:optin', JSON.stringify({ at: Date.now(), name, email, free: 'gift26-' + t.k, page: 'wheel', k: '', consent: { at: new Date().toISOString(), version: 'v3', text: nl ? C.text : 'No spam, unsubscribe in one click. Privacy Policy (link under the button)', page: 'wheel', newsletter: nl }, ...(reel ? { reel } : {}) }));
    if (nl) await redis('SREM', OFF_KEY, email);
    try { await post(mail(t)); return json({ ...seen(t), left: MAILS - t.m }); }
    catch (e) { console.error('[gift] mail', e); return json({ ...seen(t), file: link(t.id) }); }
  }
  return json({ error: 'bad request' }, 400);
}

const closed = (status) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>This link has closed · Omnya Lab</title><body style="margin:0;min-height:100svh;display:grid;place-items:center;font:18px/1.5 system-ui;background:#7a0509;color:#fff;text-align:center"><main style="padding:24px"><h1 style="font-size:30px;margin:0 0 10px">This link has closed</h1><p style="margin:0">Write to support@omnyalab.com and we open it again.</p></main>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
// the very files the buyers get, already in the site, plus the page about the community at the end: nothing is stored twice
const DIR = process.env.GIFT_DIR || join(process.cwd(), 'private', 'learn', 'en'), LAST = process.env.GIFT_LAST || join(process.cwd(), 'private', 'gift', 'skool.pdf');
const FILE = { casa: 'full-build', aereo: 'full-plane', roma: 'full-rome', riyadh: 'full-riyadh', miami: 'full-miami', torri: 'full-towers', stadio: 'full-stadium', waha: 'full-burj-al-waha' };

export async function stamp(bytes, name, email, last) {
  const d = await PDFDocument.load(bytes);
  if (last) {
    const [x] = await d.copyPages(await PDFDocument.load(last), [0]); d.addPage(x);
  }
  const f = await d.embedFont(StandardFonts.Helvetica);
  const safe = (s) => [...s].map((c) => { try { f.encodeText(c); return c; } catch { return '?'; } }).join('');
  const line = safe(`Made for ${name}, ${email}. Not for sharing.`);
  for (const p of d.getPages()) {
    const { width, height } = p.getSize(), z = Math.min(width * 0.0165, (width * 0.9) / f.widthOfTextAtSize(line, 1)), w = f.widthOfTextAtSize(line, z);
    p.drawRectangle({ x: (width - w) / 2 - z * .6, y: height * .004, width: w + z * 1.2, height: z * 1.6, color: rgb(0, 0, 0), opacity: .55 });
    p.drawText(line, { x: (width - w) / 2, y: height * .004 + z * .48, size: z, font: f, color: rgb(1, 1, 1), opacity: .8 });
  }
  if (last) {   // after the line is drawn: scaling first would move it
    const x = d.getPage(d.getPageCount() - 1), a = d.getPage(0).getSize(), c = x.getSize(); x.scale(a.width / c.width, a.height / c.height);
  }
  d.setSubject(line);
  return d.save();
}

export async function GET(request) {
  const q = new URL(request.url).searchParams, id = q.get('t') || '', e = Number(q.get('e')), s = q.get('s') || '';
  if (!id || !(e > Date.now() / 1000) || !same(s, mac(`f|${id}|${e}`))) return closed(403);
  const raw = await redis('GET', P + 't:' + id), t = raw && JSON.parse(raw);
  if (!t || !t.mail || !ODDS[t.k]) return closed(403);
  const n = await redis('INCR', P + 'o:' + id); if (n === 1) await redis('EXPIRE', P + 'o:' + id, KEEP);
  if (n > OPENS) return closed(403);
  let pdf; try { pdf = await stamp(await readFile(join(DIR, `${FILE[t.k]}-blueprint.pdf`)), t.name, t.mail, await readFile(LAST)); } catch (x) { console.error('[gift] pdf', t.k, x); return closed(500); }
  // streamed: a streamed answer has no 4.5 MB limit on Vercel (same as api/file.js)
  const body = new ReadableStream({ start(c) { for (let i = 0; i < pdf.length; i += 262144) c.enqueue(pdf.subarray(i, i + 262144)); c.close(); } });
  return new Response(body, { headers: { 'Content-Type': 'application/pdf', 'Content-Length': String(pdf.length), 'Content-Disposition': `inline; filename="Omnya Lab - The Full ${NAMES[t.k]} Guide.pdf"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}
