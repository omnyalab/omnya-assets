// The agents programme (10/12/2026, Nico: «tutto in affiliato il più possibile, loro ci guadagnano, noi ancora di più»;
// board https://claude.ai/artifact/9sMFfECfHvGyfCXtaigoZU, row CM1 PG1 CT1 BT1 RL1).
// An agent brings us a developer and earns 20% of every payment that developer makes us in the 12 months after the first
// one (projects and hosting), paid by Nico by bank transfer after the developer has paid us. Never money moved from here.
//
// What lives in Redis (never in this public repo), each hash id → JSON:
//   omnya:agents:apps    applications from /agents (status nuova → sì/no → contratto → firmato)
//   omnya:agents:list    agents with a signed agreement, by their private code (the link /agents/register?c=<code>)
//   omnya:agents:regs    developers an agent registered (5 working days for us to refuse with dated proof, then 12 months)
//   omnya:agents:ledger  payments of registered developers and the agent's 20% (paidOut = Nico paid the agent)
// The Mac (~/Omnya Automazioni/agenti/giro.mjs) does what needs our own files: the check of a registration against our
// chats, mails, leads and clients, the contract, Aurora's emails, bank transfers from Tana's register, the monthly list.
// Nico gets every step on the ntfy channel of the mails (env NTFY_AGENTS_TOPIC), with Sì / No buttons where he decides.
import { randomBytes } from 'node:crypto';
import { kv } from './store.js';

export const APPS = 'omnya:agents:apps';
export const AGENTS = 'omnya:agents:list';
export const REGS = 'omnya:agents:regs';
export const LEDGER = 'omnya:agents:ledger';
// Le fasce di Nico, 2/1/2027: la percentuale dipende dal totale del progetto e vale su tutto il progetto. Chi ha firmato prima ha il 20% del suo contratto.
export const quota = (totale) => (totale >= 5000 ? 0.2 : totale >= 1000 ? 0.15 : 0.1);
export const SITE = 'https://www.omnyalab.com';

export const id = (n = 6) => randomBytes(n).toString('hex');
export const code = () => randomBytes(8).toString('base64url').replace(/[-_]/g, '').slice(0, 10).toLowerCase();
export const clean = (s, max = 400) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const euro = (n) => `€${Number(n).toLocaleString('en-GB', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
export const eur = (n) => {
  const [i, d] = (Math.round(Number(n) * 100) / 100).toFixed(2).split('.');
  return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d === '00' ? '' : ',' + d} €`;
};

export async function all(hash) {
  const flat = (await kv('HGETALL', hash)) || [];
  const out = [];
  if (Array.isArray(flat)) {
    for (let i = 0; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i + 1])); } catch {} }
  } else {
    for (const v of Object.values(flat)) { try { out.push(JSON.parse(v)); } catch {} }
  }
  return out;
}
export async function get(hash, key) {
  const v = await kv('HGET', hash, key);
  try { return v ? JSON.parse(v) : null; } catch { return null; }
}
export const put = (hash, key, obj) => kv('HSET', hash, key, JSON.stringify(obj));

// Gulf, the UK and Oman: where our clients are (score of an application, never a filter)
const MARKETS = /(emirates|\buae\b|dubai|abu dhabi|sharjah|ajman|ras al|saudi|\bksa\b|riyadh|jeddah|dammam|qatar|doha|bahrain|manama|kuwait|oman|muscat|united kingdom|\buk\b|britain|england|london|scotland|wales|manchester)/i;
const MARKET_CC = new Set(['AE', 'SA', 'QA', 'BH', 'KW', 'OM', 'GB']);
const SOCIAL = /(instagram|facebook|tiktok|wa\.me|whatsapp|t\.me|linktr\.ee)/i;
export const isLink = (v) => /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(String(v).trim()) && !SOCIAL.test(String(v));
export const isMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
export const FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|yandex|zoho)\.[a-z]{2,3}(\.[a-z]{2})?$/i;
export const domainOf = (email, site) => {
  const m = String(email || '').toLowerCase().match(/@([^@\s>]+)$/);
  if (m && !FREE_MAIL.test('@' + m[1])) return m[1].replace(/^www\./, '');
  const s = String(site || '').toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
  return /\./.test(s) && !SOCIAL.test(s) && !/linkedin\./.test(s) ? s : '';
};

/** "forte" or "da guardare": a real company or LinkedIn link, a developer named, and our markets (typed or by the IP). */
export function score(a) {
  const market = MARKETS.test(a.country) || MARKET_CC.has(a.cc);
  return market && isLink(a.link) && a.devs.length >= 30 ? 'forte' : 'da guardare';
}

// Italian bank holidays (fixed ones + Easter Monday of the next years): a working day is Monday to Friday outside them
const HOLIDAYS = new Set(['01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26']);
const EASTER_MONDAY = new Set(['2027-03-29', '2028-04-17', '2029-04-02', '2030-04-22']);
const romeDay = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(d); // YYYY-MM-DD
export function addWorkingDays(from, n) {
  const d = new Date(from);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const day = romeDay(d), wd = new Date(day + 'T12:00:00Z').getUTCDay();
    if (wd !== 0 && wd !== 6 && !HOLIDAYS.has(day.slice(5)) && !EASTER_MONDAY.has(day)) left--;
  }
  return d.toISOString();
}
export const addMonths = (iso, n) => { const d = new Date(iso); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString(); };

