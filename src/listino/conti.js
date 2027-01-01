// The price list: every number and every sum, in one place. Nothing here touches the page, so the server and the browser
// use the same file, and the WhatsApp bot reads the same numbers (righeBot, below).

// ---- two switches, decided by Nico
/** true: visitors from the six Gulf countries (zone "gulf" of /api/geo) see the tower at 4,900 instead of 3,900 and the
 *  complete tower pack at 7,900 instead of 5,900, the same +1,000 and +2,000 on all four starting points, before the 20%. */
export const GOLFO = true;
/** true: in Europe, North America and the Gulf a single image is 190 instead of 90. Not decided yet. */
export const IMG190 = false;
/** What comes off every price (in per cent). The single image, the trial floor, hosting and the offline version never change. */
export const SCONTO = 20;
export const OFFERTA = '2027 launch';
export const PROVA = 300, HOSTING = 49, OFFLINE = 490;

let zona = '';
/** '' (prices as written), 'gulf' or 'west'. Answers true when something on the page changes. */
export const mettiZona = (z) => { const prima = [golfo(), uno()].join(); zona = z || ''; return prima !== [golfo(), uno()].join(); };
const golfo = () => GOLFO && zona === 'gulf';
const uno = () => (IMG190 && (zona === 'gulf' || zona === 'west') ? 190 : 90);
const IN_PIU = { floor: 1000, launch: 2000 };

const R2 = '2 rounds of changes, you send us your notes twice';
export const HAI = ['Floor plans only', 'Floor plans and reference images', 'A 3D model or Revit file', 'A 3D model and renders'];
// full prices for the four starting points: plans, plans and photos, 3D, 3D and renders
const P = {
  house: { n: 'Walk-through house', p: [1990, 1890, 1690, 1490],
    inc: ['One house, outside and inside', 'Up to 3 furnished rooms to walk through', 'One link for phone, tablet and computer', R2],
    job: [['The 3D model of the house', 300], ['Style and materials', 100], ['First realistic views', 100], ['The interactive house, online', 1490]] },
  floor: { n: 'Choose your floor', p: [3900, 3700, 3300, 2900],
    inc: ['One tower, buyers pick the floor and the apartment', 'Up to 2 furnished apartments to walk through', 'The view from every floor', 'Available, reserved or sold, you change it yourself', 'One link for phone, tablet and computer', R2],
    job: [['The 3D model of the building', 600], ['Style and materials', 200], ['First realistic views', 200], ['The interactive tower, online', 2900]] },
  casap: { n: 'Complete 3D pack', p: [3990, 3790, 3390, 2990],
    inc: ['The walk-through house, outside and inside', 'Up to 3 furnished rooms to walk through', 'A 60-second film with music', '15 images in 4K', '3 vertical reels for social media', R2],
    job: [['The 3D model of the house', 600], ['Style and materials', 200], ['First realistic views', 200], ['The interactive house, film, images and reels', 2990]] },
  launch: { n: 'Complete 3D pack', p: [5900, 5600, 5000, 4400],
    inc: ['The interactive tower, buyers pick the floor', 'Up to 4 furnished apartments to walk through', 'A 60-second film with music', '15 images in 4K', '3 vertical reels for social media', R2],
    job: [['The 3D model of the building', 900], ['Style and materials', 300], ['First realistic views', 300], ['The interactive tower, film, images and reels', 4400]] },
};
const prodotto = (k) => { const x = P[k], su = golfo() ? IN_PIU[k] || 0 : 0; return su ? { ...x, p: x.p.map((n) => n + su), job: x.job.map((j, i) => (i === x.job.length - 1 ? [j[0], j[1] + su] : j)) } : x; };

/** An amount in euro, as the texts write it. Several amounts make one sum ("€[3900-3120]") that lingua.js works out after the
 *  conversion to another currency, so struck price, price and "you save" always add up as they are shown. */
