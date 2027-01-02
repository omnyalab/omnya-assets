// /api/agents — the agents programme (10/12/2026, Nico; the rules and the Redis keys are in api/_lib/agents.js).
// Public:
//   POST {action:'apply', name, email, wa, link, country, role, devs, launch, resell, free, privacy, web}  ← /agents
//   GET  ?c=<agent code>                                                → {ok, name} for /agents/register
//   POST {action:'register', c, company, contact, email, phone, site, how, intro, web}  ← /agents/register?c=…
//   POST {action:'join', name, email, wa?, company, link, country, how, privacy, web}  ← the new /agents (1/1/2027): only about the agent
//   POST {action:'bring', c, company, contact, site?}                     ← the kit, /agents/kit?c=…: the client stays the agent's
//   POST ?act=app|reg&id=&t=&d=si|no|ok                                 ← the Sì / No buttons of Nico's ntfy
// Nico and the Mac (key = IG_ADMIN_KEY, never in a link that leaves the Mac or Nico's phone):
//   GET  ?key=…                 → the private page in Italian: applications, agents, registrations, what to pay
//   GET  ?key=…&data=1          → everything as JSON (the Mac reads it every 5 minutes)
//   POST ?key=…  {op:'app'|'reg'|'agent'|'line', id, set:{…}}   → merges fields (the Mac writes back what it did)
//   POST ?key=…  {op:'newagent', app, name, email, wa, link, country, contract}  → a code for an agent who signed
//   POST ?key=…  {op:'pay', ref, email, name, amount, currency, at, source}      → a bank transfer of a developer
//   POST ?key=…  {op:'del', kind:'app'|'reg'|'agent'|'line', id}                 → takes a test line away
import { kv } from './_lib/store.js';
import {
  APPS, AGENTS, REGS, LEDGER, SITE, id, code, clean, eur, all, get, put, score, isLink, isMail, domainOf, push,
  addWorkingDays, addMonths, notePayment,
} from './_lib/agents.js';

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
const text = (s, status = 200) => new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ipOf = (req) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
const admin = (q) => Boolean(process.env.IG_ADMIN_KEY) && q.get('key') === process.env.IG_ADMIN_KEY;
const origin = (req) => (/^https?:\/\/(127\.0\.0\.1|localhost)/.test(req.url) ? new URL(req.url).origin : SITE);
const DAY = 86400;
const when = (iso) => (iso ? new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)) : '');
const dayOf = (iso) => (iso ? new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso)) : '');

async function over(key, max) {
  try {
    const n = Number(await kv('INCR', key));
    if (n === 1) await kv('EXPIRE', key, DAY);
    return n > max;
  } catch (e) {
    console.error('[agents] counter', e.message);
    return false;
  }
}

async function body(req) {
  const type = req.headers.get('content-type') || '';
  try {
    return type.includes('json') ? await req.json() : Object.fromEntries(new URLSearchParams(await req.text()));
  } catch {
    return {};
  }
}

// ---------- the application from /agents ----------
async function apply(req, b) {
  if (clean(b.web)) return json({ ok: true }); // the hidden field: a program filled it
  const a = {
    name: clean(b.name, 120), email: clean(b.email, 160).toLowerCase(), wa: clean(b.wa, 40), link: clean(b.link, 300),
    country: clean(b.country, 80), role: clean(b.role, 80), devs: clean(b.devs, 1500), launch: clean(b.launch, 400),
    resell: b.resell === true || b.resell === 'on' || b.resell === 'true',
  };
  const errors = {};
  if (a.name.length < 2) errors.name = 'Add your name.';
  if (!isMail(a.email)) errors.email = 'That email looks wrong.';
  if (a.wa.replace(/\D/g, '').length < 8 || !/^\+|^00/.test(a.wa)) errors.wa = 'Add your WhatsApp number with the country code, like +971…';
  if (!isLink(a.link)) errors.link = 'Add your company website or LinkedIn, so we know who you are.';
  if (a.country.length < 2) errors.country = 'Add the country you work in.';
  if (!a.role) errors.role = 'Choose what you do.';
  if (a.devs.length < 30) errors.devs = 'Name at least one developer and the person you know there.';
  if (!(b.free === true || b.free === 'on' || b.free === 'true')) errors.free = 'Tick this to go on: we don’t make free samples.';
  if (!(b.privacy === true || b.privacy === 'on' || b.privacy === 'true')) errors.privacy = 'Tick this to go on.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);

  const ip = ipOf(req), day = new Date().toISOString().slice(0, 10);
  if ((await over(`omnya:agents:rl:ip:${ip}:${day}`, 3)) || (await over(`omnya:agents:rl:em:${a.email}:${day}`, 2))) return json({ ok: true }); // quietly
  const app = {
    id: id(), at: new Date().toISOString(), ...a, cc: req.headers.get('x-vercel-ip-country') || '', ip,
    status: 'nuova', tok: id(8),
  };
  app.score = score(app);
  await put(APPS, app.id, app);
  const base = `${origin(req)}/api/agents?act=app&id=${app.id}&t=${app.tok}`;
  await push(
    `Nuovo agente · ${app.score === 'forte' ? '★ forte' : 'da guardare'}`,
    [
      `${app.name} · ${app.country}${app.cc ? ` (da ${app.cc})` : ''} · ${app.role}`,
      `Link: ${app.link}`,
      `Developer: ${app.devs}`,
      app.launch ? `Lancio: ${app.launch}` : '',
      `WhatsApp ${app.wa} · ${app.email}`,
      `Rivendita: ${app.resell ? 'sì' : 'no'}`,
      'Sì = Aurora gli manda il contratto da firmare online. No = due righe gentili.',
    ].filter(Boolean).join('\n'),
    { actions: [{ label: 'Sì', url: `${base}&d=si` }, { label: 'No', url: `${base}&d=no` }] },
  );
  return json({ ok: true, first: app.name.split(' ')[0] });
}

