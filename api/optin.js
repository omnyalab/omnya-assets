// POST /api/optin — the free blueprint form (E3, 7/11): saves the name and email and sends the PDF.
// Each row keeps the consent (date, exact checkbox text, page): with the v1 text ("only the email with your
// blueprint") the person is NOT in the newsletter (api/_lib/newsletter.js). The emails are never sold.
// GET ?key=IG_ADMIN_KEY → everyone as CSV; &list=newsletter → only who accepted the newsletter and didn't leave.
// Meta (8/11): if the visitor accepted cookies, a server Lead with the same event_id as the browser one.
import { sendFreeMail as sendMail, hasM365 } from './_lib/mail.js';
import { host } from './_lib/config.js';
import { redis, hasStore } from './_lib/store.js';
import { CONSENT_TEXTS, OFF_KEY, unsubUrl } from './_lib/newsletter.js';
import { metaEvent } from './_lib/meta.js';
import { waitUntil } from '@vercel/functions';

const SITE = 'https://www.omnyalab.com';
const FREE = {
  'free-tower': { name: 'The Tower Blueprint', file: '/learn/free/omnya-lab-tower-blueprint.pdf' },
  'free-3d': { name: 'The 3D to film Blueprint', file: '/learn/free/omnya-lab-3d-to-film-blueprint.pdf' },
  'free-city': { name: 'The City Blueprint', file: '/learn/free/omnya-lab-city-blueprint.pdf' },
  'free-build': { name: 'The Build Blueprint', file: '/learn/free/omnya-lab-build-blueprint.pdf' },
  'free-towers': { name: 'The Towers Blueprint', file: '/learn/free/omnya-lab-towers-blueprint.pdf' },
  'free-stadium': { name: 'The Stadium Blueprint', file: '/learn/free/omnya-lab-stadium-blueprint.pdf' },
  'free-miami': { name: 'The Miami Blueprint', file: '/learn/free/omnya-lab-miami-blueprint.pdf' },
  'free-riyadh': { name: 'The Riyadh Blueprint', file: '/learn/free/omnya-lab-riyadh-blueprint.pdf' },
  'free-plane': { name: 'The Plane Blueprint', file: '/learn/free/omnya-lab-plane-blueprint.pdf' },
  'free-mastery': { name: 'The 3D AI Mastery Guide', file: '/learn/free/omnya-lab-3d-ai-mastery-free-guide.pdf' },
  // 17/12 (Nico, Private Jet reels, word PLANE): the free guide of /jet, the 3D Plane Guide, instead of the 3D AI Mastery the followers already have
  'free-jet': { name: 'The 3D Plane Guide', file: '/learn/free/omnya-lab-3d-plane-guide-free.pdf' },
  // 21/12 (Nico, /steal-our-tower, word TOWER): the free Steal Our Tower Method guide
  'free-tower-method': { name: 'Steal Our Tower Method', file: '/learn/free/omnya-lab-steal-our-tower-method-free.pdf' },
  // 22/12 (Nico, /opus, word OPUS): the free guide on Claude Opus 5.6, How to use Opus 5.6 to build any 3D
  'free-opus': { name: 'How to use Opus 5.6', file: '/learn/free/omnya-lab-how-to-use-opus-5-6-free.pdf' },
  // 29/12 (Nico, /pandora, Pandora reel «Twelve words», word OPUS): the same guide with the twelve words first
  // 31/12 (Nico, /kilvan, word TOWER, reel of Kilvan on the monitor): how the video was made; free guide only, then the community
  'free-kilvan': { name: 'How to make motion graphics with Claude', file: '/learn/free/omnya-lab-motion-graphics-with-claude-free.pdf' },
  'free-pandora': { name: 'How to use Opus 5.6', file: '/learn/free/omnya-lab-how-to-use-opus-5-6-pandora-free.pdf' },
  // 30/12 (Nico, /villa-jumeirah, villa in Jumeirah reel «Twelve words», word VILLA): the same guide, the twelve words are the ones of the villa
  'free-jumeirah': { name: 'How to use Opus 5.6', file: '/learn/free/omnya-lab-how-to-use-opus-5-6-villa-jumeirah-free.pdf' },
  // 23/12 (Nico, /alpina, Alpina train reels, word TRAIN): the free short guide, How to build this train in interactive 3D
  'free-train': { name: 'How to build this train in 3D', file: '/learn/free/omnya-lab-how-to-build-this-train-free.pdf' },
  'free-nayra': { name: 'How to use Opus 5.6', file: '/learn/free/omnya-lab-how-to-use-opus-5-6-villa-free.pdf' },
  'free-villa': { name: 'The Dubai Villa Blueprint', file: '/learn/free/omnya-lab-dubai-villa-blueprint.pdf' },
  'free-rome': { name: 'The Rome Blueprint', file: '/learn/free/omnya-lab-rome-blueprint.pdf' },
  'free-waha': { name: 'The Burj Al Waha Blueprint', file: '/learn/free/omnya-lab-burj-al-waha-blueprint.pdf' },
  free: { name: 'The Blueprint', file: '/learn/free/omnya-lab-blueprint.pdf' },
  // 17/11 (Nico): the waiting list of The 3D Future (opens Friday 27 November), from the Riyadh thanks page pop-up; no email
  'waitlist-3d-future': { name: 'The 3D Future waitlist', file: '' },
  // 1/12 (Nico): the Advent calendar on /gift, «Redeem» with the email on the gift card; no email, the gift is on the page
  advent: { name: 'The Omnya Advent calendar', file: '' },
};
const KEY = 'omnya:optin';
const FREE_CAP = hasM365() ? Number(process.env.FREE_MAIL_CAP || 5000) : Number(process.env.FREE_MAIL_CAP || 65); // free blueprint emails a day; with Resend Pro set FREE_MAIL_CAP on Vercel to 1500
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