export const $ = (n) => (Number.isInteger(n) ? '€' + n.toLocaleString('en-US') : '€' + n.toFixed(2));
export const diff = (a, ...b) => `€[${a}${b.map((x) => (x < 0 ? '+' + -x : '-' + x)).join('')}]`;
const meta = (t) => (t > 1000 ? [t * 0.2, t * 0.3, t * 0.5] : [t / 2, 0, t / 2]);

export const S = { d: '', k: 'floor', s: 0, nf: 2, nh: 3, na: 4, b: 'one', t: 'pack', pack: 1, img: 1, film: 1, w: 1, site: 0, x: 0 };
export const ZERO = { ...S };
export const DOORS = [
  { id: '3d', n: 'Interactive 3D', d: 'Buyers pick their floor and walk inside' },
  { id: 'img', n: 'Images and film', d: 'Renders, videos and reels for your launch' },
  { id: 'web', n: 'Website', d: 'A site for your project that opens in 3D' },
  { id: 'all', n: 'Complete 3D pack', d: 'Interactive 3D, renders and films in a single pack' }];
const IM = [['1 image', 90], ['10 images', 690], ['20 images', 1190], ['30 images', 1500], ['12 every month', 599]];
const QUANTE = [1, 10, 20, 30];
const FI = [['30 seconds', 899, 'Reels and pitches'], ['60 seconds', 1490, 'The launch film'], ['90 to 120 seconds', 2490, 'The full launch film']];
export const PA = [['Essential', 1390, '8 images, 30-second film, 3 reels', '5 days'], ['Signature', 2290, '15 images, 60-second film, 3 reels', '1 week'], ['Flagship', 3690, '25 images, 2-minute film, 6 reels', '2 weeks']];
const WE = [['Around our interactive 3D', 400, 'First the interactive 3D, then the whole site around it'], ['A site that starts in 3D', 990, '3D on top, then a normal page with photos and text'], ['The whole site in 3D', 1990, '3D from top to bottom, you fly through every room']];
const OT = ['Hotel or resort', 'Villas and masterplan', 'Stadium or arena', 'Something else'];
const SITO = 400, GEMELLA = 600, IN_PIU_CASA = 150;

/** The discount, rounded down to the ten. The single image stays as it is. */
export const sc = (n) => (n === 90 || n === 190 ? n : Math.floor((n * (100 - SCONTO)) / 1000) * 10);
/** The full "from" price of each row of the first page. */
export const partenza = (id) => ({ '3d': Math.min(prodotto('house').p[0], prodotto('floor').p[0]), img: uno(), web: WE[1][1], all: prodotto('launch').p[0] })[id];

const interattivo = (s) => s.d === '3d' || s.d === 'all';
export const suMisura = (s = S) => interattivo(s) && s.k === 'other';
export const chiave = () => (S.k === 'house' ? 'nh' : S.d === 'all' ? 'na' : 'nf');
/** Which question is asked with the big cards. */
export const grande = () => (suMisura() ? 'x' : { '3d': 's', all: 's', web: 'w', img: S.t }[S.d]);
export const passi = () => {
  const ki = { id: 'k', o: [['floor'], ['house'], ['other']] };
  if (suMisura()) return [ki, { id: 'x', o: OT.map((x, i) => [i, x]) }];
  if (interattivo(S)) {
    const conta = { id: chiave(), conta: 1, min: { nf: 2, nh: 3, na: 4 }[chiave()] };
    const torri = { id: 'b', o: [['one', 'One tower'], ['twin', 'Two twin towers'], ['three', 'Three different']] };
    return [ki, { id: 's', o: HAI.map((x, i) => [i, x]) }, conta, ...(S.k === 'house' ? [] : [torri]), ...(S.d === 'all' ? [{ id: 'site', o: [[0, 'No website'], [1, 'Yes, with the website']] }] : [])];
  }
  if (S.d === 'web') return [{ id: 'w', o: WE.map((x, i) => [i, x[0], x[2]]) }];
  const a = { pack: PA.map((x, i) => [i, x[0], x[2]]), img: IM.map((x, i) => [i, x[0], i === 4 ? 'For at least 3 months' : 'In 4K, every format']), film: FI.map((x, i) => [i, x[0], x[2]]) }[S.t];
  return [{ id: 't', o: [['pack'], ['img'], ['film']] }, { id: S.t, o: a }];
};

