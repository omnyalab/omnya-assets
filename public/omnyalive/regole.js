// The rules of the remote, with no network and no storage: the same file runs on the server, in the artifact and in the tests.
// A project = { id, nome, valuta, unita, case: [{ id, gruppo, mq, camere, vista, prezzo }], partenza: { id: state } }
// state   = { n, c: { [home]: { s, p, v, op, chi, t } } }   only the homes somebody changed; n goes up by one at every change
// event   = { n, op, t, chi, casa, da: { s, p }, a: { s, p }, v, annulla }
export const STATI = ['Available', 'Reserved', 'Sold'];
export const VUOTO = () => ({ n: 0, c: {} });
const chiuso = (x) => JSON.parse(JSON.stringify(x));

export const casaOra = (prog, stato, id) => {
  const base = prog.case.find((h) => h.id === id); if (!base) return null;
  const c = stato.c[id];
  return c ? { s: c.s, p: c.p, v: c.v, chi: c.chi, t: c.t } : { s: prog.partenza?.[id] || 'Available', p: base.prezzo ?? null, v: 0, chi: null, t: null };
};

const PUO = { tutto: () => true, vendite: (r) => r.p === undefined, compratore: (r, ora) => r.p === undefined && r.s === 'Reserved' && ora.s === 'Available' };

/** One change. r = { op, casa, base, s?, p?, forza? } or { op, annulla: <event>, base }. chi = { nome, ruolo }.
    Answers { ok, stato, evento } or { no: 'casa' | 'dati' | 'ruolo' | 'cambiata', ora }. Never touches the state it is given. */
export function applica(prog, stato, r, chi, adesso) {
  const ev = r.annulla; const id = ev ? ev.casa : r.casa;
  const ora = casaOra(prog, stato, id); if (!ora) return { no: 'casa' };
  const vuole = ev ? { ...ev.da } : { s: r.s ?? ora.s, p: r.p === undefined ? ora.p : r.p };
  if (!STATI.includes(vuole.s) || !(vuole.p === null || (Number.isSafeInteger(vuole.p) && vuole.p > 0 && vuole.p <= 1e12))) return { no: 'dati' };
  if (!ev && r.s === undefined && r.p === undefined) return { no: 'dati' };
  if (!(PUO[chi.ruolo] || (() => false))(ev ? { p: ev.da.p === ev.a.p ? undefined : 1, s: ev.da.s } : r, ora)) return { no: 'ruolo', ora };
  if (ev ? ora.v !== ev.v : !r.forza && r.base !== ora.v) {
    // somebody got here first: when they did the very same thing there is nothing left to ask
    if (!ev && vuole.s === ora.s && (r.p === undefined || r.p === ora.p)) return { ok: true, uguale: true, stato, ora };
    return { no: 'cambiata', ora };
  }
  if (vuole.s === ora.s && vuole.p === ora.p) return { ok: true, uguale: true, stato, ora };
  const nuovo = chiuso(stato); nuovo.n = stato.n + 1;
  nuovo.c[id] = { s: vuole.s, p: vuole.p, v: ora.v + 1, op: r.op, chi: chi.nome, t: adesso };
  const evento = { n: nuovo.n, op: r.op, t: adesso, chi: chi.nome, casa: id, da: { s: ora.s, p: ora.p }, a: vuole, v: ora.v + 1 };
  if (ev) evento.annulla = ev.n;
  return { ok: true, stato: nuovo, evento, ora: casaOra(prog, nuovo, id) };
}

/** An event read back on top of an older picture of the state. */
export const rifai = (stato, e) => { const s = chiuso(stato); s.n = e.n; s.c[e.casa] = { ...e.a, v: e.v, op: e.op, chi: e.chi, t: e.t }; return s; };

/** What anybody may read: status and price of the homes that changed, never who changed them. */
export const pubblico = (stato) => ({ n: stato.n, c: Object.fromEntries(Object.entries(stato.c).map(([id, c]) => [id, [c.s, c.p]])) });