// 11/12 (Nico: «anche le mail guida gratis mettila, è lì che attiriamo di più, falle belle»): the free guide email looks
// like the delivery email of the guides (api/stripe-webhook.js filesEmail): the guide as a button, then the Skool card
// (public/learn/skool/mail.jpg, the whole picture is the link) and one line. Nico chose it knowing a picture can move
// it from Primary to Promotions. Unsubscribe stays in the List-Unsubscribe header, which Gmail shows next to the sender.
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || 'there';
const SKOOL = 'https://www.skool.com/the-3d-future/about';
const SKOOL_IMG = `${SITE}/learn/skool/mail.jpg`;
const SKOOL_LINE = 'P.S. When you want to build more, our step-by-step video courses, with the files and Claude skills of our builds, are in our community on Skool, and there\u2019s a new course every week';
function mailText(name, f) {
  return `Hi ${firstName(name)},\n\nhere's ${f.name} you asked for, the method in five steps, so open it next to your screen and follow it step by step:\n\n${SITE}${f.file}\n\nThe Omnya Lab team\n\n${SKOOL_LINE}: ${SKOOL}`;
}
function mailHtml(name, f) {
  const url = `${SITE}${f.file}`;
  return `<!doctype html><html><body style="margin:0;background:#edeae4;font:16px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111">
<div style="max-width:520px;margin:0 auto;padding:40px 24px">
<p style="margin:0 0 28px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#6b6761">Omnya Lab</p>
<h1 style="margin:0 0 20px;font-size:28px;line-height:1.1;letter-spacing:-.03em;font-weight:600">Here\u2019s your guide, ${esc(firstName(name))}.</h1>
<p style="margin:0 0 14px">${esc(f.name)}, the method in five steps. Open it next to your screen and follow it step by step.</p>
<p style="margin:28px 0"><a href="${url}" style="display:inline-block;background:#b8613c;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px">Open ${esc(f.name.replace(/^The /, 'the '))}</a></p>
<p style="margin:0;font-size:15px;color:#3a3936">The Omnya Lab team</p>
<p style="margin:32px 0 0"><a href="${SKOOL}"><img src="${SKOOL_IMG}" width="472" alt="Join our community on Skool" style="display:block;width:100%;max-width:472px;height:auto;border:0;border-radius:14px"></a></p>
<p style="margin:14px 0 0;font-size:15px;color:#3a3936">${SKOOL_LINE} \u00b7 <a href="${SKOOL}" style="color:#b8613c;font-weight:600">join on Skool</a></p>
</div></body></html>`;
}