// the sum at full price
const pieno = (s) => {
  const r = { from: 'from ', mo: '', pay1: '', save: 0 };
  if (suMisura(s)) return Object.assign(r, { ask: 1, from: '', total: 0, full: 0, lines: [], pay: null, host: 1, name: s.d === 'all' ? 'Complete 3D pack' : 'Interactive 3D', why: 'We price it on your plans', ready: 'We confirm the date with the price', inc: ['The interactive 3D made around your project', ...(s.d === 'all' ? ['A 60-second film with music', '15 images in 4K', '3 vertical reels for social media'] : []), 'A link for your site and for WhatsApp', 'Phone, tablet and computer', R2] });
  if (interattivo(s)) {
    const casa = s.k === 'house', x = prodotto(s.d === 'all' ? (casa ? 'casap' : 'launch') : s.k), k = casa ? 'nh' : s.d === 'all' ? 'na' : 'nf', min = { nf: 2, nh: 3, na: 4 }[k];
    const altri = Math.max(0, s[k] - min), ex = altri * IN_PIU_CASA, b = casa ? 'one' : s.b, una = x.p[s.s] + ex, m = b === 'three' ? 2.6 : 1, sito = s.d === 'all' && s.site ? SITO : 0;
    const add = (b === 'twin' ? GEMELLA : 0) + sito;
    r.total = una * m + add; r.save = (x.p[0] - x.p[s.s]) * m; r.full = r.total + r.save; r.una = una; r.sito = sito;
    r.name = x.n; r.why = s.s ? ['', 'The style is already decided', 'We don’t build the 3D from zero', 'The 3D and the look are already done'][s.s] : 'We build everything from your plans';
    r.lines = [...x.job.map((j, i) => [j[0], [[], [1], [0], [0, 1, 2]][s.s].includes(i) ? 0 : j[1]]), ...(ex ? [[`${altri} more ${casa ? 'room' : 'apartment'}${altri > 1 ? 's' : ''}`, ex]] : []), ...(b === 'twin' ? [['The twin tower', GEMELLA]] : []), ...(b === 'three' ? [['Second tower, 20% less', una * 0.8], ['Third tower, 20% less', una * 0.8]] : []), ...(sito ? [['The website', SITO]] : [])];
    r.inc = [...x.inc, ...(sito ? ['The website around the 3D'] : [])]; if (ex) r.inc = r.inc.map((t) => (/^Up to \d/.test(t) ? `${s[k]} furnished ${casa ? 'rooms' : 'apartments'} to walk through` : t));
    r.ready = b === 'three' ? 'About 3 weeks each' : 'About 3 weeks'; r.host = 1; r.three = b === 'three'; r.pay = 1;
  } else if (s.d === 'web') {
    const x = WE[s.w]; Object.assign(r, { total: x[1], name: ['Website around our 3D', 'Website that starts in 3D', 'Website all in 3D'][s.w], why: x[2], lines: [], ready: s.w ? 'Within a week' : 'A week after the 3D', pay: 1, host: 1, inc: ['Your texts and photos, our design', 'Phone, tablet and computer', 'Your own domain', ...[['Our interactive 3D inside the site, which has its own price'], ['Your building in 3D on the first screen', 'Photos, text and contacts below, like a normal site'], ['The whole project in 3D, from the first screen to the last', 'Photos, text and contacts that appear along the way']][s.w], R2] });
  } else {
    const x = { pack: PA, img: IM, film: FI }[s.t][s[s.t]], i = s[s.t], img = s.t === 'img'; r.from = ''; r.total = img && !i ? uno() : x[1]; r.lines = [];
    r.name = s.t === 'film' ? `${x[0]} film` : x[0]; if (img && i === 4) { r.mo = ' a month'; r.name = '12 images every month'; } r.pay = r.mo ? null : 1;
    r.why = img ? 'In 4K, every format' : x[2]; r.ready = s.t === 'pack' ? x[3] : 'We confirm the date first';
    r.inc = s.t === 'pack' ? [...x[2].split(', ').map((t) => t[0].toUpperCase() + t.slice(1)), ...(i ? ['The presentation'] : []), 'Images in 4K, every format', 'Music, editing and colour', R2] : img ? ['4K, in every format you need', R2, ...(i && i < 4 ? ['A free 10-second clip of the best view'] : []), ...(i === 4 ? ['A place kept for you, delivered in 48 hours'] : [])] : ['Music, editing and colour', 'The reels for social media', 'Made from your renders or from our images'];
  }
  return r;
};
/** Everything about the choice on screen (or another one): total, full price, what is saved, the lines, the payments. */
export const calc = (o = {}) => {
  const s = { ...S, ...o }, r = pieno(s), t = r.total, f = r.save ? r.full : t;
  r.total = sc(t); r.full = f; r.off = t - r.total; r.save = f - r.total;
  // three towers: each one is paid when it starts, so the payments are those of the first
  const base = r.three ? sc(r.una + r.sito) : r.total;
  if (r.pay) { r.pay = meta(base); r.payT = base; }
  if (r.three) { r.pay1 = 'for the first tower'; r.pay2 = `The other two are ${$(sc(r.una * 0.8))} each. You choose when each one starts and pay it only then`; }
  if (r.lines.length) r.lines = [...r.lines, [`${SCONTO}% off`, -r.off]];
  return r;
};
export const quante = (i) => QUANTE[i] || 0;

