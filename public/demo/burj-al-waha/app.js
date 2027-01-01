// Burj Al Waha · live (1/1/2027, Nico: «la versione virale da più di un milione di visual sul sito, sempre interattiva, che puoi
// scegliere sia quella che la penthouse»). The film N7-WAHA-QUADRO made touchable, on the same engine as Alta Selva: the scene is
// a canvas (the real clips and the photos where the camera stops), everything else is HTML on top.
// From the tower you open floor 11B or the penthouse; between them the tower closes and the roof goes up. TP/PT and TA/AT (tower to
// penthouse, tower to arrival) are the front photo joined to the clip that climbs the tower, matched on the tower itself.
(function () {
  'use strict';
  // 22/12: the demo only runs on omnyalab.com. A copy on another
  // site, on a computer (localhost) or opened as a file shows whose work it is. To work on it here: open once with
  // #omnya-dev=<key>, it stays in this browser only.
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const home = () => {
    const n = location.hostname.toLowerCase().split('.').slice(-2).join('.');
    if (location.protocol === 'https:' && hash(n) === 1223572525) return true;
    try { const m = /omnya-dev=([\w-]+)/.exec(location.hash); if (m) localStorage.setItem('omnya-dev', m[1]); return hash(localStorage.getItem('omnya-dev') || '') === 1200301718; } catch (e) { return false; }
  };
  if (!home()) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:grid;place-items:center;text-align:center;padding:24px;font:400 17px/1.5 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
    d.innerHTML = '<div><p style="font-size:clamp(28px,5vw,56px);font-weight:600;letter-spacing:-.02em;line-height:1.1;margin:0 0 16px">This 3D belongs to Omnya Lab</p><p style="margin:0 0 28px;opacity:.75">You are looking at an unauthorised copy.</p><a style="display:inline-block;background:#fff;color:#000;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:600" href="https://www.omnyalab.com/demo/burj-al-waha/">See the original</a></div>';
    document.body.replaceChildren(d);
    return;
  }
  const W = 1920, H = 1080;
  const PHONE = !!window.__PHONE, IT = !!window.__IT;
  const ROOT = '/demo/burj-al-waha/a/', DIR = ROOT + (PHONE ? 'm/' : 'd/');
  const $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const s5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const eout = x => 1 - Math.pow(1 - clamp(x), 3);
  const lerp = (a, b, u) => a + (b - a) * u;
  const now = () => performance.now() / 1000;

  // ------------------------------------------------------------------ data (the same as the film)
  const PIANI = {
    'PH': { n: 'PH', nome: 'The Crown', det: 'Penthouse · full top floor · 703 m²', stato: 'Available', go: 'pent', btn: 'OPEN THE PENTHOUSE', foto: ['pent', 0.62, 0.55, 0.62] },
    '17B': { nome: 'The Amber', det: 'Residence · 380 m²', stato: 'Available' },
    '16B': { nome: 'The Saffron', det: 'Residence · 380 m²', stato: 'Sold' },
    '15B': { nome: 'The Oud', det: 'Residence · 380 m²', stato: 'Available' },
    '14B': { nome: 'The Dune', det: 'Residence · 380 m²', stato: 'Reserved' },
    '13B': { nome: 'The Palm', det: 'Residence · 380 m²', stato: 'Available' },
    '12B': { nome: 'The Mirage', det: 'Residence · 380 m²', stato: 'Reserved' },
    '11B': { nome: 'The Sky Diwan', det: 'Residence · 344 m² · 2 bedrooms + study', stato: 'Available', go: 'villa', btn: 'ENTER FLOOR', foto: ['villa', 0.5, 0.55, 0.62] },
    '10B': { nome: 'The Dhow', det: 'Residence · 380 m²', stato: 'Sold' },
    '9B': { nome: 'The Lantern', det: 'Residence · 380 m²', stato: 'Available' },
  };
  const VILLA = { liv: '11B · THE SKY DIWAN', stanze: [
    { n: '01', nome: 'Living room', det: 'Golf & Burj view', pano: 'B1', yaw: [-43, 22], p: [1253, 700] },
    { n: '02', nome: 'Master bedroom', det: 'Walk-in & spa bath', pano: 'B2', p: [927, 767] }],
    altre: [[707, 267], [565, 813], [862, 570]] };
  const ATTICO = { liv: 'THE CROWN · PENTHOUSE', stanze: [
    { n: '01', nome: 'Grand salon', det: 'Piano lounge · Dubai view', pano: 'P1', p: [1573, 800] },
    { n: '02', nome: 'Spa', det: 'Jacuzzi over Dubai', pano: 'P2', p: [1520, 273] }],
    altre: [[1000, 745], [1240, 322], [1367, 470]] };
  const ARRIVO = [
    { n: '1', nome: 'Entrance', det: 'Double-height lobby', p: [1016, 833], crop: [0.53, 0.76, 0.2] },
    { n: '2', nome: 'Fountain court', det: 'Drop-off by the water', p: [1227, 893], crop: [0.64, 0.82, 0.2] },
    { n: '3', nome: 'Porte-cochère', det: 'Private drive-in', p: [1420, 793], crop: [0.74, 0.73, 0.2] }];
  const COLL = [['pent', 'Penthouse', '20'], ['resB', 'Residences', '9–17'], ['lobby', 'Lobby', 'G']];
  const LIVS = {
    pent: [['PH', 'The Crown · full floor', 'Available', 'pent']],
    resB: ['17B', '16B', '15B', '14B', '13B', '12B', '11B', '10B', '9B'].map(k => [k, PIANI[k].nome, PIANI[k].stato].concat(k === '11B' ? ['villa'] : [])),
    lobby: [['arrival', 'Fountain court · hall', '', 'arr']],
  };

  // ------------------------------------------------------------------ the chain
  const STILL = { hero: 'hero', tower: 'tower', villa: 'villa', pent: 'pent', arr: 'arr' };
  const CLIP = { 'hero>tower': ['C1'], 'hero>villa': ['C1', 'C2'], 'hero>pent': ['C1', 'TP'], 'hero>arr': ['C1', 'TA'],
    'tower>villa': ['C2'], 'villa>tower': ['C2r'], 'villa>pent': ['C3'], 'pent>villa': ['C3r'], 'pent>arr': ['C4'], 'arr>pent': ['C4r'],
    'tower>pent': ['TP'], 'pent>tower': ['PT'], 'tower>arr': ['TA'], 'arr>tower': ['AT'], 'villa>arr': ['C2r', 'TA'], 'arr>villa': ['AT', 'C2'] };
  // where the camera leans in while you look (the film's slow push, capped)
  const PUSH = { hero: [960, 560], tower: [1040, 440], villa: [960, 560], pent: [1000, 540], arr: [1000, 600] };
  const BACK = { villa: 'tower', pent: 'tower', arr: 'tower' };

  // ------------------------------------------------------------------ loading (the veil counts the bytes)
  const IMG = {}, VID = {}, prog = new Map();
  let FORME = null;
  const showPct = () => { let a = 0, b = 0; for (const [, v] of prog) { a += v[0]; b += v[1]; } $('pct').textContent = b ? Math.min(99, Math.floor(a / b * 100)) : 0; };
  // 9/12 (Nico: «caricarsi tutto super bene, senza casini»): what you are waiting for always comes first. While something
  // is wanted now (urgent > 0) the clips loading for later stop reading, so the whole line goes to what you asked for.
  let urgent = 0;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function needNow(pr) { urgent++; const done = () => { urgent--; }; pr.then(done, done); return pr; }
  // at most two clips load for later at the same time, so a connection is always free for what you ask for
  let bgOn = 0;
  async function grab(url, type, need, ref) {
    let slot = false;
    while (ref && ref.bg && bgOn >= 2) await nap(150);
    if (ref && ref.bg) { bgOn++; slot = true; }
    try {
      const r = await fetch(url, { priority: need || !ref || !ref.bg ? 'high' : 'low' }); if (!r.ok || !r.body) throw new Error(url);
      const tot = +r.headers.get('content-length') || 2e6, rd = r.body.getReader(), parts = [];
      if (need) prog.set(url, [0, tot]);
      for (;;) {
        while (ref && ref.bg && urgent > 0) await nap(120);
        const { done, value } = await rd.read(); if (done) break; parts.push(value); if (need) { prog.get(url)[0] += value.length; showPct(); }
      }
      return URL.createObjectURL(new Blob(parts, { type }));
    } finally { if (slot) bgOn--; }
  }
  function still(k) {
    if (IMG[k]) return IMG[k].p;
    const im = new Image(); im.decoding = 'async'; im.fetchPriority = 'high'; im.src = DIR + k + '.webp';
    IMG[k] = { im, p: needNow(im.decode().then(() => im, () => im)) };
    return IMG[k].p;
  }
  // bg: a clip loaded for later, which gives way; asking for it with now = true makes it wanted (it never waits again)
  function clip(k, need, now) {
    if (VID[k]) { if (now || need) VID[k].bg = false; return VID[k].p; }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    VID[k] = { v, ok: false, p: null, bg: !(now || need) };
    VID[k].p = grab(DIR + k + '.mp4', 'video/mp4', need, VID[k]).then(u => new Promise(res => { v.src = u; v.addEventListener('loadeddata', () => { VID[k].ok = true; res(v); }, { once: true }); v.load(); }));
    return VID[k].p;
  }
  const pano = {}, panoIn = new Set();
  function panoImg(k) {
    if (pano[k]) return pano[k];
    const im = new Image(); im.fetchPriority = 'high'; im.src = DIR + k + '.webp';   /* 9/12: WebP, 45 % lighter than the JPEG, same picture */
    return (pano[k] = needNow(im.decode().then(() => (panoIn.add(k), im), () => im)));
  }

  // ------------------------------------------------------------------ canvas size and the camera
  let va = 0.5, VW = 0, VH = 0, DPR = 1, FK = 1, FX = 0, FY = 0;
  function resize() {
    VW = innerWidth; VH = innerHeight; DPR = Math.min(devicePixelRatio || 1, PHONE ? 2 : 1.6);
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    const ar = VW / VH;
    FK = ar > 2.3 || ar < 1.25 ? Math.min(VW / W, VH / H) : Math.max(VW / W, VH / H);   // very wide or tall: the whole picture
    FX = (VW - W * FK) / 2; FY = (VH - H * FK) * va;
    dirty = true;
  }
  // a wide screen cuts a little above or below: each stop keeps what matters, the tower its top, the arrival its ground
  const VA = { hero: 0.5, tower: 0, villa: 0.42, pent: 0.5, arr: 0.94 };
  const cam = { z: 1, cx: 960, cy: 540 };
  const toScreen = p => [(cam.cx + (p[0] - cam.cx) * cam.z) * FK + FX, (cam.cy + (p[1] - cam.cy) * cam.z) * FK + FY];
  const toScene = (x, y) => [((x - FX) / FK - cam.cx) / cam.z + cam.cx, ((y - FY) / FK - cam.cy) / cam.z + cam.cy];
  function sceneT() { const k = FK * cam.z * DPR; g.setTransform(k, 0, 0, k, DPR * (FX + FK * cam.cx * (1 - cam.z)), DPR * (FY + FK * cam.cy * (1 - cam.z))); }

  // ------------------------------------------------------------------ outlines (style C for blocks, P for floors, from the film)
  const STILI = {
    C: { fade: 0.2, col: '255,250,242', la: 0.85, lw: 1.4, ga: 0.5, gb: 16, fill: 0.04 },
    P: { fade: 0.24, piuma: 16, col: '255,247,232', la: 0.98, lw: 2.1, ga: 0.95, gb: 26, fill: 0.06, glow2: 0.35 },
  };
  function traccia(poly) { g.beginPath(); g.moveTo(poly[0][0], poly[0][1]); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]); g.closePath(); }
  function evidenzia(poly, a, st, sel = 0) {
    if (a <= 0.001) return;
    const S = STILI[st], k = 1 + 0.25 * sel, px = 1 / (FK * cam.z), lw = Math.max(px, 1);
    g.save(); sceneT(); g.lineJoin = 'round';
    if (S.fade > 0) { g.beginPath(); g.rect(-3000, -3000, W + 6000, H + 6000); g.moveTo(poly[0][0], poly[0][1]); for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]); g.closePath(); g.fillStyle = `rgba(4,7,12,${S.fade * a})`; if (S.piuma) g.filter = `blur(${S.piuma * FK * DPR}px)`; g.fill('evenodd'); g.filter = 'none'; }
    if (S.fill > 0) { traccia(poly); g.fillStyle = `rgba(${S.col},${Math.min(0.3, S.fill * k) * a})`; g.fill(); }
    g.shadowColor = `rgba(${S.col},${Math.min(1, S.ga * k) * a})`; g.shadowBlur = S.gb * k * FK * DPR; g.strokeStyle = `rgba(${S.col},${0.5 * a})`; g.lineWidth = S.lw * lw; traccia(poly); g.stroke(); g.shadowBlur = 0;
    if (S.glow2) { g.shadowColor = `rgba(${S.col},${S.glow2 * a})`; g.shadowBlur = S.gb * 2.4 * k * FK * DPR; g.strokeStyle = `rgba(${S.col},${0.25 * a})`; g.lineWidth = 3 * lw; traccia(poly); g.stroke(); g.shadowBlur = 0; }
    traccia(poly); g.strokeStyle = `rgba(${S.col},${Math.min(1, S.la * k) * a})`; g.lineWidth = S.lw * lw; g.stroke();
    g.restore();
  }
  function lineeDeboli(items, a) {
    if (a <= 0) return; g.save(); sceneT(); g.strokeStyle = `rgba(255,255,255,${0.16 * a})`; g.lineWidth = Math.max(1 / (FK * cam.z), 1); for (const it of items) { traccia(it.poly); g.stroke(); } g.restore();
  }
  function dentroPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }

  // ------------------------------------------------------------------ state
  let last = null;   // the clip that has just ended: its last picture melts into the photo of the stop
  let stop = 'hero', moving = null, dirty = true, stopT = now();
  let hover = null, selected = null, lastTap = null;   // hover / selected: 'b:villas', 'p:75'
  const lights = new Map();   // key → [value, target]
  const light = (k, v) => { const L = lights.get(k) || [0, 0]; L[1] = v; lights.set(k, L); };

  // ------------------------------------------------------------------ moves
  const path = (a, b) => (CLIP[a + '>' + b] || []).slice();
  const DUR = { C1: 3.4, C2: 4.1, C2r: 4.1, C3: 4.1, C3r: 4.1, C4: 4.1, C4r: 4.1, TP: 3.5, PT: 3.5, TA: 2.5, AT: 2.5 };
  let asked = false, queued = null;
  async function go(to) {
    if (moving || asked) { queued = moving && moving.to === to ? null : to; return; }
    if (to === stop) return;
    asked = true;
    closeModal(true);
    const p = path(stop, to), tot = p.reduce((s, k) => s + (DUR[k] || 9), 0);
    hover = null; selected = null; lastTap = null; ui(null);
    const from = stop;
    await alba();
    let film = p.length && tot <= 8;
    if (film && !p.every(k => VID[k] && VID[k].ok)) {
      // 9/12 (Nico: «caricarsi tutto super bene»): on a slow line the move never hangs waiting for the clip
      document.body.classList.add('moving');
      urgent++;
      const all = Promise.all(p.map(k => clip(k, false, true))).then(() => still(STILL[to])).then(() => true, () => false);
      film = await Promise.race([all, new Promise(r => setTimeout(() => r(false), 1200))]);
      urgent--;
      if (!film) for (const k of p) if (VID[k] && !VID[k].ok) VID[k].bg = true;   /* not waited for any more: it goes back to loading for later */
    }
    asked = false;
    if (film) {
      moving = { kind: 'clip', list: p.slice(), from, to, z0: cam.z };
      document.body.classList.add('moving');
      await still(STILL[to]);
      playNext();
    } else {
      await still(STILL[to]);
      moving = { kind: 'fade', from, to, t0: now(), d: 1.1, z0: cam.z };
      document.body.classList.add('moving');
    }
    dirty = true;
  }
  function playNext() {
    const k = moving.list.shift(), v = VID[k].v;
    moving.v = v; moving.k = k; moving.t0 = now();
    try { v.currentTime = 0; } catch (e) {}
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    v.onended = () => { if (moving && moving.v === v) { if (moving.list.length) playNext(); else arrive(); } };
  }
  function arrive() {
    const to = moving.to; last = moving.v && moving.v.readyState >= 2 ? moving.v : null; moving = null; stop = to; stopT = now(); cam.z = 1; cam.cx = PUSH[to][0]; cam.cy = PUSH[to][1];
    document.body.classList.remove('moving');
    document.body.dataset.stop = stop; ui(stop); dirty = true;
    if (queued && queued !== stop) { const q = queued; queued = null; setTimeout(() => go(q), 60); } else queued = null;
    // the next clips in the background, nearest first
    const R = { villa: VILLA, pent: ATTICO }[stop]; if (R) R.stanze.forEach(s => panoImg(s.pano));   /* 9/12: the rooms of this floor before anything else */
    for (const n of { hero: ['tower'], tower: ['villa', 'pent', 'arr'], villa: ['pent', 'tower'], pent: ['tower', 'arr', 'villa'], arr: ['tower', 'pent'] }[stop]) { (CLIP[stop + '>' + n] || []).forEach(k => clip(k)); still(STILL[n]); }
    if (stop === 'villa') oreImg();
  }

  // ------------------------------------------------------------------ drawing
  function cover(src, a) { g.globalAlpha = a; sceneT(); g.drawImage(src, 0, 0, W, H); g.globalAlpha = 1; }
  function frame() {
    const t = now(), vt = VA[(moving && moving.to) || stop] ?? 0.5;
    if (Math.abs(vt - va) > 0.0006) { va += (vt - va) * 0.055; dirty = true; } else va = vt;
    FY = (VH - H * FK) * va;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    if (moving && moving.kind === 'clip' && moving.v && (moving.v.ended || t - moving.t0 > (DUR[moving.k] || 6) + 2.5)) {
      const v = moving.v; v.onended = null; if (moving.list.length) playNext(); else arrive();
    }
    if (moving && moving.kind === 'clip' && moving.v) {
      // the lean of the camera goes back to straight in the first half second of the move
      const u = ss((t - moving.t0) / 0.6); cam.z = lerp(moving.z0, 1, u);
      if (moving.v.readyState >= 2) cover(moving.v, 1); else cover(IMG[STILL[moving.from]].im, 1);
      dirty = true;
    } else if (moving && moving.kind === 'fade') {
      const u = s5((t - moving.t0) / moving.d);
      cam.z = lerp(moving.z0, 1, u);
      const blur = Math.sin(Math.PI * u) * 10 * FK * DPR;
      if (blur > 0.5) g.filter = `blur(${blur}px)`;
      cover(IMG[STILL[moving.from]].im, 1); cover(IMG[STILL[moving.to]].im, u);
      g.filter = 'none';
      if (u >= 1) { const to = moving.to; moving = { to }; arrive(); }
      dirty = true;
    } else {
      // standing still: a very slow lean in, capped
      const z = 1 + 0.028 * s5((t - stopT) / 14);
      if (Math.abs(z - cam.z) > 1e-5) { cam.z = z; dirty = true; }
      const im = IMG[STILL[stop]] && IMG[STILL[stop]].im;
      const lu = last ? clamp((t - stopT) / 0.45) : 1;
      if (lu < 1 && last.readyState >= 2) { cover(last, 1); if (im && im.complete) cover(im, ss(lu)); dirty = true; } else { last = null; if (im && im.complete) cover(im, 1); }
      if (stop === 'villa') disegnaOra();
      drawStop();
    }
    placePins();
  }
  function drawStop() {
    if (!FORME) return;
    // soft lights: every outline eases in and out
    let moto = false;
    for (const [k, L] of lights) { const d = L[1] - L[0]; if (Math.abs(d) > 0.002) { L[0] += d * 0.22; moto = true; } else L[0] = L[1]; }
    if (moto) dirty = true;
    const lv = k => (lights.get(k) || [0])[0];
    if (stop === 'tower') for (const p of FORME.piani.items) if (PIANI[p.id]) evidenzia(p.poly, Math.max(lv('p:' + p.id), 0.0), 'P', selected === 'p:' + p.id ? 1 : 0);
  }
  function loop() { if (dirty || moving) { dirty = false; frame(); } requestAnimationFrame(loop); }

  // ------------------------------------------------------------------ the hour: from golden hour to night, seen from above 11B
  const ORE = 53, ore = []; let oraU = 0, oraV = 0, oraOn = false;
  function oreImg() { if (ore.length) return; for (let i = 1; i <= ORE; i++) { const im = new Image(); im.decoding = 'async'; im.src = DIR + 'o/' + String(i).padStart(2, '0') + '.webp'; ore.push(im); } still('notte'); }
  const pronto = im => im && im.complete && im.naturalWidth > 0;
  function disegnaOra() {
    const d = oraV - oraU; if (Math.abs(d) > 0.0008) { oraU += d * 0.2; dirty = true; } else oraU = oraV;
    if (oraU < 0.002 || !ore.length) return;
    const f = oraU * (ORE - 1), i = Math.floor(f), a = f - i, A = ore[i], B = ore[Math.min(ORE - 1, i + 1)], via = ss(oraU / 0.07), no = ss((oraU - 0.93) / 0.07);
    if (pronto(A)) cover(A, via); if (a > 0.01 && pronto(B) && via > 0.99) cover(B, a);
    if (no > 0 && IMG.notte && pronto(IMG.notte.im)) cover(IMG.notte.im, no);
  }
  const ora = $('ora'), oraB = $('orab');
  const oraTesto = u => { const m = Math.round((17 * 60 + 15 + u * 255) / 5) * 5, h = Math.floor(m / 60); return `${h - 12}:${String(m % 60).padStart(2, '0')} PM`; };
  function oraA(u) { oraV = clamp(u); ora.style.setProperty('--u', oraV); $('orat').textContent = oraTesto(oraV); oraB.setAttribute('aria-valuenow', Math.round(oraV * 100)); oraB.setAttribute('aria-valuetext', oraTesto(oraV)); dirty = true; }
  const oraDa = e => { const q = oraB.getBoundingClientRect(); oraA((e.clientX - q.left) / q.width); };
  oraB.addEventListener('pointerdown', e => { oraOn = true; oraB.setPointerCapture(e.pointerId); oraDa(e); });
  oraB.addEventListener('pointermove', e => { if (oraOn) oraDa(e); });
  for (const n of ['pointerup', 'pointercancel']) oraB.addEventListener(n, () => { oraOn = false; });
  oraB.addEventListener('keydown', e => { if (e.key === 'ArrowRight') oraA(oraV + 0.05); if (e.key === 'ArrowLeft') oraA(oraV - 0.05); });
  $('oras').addEventListener('click', () => oraA(0)); $('oran').addEventListener('click', () => oraA(1));
  // before leaving 11B the day comes back, so the move starts from the same picture
  async function alba() { if (stop !== 'villa' || (oraV < 0.002 && oraU < 0.002)) return; oraA(0); const t = now(); while (oraU > 0.01 && now() - t < 0.9) await nap(30); oraU = 0; dirty = true; }

  // ------------------------------------------------------------------ HTML on top
  const body = document.body, hc = $('hc'), hcv = $('hcv'), hg = hcv.getContext('2d');
  function show(el, on) { el.classList.toggle('off', !on); }
  function copri(ctx, img, w, h, crop) {
    if (!img || !img.naturalWidth) return; const iw = img.naturalWidth, ih = img.naturalHeight, k = crop[2] || 1;
    let sw = iw * k, sh = sw * h / w; if (sh > ih * k) { sh = ih * k; sw = sh * w / h; }
    const sx = clamp(iw * crop[0] - sw / 2, 0, iw - sw), sy = clamp(ih * crop[1] - sh / 2, 0, ih - sh);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }
  let rollPrev = '';
  function card(k, n, t, d, btns) {
    $('ck').innerHTML = k; const cn = $('cn');
    if (n !== rollPrev) { cn.innerHTML = `<span class="roll">${n}</span>`; rollPrev = n; }
    $('ct').textContent = t; $('cd').textContent = d;
    $('cb').innerHTML = btns.map(([s, act, fill]) => `<button class="pill${fill ? ' fill' : ''}" data-act="${act}">${s}</button>`).join('');
  }
  const BOOK = ['BOOK A VIEWING', 'book', false];
  function ui(s) {
    show($('hero'), s === 'hero');
    show($('panel'), s && s !== 'hero');
    show($('card'), s === 'tower' || s === 'villa' || s === 'pent');
    show($('label'), s === 'tower'); show($('ora'), s === 'villa');
    show($('arr'), s === 'arr'); show($('arrt'), s === 'arr');
    show(hc, false);
    for (const b of $('tabs').children) b.setAttribute('aria-current', String((b.dataset.go === 'tower' && (s === 'tower' || s === 'villa')) || b.dataset.go === s));
    rows(s); pins(s);
    if (s === 'tower') { $('label').textContent = PHONE ? 'TAP A FLOOR OR THE PENTHOUSE' : 'CHOOSE A FLOOR OR THE PENTHOUSE'; selected = 'p:11B'; light('p:11B', 1); cardPiano('11B'); hl('p:11B'); }
    if (s === 'villa') cardStanza(VILLA, 0);
    if (s === 'pent') cardStanza(ATTICO, 0);
    if (s === 'arr') arrivo();
    if (s) positionLabel();
  }
  function positionLabel() { const c = $('card').getBoundingClientRect(); $('label').style.bottom = (innerHeight - c.top + 14) + 'px'; }
  function cardPiano(id) {
    const p = PIANI[id];
    card(`<span>BURJ AL WAHA · ${id === 'PH' ? 'PENTHOUSE' : 'FLOOR'}</span>`, id, p.nome, `${p.det} · ${p.stato}`, p.go ? [[p.btn, 'go:' + p.go, true], BOOK] : [['BOOK A VIEWING', 'book', true]]);
  }
  let roomNow = null;
  function cardStanza(P, i) {
    const s = P.stanze[i]; roomNow = [P, i];
    card(`<button data-act="back">← TOWER</button><span>·</span><span>${P.liv}</span>`, s.n, s.nome, s.det, [['WALK INSIDE', 'room', true], BOOK]);
  }
  // the panel: collections, the floors of the open one
  let openColl = null;
  function rows(s) {
    if (s === 'tower' || s === 'villa') openColl = 'resB';
    if (s === 'pent') openColl = 'pent';
    if (s === 'arr') openColl = 'lobby';
    const cur = s === 'villa' ? 'resB' : s === 'pent' ? 'pent' : s === 'arr' ? 'lobby' : null;
    const curL = s === 'villa' ? '11B' : s === 'pent' ? 'PH' : s === 'arr' ? 'arrival' : null;
    $('rows').innerHTML = COLL.map(([id, nome, r]) => {
      const L = LIVS[id];
      const li = L ? `<div class="livs${openColl === id ? ' open' : ''}"><div>${L.map(([n, det, st, go]) => `<button class="liv${n.includes('–') ? ' more' : ''}${go ? ' go' : ''}" data-l="${n}" data-c="${id}"${go ? ` data-go="${go}"` : ''}${curL === n ? ' aria-current="true"' : ''}><span>${n.includes('–') ? 'Floors ' + n : n === 'arrival' ? 'Arrival' : n === 'PH' ? 'Floor 20' : 'Floor ' + n}</span><small>${det}</small>${st ? `<i class="dot d-${st}"></i>` : '<i></i>'}</button>`).join('')}</div></div>` : '';
      return `<button class="coll" data-coll="${id}"${cur === id ? ' aria-current="true"' : ''}><b>${nome}</b><span>${r}</span></button>${li}`;
    }).join('');
  }
  function hl(k) { for (const e of document.querySelectorAll('.coll.hl,.liv.hl')) e.classList.remove('hl'); if (!k) return; const [t, id] = k.split(':'); const e = t === 'b' ? document.querySelector(`.coll[data-coll="${id}"]`) : document.querySelector(`.liv[data-l="${id}"]`); if (e) e.classList.add('hl'); }

  // hover card next to the outline
  let hcTok = 0;
  async function hoverCard(on, anchor, side, img, crop, title, sub, line, isPano) {
    const tok = ++hcTok;
    if (!on) { show(hc, false); return; }
    $('hct').textContent = title; $('hcs').textContent = sub; $('hce').innerHTML = line || '';
    hcv.hidden = !img && !isPano;
    if (!hcv.hidden) {
      const cr = hcv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round((cr.width || 284) * d), h = Math.round((cr.height || 190) * d);
      if (hcv.width !== w || hcv.height !== h) { hcv.width = w; hcv.height = h; }
      hg.setTransform(1, 0, 0, 1, 0, 0); hg.clearRect(0, 0, w, h);
      if (isPano) { const im = await panoImg(isPano); if (tok !== hcTok) return; vista(im, isPano === 'B1' ? -10 : 0, 70, hcv); }
      else { const im = await still(img); if (tok !== hcTok) return; copri(hg, im, w, h, crop); }
    }
    if (tok !== hcTok) return;
    const r = hc.getBoundingClientRect(), w = r.width || 300, h = r.height || 290;
    let x = side > 0 ? anchor[0] + 36 : anchor[0] - 36 - w, y = clamp(anchor[1] - h / 2, 70, innerHeight - h - 20);
    if (x + w > innerWidth - 10) x = anchor[0] - 36 - w; if (x < 10) x = anchor[0] + 36;
    hc.style.transform = `translate(${x}px,${y}px)`; hc.style.transformOrigin = side > 0 ? 'left center' : 'right center';
    show(hc, true);
  }

  // pins on the plans (rooms) and the arrival
  function pins(s) {
    const box = $('pins'); box.innerHTML = '';
    const P = s === 'villa' ? VILLA : s === 'pent' ? ATTICO : null;
    if (P) {
      P.stanze.forEach((r, i) => { const b = document.createElement('button'); b.className = 'pin photo' + (i === 0 ? ' on' : ''); b.textContent = r.n; b.dataset.p = JSON.stringify(r.p); b.dataset.room = i; b.setAttribute('aria-label', r.nome); box.appendChild(b); });
      P.altre.forEach((p, j) => { const b = document.createElement('div'); b.className = 'pin blank'; b.textContent = String(j + 3).padStart(2, '0'); b.dataset.p = JSON.stringify(p); box.appendChild(b); });
    }
    if (s === 'arr') ARRIVO.forEach((q, i) => { const b = document.createElement('button'); b.className = 'pin photo'; b.textContent = q.n; b.dataset.p = JSON.stringify(q.p); b.dataset.arr = i; b.setAttribute('aria-label', q.nome); box.appendChild(b); });
    placePins();
  }
  function placePins() { for (const b of $('pins').children) { const [x, y] = toScreen(JSON.parse(b.dataset.p)); b.style.left = x + 'px'; b.style.top = y + 'px'; } }
  async function arrivo() {
    const im = await still('arr');
    $('arr').innerHTML = ARRIVO.map((q, i) => `<button class="glass" data-arr="${i}"><i style="background-image:url(${im.src});background-size:${100 / q.crop[2]}% auto;background-position:${(q.crop[0] - q.crop[2] / 2) / (1 - q.crop[2]) * 100}% ${(q.crop[1] - q.crop[2] / 2) / (1 - q.crop[2]) * 100}%"></i><span><b>${q.nome}</b><span>${q.det}</span></span></button>`).join('');
  }

  // ------------------------------------------------------------------ the room: 180° view (WebGL, from the film)
  const PANO_HF = 187.2, PANO_K = 1.40;   // the same cylinder as the film
  let GL = null;
  function glInit() {
    if (GL !== null) return GL;
    const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!gl) return (GL = false);
    const sh = (tp, src) => { const o = gl.createShader(tp); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv = p; gl_Position = vec4(p, 0., 1.); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tx; uniform float yaw, tx_, ty_, hf, vf;
void main(){
  vec3 d = normalize(vec3(uv.x * tx_, uv.y * ty_, 1.0));
  float cy = cos(yaw), sy = sin(yaw); d = vec3(d.x * cy + d.z * sy, d.y, -d.x * sy + d.z * cy);
  float lon = atan(d.x, d.z), y = d.y / length(d.xz);
  vec2 t = vec2(0.5 + lon / hf, 0.5 - y / vf);
  o = texture(tx, clamp(t, vec2(0.0005), vec2(0.9995)));
}`));
    gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of ['yaw', 'tx_', 'ty_', 'hf', 'vf']) U[n] = gl.getUniformLocation(pr, n);
    return (GL = { c, gl, U, tex: new Map() });
  }
  function vista(img, yaw, hfov, out) {
    const G = glInit(); const ctx = out.getContext('2d'); const w = out.width, h = out.height;
    if (!img || !img.naturalWidth) return;
    if (!G) { copri(ctx, img, w, h, [0.5 + yaw / PANO_HF, 0.5, 0.5]); return; }
    const gl = G.gl; if (G.c.width !== w || G.c.height !== h) { G.c.width = w; G.c.height = h; }
    let t = G.tex.get(img);
    if (!t) { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); G.tex.set(img, t); }
    gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, t);
    const tx_ = Math.tan(hfov * Math.PI / 360), ty_ = tx_ * h / w;
    gl.uniform1f(G.U.yaw, yaw * Math.PI / 180); gl.uniform1f(G.U.tx_, tx_); gl.uniform1f(G.U.ty_, ty_);
    gl.uniform1f(G.U.hf, PANO_HF * Math.PI / 180); gl.uniform1f(G.U.vf, PANO_K);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.drawImage(G.c, 0, 0, w, h);
  }
  const HF = 82, YAW_MAX = PANO_HF / 2 - HF / 2 - 2;
  const M = { open: false, img: null, yaw: 0, target: 0, room: null, drag: null, moved: false };
  const modal = $('modal'), pc = $('pano');
  function compass(yaw) {
    const a = (-90 + yaw) * Math.PI / 180, r = 36, c = 46, a0 = a - 35 * Math.PI / 180, a1 = a + 35 * Math.PI / 180;
    const P = an => `${c + r * Math.cos(an)} ${c + r * Math.sin(an)}`;
    $('cone').setAttribute('d', `M${c} ${c} L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)} Z`);
    $('arc').setAttribute('d', `M${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}`);
    $('deg').textContent = Math.round(90 + yaw) + '°';
  }
  function drawPano() {
    if (!M.open || !M.img) return;
    const r = pc.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (pc.width !== w || pc.height !== h) { pc.width = w; pc.height = h; }
    vista(M.img, M.yaw, HF, pc); compass(M.yaw);
  }
  function panoLoop() {
    if (!M.open) return;
    if (!M.drag) { const d = M.target - M.yaw; if (Math.abs(d) > 0.01) M.yaw += d * 0.12; }
    drawPano(); requestAnimationFrame(panoLoop);
  }
  async function openRoom(P, i) {
    const s = P.stanze[i]; M.room = s; M.open = true; M.lim = s.yaw || [-YAW_MAX, YAW_MAX]; M.mid = (M.lim[0] + M.lim[1]) / 2; M.yaw = M.mid; M.target = M.mid; M.moved = false;
    $('still').hidden = true; pc.hidden = false; $('comp').hidden = false;
    $('mk').textContent = `${P.liv} · ROOM ${s.n}`; $('mn').textContent = s.nome; $('md').textContent = s.det;
    $('degs').textContent = 'OF 180° · LIVE VIEW'; $('hint').style.opacity = 1; $('hint').textContent = IT ? (PHONE ? 'Trascina col dito per guardarti intorno' : 'Trascina per guardarti intorno') : (PHONE ? 'Drag with your finger to look around' : 'Drag to look around');
    const st = $('still'); st.style.objectPosition = ''; st.style.transform = ''; st.style.filter = '';
    const wait = !panoIn.has(s.pano), sf = IMG[STILL[stop]];
    if (wait && sf) { st.src = sf.im.src; st.hidden = false; st.style.filter = 'blur(18px) brightness(.8)'; st.style.transform = 'scale(1.12)'; pc.hidden = true; $('comp').hidden = true;
      $('hint').textContent = IT ? 'Carico la stanza…' : 'Loading the room…'; }
    modal.hidden = false; requestAnimationFrame(() => modal.classList.remove('off'));
    M.img = await panoImg(s.pano); if (!M.open || M.room !== s) return;
    if (wait) { st.hidden = true; st.style.filter = ''; st.style.transform = ''; pc.hidden = false; $('comp').hidden = false;
      $('hint').textContent = IT ? (PHONE ? 'Trascina col dito per guardarti intorno' : 'Trascina per guardarti intorno') : (PHONE ? 'Drag with your finger to look around' : 'Drag to look around'); }
    requestAnimationFrame(panoLoop);
    // a short look to the right and back, so you see it turns
    setTimeout(() => { if (M.open && !M.moved) M.target = M.mid + 16; }, 700);
    setTimeout(() => { if (M.open && !M.moved) M.target = M.mid; }, 1700);
  }
  async function openArrival(i) {
    const q = ARRIVO[i], im = await still('arr');
    M.open = true; M.img = null; M.room = null;
    pc.hidden = true; $('comp').hidden = true; $('hint').style.opacity = 0;
    const st = $('still'); st.src = im.src; st.hidden = false;
    st.style.objectPosition = `${q.crop[0] * 100}% ${q.crop[1] * 100}%`; st.style.transform = `scale(${0.55 / q.crop[2]})`; st.style.transformOrigin = `${q.crop[0] * 100}% ${q.crop[1] * 100}%`;
    $('mk').textContent = 'ARRIVAL · BURJ AL WAHA'; $('mn').textContent = q.nome; $('md').textContent = q.det;
    modal.hidden = false; requestAnimationFrame(() => modal.classList.remove('off'));
  }
  function closeModal(quick) {
    if (!M.open) return; M.open = false; modal.classList.add('off');
    setTimeout(() => { if (!M.open) modal.hidden = true; }, quick ? 0 : 380);
  }
  const view = $('view');
  view.addEventListener('pointerdown', e => { if (!M.img) return; M.drag = { x: e.clientX, yaw: M.yaw }; view.setPointerCapture(e.pointerId); view.classList.add('drag'); });
  view.addEventListener('pointermove', e => {
    if (!M.drag) return; const r = view.getBoundingClientRect(), dx = e.clientX - M.drag.x;
    if (Math.abs(dx) > 3) { M.moved = true; $('hint').style.opacity = 0; }
    M.yaw = clamp(M.drag.yaw - dx / r.width * HF, M.lim[0], M.lim[1]); M.target = M.yaw;
  });
  const endDrag = () => { M.drag = null; view.classList.remove('drag'); };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  $('x').addEventListener('click', () => closeModal());
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ------------------------------------------------------------------ pointer on the scene
  function pick(x, y) {
    if (!FORME || moving) return null;
    const p = toScene(x, y);
    if (stop === 'tower') { for (const f of FORME.piani.items) if (PIANI[f.id] && dentroPoly(p, f.poly)) return 'p:' + f.id; }
    return null;
  }
  function setHover(k, x, y) {
    if (k === hover) { if (k) moveHC(k); return; }
    hover = k; body.classList.toggle('hot', !!k);
    for (const key of lights.keys()) light(key, key === (k || selected) ? 1 : 0);
    if (k) light(k, 1);
    hl(k || selected);
    dirty = true;
    if (!k) { hoverCard(false); if (selected) cardFor(selected); return; }
    cardFor(k); moveHC(k);
  }
  function cardFor(k) { cardPiano(k.slice(2)); }
  function moveHC(k) {
    const id = k.slice(2), p = PIANI[id], bb = FORME.piani.items.find(x => x.id === id).bbox;
    hoverCard(true, toScreen([bb[0] - 6, (bb[1] + bb[3]) / 2]), -1, p.foto ? p.foto[0] : null, p.foto ? p.foto.slice(1) : null, `${id === 'PH' ? 'Penthouse' : 'Floor ' + id} · ${p.nome}`, p.det, `<i class="dot d-${p.stato}"></i>${p.stato.toUpperCase()}${p.go ? ' · CLICK TO OPEN' : ''}`);
  }
  function act(k) {
    const p = PIANI[k.slice(2)];
    if (p.go) return go(p.go);
    selected = k; for (const key of lights.keys()) light(key, key === k ? 1 : 0); light(k, 1); hl(k); cardPiano(k.slice(2)); dirty = true;
  }
  const tip = $('tip'); let tipT = 0;
  const say = s => { tip.textContent = s; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2200); };
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setHover(pick(e.clientX, e.clientY), e.clientX, e.clientY); });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') setHover(null); });
  cv.addEventListener('click', e => {
    const k = pick(e.clientX, e.clientY);
    if (!k) { if (lastTap) { lastTap = null; setHover(null); } return; }
    if (PHONE || e.pointerType === 'touch') {   // a finger: the first tap lights it and shows its card, the second goes on
      if (lastTap !== k) { lastTap = k; setHover(k); if (PIANI[k.slice(2)].go) say(IT ? 'Tocca di nuovo per entrare' : 'Tap again to go in'); return; }
      lastTap = null;
    }
    act(k);
  });

  // buttons and rows
  const WA = 'https://wa.me/393792220465?text=' + encodeURIComponent(IT ? 'Ciao! Ho appena provato Burj Al Waha in 3D sul vostro sito e ne vorrei uno così per il mio progetto.' : 'Hi! I just tried Burj Al Waha in 3D on your site and I’d love one like it for my project.');
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-book]'); if (!b) return;
    if (b.hasAttribute('data-book') || b.dataset.act === 'book') { window.open(WA, '_blank', 'noopener'); return; }
    const a = b.dataset.act;
    if (a && a.startsWith('go:')) return go(a.slice(3));
    if (a === 'back') return BACK[stop] && go(BACK[stop]);
    if (a === 'room' && roomNow) return openRoom(roomNow[0], roomNow[1]);
    if (b.id === 'pick') return go('tower');
    if (b.parentElement && b.parentElement.id === 'tabs') return go(b.dataset.go);
    if (b.dataset.room != null) { const P = stop === 'villa' ? VILLA : ATTICO; return openRoom(P, +b.dataset.room); }
    if (b.dataset.arr != null) return openArrival(+b.dataset.arr);
    if (b.dataset.coll) {
      const id = b.dataset.coll;
      if (stop === 'tower' && id !== 'resB') return go(id === 'pent' ? 'pent' : 'arr');
      openColl = openColl === id ? null : id;
      for (const el of document.querySelectorAll('.livs')) el.classList.toggle('open', el.previousElementSibling.dataset.coll === openColl);
      return;
    }
    if (b.classList.contains('liv') && !b.classList.contains('more')) {
      if (b.dataset.go) return go(b.dataset.go);
      for (const el of document.querySelectorAll('.liv[aria-current]')) el.removeAttribute('aria-current');
      b.setAttribute('aria-current', 'true');
      if (stop === 'tower' && PIANI[b.dataset.l]) { const k = 'p:' + b.dataset.l; selected = k; for (const key of lights.keys()) light(key, 0); light(k, 1); cardPiano(b.dataset.l); dirty = true; }
      return;
    }
  });
  // the panel and the pins light the scene when the mouse is on them
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.coll,.liv,.pin.photo,.arr button');
    if (!r) return;
    if (r.classList.contains('coll') && stop === 'tower' && r.dataset.coll === 'pent') { for (const key of lights.keys()) light(key, 0); light('p:PH', 1); cardPiano('PH'); dirty = true; }
    if (r.classList.contains('liv') && stop === 'tower' && PIANI[r.dataset.l]) { for (const key of lights.keys()) light(key, 0); light('p:' + r.dataset.l, 1); cardPiano(r.dataset.l); dirty = true; }
    if (r.dataset.room != null) {
      const P = stop === 'villa' ? VILLA : ATTICO, s = P.stanze[+r.dataset.room];
      for (const p of document.querySelectorAll('.pin.on')) p.classList.remove('on'); r.classList.add('on');
      cardStanza(P, +r.dataset.room);
      const rr = r.getBoundingClientRect(); hcv.dataset.k = s.pano; hover = 'room';
      hoverCard(true, [rr.right - 10, rr.top + rr.height / 2], 1, null, null, `${s.n} · ${s.nome}`, s.det, `<span>${IT ? 'CLIC PER APRIRE · VISTA 180°' : 'CLICK TO OPEN · 180° VIEW'}</span>`, s.pano);
    }
    if (r.dataset.arr != null) { for (const el of document.querySelectorAll('[data-arr]')) el.classList.toggle('on', el.dataset.arr === r.dataset.arr); }
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.coll,.liv,.pin.photo,.arr button'); if (!r) return;
    if (r.contains(e.relatedTarget)) return;
    if ((r.classList.contains('coll') || r.classList.contains('liv')) && !hover) { for (const key of lights.keys()) light(key, key === selected ? 1 : 0); if (selected && stop === 'tower') cardFor(selected); dirty = true; }
    if (r.dataset.room != null) { hover = null; show(hc, false); }
    if (r.dataset.arr != null) for (const el of document.querySelectorAll('[data-arr]')) el.classList.remove('on');
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (M.open) closeModal(); else if (BACK[stop]) go(BACK[stop]); }
    if (e.key === 'ArrowLeft' && M.open && M.img) { M.moved = true; M.target = clamp(M.target - 20, M.lim[0], M.lim[1]); }
    if (e.key === 'ArrowRight' && M.open && M.img) { M.moved = true; M.target = clamp(M.target + 20, M.lim[0], M.lim[1]); }
  });
  addEventListener('resize', () => { resize(); positionLabel(); });

  // ------------------------------------------------------------------ start
  resize();
  const veil = $('veil'), t0 = Date.now();
  const fail = setTimeout(() => veil.classList.add('fail'), 60000);
  Promise.all([
    fetch(ROOT + 'forme.json').then(r => r.json()).then(j => { FORME = j; }),
    still('hero'), still('tower'),
    Promise.race([clip('C1', true), nap(2500)]),   /* 9/12: on a slow line the scene opens anyway after 2.5 s; the first move keeps loading (a soft crossfade if you are quicker) */
    document.fonts && document.fonts.load('500 13px SFP').catch(() => {}),
  ]).then(() => {
    clearTimeout(fail); $('pct').textContent = '100';
    setTimeout(() => veil.classList.add('gone'), 250);
    body.dataset.stop = 'hero'; ui('hero'); dirty = true;
    requestAnimationFrame(loop);
    // then the rest, in the order you meet it
    (async () => { for (const k of ['C2', 'TP']) await clip(k).catch(() => {}); for (const s of ['villa', 'pent', 'arr']) still(s); await Promise.all(['B1', 'B2', 'P1', 'P2'].map(panoImg)); for (const k of ['C3', 'TA']) await clip(k).catch(() => {}); })();
  }, err => { console.error(err); veil.classList.add('fail'); });
  window.__waha = { go, get stop() { return stop; }, get moving() { return moving; } };
})();
