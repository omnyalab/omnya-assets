// POST /api/resend — the form on the "link expired" page (api/file.js) (3/12, Nico).
// The buyer types the email they paid with; if Stripe has a paid order of a guide with that email, the same delivery
// email of the payment (stripe-webhook.js) leaves again, with fresh one-year links, and ONLY to that address.
// So who has an old link can't open the door for someone else: the files go to the inbox of who paid, nobody else.
// The answer is always the same page, whether the email bought something or not (nobody can probe who bought).
// A few per email and per address a day (Redis), so the form can't be used to flood an inbox or our Resend quota.
import Stripe from 'stripe';
import { sendMail } from './_lib/mail.js';
import { filesForProduct } from './_lib/learn-files.js';
import { filesEmail, subjectFor } from './stripe-webhook.js';
import { fixEmail } from './_lib/mail-fix.js';
import { kv } from './_lib/store.js';
import { host } from './_lib/config.js';

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const PER_EMAIL = 3; // a day
const PER_IP = 10; // a day
const DAY = 86400;

const page = (title, text, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title} · Omnya Lab</title>
<style>html{background:#edeae4;color:#111;font:17px/1.5 -apple-system,BlinkMacSystemFont,system-ui,sans-serif}body{min-height:100svh;display:grid;place-items:center;margin:0;padding:24px}main{width:100%;max-width:440px;min-width:0}*{box-sizing:border-box}p{margin:0 0 14px}small{display:block;margin:0 0 28px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#6b6761}h1{margin:0 0 16px;font-size:28px;line-height:1.1;letter-spacing:-.03em;font-weight:600}a{color:inherit}</style></head>
<body><main><small>Omnya Lab</small><h1>${title}</h1>${text}</main></body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
  );

const SENT = () =>
  page(
    'Check your inbox.',
    `<p>If this email paid for a guide, your files are on their way right now, with new links that last a year.</p>
<p>Look in Promotions or Spam too. Nothing after a few minutes? Write to <a href="mailto:support@omnyalab.com?subject=My%20download%20link">support@omnyalab.com</a> or on <a href="https://wa.me/393792220465">WhatsApp</a>.</p>`,
  );

async function count(key) {
  const n = Number(await kv('INCR', key));
  if (n === 1) await kv('EXPIRE', key, DAY);
  return n;
}

// every paid order of this email (as typed and in small letters: Stripe matches the email exactly)
async function paidProducts(email) {
  const seen = new Set();
  const names = [];
  let name = '';
  for (const e of [...new Set([email, email.toLowerCase()])]) {
    const list = await stripe.checkout.sessions.list({ customer_details: { email: e }, status: 'complete', limit: 100 });
    for (const s of list.data) {
      if (seen.has(s.id) || s.payment_status !== 'paid' || s.mode !== 'payment') continue;
      if (s.metadata?.club || s.metadata?.auction || s.metadata?.buy) continue; // not a guide
      seen.add(s.id);
      name = name || (s.customer_details?.name || '').split(' ')[0];
      const items = await stripe.checkout.sessions.listLineItems(s.id, { expand: ['data.price.product'] });
      names.push(...items.data.map((it) => it.price?.product?.name || it.description || '').filter(Boolean));
    }
  }
  return { names, name };
}

export async function POST(request) {
  let raw = '';
  try {
    const type = request.headers.get('content-type') || '';
    raw = type.includes('json') ? (await request.json()).email : new URLSearchParams(await request.text()).get('email');
  } catch {}
  const email = fixEmail(String(raw || '').trim());
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return page('That email looks wrong.', '<p>Go back and type the email you paid with.</p>', 400);
  if (!stripe) return page('Something went wrong on our side.', '<p>Write to <a href="mailto:support@omnyalab.com">support@omnyalab.com</a> and we send your files by hand.</p>', 500);

  const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const day = new Date().toISOString().slice(0, 10);
  try {
    if ((await count(`resend:ip:${ip}:${day}`)) > PER_IP || (await count(`resend:em:${email.toLowerCase()}:${day}`)) > PER_EMAIL) return SENT();
  } catch (e) {
    console.error('[resend] counter', e.message); // Redis down: the Stripe check below still keeps it to buyers only
  }

  try {
    const { names, name } = await paidProducts(email);
    const files = [];
    const have = new Set();
    for (const f of filesForProduct(names)) if (!have.has(f.name)) { have.add(f.name); files.push(f); }
    if (!files.length) {
      console.log('[resend] no paid guide for this email');
      return SENT();
    }
    await sendMail({ to: email, replyTo: host.email, subject: subjectFor(files), html: filesEmail(name || 'there', files), text: [`Hi ${name || 'there'},`, '', 'Here are your files again, with new links:', '', ...files.map((f) => `${f.name}: https://www.omnyalab.com${f.href}`), '', 'Omnya Lab · Client Care'].join('\n') });
    console.log('[resend] sent', files.length, 'files');
  } catch (e) {
    console.error('[resend]', e.message);
  }
  return SENT();
}