// ---------- the new /agents (1/1/2027, Nico): the agent signs up alone, no client to name. The bot on the Mac hears the push,
// writes within a minute and checks who they are before the agreement. Status 'in chat': giro.mjs leaves it alone until the contract.
const BOT_ACCESO = true; // true solo insieme alla pagina «bot» o «tutto»: cambia l'avviso a Nico
async function join(req, b) {
  if (clean(b.web)) return json({ ok: true });
  const a = {
    name: clean(b.name, 120), email: clean(b.email, 160).toLowerCase(), wa: clean(b.wa, 40), role: clean(b.company, 120), link: clean(b.link, 300),
    country: clean(b.country, 80), how: clean(b.how, 120),
  };
  const errors = {};
  if (a.name.length < 2) errors.name = 'Add your name';
  if (!isMail(a.email)) errors.email = 'That email looks wrong';
  if (a.wa && (a.wa.replace(/\D/g, '').length < 8 || !/^\+|^00/.test(a.wa))) errors.wa = 'Add your number with the country code, like +971';
  if (a.role.length < 2) errors.company = 'Tell us who you work for';
  if (!isLink(a.link)) errors.link = 'Add your website or LinkedIn';
  if (a.country.length < 2) errors.country = 'Add your country';
  if (!a.how) errors.how = 'Tell us how you know developers';
  if (b.privacy !== true) errors.privacy = 'Tick the box to go on';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);
  const ip = ipOf(req), day = new Date().toISOString().slice(0, 10);
  if ((await over(`omnya:agents:rl:ip:${ip}:${day}`, 3)) || (await over(`omnya:agents:rl:em:${a.email}:${day}`, 2))) return json({ ok: true });
  // already on the list with this email: nothing new to write, the chat they have goes on
  if ((await all(APPS)).some((x) => x.email === a.email && ['in chat', 'contratto', 'firmato'].includes(x.status))) return json({ ok: true });
  const app = { id: id(), at: new Date().toISOString(), v: 2, ...a, devs: '', launch: '', resell: false, cc: req.headers.get('x-vercel-ip-country') || '', ip, status: 'in chat', tok: id(8) };
  await put(APPS, app.id, app);
  await push('Nuovo iscritto agenti', `${app.name} · ${app.role} · ${app.country}\n${app.link}\n${[app.wa, app.email].filter(Boolean).join(' · ')}\n${BOT_ACCESO ? 'Il bot gli scrive entro un minuto e intanto guarda chi è.' : `Lavora coi costruttori: ${app.how}\nIl bot è spento: scrivigli tu${app.wa ? ` su https://wa.me/${app.wa.replace(/\D/g, '').replace(/^00/, '')}` : ' via mail'}.`}`, { tags: ['wave'], priority: BOT_ACCESO ? 2 : 4 });
  return json({ ok: true });
}

