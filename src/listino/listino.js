// The price list in the browser (1/1/2027): the page inside, its address (#3d, #web, #img, #film, #pack, #all, with -house or
// -other), the sheets, the visitor's currency and zone. Everything starts on astro:page-load and is taken away before the swap.
import { navigate } from 'astro:transitions/client';
import { S, ZERO, calc, passi, mettiZona } from './conti.js';
import { metti, quale, mettiValuta, valuta, locale, conta, t, veste, mancano } from './lingua.js';
import { prima } from './pagina.js';
import { dentro, insieme, cuci, calma, vivo, ferma, anticipa } from './dentro.js';
import { compreso, invio } from './fogli.js';
import * as Li from './linee.js';

const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const H = document.documentElement;
const fatto = (html) => { const x = document.createElement('template'); x.innerHTML = html; return x.content; };

// ---- the address. The old list had titles with an id: a link to one of them opens the same thing here
const VECCHI = { 'i3-title': '3d', 'images-title': 'img', 'films-title': 'film', 'launch-title': 'pack' };
const leggi = () => { const o = { d: '' }, h = decodeURIComponent(location.hash.slice(1)); for (const x of (VECCHI[h] || h).split('-')) { if (x === 'house' || x === 'other') o.k = x; else if (['3d', 'web', 'all'].includes(x)) o.d = x; else if (x === 'img' || x === 'film' || x === 'pack') { o.d = 'img'; o.t = x; } else return { d: '' }; } return o; };
const scrivi = () => (!S.d ? '' : '#' + (S.d === 'img' ? S.t : S.d + (S.d !== 'web' && S.k !== 'floor' ? '-' + S.k : '')));

// ---- the visitor's currency and zone: one answer of /api/geo for the whole visit, shared with the rest of the site
let geo = null;
const spento = () => { try { return sessionStorage.getItem('omnya-fx-off') === '1'; } catch { return false; } };
const chiedi = async () => {
  if (geo) return geo;
  const cc = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? (new URLSearchParams(location.search).get('cc') || '').toUpperCase() : '';
  try { const k = !cc && sessionStorage.getItem('omnya-geo'); if (k) return (geo = JSON.parse(k)); } catch {}
  const r = await fetch(`/api/geo${/^[A-Z]{2}$/.test(cc) ? `?cc=${cc}` : ''}`); if (!r.ok) return null;
  const g = await r.json();
  geo = { zone: g.zone === 'gulf' || g.zone === 'west' ? g.zone : '', fx: typeof g.currency === 'string' && g.rate > 0 ? { cur: g.currency, rate: g.rate, date: g.date || '' } : null };
  try { if (!cc) sessionStorage.setItem('omnya-geo', JSON.stringify(geo)); } catch {}
  return geo;
};

