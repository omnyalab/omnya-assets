// The page is written once, in English and in euro (pagina.js, dentro.js, fogli.js). Here that text becomes the page people
// see: their language, their currency, and our class names. One dictionary per language in testi/, keyed by the English
// sentence with {e} for an amount and {n} for a number, so the same line covers every price.
// To add a language: a new file in testi/, one line in DIZIONARI, and how it writes money in SCRITTA.
import it from './testi/it.js';
import ar from './testi/ar.js';

const DIZIONARI = { it, ar };
const SCRITTA = {
  en: { mille: ',', dec: '.', euro: (n) => `€${n}`, altra: (n, s) => (/^[A-Z]{2,}$/.test(s) ? `${s} ${n}` : `${s}${n}`) },
  it: { mille: '.', dec: ',', euro: (n) => `${n} €`, altra: (n, s) => `${n} ${s}` },
  // the two marks keep sign, currency and number in this order inside a line that runs right to left
  ar: { mille: ',', dec: '.', euro: (n) => `€${n}`, altra: (n, s) => (/^[A-Z]{2,}$/.test(s) ? `${s} ${n}` : `${s}${n}`), isola: 1 },
};
let L = 'en';
export const metti = (l) => { L = DIZIONARI[l] ? l : 'en'; };
export const quale = () => L;

// ---- currency: the same rate (/api/geo, European Central Bank) and the same rounding as the rest of the site (scripts/pages.ts)
let fx = null, spento = false;
export const mettiValuta = (v, off) => { fx = v && v.cur && v.cur !== 'EUR' && v.rate > 0 ? v : null; spento = !!off; };
export const valuta = () => fx && { cur: fx.cur, mostra: !spento };
const on = () => !!fx && !spento;
const bello = (x) => { const s = x < 100 ? 1 : x < 1e3 ? 5 : x < 1e4 ? 10 : x < 1e5 ? 100 : x < 1e6 ? 1e3 : 10 ** (Math.floor(Math.log10(x)) - 2); return Math.round(x / s) * s; };
/** An amount in euro, as a number in the currency on screen. */
export const locale = (eur) => (on() ? bello(eur * fx.rate) : eur);
const simbolo = (c) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: c }).formatToParts(0).find((p) => p.type === 'currency')?.value || c; } catch { return c; } };
const cifra = (n, w) => { const [a, b] = (Number.isInteger(n) ? String(n) : n.toFixed(2)).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, w.mille) + (b ? w.dec + b : ''); };
/** Writes a number that is already in the currency on screen. */
export const scrivi = (n, euro) => { const w = SCRITTA[L]; return euro || !on() ? w.euro(cifra(Math.abs(n), w)) : w.altra(cifra(Math.round(Math.abs(n)), w), simbolo(fx.cur)); };
/** The same, ready for the page: used while the price counts up. */
export const conta = (n) => (SCRITTA[L].isola ? `\u2066${scrivi(n)}\u2069` : scrivi(n));
const SOLDI = /([+−]?)€(?:\[([^\]]+)\]|(\d+(?:,\d{3})*(?:\.\d+)?))/g;
const somma = (t, conv) => (t.match(/[+-]?[\d.]+/g) || []).reduce((a, x) => a + (x[0] === '-' ? -1 : 1) * conv(Math.abs(+x)), 0);
const soldi = (segno, somme, n, doppio) => {
  const euro = somme ? somma(somme, (x) => x) : +n.replace(/,/g, ''), qui = somme ? somma(somme, locale) : locale(euro);
  const t = segno + scrivi(qui) + (doppio && on() ? ` (${scrivi(euro, true)})` : '');
  return SCRITTA[L].isola ? `\u2066${t}\u2069` : t;
};

// ---- words
export const mancano = new Set();
const NUM = /(^|[^\w{.])(\d+)(?![\w}])/g;
/** One sentence. doppio: the amounts also in euro, for the message people send us. */
export const t = (frase, doppio) => {
  const s = frase.trim(); if (!s) return frase;
  const E = [], chiave = s.replace(SOLDI, (_m, a, b, c) => { E.push(soldi(a, b, c, doppio)); return '{e}'; });
  let out = chiave; const N = [];
  if (L !== 'en' && /\p{L}/u.test(chiave.replace(/\{\w+\}/g, ''))) {
    const D = DIZIONARI[L], k = chiave.replace(NUM, (_m, a, b) => { N.push(b); return a + '{n}'; });
    if (D[chiave] !== undefined) out = D[chiave]; else if (D[k] !== undefined) out = D[k]; else { mancano.add(k); N.length = 0; }
  }
  let e = 0, n = 0;
  out = out.replace(/\{([en])(\d?)\}/g, (_m, q, i) => (q === 'e' ? E[i ? i - 1 : e++] : N[i ? i - 1 : n++]));
  return frase.replace(s, () => out);
};
const PRE = (c) => c.split(/\s+/).filter(Boolean).map((x) => 'l-' + x).join(' ');
/** A piece of page: words between the tags, aria-label and alt, and every class with l- in front, so no style of the site
 *  touches ours and none of ours touches the site. */
export const veste = (html) => html.split(/(<[^>]*>)/).map((p) => (p[0] === '<'
  ? p.replace(/ class="([^"]*)"/g, (_m, c) => (c.trim() ? ` class="${PRE(c)}"` : '')).replace(/ (aria-label|alt)="([^"]+)"/g, (_m, a, v) => ` ${a}="${t(v)}"`)
  : t(p))).join('');