// ---------- a developer registered from the kit: the company and the person, never their email (we don't write first) ----------
const same = (s) => clean(s, 160).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
async function bring(b) {
  const c = clean(b.c, 20).toLowerCase(), agent = c ? await get(AGENTS, c) : null;
  if (!agent || agent.status === 'chiuso') return json({ ok: false, errors: { c: 'This link isn’t active. Write to us at info@omnyalab.com' } }, 403);
  const r = { company: clean(b.company, 160), contact: clean(b.contact, 160), site: clean(b.site, 200) }, errors = {};
  if (r.company.length < 2) errors.company = 'Add the company name';
  if (r.contact.length < 3) errors.contact = 'Add the person you know there';
  if (r.site && !isLink(r.site)) errors.site = 'That website looks wrong, you can leave it empty';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);
  if (await over(`omnya:agents:rl:reg:${c}:${new Date().toISOString().slice(0, 10)}`, 10)) return json({ ok: false, errors: { c: 'That’s a lot for one day, write to us at info@omnyalab.com' } }, 429);
  const at = new Date().toISOString();
  // email '-': there isn't one, and an empty string would match half-empty addresses in the check of the Mac
  const reg = { id: id(), at, v: 2, agent: c, agentName: agent.name, ...r, email: '-', phone: '', how: '', intro: 'later', domain: domainOf('', r.site), deadline: addWorkingDays(at, 5), until: addMonths(at, 12), status: 'in controllo', tok: id(8) };
  const old = (await all(REGS)).filter((x) => x.status !== 'rifiutata' && ((reg.domain && x.domain === reg.domain) || same(x.company) === same(reg.company)) && new Date(x.until) > new Date());
  if (old.some((x) => x.agent === c)) return json({ ok: true, deadline: old.find((x) => x.agent === c).deadline }); // pressed twice
  if (old[0]) reg.dupOf = { id: old[0].id, agentName: old[0].agentName, at: old[0].at };
  await put(REGS, reg.id, reg);
  await push(`Registrazione · ${agent.name} → ${reg.company}`, `${agent.name} registra ${reg.company} (${reg.contact}). Il cliente resta suo: non gli scriviamo noi per primi.\nTra pochi minuti arriva il controllo nelle chat e nelle mail. Per rifiutare con una prova hai tempo fino a ${dayOf(reg.deadline)}.`, { tags: ['clipboard'], priority: 2 });
  return json({ ok: true, deadline: reg.deadline });
}

// ---------- a developer registered by an agent ----------
async function register(req, b) {
  if (clean(b.web)) return json({ ok: true });
  const c = clean(b.c, 20).toLowerCase();
  const agent = c ? await get(AGENTS, c) : null;
  if (!agent || agent.status === 'chiuso') return json({ ok: false, errors: { c: 'This link is not active. Write to us at info@omnyalab.com.' } }, 403);
  const r = {
    company: clean(b.company, 160), contact: clean(b.contact, 160), email: clean(b.email, 160).toLowerCase(), phone: clean(b.phone, 40),
    site: clean(b.site, 200), how: clean(b.how, 1500), intro: clean(b.intro, 40),
  };
  const errors = {};
  if (r.company.length < 2) errors.company = 'Add the developer’s company name.';
  if (r.contact.length < 3) errors.contact = 'Add the person you know there, with their role.';
  if (!isMail(r.email)) errors.email = 'Add their work email, so we can find them in our records.';
  if (r.how.length < 20) errors.how = 'Tell us how you know them and what they are building.';
  if (!['email', 'meeting', 'done'].includes(r.intro)) errors.intro = 'Choose how you introduce us.';
  if (Object.keys(errors).length) return json({ ok: false, errors }, 400);
  if (await over(`omnya:agents:rl:reg:${c}:${new Date().toISOString().slice(0, 10)}`, 10)) return json({ ok: false, errors: { c: 'That’s a lot for one day: write to us at info@omnyalab.com.' } }, 429);

  const at = new Date().toISOString();
  const reg = {
    id: id(), at, agent: c, agentName: agent.name, ...r, domain: domainOf(r.email, r.site),
    deadline: addWorkingDays(at, 5), until: addMonths(at, 12), status: 'in controllo', tok: id(8),
  };
  // the same developer already registered by someone (any agent): the Mac check shows it with the date as proof
  const prev = (await all(REGS)).find((x) => x.status !== 'rifiutata' && ((reg.domain && x.domain === reg.domain) || x.email === reg.email) && new Date(x.until) > new Date());
  if (prev) reg.dupOf = { id: prev.id, agentName: prev.agentName, at: prev.at };
  await put(REGS, reg.id, reg);
  await push(
    `Registrazione · ${agent.name} → ${reg.company}`,
    `${agent.name} registra ${reg.company} (${reg.contact}, ${reg.email}).\nCome lo conosce: ${reg.how}\n` +
      `Controllo nelle chat, nelle mail e nei clienti in corso: tra pochi minuti ti arriva il risultato con la risposta da mandare. Per rifiutare con una prova datata hai tempo fino a ${dayOf(reg.deadline)}.`,
    { tags: ['clipboard'], priority: 2 }, // senza suono: quello che conta è il risultato del controllo, che arriva dal Mac
  );
  return json({ ok: true, deadline: reg.deadline });
}