/** ntfy on the mails channel. actions: [{label, url}] become buttons that POST to the url (Nico taps Sì / No). */
export async function push(title, message, { actions = [], click = '', tags = ['handshake'], priority = 4 } = {}) {
  const topic = process.env.NTFY_AGENTS_TOPIC;
  if (!topic) { console.log('[agents] ntfy (no topic set)', title, '\n' + message); return false; }
  const body = { topic, title, message: String(message).slice(0, 3900), tags, priority };
  if (click) body.click = click;
  if (actions.length) body.actions = actions.slice(0, 3).map((a) => ({ action: 'http', label: a.label, url: a.url, method: 'POST', clear: true }));
  try {
    const r = await fetch(process.env.NTFY_URL || 'https://ntfy.sh/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) });
    return r.ok;
  } catch (e) {
    console.error('[agents] ntfy', e.message);
    return false;
  }
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\./g, '').replace(/\b(llc|ltd|limited|fzc|fze|fz-llc|fzco|dmcc|pjsc|psc|plc|wll|spc|saoc|saog|sa|ag|gmbh|properties|property|developers?|development|group|holding|real estate|realty|co|company|inc|srl|spa)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();

/** Is this payer the developer of the registration? Same email, same company domain, or the company name in the payer's name. */
export function matches(reg, { email = '', name = '' }) {
  const e = String(email).toLowerCase().trim();
  if (e && reg.email && e === String(reg.email).toLowerCase()) return true;
  const d = domainOf(e);
  if (d && reg.domain && (d === reg.domain || d.endsWith('.' + reg.domain))) return true;
  const c = norm(reg.company);
  return c.length >= 4 && ` ${norm(name)} `.includes(` ${c} `);
}

/** Does a payment made at `when` count for this registration? Not refused, first payment inside the registration
    (or its 6-month tail), every next one within 12 months of the first. */
export function counts(reg, when) {
  if (!reg || reg.status === 'rifiutata') return false;
  const t = new Date(when).getTime();
  if (t < new Date(reg.at).getTime()) return false;
  if (reg.firstPay) return t <= new Date(addMonths(reg.firstPay, 12)).getTime();
  return t <= new Date(reg.until).getTime();
}

/** A payment of a developer: if it belongs to a registration, the ledger line (once per ref) and a push to Nico. */
export async function notePayment({ ref, email = '', name = '', amount, currency = 'eur', at = new Date().toISOString(), source }) {
  if (!ref || !(amount > 0)) return null;
  const regs = (await all(REGS)).filter((r) => matches(r, { email, name }) && counts(r, at));
  if (!regs.length) return null;
  regs.sort((a, b) => String(a.at).localeCompare(String(b.at))); // the first registration wins
  const reg = regs[0];
  const fresh = await kv('SET', `omnya:agents:ref:${ref}`, reg.id, 'NX');
  if (fresh !== 'OK' && fresh !== true) return null; // already in the ledger
  const cur = String(currency).toLowerCase();
  const line = {
    id: id(), reg: reg.id, agent: reg.agent, agentName: reg.agentName, company: reg.company, at, ref, source,
    payer: clean(name || email, 120), euro: cur === 'eur' ? Math.round(amount * 100) / 100 : null, currency: cur, amount,
    commission: null, notified: false, paidOut: null,
  };
  await put(LEDGER, line.id, line);
  if (!reg.firstPay) await put(REGS, reg.id, { ...reg, firstPay: at, payUntil: addMonths(at, 12) });
  await push(
    `Pagamento con agente · ${reg.company}`,
    line.euro != null
      ? `${reg.company} ha pagato ${eur(line.euro)} (${source}). La parte di ${reg.agentName} si calcola sul totale: quando il progetto è pagato tutto premi «Progetto saldato» nella pagina Agenti.`
      : `${reg.company} ha pagato ${amount} ${cur.toUpperCase()} (${source}): valuta da convertire a mano, la parte dell’agente va calcolata in euro.`,
    { tags: ['moneybag'] },
  );
  return line;
}

/** From the Stripe webhook (checkout.session.completed / async_payment_succeeded): never throws. */
export async function agentStripe(session) {
  try {
    if (!session || session.payment_status !== 'paid' || !(session.amount_total > 0)) return null;
    const c = session.customer_details || {};
    return await notePayment({
      ref: `stripe:${session.id}`, email: c.email || session.customer_email || '', name: c.name || '',
      amount: session.amount_total / 100, currency: session.currency || 'eur',
      at: new Date((session.created || Date.now() / 1000) * 1000).toISOString(), source: 'Stripe',
    });
  } catch (e) {
    console.error('[agents] stripe', e.message);
    return null;
  }
}