function monta(casa) {
  const ac = new AbortController(), opt = { signal: ac.signal }, lang = casa.dataset.lang || 'en';
  if (!navigator.connection?.saveData) { const a = setTimeout(() => anticipa(['3d', 'all', 'img', 'web']), 500); ac.signal.addEventListener('abort', () => clearTimeout(a)); } // what opens is already there
  const sopra = document.createElement('div'); sopra.className = 'lst lst-sopra'; sopra.lang = H.lang; if (H.dir) sopra.dir = H.dir; sopra.dataset.lenisPrevent = '';
  const q = (s, r = sopra) => r.querySelector(s), ORE = new Set(), dopo = (f, ms) => { const i = setTimeout(() => { ORE.delete(i); f(); }, ms); ORE.add(i); };
  let morto = false, sala = null, ultimo = null, occupato = 0, via900 = () => {};
  metti(lang); Object.assign(S, ZERO); mettiZona(''); mettiValuta(null); document.body.append(sopra);

  // ---- the page inside
  const misura = () => { const v = q('.l-v2'); if (!v) return; const k = innerWidth > 900 ? Math.max(1, Math.min(innerWidth / 1440, innerHeight / 900, 2)) : 1; v.style.setProperty('--k', k); v.style.transform = k > 1 ? `scale(${k})` : ''; };
  const disegna = () => {
    if (!S.d) return;
    const f = sopra.contains(document.activeElement) ? document.activeElement.dataset : null, sel = f && f.k ? `[data-k="${f.k}"]${f.n ? `[data-n="${f.n}"]` : f.x !== undefined ? `[data-x="${f.x}"]` : ''}` : '';
    const nuova = fatto(veste(dentro())).firstElementChild, v = q('.l-v2');
    if (v) cuci(v, nuova); else { sala.replaceChildren(nuova); if (!calmo()) { nuova.classList.add('l-nuova'); dopo(() => nuova.classList.remove('l-nuova'), 1100); } }
    if (sel) q(sel)?.focus({ preventScroll: true });
    const e = q('[data-price]', sala), a = e ? +e.dataset.v : 0, da = ultimo; ultimo = e ? a : null;
    if (e && da !== null && da !== a && !calmo()) { const t0 = performance.now(), x = locale(da), y = locale(a), passo = (ti) => { if (!e.isConnected || morto || +e.dataset.v !== a) return; const k = Math.min(1, (ti - t0) / 420), z = 1 - (1 - k) ** 3; e.textContent = conta(k < 1 ? Math.round((x + (y - x) * z) / 10) * 10 : y); if (k < 1) requestAnimationFrame(passo); }; requestAnimationFrame(passo); }
    misura(); vivo(sala); cambio();
    const h = scrivi(); if (h !== location.hash && leggi().d) history.replaceState(history.state, '', location.pathname + location.search + h);
  };
  const dietro = () => document.querySelectorAll('#main, [data-hdr], [data-menu], .ftr, [data-fab], [data-sbar]');
  const entra = (o) => {
    Object.assign(S, ZERO, { d: o.d, ...(o.k ? { k: o.k } : {}), ...(o.d === 'img' ? { t: o.t || 'img', img: 0 } : {}) }); ultimo = null;
    if (!sala) { sala = document.createElement('div'); sala.className = 'l-sala'; sala.setAttribute('role', 'dialog'); sala.setAttribute('aria-modal', 'true'); sala.setAttribute('aria-label', t('Our prices')); sala.tabIndex = -1; sopra.prepend(sala); } else sala.replaceChildren();
    H.classList.add('lst-dentro'); dietro().forEach((e) => { e.inert = true; }); disegna(); sala.focus({ preventScroll: true });
  };
  const esci = () => {
    const d = S.d; if (!d) return; Object.assign(S, ZERO); ferma(); q('.l-sh') && sopra.querySelectorAll('.l-sh').forEach((x) => x.remove()); sala?.remove(); sala = null; ultimo = null;
    H.classList.remove('lst-dentro'); dietro().forEach((e) => { e.inert = false; });
    casa.querySelector(`[data-door="${d}"]`)?.focus({ preventScroll: true });
    if (!calmo()) casa.querySelector('.l-f')?.animate([{ transform: `translateX(${H.dir === 'rtl' ? 24 : -24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
  };
  // the address decides: Back, Forward, a shared link and a reload all pass from here
  const segui = () => { if (occupato || morto) return; const o = leggi(); if (!o.d) esci(); else if (scrivi() !== '#' + location.hash.slice(1) || !sala) entra(o); };
  // the tower that loads, about one second
  const carica = async (poi) => {
    if (calmo()) { poi(); return; }
    const c = document.createElement('canvas'); c.className = 'l-ld'; await Promise.race([Li.pronto(), new Promise((r) => setTimeout(r, 1200))]); if (morto) return;
    sopra.append(c); const t0 = performance.now();
    await new Promise((r) => { const f = (ti) => { const a = (ti - t0) / 1000; if (morto) return r(); Li.disegna(...Li.metti(c), a); a < Li.DURATA ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); });
    if (morto) return; poi(); c.classList.add('l-via'); dopo(() => c.remove(), 420);
  };
  const apri = (d) => {
    if (occupato || S.d) return; occupato = 1;
    Object.assign(S, ZERO, { d }, d === 'img' ? { t: 'img', img: 0 } : {}); insieme().forEach((u) => { new Image().src = u; }); Object.assign(S, ZERO);
    navigate(location.pathname + location.search + '#' + d, { state: { lst: 1 } });
    carica(() => { occupato = 0; if (leggi().d) entra(leggi()); });
  };
  const indietro = () => { if (history.state?.lst) history.back(); else { history.replaceState(history.state, '', location.pathname + location.search); esci(); } };

  // ---- the sheets
  const foglio = (classe, html, su) => { q('.' + classe)?.remove(); const o = document.createElement('div'); o.className = 'l-sh ' + classe; o.append(fatto(veste(html))); o._da = document.activeElement; su?.(o); sopra.append(o); o.offsetWidth; o.classList.add('l-on'); H.classList.add('lst-foglio'); return o; };
  const chiudi = (classe) => { const o = [...sopra.querySelectorAll('.l-sh.l-on')].filter((x) => !classe || x.classList.contains(classe)).pop(); if (!o) return false; o.classList.remove('l-on'); dopo(() => o.remove(), 320); if (!q('.l-sh.l-on')) H.classList.remove('lst-foglio'); o._da?.isConnected && o._da.focus({ preventScroll: true }); return true; };
  const info = () => q('header button', foglio('l-inf', compreso())).focus({ preventScroll: true });
  const manda = () => { const g = invio(); q('.l-due a', foglio('l-man', g.html, (o) => { const b = o.querySelector('.l-bol'); b.append(fatto(g.bolla)); })).focus({ preventScroll: true }); };
  const clic = (e) => {
    const x = e.target.closest?.('[data-door],[data-back],[data-n],[data-x],[data-info],[data-close],[data-chiudi],[data-wa],[data-fx]'); if (!x || !(casa.contains(x) || sopra.contains(x))) return; const d = x.dataset;
    if (d.door) { x.classList.add('l-go'); dopo(() => x.classList.remove('l-go'), 1600); apri(d.door); }
    else if ('back' in d) indietro(); else if ('info' in d) info(); else if ('close' in d) chiudi('l-inf'); else if ('chiudi' in d) chiudi('l-man'); else if ('wa' in d) manda();
    else if ('fx' in d) { try { spento() ? sessionStorage.removeItem('omnya-fx-off') : sessionStorage.setItem('omnya-fx-off', '1'); } catch {} dipingi(); }
    else if (d.n) { const st = passi().find((s) => s.id === d.k); S[d.k] = Math.max(st.min, Math.min(20, S[d.k] + +d.n)); disegna(); }
    else { S[d.k] = isNaN(+d.x) ? d.x : +d.x; disegna(); }
  };
  document.addEventListener('click', clic, opt);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { chiudi(); return; }
    // the focus stays in the sheet, or in the page inside
    if (e.key !== 'Tab' || !(q('.l-sh.l-on') || sala)) return;
    const dove = [...sopra.querySelectorAll('.l-sh.l-on')].pop() || sala, a = [...dove.querySelectorAll('a[href],button:not(:disabled)')].filter((b) => b.getClientRects().length); if (!a.length) return;
    const i = a.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === a.length - 1 || i < 0) { e.preventDefault(); a[e.shiftKey ? a.length - 1 : 0].focus(); }
  }, opt);
  sopra.addEventListener('mouseover', (e) => e.target.closest?.('.l-calma') && calma(sopra)); sopra.addEventListener('mouseout', (e) => e.target.closest?.('.l-calma') && dopo(() => calma(sopra), 30));
  addEventListener('resize', () => disegna(), opt); addEventListener('popstate', segui, opt); addEventListener('hashchange', segui, opt);

  // ---- currency and zone
  const cambio = () => { const v = valuta(); [casa, sopra].forEach((r) => { r.toggleAttribute('data-val', !!v?.mostra); });
    [casa, sopra].forEach((r) => r.querySelectorAll('[data-fxn]').forEach((p) => { p.hidden = !v; if (!v) return; const su = v.mostra; p.replaceChildren(fatto(`${t(su ? 'Prices in {cur} at today’s rate, you pay in euro' : 'Prices in euro').replace('{cur}', v.cur)} <button type="button" data-fx>${t(su ? 'Show in euro' : 'Show in {cur}').replace('{cur}', v.cur)}</button>`)); })); };
  const dipingi = () => { if (morto || !geo) return; mettiValuta(geo.fx, spento()); mettiZona(geo.zone); const d = S.d; cuci(casa.querySelector('.l-d'), fatto(veste(prima(lang))).querySelector('.l-d')); if (d) { ultimo = null; disegna(); } cambio(); };
  chiedi().then(dipingi, () => {});

  // ---- the line under the photos (phone) and the number of customers, that counts up once
  { const cv = casa.querySelector('.l-cv'), ba = casa.querySelector('.l-scorri i'), rtl = H.dir === 'rtl'; if (cv && ba) { const f = () => { const w = cv.clientWidth / cv.scrollWidth, z = Math.abs(cv.scrollLeft) / Math.max(1, cv.scrollWidth - cv.clientWidth); ba.style.width = w * 100 + '%'; ba.style.transform = `translateX(${(rtl ? -1 : 1) * Math.max(0, Math.min(1, z)) * (1 / w - 1) * 100}%)`; }; cv.addEventListener('scroll', f, { passive: true }); addEventListener('resize', f, opt); requestAnimationFrame(f); } }
  { const e = casa.querySelector('.l-cn'); if (e && !calmo()) { const o = new IntersectionObserver(([x]) => { if (!x.isIntersecting) return; o.disconnect(); const t0 = performance.now(), s = (ti) => { if (morto) return; const z = Math.min(1, (ti - t0) / 1500); e.textContent = Math.round(900 * (1 - (1 - z) ** 4)); if (z < 1) requestAnimationFrame(s); }; requestAnimationFrame(s); }, { threshold: 0.6 }); o.observe(e); via900 = () => o.disconnect(); } }
  // ---- the rows come up one after the other, when the curtain or the opening of the site has gone
  { const su = () => { if (morto || !casa.classList.contains('l-attesa')) return; casa.classList.remove('l-attesa'); if (calmo()) return; casa.classList.add('l-entra'); dopo(() => casa.classList.remove('l-entra'), 1300); };
    if (window.__omPre === 'running') addEventListener('om:pre-exit', su, { ...opt, once: true }); else dopo(su, window.__lstGia ? 450 : 30); window.__lstGia = 1; }
  // the plan of the loader, once the page is quiet
  dopo(() => Li.pronto(), 1500);
  segui(); casa.dataset.pronto = '1';
  window.__lst = { S, calc, t, mancano, lingua: quale, disegna, apri: (d, o = {}) => { entra({ d, k: o.k, t: o.t }); Object.assign(S, o); disegna(); }, zona: (g) => { geo = g; dipingi(); } };
  return () => { morto = true; ac.abort(); ORE.forEach(clearTimeout); via900(); ferma(); sopra.querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); }); sopra.remove(); H.classList.remove('lst-dentro', 'lst-foglio'); dietro().forEach((e) => { e.inert = false; }); delete window.__lst; };
}

let smonta = null;
const avvia = () => { smonta?.(); smonta = null; const casa = document.querySelector('[data-lst]'); if (casa) smonta = monta(casa); };
document.addEventListener('astro:page-load', avvia);
document.addEventListener('astro:before-swap', () => { smonta?.(); smonta = null; });