// ---------- Nico's buttons ----------
async function decide(q) {
  const kind = q.get('act'), key = q.get('id') || '', t = q.get('t') || '', d = q.get('d') || '';
  const hash = kind === 'app' ? APPS : kind === 'reg' ? REGS : '';
  const row = hash && key ? await get(hash, key) : null;
  if (!row || !t || row.tok !== t) return text('Link non valido o già usato.', 404);
  if (kind === 'app') {
    if (!['si', 'no'].includes(d)) return text('Scelta non valida.', 400);
    if (row.v === 2) { // the bot reads Nico's choice and goes on with the chat: no old emails from giro.mjs
      if (row.status !== 'in chat') return text(`Già deciso: ${row.status}.`);
      await put(APPS, key, { ...row, nico: d, decidedAt: new Date().toISOString() });
      return text(d === 'si' ? `Ok: ${row.name} può firmare, il bot va avanti.` : `Ok: ${row.name} non firma e resta in lista.`);
    }
    if (row.status !== 'nuova') return text(`Già deciso: ${row.status}.`);
    await put(APPS, key, { ...row, status: d === 'si' ? 'sì' : 'no', decidedAt: new Date().toISOString() });
    return text(d === 'si' ? `Ok: Aurora manda il contratto a ${row.name}.` : `Ok: Aurora scrive a ${row.name} che per ora non andiamo avanti.`);
  }
  if (!['ok', 'no'].includes(d)) return text('Scelta non valida.', 400);
  if (['confermata', 'rifiutata', 'valida'].includes(row.status)) return text(`Già deciso: ${row.status}.`);
  await put(REGS, key, { ...row, status: d === 'ok' ? 'confermata' : 'da rifiutare', decidedAt: new Date().toISOString() });
  return text(d === 'ok' ? `Ok: Aurora conferma a ${row.agentName} che ${row.company} è registrato.` : `Ok: Aurora manda a ${row.agentName} il rifiuto con la prova.`);
}

// ---------- the Mac and the private page ----------
async function adminPost(b) {
  const hashes = { app: APPS, reg: REGS, agent: AGENTS, line: LEDGER };
  if (b.op === 'pay') {
    const line = await notePayment({ ref: clean(b.ref, 120), email: b.email, name: b.name, amount: Number(b.amount), currency: b.currency || 'eur', at: b.at || new Date().toISOString(), source: clean(b.source, 40) || 'bonifico' });
    return json({ ok: true, line });
  }
  if (b.op === 'newagent') {
    const app = b.app ? await get(APPS, b.app) : null;
    const existing = app?.agent ? await get(AGENTS, app.agent) : null;
    if (existing) return json({ ok: true, agent: existing });
    const ag = {
      code: code(), app: b.app || '', at: new Date().toISOString(), status: 'attivo',
      name: clean(b.name || app?.name, 120), email: clean(b.email || app?.email, 160), wa: clean(b.wa || app?.wa, 40),
      link: clean(b.link || app?.link, 300), country: clean(b.country || app?.country, 80), contract: clean(b.contract, 80),
    };
    await put(AGENTS, ag.code, ag);
    if (app) await put(APPS, app.id, { ...app, agent: ag.code, status: 'firmato' });
    return json({ ok: true, agent: ag, link: `${SITE}/agents/${app?.v === 2 ? 'kit/' : 'register'}?c=${ag.code}` });
  }
  const hash = hashes[b.op] || (b.op === 'del' ? hashes[b.kind] : '');
  if (!hash || !b.id) return json({ error: 'op, id' }, 400);
  if (b.op === 'del') return json({ ok: true, removed: Number(await kv('HDEL', hash, String(b.id))) });
  const row = await get(hash, String(b.id));
  if (!row) return json({ error: 'not found' }, 404);
  const next = { ...row, ...(b.set || {}) };
  await put(hash, String(b.id), next);
  return json({ ok: true, row: next });
}

