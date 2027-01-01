// The page inside: the prices are already there, you touch the picture that is yours. Every number comes from calc (conti.js).
import { S, calc, passi, grande, quante, $, diff } from './conti.js';

const calmo = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const N = { k: { floor: ['A tower'], house: ['A house'], other: ['Other'] }, s: [['Floor plans only', 'PDF or DWG files'], ['Plans and photos', 'Photos of your style'], ['A 3D model', 'Revit, IFC, FBX or GLB'], ['3D and renders', 'The 3D file and images']], t: { pack: ['Images and film'], img: ['Only images'], film: ['Only a film'] }, x: [['Hotel or resort', 'Guests choose their room or villa'], ['Villas and masterplan', 'Buyers choose street and home'], ['Stadium or arena', 'Fans choose their seat'], ['Something else', 'A yacht, a jet, a train, tell us']] };
const D = { x: ['What are you', 'building?'], s: ['What do you', 'already have?'], w: ['Which', 'website?'], pack: ['Which', 'pack?'], img: ['How many', 'images?'], film: ['How long', 'is the film?'] };
const SU = { x: 'Every project is different, we price it on your plans', '3d': 'The more you have, the less you pay', all: 'Interactive 3D, a film, 15 images and 3 reels, all together', web: 'Your texts and photos, our design, ready within a week', img: 'The more you take, the less each one costs', film: 'Music, editing and colour are always in the price', pack: 'Images, a film and vertical reels for one launch' };
const schede = () => passi().map((x) => ({ id: x.id, min: x.min, conta: !!x.conta, o: x.conta ? null : x.o.map((o, i) => { const a = N[x.id]?.[o[0]] || [o[1], o[2]], r = calc({ [x.id]: o[0] }), q = x.id === 'img' ? quante(i) : 0; return { v: o[0], n: a[0], d: q > 1 ? `${$(r.total / q)} each` : q ? 'One view of your project' : a[1], p: r.ask ? '' : $(r.total), mo: r.mo || '', on: S[x.id] === o[0], i }; }) }));
const OK = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 10.500l3.800 3.800 7.200-8.300"/></svg>';
const BT = '<button type="button" class="btn" data-wa>Send us your plans</button>', HD = '<header class="dh"><button type="button" class="bk" data-back><i></i>Prices</button><b class="lg">omnya <span>lab</span></b><button type="button" class="inn" data-info>What’s included</button></header>';
const sc = (x, o) => `data-k="${x.id}" data-x="${o.v}" aria-pressed="${o.on}"`;
// ---- the moving pictures, each one made to fill its cover
// phones show these no bigger than a stamp: lighter copies of the same files (/listino/t), about eight times smaller (1/1/2027)
const M = typeof matchMedia === 'function' && matchMedia('(max-width: 900px)').matches ? '/listino/t/' : '/listino/s6/';
/** The first pictures of every page inside, fetched while you are still on the list: what opens is already there. */
export const anticipa = (porte) => porte.forEach((d) => (({ '3d': ['p0', 'p1', 'p2', 'p3', 'h0', 'h1', 'h2', 'h3'], img: ['uno', 'b0', 'b2', 'b5', 'b17', 'b14'], web: ['w-kilvan-m', 'w-olmar-m', 'w-manta-m'], all: ['v0', 'v1', 'v2', 'v3', 'k0', 'k1', 'k2', 'k3'] })[d] || []).forEach((f) => { const i = new Image(); i.decoding = 'async'; i.src = `${M}${f}.webp`; }));
const vid = (s, auto = 1) => `<video src="${M}${s}.mp4" poster="${M}${s}.webp" muted loop playsinline ${auto ? 'autoplay ' : ''}preload="auto" aria-hidden="true"></video>`;
// one photo, still: only the card you choose goes through its own, and the small number counts them
const rol = (n, da) => `<span class="rol" data-n="${n}" data-da="${da}"><img src="${M}b${da % 30}.webp" alt=""><span class="dur num">1/${n}</span></span>`;
const tel = () => (innerWidth < 901 ? '-m' : '');
const DUR = ['0:30', '1:00', '2:00'], SITI = ['w-kilvan', 'w-olmar', 'w-manta'];
const film = (i) => `${vid('f' + i, 0)}<span class="dur pl">${DUR[i]}</span>`;
const LUC = '<svg viewBox="0 0 10 12" aria-hidden="true"><path d="M2.600 5V3.400a2.400 2.400 0 014.800 0V5" fill="none" stroke="currentColor" stroke-width="1.200"/><rect x="1.400" y="5" width="7.200" height="5.800" rx="1.400" fill="currentColor"/></svg>';
/** Which set of films a choice shows, so they can be loaded while the tower draws itself. */
export const insieme = () => { const id = grande(), n = { s: 4, w: 3, x: 4, img: 0, film: 3, pack: 3 }[id], k = { s: S.d === 'all' ? (S.k === 'house' ? 'h' : 'k') : S.k === 'house' ? 'v' : 'p', w: 'w', x: 'x', film: 'f', pack: 'f' }[id]; return id === 'img' ? ['uno', 'b0', 'b2', 'b5', 'b17', 'b14'].map((x) => `${M}${x}.webp`) : Array.from({ length: n }, (_, i) => `${M}${id === 'w' ? SITI[i] + tel() : k + i}.webp`); };
const vis = (id, i) => {
  if (id === 's') { const c = S.d === 'all' ? (S.k === 'house' ? 'h' : 'k') : S.k === 'house' ? 'v' : 'p'; return `<span class="vis v3" data-fermo="${c === 'k' ? 't' : c}${i}">${vid(c + i)}</span>`; }
  if (id === 'w') return `<span class="vis vw" data-fermo="w${i}${tel()}"><span class="brw"><span class="bb"><i></i><i></i><i></i><u>${LUC}your-project.com</u></span><span class="bc">${vid(SITI[i] + tel())}</span></span></span>`;
  if (id === 'x') return `<span class="vis v3" data-fermo="x${i}">${vid('x' + i)}</span>`;
  if (id === 'img') return `<span class="vis vi pi${Math.min(i, 3)}" data-fermo="i${i}"><span class="cor">${i ? rol([0, 10, 20, 30, 12][i], [0, 2, 5, 17, 14][i]) : `<img src="${M}uno.webp" alt="">`}</span></span>`;
  if (id === 'film') return `<span class="vis vi" data-fermo="f${i}"><span class="cor">${film(i)}</span></span>`;
  return `<span class="vis vp" data-fermo="k${i}"><span class="cor">${film(i)}</span><span class="cor"><img src="${M}b${[8, 15, 10][i]}.webp" alt=""><span class="dur">${[8, 15, 25][i]} images</span></span><span class="cor"><img src="${M}${['b12', 'b14', 'b20'][i]}.webp" alt=""><span class="dur">${[3, 3, 6][i]} reels</span></span></span>`;
};
// ---- small pieces
export const prezzo = (r) => `${r.from ? '<small>from</small>' : ''}<span data-price data-v="${r.total}">${$(r.total)}</span>${r.mo ? `<small class="al">${r.mo}</small>` : ''}`;
const PM = (p) => `<svg viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" aria-hidden="true"><path d="M3.500 9h11${p ? 'M9 3.500v11' : ''}"/></svg>`;
const conta = (x) => `<span class="cont"><button type="button" data-n="-1" data-k="${x.id}" aria-label="One less" ${S[x.id] <= x.min ? 'disabled' : ''}>${PM(0)}</button><b>${S[x.id]}</b><button type="button" data-n="1" data-k="${x.id}" aria-label="One more">${PM(1)}</button></span>`;
const agg = (al) => `<div class="agg n${al.length}">${al.map((x) => `<div class="ag ag-${x.id}"><small>${x.conta ? (x.id === 'nh' ? 'Rooms' : 'Apartments') : x.id === 'b' ? { one: 'Towers', twin: 'Twin towers', three: 'Different towers' }[S.b] : 'Website'}</small>${x.conta ? conta(x) : x.id === 'b' ? `<span class="tri">${x.o.map((o) => `<button type="button" ${sc(x, o)} aria-label="${['One tower', 'Two twin towers', 'Three different towers'][o.i]}">${o.i + 1}</button>`).join('')}</span>` : `<button type="button" class="lev" data-k="site" data-x="${S.site ? 0 : 1}" aria-pressed="${!!S.site}" aria-label="Add the website"><i></i></button>`}</div>`).join('')}</div>`;
const somma = (r) => (r.ask ? '<div class="prz ask"><p class="pr">Price on your plans</p><p class="ris">Send them and we write back with it</p></div>' : `<div class="prz" aria-live="polite"><p class="pr">${prezzo(r)}</p><p class="ris">${r.save ? `<s>${$(r.full)}</s> <span>you save ${diff(r.full, r.total)}</span>` : r.why}</p></div>`);
const seg = (su) => (su ? `<div class="sge" role="group">${su.o.map((o) => `<button type="button" ${sc(su, o)}>${o.n}</button>`).join('')}</div>` : '');
const tit = (m, su) => `<section class="tes"><div><h1>${D[m.id][0]} <span>${D[m.id][1]}</span></h1><p>${SU[m.id === 'x' ? 'x' : S.d === 'img' ? S.t : S.d]}</p></div>${seg(su)}</section>`;
const dida = (o) => `<span class="dida"><span><b>${o.n}</b><small>${o.d}</small></span>${o.p ? `<strong>${o.p}${o.mo ? `<small>${o.mo}</small>` : ''}</strong>` : ''}</span>`;
export const dentro = () => {
  const r = calc(), P = schede(), m = P.find((x) => x.id === grande()), su = P[0] !== m && P[0].o ? P[0] : null, al = P.filter((x) => x !== m && x !== su), on = m.o.find((o) => o.on) || m.o[0];
  return `<div class="v2 s6 do-${S.d}">${HD}${tit(m, su)}<ul class="cop q${m.o.length} c-${m.id} ${/img|film|pack/.test(m.id) ? 'calma' : ''}">${m.o.map((o) => `<li><button type="button" class="cov" ${sc(m, o)}>${vis(m.id, o.i)}${dida(o)}<i class="spu">${OK}</i></button></li>`).join('')}</ul><footer class="bar">${al.length ? agg(al) : `<div class="nom"><b>${on.n}</b><small>${on.d}</small></div>`}${somma(r)}${BT}</footer><p class="fxn" data-fxn hidden></p></div>`;
};
// ---- keep what is already on the page, change only what is different, so the films never start again
export const cuci = (a, b) => {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.fermo !== b.dataset?.fermo) { a.replaceWith(b); b.querySelectorAll?.('video').forEach(parte); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.dataset?.fermo || a.dataset?.fxn !== undefined) return;
  for (const x of [...a.attributes]) b.hasAttribute(x.name) || a.removeAttribute(x.name);
  for (const x of b.attributes) a.getAttribute(x.name) !== x.value && a.setAttribute(x.name, x.value);
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((y, i) => (A[i] ? cuci(A[i], y) : (a.append(y), y.querySelectorAll?.('video').forEach(parte)))); A.slice(B.length).forEach((x) => x.remove());
};
const parte = (v) => { v.muted = true; if (calmo()) { v.pause(); return; } v.play().catch(() => {}); };
// in images and films only the card you choose (or the one under the mouse) moves, the others wait
export const calma = (qui) => qui.querySelectorAll('.l-calma .l-cov').forEach((c) => { const si = c.getAttribute('aria-pressed') === 'true' || (c.matches(':hover') && matchMedia('(hover:hover)').matches); c.classList.toggle('l-viva', si); c.querySelectorAll('video').forEach((v) => { if (si) { if (v.paused) { v.currentTime = 0; parte(v); } } else if (!v.paused || v.currentTime > 0.05) { v.pause(); v.currentTime = 0; } }); });
const cambia = (e) => { const n = +e.dataset.n, k = ((+e.dataset.k || 0) + 1) % n, g = new Image(); g.src = `${M}b${(+e.dataset.da + k) % 30}.webp`; g.alt = ''; g.className = 'l-ne'; g.decode().then(() => { if (!e.isConnected) return; const v = e.querySelector('img'); v.after(g); e.dataset.k = k; e.querySelector('.l-num').textContent = `${k + 1}/${n}`; setTimeout(() => { v.remove(); g.className = ''; }, 900); }, () => {}); };
let giri = 0;
export const vivo = (qui) => {
  ferma(); qui.querySelectorAll('.l-s6 video').forEach((v) => v.closest('.l-calma') || parte(v)); calma(qui);
  if (!calmo() && qui.querySelector('.l-rol')) giri = setInterval(() => { if (!document.hidden) qui.querySelectorAll('.l-viva .l-rol').forEach(cambia); }, 1500);
};
export const ferma = () => clearInterval(giri);
