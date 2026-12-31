// The remote, server side. Everything of a project lives in one Redis hash, tc:<project>:
//   foto      the state as it is now (rules.js), rewritten after every change
//   m:<n>     change number n, written with HSETNX: two people can't both be change n, so no change is ever lost
// The numbered changes are the truth, "foto" is only the quick copy: if a function dies between the two writes, the next
// one starts from "foto" and reads forward. Keys are never stored, only their SHA-256.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { applica, rifai, pubblico, casaOra, VUOTO } from '../../public/omnyalive/regole.js';

export const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const DEMO = 2 * 3600, SBAGLI = 10, FINESTRA = 600, STORIA = 200;
const CHIAVE = /^[A-Za-z0-9_-]{22,64}$/, OP = /^[A-Za-z0-9_-]{8,40}$/;
export class No extends Error { constructor(codice, altro) { super(altro?.no || String(codice)); this.codice = codice; this.altro = altro || {}; } }

const RUOLI = ['tutto', 'vendite'], MAXLINK = 60;
export function telecomando({ cmd, progetti, adesso = Date.now, capo = '' }) {
  const k = (p) => `tc:${p}`;
  const avanti = async (p, foto) => { for (;;) { // normally one round that finds nothing
      const dopo = (await cmd('HMGET', k(p), ...[1, 2, 3, 4].map((i) => `m:${foto.n + i}`))) || [];
      let fatti = 0; for (const e of dopo) { if (!e) break; foto = rifai(foto, JSON.parse(e)); fatti++; }
      if (fatti < 4) return foto;
    } };
  // Whoever writes "foto" then looks whether a newer change is already there, and if so writes again: two changes in the same
  // instant can finish in any order and the site still ends on the last one, reading a single thing.
  const scrivi = async (p, foto) => { for (;;) { await cmd('HSET', k(p), 'foto', JSON.stringify(foto)); const f = await avanti(p, foto); if (f.n === foto.n) return; foto = f; } };
  const leggi = async (p, cura) => { const foto = JSON.parse((await cmd('HGET', k(p), 'foto')) || 'null') || VUOTO(), f = await avanti(p, foto); if (cura && f.n > foto.n) await scrivi(p, f); return f; };
  const mosse = async (p, da, a) => { if (a < da) return []; const f = []; for (let i = da; i <= a; i++) f.push(`m:${i}`); return (await cmd('HMGET', k(p), ...f)).filter(Boolean).map((e) => JSON.parse(e)); };

  /** Who is asking. A wrong key counts once however often it is repeated: a colleague whose link was switched off and left
      the page open must not lock out the whole office. */
  async function chi(p, chiave, ip) {
    const muro = `tc:no:${sha(ip).slice(0, 24)}`;
    if (!CHIAVE.test(chiave || '')) throw new No(401, { no: 'chiave' });
    const h = sha(chiave);
    if (p === 'demo') { // a visitor's own copy: whoever holds the key made it or scanned it
      const stanza = `demo:${h.slice(0, 32)}`;
      return { p: stanza, prog: progetti.demo, nome: null, ruolo: 'tutto', demo: true };
    }
    if (!Object.hasOwn(progetti, p)) throw new No(404, { no: 'progetto' });
    if (Number(await cmd('SCARD', muro)) >= SBAGLI) throw new No(429, { no: 'troppi' });
    const r = JSON.parse((await cmd('HGET', `tc:chiavi:${p}`, h)) || 'null');
    if (!r) { await cmd('SADD', muro, h.slice(0, 16)); await cmd('EXPIRE', muro, FINESTRA); throw new No(401, { no: 'chiave' }); }
    return { p, prog: progetti[p], nome: r.nome, ruolo: r.ruolo };
  }
  const freno = async (nome, quanti, sec) => { const c = `tc:f:${nome}`; const n = Number(await cmd('INCR', c)); if (n === 1) await cmd('EXPIRE', c, sec); if (n > quanti) throw new No(429, { no: 'piano' }); };

  return {
    leggi, chi,
    /** the building as any visitor sees it */
    async vetrina(p) { if (p === 'demo' || !Object.hasOwn(progetti, p)) throw new No(404, { no: 'progetto' }); return pubblico(JSON.parse((await cmd('HGET', k(p), 'foto')) || 'null') || VUOTO()); },
    /** a visitor's private copy: 404 until their phone has scanned the code */
    async stanza(chiave) { if (!CHIAVE.test(chiave || '')) throw new No(401, { no: 'chiave' }); const [foto, c] = await cmd('HMGET', k(`demo:${sha(chiave).slice(0, 32)}`), 'foto', 'c'); if (!c) throw new No(404, { no: 'telefono' }); return pubblico(JSON.parse(foto || 'null') || VUOTO()); },
    /** everything, for whoever holds a key */
    async pannello(p, chiave, ip) {
      const io = await chi(p, chiave, ip);
      if (io.demo) { if (await cmd('HSETNX', k(io.p), 'c', adesso())) { await freno(`d:${sha(ip).slice(0, 24)}`, 30, 3600).catch(async (e) => { await cmd('DEL', k(io.p)); throw e; }); await cmd('EXPIRE', k(io.p), DEMO); } }
      const stato = await leggi(io.p, true);
      return { stato, storia: (await mosse(io.p, Math.max(1, stato.n - STORIA + 1), stato.n)).reverse(), io: { nome: io.nome, ruolo: io.ruolo } };
    },
    async cambia(p, chiave, ip, r) {
      const io = await chi(p, chiave, ip);
      if (!r || !OP.test(r.op || '') || (r.annulla !== undefined && !Number.isSafeInteger(r.annulla))) throw new No(400, { no: 'dati' });
      if (io.demo && !(await cmd('HGET', k(io.p), 'c'))) throw new No(404, { no: 'telefono' });
      if (io.demo && r.da === 'schermo') { io.nome = 'Compratore'; io.ruolo = 'compratore'; }
      await freno(`${io.p}:${sha(chiave).slice(0, 16)}`, 90, 60);
      for (let giro = 0; giro < 12; giro++) {
        const stato = await leggi(io.p, giro === 0);
        // the same tap sent twice because the first answer got lost on the way: it is already done
        if (stato.n) { const gia = (await mosse(io.p, Math.max(1, stato.n - 39), stato.n)).find((e) => e.op === r.op); if (gia) return { ok: true, n: stato.n, casa: gia.casa, ora: casaOra(io.prog, stato, gia.casa), evento: gia }; }
        let ev; if (r.annulla !== undefined) { [ev] = await mosse(io.p, r.annulla, r.annulla); if (!ev) throw new No(404, { no: 'mossa' }); }
        const e = applica(io.prog, stato, { ...r, annulla: ev, forza: r.forza === true }, io, adesso());
        if (e.no) throw new No(e.no === 'cambiata' ? 409 : e.no === 'ruolo' ? 403 : 400, { no: e.no, ora: e.ora, n: stato.n });
        if (e.uguale) return { ok: true, uguale: true, n: stato.n, casa: r.casa ?? ev.casa, ora: e.ora };
        if (await cmd('HSETNX', k(io.p), `m:${e.stato.n}`, JSON.stringify(e.evento))) {
          await scrivi(io.p, e.stato); // if this one fails the change is there all the same: the phone tries again and lands on "already done"
          return { ok: true, n: e.stato.n, casa: e.evento.casa, ora: e.ora, evento: e.evento };
        } // somebody else was change n: read again, judge again
      }
      throw new No(503, { no: 'fermo' });
    },
    /** a new personal link: the key is shown once, here, and never again */
    async nuovaChiave(p, chiave, nome, ruolo) { await cmd('HSET', `tc:chiavi:${p}`, sha(chiave), JSON.stringify({ nome, ruolo, t: adesso() })); },
    async spegniChiave(p, chiave) { await cmd('HDEL', `tc:chiavi:${p}`, sha(chiave)); },
    /** the page of the links, only for whoever holds the master key (the site knows just its SHA-256, TELECOMANDO_CAPO):
        see who has a link, make one, switch one off. A link is shown once, when it is made. */
    async links(chiave, ip, r) {
      if (!/^[0-9a-f]{64}$/.test(capo)) throw new No(503, { no: 'capo' });
      const muro = `tc:no:${sha(ip).slice(0, 24)}`, h = CHIAVE.test(chiave || '') ? sha(chiave) : '';
      if (Number(await cmd('SCARD', muro)) >= SBAGLI) throw new No(429, { no: 'troppi' });
      if (!h || !timingSafeEqual(Buffer.from(h), Buffer.from(capo))) { if (h) { await cmd('SADD', muro, h.slice(0, 16)); await cmd('EXPIRE', muro, FINESTRA); } throw new No(401, { no: 'chiave' }); }
      const veri = Object.keys(progetti).filter((p) => p !== 'demo');
      const lista = async (p) => { const a = (await cmd('HGETALL', `tc:chiavi:${p}`)) || [], L = []; for (let i = 0; i < a.length; i += 2) L.push({ campo: a[i], ...JSON.parse(a[i + 1]) }); return L.sort((x, y) => x.t - y.t); };
      const fuori = (L) => L.map(({ campo, nome, ruolo, t }) => ({ id: campo.slice(0, 16), nome, ruolo, t }));
      if (r.cosa === 'lista') return { progetti: await Promise.all(veri.map(async (p) => ({ id: p, nome: progetti[p].nome, links: fuori(await lista(p)) }))) };
      const p = String(r.progetto || ''); if (!veri.includes(p)) throw new No(404, { no: 'progetto' });
      const L = await lista(p);
      if (r.cosa === 'spegni') { const x = L.find((l) => l.campo.slice(0, 16) === r.id); if (x) await cmd('HDEL', `tc:chiavi:${p}`, x.campo); return { links: fuori(L.filter((l) => l !== x)) }; }
      if (r.cosa !== 'crea') throw new No(400, { no: 'dati' });
      const nome = String(r.nome || '').replace(/[\p{C}\s]+/gu, ' ').trim(), uguale = nome.toLowerCase();
      if (!nome || nome.length > 40 || uguale === 'compratore' || !RUOLI.includes(r.ruolo)) throw new No(400, { no: 'nome' });
      if (L.some((l) => l.nome.toLowerCase() === uguale)) throw new No(409, { no: 'doppio' });
      if (L.length >= MAXLINK) throw new No(409, { no: 'pieno' });
      const nuova = randomBytes(24).toString('base64url'), t = adesso();
      await cmd('HSET', `tc:chiavi:${p}`, sha(nuova), JSON.stringify({ nome, ruolo: r.ruolo, t }));
      return { chiave: nuova, links: fuori([...L, { campo: sha(nuova), nome, ruolo: r.ruolo, t }]) };
    },
  };
}