function page(d, key) {
  const now = Date.now();
  const due = d.ledger.filter((l) => !l.paidOut && (l.saldo || l.saldoMailed) && l.commission != null); // si paga solo a progetto saldato
  const byAgent = new Map();
  for (const l of due) byAgent.set(l.agentName, (byAgent.get(l.agentName) || 0) + l.commission);
  const tr = (cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`;
  const btn = (op, idv, set, label) => `<button data-op="${op}" data-id="${esc(idv)}" data-set='${esc(JSON.stringify(set))}'>${label}</button>`;
  const apps = d.apps.sort((a, b) => b.at.localeCompare(a.at)).map((a) => tr([
    when(a.at), `<b>${esc(a.name)}</b><small>${esc(a.country)} · ${esc(a.role)}</small>`, `<a href="${esc(/^https?:/.test(a.link) ? a.link : 'https://' + a.link)}">link</a>`,
    `${esc(a.v === 2 ? a.how : a.devs)}${a.check ? `<small>${esc(a.check.esito)}: ${esc(a.check.perche)}</small>${(a.check.prove || []).slice(0, 3).filter((p) => /^https:/.test(p.link)).map((p) => `<small><a href="${esc(p.link)}" rel="noopener noreferrer" target="_blank">${esc(p.fatto)}</a></small>`).join('')}` : ''}${a.launch ? `<small>Lancio: ${esc(a.launch)}</small>` : ''}`, `${a.v === 2 ? esc(a.check?.esito || 'in controllo') : a.score === 'forte' ? '★ forte' : 'da guardare'}`,
    a.status === 'nuova' ? btn('app', a.id, { status: 'sì', decidedAt: new Date().toISOString() }, 'Sì') + btn('app', a.id, { status: 'no', decidedAt: new Date().toISOString() }, 'No') : BOT_ACCESO && a.status === 'in chat' && !a.nico && a.check?.esito !== 'serio' ? btn('app', a.id, { nico: 'si' }, 'Può firmare') + btn('app', a.id, { nico: 'no' }, 'No') : esc(a.status),
  ])).join('');
  const agents = d.agents.sort((a, b) => b.at.localeCompare(a.at)).map((a) => tr([
    when(a.at), `<b>${esc(a.name)}</b><small>${esc(a.country)}</small>`, esc(a.email), esc(a.wa), `<code>${SITE}/agents/register?c=${esc(a.code)}</code>`, esc(a.status),
  ])).join('');
  const regs = d.regs.sort((a, b) => b.at.localeCompare(a.at)).map((r) => {
    const late = !['confermata', 'rifiutata', 'valida'].includes(r.status) && new Date(r.deadline).getTime() < now + 2 * DAY * 1000;
    return tr([
      when(r.at), esc(r.agentName), `<b>${esc(r.company)}</b><small>${esc(r.contact)} · ${esc(r.email)}</small>`,
      `${esc(r.check?.verdict || 'in controllo')}${(r.check?.proofs || []).slice(0, 3).map((p) => `<small>${esc(dayOf(p.quando))} · ${esc(p.cosa)}</small>`).join('')}${r.check?.more ? `<small>e altre ${r.check.more}</small>` : ''}${(r.check?.proofs || []).length ? '' : (r.check?.notes || []).slice(0, 2).map((p) => `<small>${esc(dayOf(p.quando))} · ${esc(p.cosa)} (da sola non basta)</small>`).join('')}`,
      ['confermata', 'rifiutata', 'valida'].includes(r.status) ? '' : `${late ? '<b>' : ''}entro ${dayOf(r.deadline)}${late ? '</b>' : ''}`,
      ['confermata', 'rifiutata', 'valida'].includes(r.status) ? esc(r.status) : btn('reg', r.id, { status: 'confermata', decidedAt: new Date().toISOString() }, 'Conferma') + btn('reg', r.id, { status: 'da rifiutare', decidedAt: new Date().toISOString() }, 'Rifiuta'),
    ]);
  }).join('');
  const lines = d.ledger.sort((a, b) => b.at.localeCompare(a.at)).map((l) => tr([
    dayOf(l.at), esc(l.agentName), esc(l.company), l.euro != null ? eur(l.euro) : `${l.amount} ${esc(l.currency).toUpperCase()}`, l.commission != null ? `<b>${eur(l.commission)}</b>` : l.saldo ? 'si calcola entro 5 minuti' : 'a progetto saldato',
    esc(l.source), l.paidOut ? `pagato ${dayOf(l.paidOut)}` : l.saldo || l.saldoMailed ? btn('line', l.id, { paidOut: new Date().toISOString() }, 'Segna pagato') : btn('line', l.id, { saldo: new Date().toISOString() }, 'Progetto saldato'),
  ])).join('');
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Agenti</title>
<style>body{margin:0;background:#edeae4;color:#111;font:15px/1.45 -apple-system,system-ui,sans-serif;padding:18px}h1{font-size:26px;margin:0 0 6px}h2{font-size:19px;margin:28px 0 6px}
p{margin:4px 0 10px;color:#5f5b55}.box{background:#f7f5f1;border:1px solid #d6d1c8;border-radius:12px;padding:12px 14px}.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;min-width:720px;background:#f7f5f1;border-radius:10px}td{vertical-align:top;padding:9px 10px;border-bottom:1px solid #e0dbd2}td small{display:block;color:#6b6761}
button{font:inherit;min-height:40px;margin:2px 4px 2px 0;padding:0 14px;border-radius:999px;border:1px solid #111;background:#111;color:#fff;cursor:pointer}button+button{background:transparent;color:#111}
code{font-size:12px;word-break:break-all}
@media (max-width:700px){table{min-width:0}tr{display:block;padding:10px 12px;border-bottom:1px solid #e0dbd2}td{display:block;padding:2px 0;border:0}td:last-child{padding-top:6px}}</style></head><body>
<h1>Agenti</h1><p>Candidature, agenti, registrazioni dei developer e la parte da pagare: 10% sotto i 1.000 €, 15% da 1.000 €, 20% da 5.000 €, sul totale del progetto. I soldi li muovi solo tu, col bonifico.</p>
<div class="box"><b>Da pagare adesso: ${eur(due.reduce((s, l) => s + l.commission, 0))}</b>${[...byAgent].map(([n, v]) => `<br>${esc(n)}: ${eur(v)}`).join('')}<br><small>Si paga quando il cliente ha saldato tutto il progetto: premi «Progetto saldato» sull'ultimo pagamento, parte la mail all'agente, poi la sua fattura e 15 giorni.</small></div>
<h2>Provvigioni</h2><div class="scroll"><table>${lines || tr(['Ancora nessun pagamento'])}</table></div>
<h2>Registrazioni</h2><p>Per rifiutare serve una prova datata entro la data in grassetto (5 giorni lavorativi).</p><div class="scroll"><table>${regs || tr(['Ancora nessuna registrazione'])}</table></div>
<h2>Candidature</h2><div class="scroll"><table>${apps || tr(['Ancora nessuna candidatura'])}</table></div>
<h2>Agenti attivi</h2><div class="scroll"><table>${agents || tr(['Ancora nessun agente'])}</table></div>
<script>document.addEventListener('click',async(e)=>{const b=e.target.closest('button[data-op]');if(!b)return;b.disabled=true;
try{const r=await fetch(location.pathname+'?key='+encodeURIComponent(new URLSearchParams(location.search).get('key')),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:b.dataset.op,id:b.dataset.id,set:JSON.parse(b.dataset.set)})});
if(!r.ok)throw 0;location.reload()}catch{b.disabled=false;b.textContent='Riprova'}});</script></body></html>`;
}

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('c')) {
    const ag = await get(AGENTS, clean(q.get('c'), 20).toLowerCase());
    return ag && ag.status !== 'chiuso' ? json({ ok: true, name: ag.name.split(' ')[0] }) : json({ ok: false }, 404);
  }
  if (!admin(q)) return text('Not found', 404);
  const [apps, agents, regs, ledger] = await Promise.all([all(APPS), all(AGENTS), all(REGS), all(LEDGER)]);
  if (q.get('data')) return json({ apps, agents, regs, ledger });
  return new Response(page({ apps, agents, regs, ledger }, q.get('key')), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

export async function POST(request) {
  const q = new URL(request.url).searchParams;
  if (q.get('act')) return decide(q);
  const b = await body(request);
  if (admin(q)) return adminPost(b);
  if (b.action === 'apply') return apply(request, b);
  if (b.action === 'join') return join(request, b);
  if (b.action === 'bring') return bring(b);
  if (b.action === 'register') return register(request, b);
  return json({ error: 'action' }, 400);
}