// 18/11 (Nico, board M1): the Build free PDF too, it is downloaded from the watch page
// 20/11 (Nico: «they already have the PDF from the page, the email should be a follow-up»): Tower, Floors, Fable, Towers,
// 3D and City too. The guide is step 1 of their watch page; the follow-up series (api/drip.js) writes from the day after.
const NO_MAIL = new Set(['advent', 'free-stadium', 'free-miami', 'free-riyadh', 'free-build', 'free-plane', 'free-mastery', 'free-jet', 'free-tower-method', 'free-opus', 'free-pandora', 'free-kilvan', 'free-jumeirah', 'free-train', 'free-nayra', 'free-villa', 'free-rome', 'free-waha', 'waitlist-3d-future',
  'free-tower', 'free-towers', 'free-3d', 'free-city']);

export async function POST(request) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const name = String(b.name || '').trim().slice(0, 60);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  const f = FREE[b.free];
  if (b.company) return json({ ok: true }); // the hidden field: a bot filled it
  if (!f || !name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json({ error: 'name, email and blueprint needed' }, 400);

  const page = String(b.page || '').slice(0, 40);
  const cv = CONSENT_TEXTS[b.cv] ? b.cv : 'v1'; // the checkbox version the form showed
  const newsletter = CONSENT_TEXTS[cv].newsletter && b.nl === true; // only a ticked box (v3: the box starts empty)
  const consent = { at: new Date().toISOString(), version: cv, text: newsletter ? CONSENT_TEXTS[cv].text : CONSENT_TEXTS[cv].base || CONSENT_TEXTS[cv].text, page, newsletter };
  // 10/12 (Nico, euro per reel): the reel's code kept by Base.astro (cookie omnya_ig), so the Pagella counts the mails per reel
  const reel = ((request.headers.get('cookie') || '').match(/(?:^|;\s*)omnya_ig=([A-Za-z0-9_-]{1,60})/) || [])[1] || '';
  const row = { at: Date.now(), name, email, free: b.free, page, k: String(b.k || '').slice(0, 20), consent, ...(reel ? { reel } : {}) };
  if (hasStore()) {
    try {
      await redis('LPUSH', KEY, JSON.stringify(row));
      if (consent.newsletter) await redis('SREM', OFF_KEY, email); // signed up again: back in
      // 20/11: the club waitlist also in its own set, so the early doors of THE 3D FUTURE (28/11 09:00) find it at once (api/_lib/club.js)
      if (b.free === 'waitlist-3d-future') await redis('SADD', 'omnya:club:waitlist', email);
    } catch (e) { console.error('[optin] store', e); }
  }
  if (b.ads === true && /^[a-z0-9_-]{6,60}$/i.test(String(b.eid || ''))) {
    await metaEvent({
      name: 'Lead', id: String(b.eid), url: `https://www.omnyalab.com/${page}`, email, firstName: name, content: b.free,
      ip: (request.headers.get('x-forwarded-for') || '').split(',')[0].trim(), ua: request.headers.get('user-agent') || '',
      fbp: String(b.fbp || '').slice(0, 120) || undefined,
    }).catch((e) => console.error('[optin] meta', e));
  }
  // 16/11 (Nico): the stadium funnel sends no email any more. The free PDF is on the next page as step 1 with its own
  // download, so the contact is kept (above) and info@ does not send thousands of the same email a day.
  if (NO_MAIL.has(b.free)) return json({ ok: true, mail: false });
  // 11/11 (a buyer from Brazil paid and got no email): Resend's free plan sends 100 emails a day and the free blueprints
  // were using all of them, so the PDFs of who PAID never left. The free email now stops at FREE_CAP a day (UTC), and
  // the rest of the quota stays for the paid ones, the bookings and Nico's notices. Over the cap the form answers
  // 'mail later' and the page goes on as when a mail fails: the free PDF opens on the next page (components/OptIn.astro).
  if (hasStore()) {
    try {
      const day = `omnya:mail:free:${new Date().toISOString().slice(0, 10)}`;
      const n = await redis('INCR', day);
      if (n === 1) await redis('EXPIRE', day, 172800);
      if (n > FREE_CAP) {
        await redis('LPUSH', 'omnya:mail:owed', JSON.stringify({ at: Date.now(), name, email, free: b.free })).catch(() => {}); // to send when the quota is bigger
        return json({ error: 'mail later' }, 503);
      }
    } catch (e) { console.error('[optin] cap', e); }
  }
  try {
    await sendMail({
      to: `${name} <${email}>`,
      replyTo: host.email,
      subject: `Your ${f.name.replace(/^The /, '')}`, // "Your Tower Blueprint", not "Your The Tower Blueprint"
      fromName: 'Omnya Lab', html: mailHtml(name, f),
      headers: { 'List-Unsubscribe': `<${unsubUrl(email)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      text: mailText(name, f),
    });
  } catch (e) {
    console.error('[optin] mail', e);
    return json({ error: 'mail failed' }, 502);
  }
  // 13/11 night (Nico: "they must always arrive"): the people held back by the old daily cap get their email now,
  // a few at a time after each new send, oldest first, once each (omnya:mail:owed:sent), within the day's cap
  if (hasStore()) waitUntil(drainOwed(hasM365() ? 10 : 3).catch((e) => console.error('[optin] owed', e))); // after the answer: the visitor never waits
  return json({ ok: true });
}

async function drainOwed(max) {
  const day = `omnya:mail:free:${new Date().toISOString().slice(0, 10)}`;
  for (let i = 0; i < max; i++) {
    if (Number(await redis('GET', day)) >= FREE_CAP) return;
    const raw = await redis('RPOP', 'omnya:mail:owed');
    if (!raw) return;
    let o; try { o = JSON.parse(raw); } catch { continue; }
    const f = FREE[o.free], email = String(o.email || '').toLowerCase();
    if (!f || !email) continue;
    if (Number(await redis('SADD', 'omnya:mail:owed:sent', `${email}|${o.free}`)) !== 1) continue; // already sent
    await redis('INCR', day);
    try {
      await sendMail({
        to: `${o.name} <${email}>`, replyTo: host.email, subject: `Your ${f.name.replace(/^The /, '')}`,
        fromName: 'Omnya Lab', html: mailHtml(o.name, f),
        headers: { 'List-Unsubscribe': `<${unsubUrl(email)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
        text: mailText(o.name, f),
      });
    } catch (e) {
      await redis('SREM', 'omnya:mail:owed:sent', `${email}|${o.free}`).catch(() => {});
      await redis('RPUSH', 'omnya:mail:owed', raw).catch(() => {});
      return;
    }
  }
}

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const key = process.env.IG_ADMIN_KEY;
  if (!key || q.get('key') !== key) return new Response('Not found', { status: 404 });
  let rows = hasStore() ? (await redis('LRANGE', KEY, 0, -1)).map((r) => JSON.parse(r)) : [];
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  if (q.get('list') === 'newsletter') {
    // only who ticked a newsletter text, the latest sign-up per email, minus who unsubscribed
    const off = new Set(hasStore() ? await redis('SMEMBERS', OFF_KEY) : []);
    const seen = new Set();
    rows = rows.filter((r) => r.consent?.newsletter && !off.has(r.email) && !seen.has(r.email) && seen.add(r.email));
    const csv = ['email,name,consent_date,consent_text,page,unsubscribe_link', ...rows.map((r) => [r.email, r.name, r.consent.at, r.consent.text, r.consent.page, unsubUrl(r.email)].map(cell).join(','))].join('\n');
    return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="omnya-newsletter.csv"' } });
  }
  const csv = ['date,name,email,blueprint,page,word,consent_version,newsletter,reel', ...rows.map((r) => [new Date(r.at).toISOString(), r.name, r.email, r.free, r.page, r.k, r.consent?.version || 'v1', r.consent?.newsletter ? 'yes' : 'no', r.reel || ''].map(cell).join(','))].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="omnya-optin.csv"' } });
}