// ---- for our WhatsApp bot, which reads it from the page (script #omnya-listino): names always in English, euro, plans only
export const righeBot = () => {
  const prima = zona, c = (o) => { const r = calc({ ...ZERO, ...o }); return [r.full, r.total]; };
  const tutti = () => [
    ['Try one floor', [PROVA, PROVA]], ['Walk-through house', c({ d: '3d', k: 'house' })], ['Choose your floor', c({ d: '3d' })], ['Full tower launch', c({ d: 'all' })], ['Full house launch', c({ d: 'all', k: 'house' })],
    ['Website around our 3D', c({ d: 'web', w: 0 })], ['Website that starts in 3D', c({ d: 'web', w: 1 })], ['Website all in 3D', c({ d: 'web', w: 2 })], ['Hosting & support', [HOSTING, HOSTING]], ['Offline version', [OFFLINE, OFFLINE]],
    ...['30 s film', '60 s film', '90 – 120 s film'].map((n, i) => [n, c({ d: 'img', t: 'film', film: i })]), ...PA.map((x, i) => [x[0], c({ d: 'img', t: 'pack', pack: i })]),
    ...['1 image', '10 images', '20 images', '30 images', '12 a month'].map((n, i) => [n, c({ d: 'img', t: 'img', img: i })])];
  zona = ''; const n = tutti(); zona = 'gulf'; const g = tutti(); zona = 'west'; const w = tutti(); zona = prima;
  const saldo = ([a, b]) => (b < a ? b : null), uguali = (a, b) => a[0] === b[0] && a[1] === b[1];
  // the west column exists only where it differs from everybody else's price
  const r = n.map(([nome, v], i) => ({ nome, normale: v[0], saldo: saldo(v), normale_golfo: g[i][1][0], saldo_golfo: saldo(g[i][1]), normale_190: uguali(w[i][1], v) ? null : w[i][1][0], saldo_190: uguali(w[i][1], v) ? null : saldo(w[i][1]) }));
  return { versione: 1, offerta: OFFERTA, sconto: SCONTO, righe: r };
};
