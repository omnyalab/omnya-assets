// The line between a page and the storage. A change is "saved" only when the storage said so, and until then the page says it is not.
import { casaOra } from './regole.js';
export const nuovaChiave = (n = 18) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const aspetta = (ms) => new Promise((k) => setTimeout(k, ms));
export class Rete extends Error { constructor(codice, d) { super(d?.no || 'rete'); this.codice = codice || 0; this.no = d?.no; this.ora = d?.ora; } }

/** the real line: /api/telecomando */
export function viaHttp({ progetto, chiave, url = '/api/telecomando', ms = 8000 }) {
  const chiama = async (q, o = {}) => {
    let r, d; try { r = await fetch(url + q, { ...o, headers: { ...(chiave ? { Authorization: 'Bearer ' + chiave } : {}), ...(o.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(ms) }); if (r.status === 304) return null; d = await r.json(); } catch { throw new Rete(0); }
    if (!r.ok) throw new Rete(r.status, d); return d;
  };
  const p = encodeURIComponent(progetto);
  return { leggera: progetto !== 'demo', leggi: () => chiama(`?p=${p}&tutto=1`), guarda: () => chiama(`?p=${p}`), manda: (b) => chiama('', { method: 'POST', body: JSON.stringify({ progetto, ...b }) }) };
}
/** the same line inside the artifact, where the page around this one holds the shared archive */
export function viaGenitore() {
  let n = 0; const attesa = new Map, chi = new Set;
  addEventListener('message', (e) => { if (e.source !== parent || !e.data || e.data.tc === undefined) return; const d = e.data; if (d.tc === 'novita') return chi.forEach((f) => f()); const a = attesa.get(d.tc); if (!a) return; attesa.delete(d.tc); d.no !== undefined ? a[1](new Rete(d.codice, d)) : a[0](d.dati); });
  const chiedi = (cosa, dati) => new Promise((ok, no) => { const id = ++n; attesa.set(id, [ok, no]); parent.postMessage({ tc: id, cosa, dati }, '*'); setTimeout(() => { if (attesa.delete(id)) no(new Rete(0)); }, 8000); });
  return { leggi: () => chiedi('leggi'), guarda: () => chiedi('guarda'), manda: (b) => chiedi('manda', b), ascolta: (f) => { chi.add(f); } };
}

/** the buyer's side: calls back every time the building changes, never while the page is hidden */
export function guarda(via, cambia, { ogni = 3000, errore } = {}) {
  let n = -1, fermo = false, t, corre = false, ancora = false;
  const giro = async () => {
    if (fermo) return; clearTimeout(t); if (corre) { ancora = true; return; } corre = true; let dopo = typeof ogni === 'function' ? ogni() : ogni;
    if (!document.hidden) try { const s = await via.guarda(); if (s && !fermo && s.n !== n) { n = s.n; cambia(s); } errore?.(null); } catch (e) { errore?.(e); if (!e.codice) dopo *= 2; }
    corre = false; if (ancora) { ancora = false; return giro(); } if (!fermo) t = setTimeout(giro, dopo);
  };
  via.ascolta?.(giro); const v = () => { if (!document.hidden) giro(); }; document.addEventListener('visibilitychange', v); addEventListener('online', v); giro();
  return { subito: giro, ferma() { fermo = true; clearTimeout(t); document.removeEventListener('visibilitychange', v); } };
}

/** the developer's side. voci[home] says how the last tap on that home is going:
    salvo · lenta · ferma (not saved, no line) · salvata · conflitto (somebody else got there first) · negata */
export function canale(prog, via, disegna, { nome = prog.id, attese = [1200, 2500, 5000, 9000, 15000, 25000, 25000, 25000] } = {}) {
  const C = { stato: null, storia: [], io: {}, voci: {}, linea: 'apro', fuori: null, visto: 0, casa: (id) => casaOra(prog, C.stato || { n: 0, c: {} }, id) };
  const cassa = 'tc:sospesi:' + nome, tieni = () => { try { const L = Object.values(C.voci).filter((v) => ['salvo', 'lenta', 'ferma'].includes(v.tipo)).map((v) => ({ casa: v.casa, r: v.r })); L.length ? localStorage.setItem(cassa, JSON.stringify(L)) : localStorage.removeItem(cassa); } catch { /* private windows */ } };
  const metti = (v, tipo, d) => { Object.assign(v, d, { tipo }); if (C.voci[v.casa] === v) { tieni(); disegna(v); } };
  let leggo = null, t, rifare = false;
  const leggi = () => (leggo ||= (async () => {
    try { const d = await via.leggi(); if (!C.stato || d.stato.n >= C.stato.n) { C.stato = d.stato; C.storia = d.storia; } C.io = d.io || {}; C.linea = 'ok'; C.fuori = null; C.visto = Date.now(); }
    catch (e) { if (e.codice === 401 || e.codice === 404 || e.codice === 429) { C.fuori = e.codice; C.linea = 'ok'; } else C.linea = 'assente'; }
    leggo = null; disegna(); if (rifare) { rifare = false; return leggi(); }
  })());
  // most rounds read the public picture, the one the CDN keeps; every tenth asks for everything
  let conto = 0; const giro = async () => { clearTimeout(t); if (!document.hidden && !C.fuori) { let uguale = false; if (via.leggera && C.stato && C.linea === 'ok' && ++conto % 10) try { uguale = (await via.guarda()).n === C.stato.n; } catch { /* the full reading says what is wrong */ } if (uguale) C.visto = Date.now(); else await leggi(); } t = setTimeout(giro, C.linea === 'ok' ? 4000 : 6000); };   // a key that was switched off stops asking
  const invia = async (v) => {
    if (v.gira) return; v.gira = true; v.basta = false; const nato = Date.now();
    for (let i = 0; C.voci[v.casa] === v && !v.basta; i++) {
      if (i === 0) metti(v, 'salvo', {}); const lenta = setTimeout(() => { if (v.tipo === 'salvo') metti(v, 'lenta', {}); }, 1800);
      try {
        const d = await via.manda(v.r); clearTimeout(lenta); C.linea = 'ok'; const st = C.stato;
        if (!st || d.n >= st.n) { C.stato = { n: st && d.n > st.n + 1 ? st.n : d.n, c: { ...st?.c, [d.casa]: d.ora } }; if (d.evento && !C.storia.some((e) => e.n === d.evento.n)) C.storia = [d.evento, ...C.storia]; }
        v.gira = false; metti(v, 'salvata', { n: d.evento?.n, evento: d.evento, uguale: d.uguale }); rifare = !!leggo; if (!leggo) leggi(); return;
      } catch (e) {
        clearTimeout(lenta);
        if (e.codice === 409) { v.gira = false; C.linea = 'ok'; if (C.stato && e.ora?.t) C.stato = { ...C.stato, c: { ...C.stato.c, [v.casa]: e.ora } }; metti(v, 'conflitto', { ora: e.ora }); leggi(); return; }
        if (e.codice === 401) { v.gira = false; C.fuori = 401; metti(v, 'negata', {}); return; }
        if (e.codice && e.codice < 500 && e.codice !== 429) { v.gira = false; metti(v, 'negata', { codice: e.codice }); leggi(); return; }
        if (!e.codice) C.linea = 'assente'; metti(v, 'ferma', {}); if (i >= attese.length || Date.now() - nato > 6e5) break;
        await new Promise((k) => { const s = setTimeout(k, attese[i]); v.svegliati = () => { clearTimeout(s); k(); }; });
      }
    }
    v.gira = false;
  };
  const nuova = (casa, r) => { const prima = C.voci[casa]; if (prima?.gira) return null; const v = { casa, r: { op: nuovaChiave(), ...r }, tipo: 'salvo' }; C.voci[casa] = v; invia(v); return v; };
  Object.assign(C, {
    cambia: (casa, r) => nuova(casa, { casa, base: C.casa(casa).v, ...r }),
    comunque: (casa) => { const v = C.voci[casa]; if (v?.tipo !== 'conflitto') return; const { s, p } = v.r; return nuova(casa, { casa, base: v.ora.v, ...(s !== undefined ? { s } : {}), ...(p !== undefined ? { p } : {}) }); },
    annulla: (n, casa) => nuova(casa, { annulla: n, casa }),
    riprova: (casa) => { const v = C.voci[casa]; if (!v) return; v.gira ? v.svegliati?.() : invia(v); },
    // leaving it: it may have gone through all the same, so the truth is asked again and shown
    lascia: (casa) => { const v = C.voci[casa]; if (!v) return; v.basta = true; v.svegliati?.(); delete C.voci[casa]; tieni(); disegna(); leggi(); },
    chiudi: (casa) => { const v = C.voci[casa]; if (v && !v.gira) { delete C.voci[casa]; tieni(); } }, leggi, async aggiorna() { if (leggo) rifare = true; await leggi(); },
  });
  try { for (const { casa, r } of JSON.parse(localStorage.getItem(cassa) || '[]')) if (prog.case.some((h) => h.id === casa)) C.voci[casa] = { casa, r, tipo: 'ferma', vecchia: true }; } catch { /* nothing kept */ }
  const sveglia = () => { if (document.hidden) return; Object.values(C.voci).forEach((v) => v.gira && v.svegliati?.()); giro(); };
  addEventListener('online', sveglia); addEventListener('offline', () => { C.linea = 'assente'; disegna(); }); document.addEventListener('visibilitychange', sveglia);
  via.ascolta?.(() => { C.aggiorna(); }); giro(); return C;
}
