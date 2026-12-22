// Casa Cresta · live (10/12/2026, Nico: «al posto dello stadio metti Casa Cresta come Marina Wave»).
// The reel «Casa Cresta come Marina Wave» (30/11-1/12, ui_cresta.py) made touchable, with the same build as /demo/marina-wave/:
// the scene is a canvas (the real clips of the reel and the approved stills where the camera stops), everything else is HTML.
// Stops: hero (the house at night) → roof (from above) → upper level → ground level, and the arrival at the gate.
// The flight up and the drop to the gate are the reel's Kling clips (forwards and backwards); the roof and the upper floor
// come off with a short dissolve (all the stills share one camera, checked under 1.2 px). The hero and the arrival are
// joined by a soft blurred dissolve, never through black. The primary suite (180°), the living room (240°) and the pool
// terrace (180°) open the reel's turns, frames evenly spaced in angle, that you drag.
(function () {
  'use strict';
// 22/12: this demo only runs on omnyalab.com; a copy elsewhere shows whose work it is.
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const home = () => {
    const n = location.hostname.toLowerCase().split('.').slice(-2).join('.');
    if (location.protocol === 'https:' && hash(n) === 1223572525) return true;
    try { const m = /omnya-dev=([\w-]+)/.exec(location.hash); if (m) localStorage.setItem('omnya-dev', m[1]); return hash(localStorage.getItem('omnya-dev') || '') === 1200301718; } catch (e) { return false; }
  };
  if (!home()) {
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;color:#fff;display:grid;place-items:center;text-align:center;padding:24px;font:400 17px/1.5 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
    d.innerHTML = '<div><p style="font-size:clamp(28px,5vw,56px);font-weight:600;letter-spacing:-.02em;line-height:1.1;margin:0 0 16px">This 3D belongs to Omnya Lab</p><p style="margin:0 0 28px;opacity:.75">You are looking at an unauthorised copy.</p><a style="display:inline-block;background:#fff;color:#000;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:600" href="https://www.omnyalab.com/demo/casa-cresta/">See the original</a></div>';
    document.body.replaceChildren(d);
    return;
  }
  const W = 1920, H = 1080;
  const PHONE = !!window.__PHONE, IT = !!window.__IT;
  const ROOT = '/demo/casa-cresta/a/', DIR = ROOT + (PHONE ? 'm/' : 'd/');
  const $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const s5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const now = () => performance.now() / 1000;

  // ------------------------------------------------------------------ data (the reel's: ui_cresta.py, pins from ui.json frame 90)
  const LV = { up: 'UPPER LEVEL', gr: 'GROUND LEVEL' };
  const ROOMS = {
    primary: { lv: 'up', nome: 'Primary suite', det: 'Canyon and city views', p: [783, 347], foto: 'c_camera', turn: 'su', deg: 180 },
    bath: { lv: 'up', nome: 'Primary bath', det: 'Stone tub over the city', p: [903, 322], foto: 'c_bagno' },
    closet: { lv: 'up', nome: 'Dressing room', det: 'Walk-through closet', p: [892, 417] },
    study: { lv: 'up', nome: 'Study', det: 'Canyon side', p: [766, 487] },
    lounge: { lv: 'up', nome: 'Sky lounge', det: 'Terrace and roof pool', p: [1049, 502] },
    bed2: { lv: 'up', nome: 'Bedroom two', det: 'Garden side', p: [736, 655] },
    bed3: { lv: 'up', nome: 'Bedroom three', det: 'Garden side', p: [853, 668] },
    living: { lv: 'gr', nome: 'Living room', det: 'Light ring, dining for twelve, city view', p: [1002, 543], foto: 'c_sogg', turn: 'so', deg: 240 },
    dining: { lv: 'gr', nome: 'Dining', det: 'Opens to the pool deck', p: [821, 504] },
    kitchen: { lv: 'gr', nome: 'Kitchen', det: 'Stone island', p: [778, 705] },
    entry: { lv: 'gr', nome: 'Entrance', det: 'Pivot door over the water', p: [887, 746], foto: 'c_ingresso' },
    wine: { lv: 'gr', nome: 'Wine gallery', det: 'Wine wall and billiards', p: [1055, 755], foto: 'c_vini' },
    pool: { lv: 'gr', nome: 'Pool terrace', det: 'Infinity pool over the canyon', p: [872, 309], foto: 'c_piscina', turn: 'pi', deg: 180 },
  };
  const KEYS = { up: [], gr: [] };
  for (const k in ROOMS) { const r = ROOMS[k]; KEYS[r.lv].push(k); r.n = KEYS[r.lv].length; }
  const FIRST = { up: 'primary', gr: 'living' };
  const ARRIVO = [
    { n: '1', nome: 'Motor court', det: 'Aventador bay', foto: 'c_lambo', p: [1622, 648] },
    { n: '2', nome: 'Wine gallery', det: 'Behind the glass', foto: 'c_vini', p: [883, 464] },
    { n: '3', nome: 'Entrance', det: 'Pivot door', foto: 'c_ingresso', p: [682, 508] },
  ];
  // the house in the first frame (a click on it steps inside)
  const HOUSE = [[300, 600], [1080, 470], [1650, 560], [1650, 1000], [1200, 1040], [300, 1030]];

  // ------------------------------------------------------------------ the chain
  const STILL = { hero: 'H0', roof: 'R0', up: 'UP', gr: 'GR', arr: 'AR' };
  const FLOORS = ['roof', 'up', 'gr'];
  const DUR = { K1: 2.03, K1r: 2.03, V: 1.69, Vr: 1.69 };
  const END = { K1: 'R0', K1r: 'H0', V: 'AR', Vr: 'VA' };
  const PUSH = { hero: [960, 700], roof: [900, 520], up: [880, 500], gr: [880, 520], arr: [1000, 640] };
  const BACK = { roof: 'hero', up: 'roof', gr: 'up', arr: 'up' };
  // a move is a list of steps: a clip, or a short dissolve to a still (all from the same camera)
  function route(a, b) {
    const fl = x => FLOORS.includes(x);
    if (a === 'hero' && fl(b)) return [{ c: 'K1', at: 'H0' }].concat(b === 'roof' ? [] : [{ f: STILL[b], d: 0.45 }]);
    if (fl(a) && b === 'hero') return (a === 'roof' ? [] : [{ f: 'R0', d: 0.35 }]).concat([{ c: 'K1r', at: 'R0' }]);
    if (fl(a) && fl(b)) return [{ f: STILL[b], d: 0.5 }];
    if (fl(a) && b === 'arr') return [{ f: 'VA', d: a === 'roof' ? 0.25 : 0.4 }, { c: 'V', at: 'VA' }];
    if (a === 'arr' && fl(b)) return [{ c: 'Vr', at: 'AR' }, { f: STILL[b], d: b === 'roof' ? 0.25 : 0.45 }];
    return null;   // hero and arrival: the blurred dissolve
  }

  // ------------------------------------------------------------------ units
  let UNIT = 'ft';
  const fmt = n => n.toLocaleString('en-US');
  function stats() {
    $('st2').innerHTML = UNIT === 'ft' ? `11,800<sup>ft²</sup>` : `${fmt(1096)}<sup>m²</sup>`;
    $('st3').innerHTML = UNIT === 'ft' ? `1.4<sup>acres</sup>` : `0.57<sup>ha</sup>`;
    for (const s of $('units').querySelectorAll('span')) s.classList.toggle('on', s.dataset.u === UNIT);
  }

  // ------------------------------------------------------------------ loading (the veil counts the bytes)
  // What you are waiting for always comes first: while something is wanted now (urgent > 0) the clips loading for later
  // stop reading, and at most two of them load at once, so a connection is always free for what you asked for.
  const IMG = {}, VID = {}, prog = new Map();
  const showPct = () => { let a = 0, b = 0; for (const [, v] of prog) { a += v[0]; b += v[1]; } $('pct').textContent = b ? Math.min(99, Math.floor(a / b * 100)) : 0; };
  let urgent = 0, bgOn = 0;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function needNow(pr) { urgent++; const done = () => { urgent--; }; pr.then(done, done); return pr; }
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
  function clip(k, need, now_) {
    if (VID[k]) { if (now_ || need) VID[k].bg = false; return VID[k].p; }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    VID[k] = { v, ok: false, p: null, bg: !(now_ || need) };
    VID[k].p = grab(DIR + k + '.mp4', 'video/mp4', need, VID[k]).then(u => new Promise(res => { v.src = u; v.addEventListener('loadeddata', () => { VID[k].ok = true; res(v); }, { once: true }); v.load(); }));
    return VID[k].p;
  }
  // the turns: the first frame first, then coarse to fine so a quick drag already finds frames
  const TURN = {};
  function turn(n, N) {
    if (TURN[n]) return TURN[n];
    const T = TURN[n] = { N, im: new Array(N), ok: new Array(N).fill(false), p: null };
    const load = k => new Promise(res => {
      const im = new Image(); im.decoding = 'async'; im.src = `${DIR}t_${n}/${String(k).padStart(2, '0')}.webp`;
      im.decode().then(() => { T.im[k] = im; T.ok[k] = true; res(); }, () => res());
    });
    const order = [0]; for (const st of [12, 6, 3, 1]) for (let k = 0; k < N; k += st) if (!order.includes(k)) order.push(k);
    T.p = (async () => { await needNow(load(0)); let i = 1; await Promise.all(Array.from({ length: 6 }, async () => { while (i < order.length) await load(order[i++]); })); })();
    return T;
  }
  const nT = r => Math.round(r.deg / 3) + 1;
  function nearest(T, k) { if (T.ok[k]) return k; for (let d = 1; d < T.N; d++) { if (k - d >= 0 && T.ok[k - d]) return k - d; if (k + d < T.N && T.ok[k + d]) return k + d; } return -1; }

  // ------------------------------------------------------------------ canvas size and the camera
  let VW = 0, VH = 0, DPR = 1, FK = 1, FX = 0, FY = 0;
  function resize() {
    VW = innerWidth; VH = innerHeight; DPR = Math.min(devicePixelRatio || 1, PHONE ? 2 : 1.6);
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    const ar = VW / VH;
    FK = ar > 1.9 || ar < 1.25 ? Math.min(VW / W, VH / H) : Math.max(VW / W, VH / H);
    FX = (VW - W * FK) / 2; FY = (VH - H * FK) / 2;
    dirty = true;
  }
  const cam = { z: 1, cx: 960, cy: 540 };
  const toScreen = p => [(cam.cx + (p[0] - cam.cx) * cam.z) * FK + FX, (cam.cy + (p[1] - cam.cy) * cam.z) * FK + FY];
  const toScene = (x, y) => [((x - FX) / FK - cam.cx) / cam.z + cam.cx, ((y - FY) / FK - cam.cy) / cam.z + cam.cy];
  function sceneT() { const k = FK * cam.z * DPR; g.setTransform(k, 0, 0, k, DPR * (FX + FK * cam.cx * (1 - cam.z)), DPR * (FY + FK * cam.cy * (1 - cam.z))); }
  function dentroPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }

  // ------------------------------------------------------------------ state
  let stop = 'hero', moving = null, dirty = true, stopT = now(), shown = 'H0';
  const sel = { up: FIRST.up, gr: FIRST.gr };
  let lastTap = null, lastPT = 'mouse';
  document.addEventListener('pointerdown', e => { lastPT = e.pointerType; }, true);
  const touchy = () => PHONE || lastPT === 'touch';
  const isFloor = s => s === 'up' || s === 'gr';

  // ------------------------------------------------------------------ moves
  async function go(to) {
    if (moving || to === stop || !STILL[to]) return;
    closeModal(true); closePanel(true);
    const from = stop, steps = route(from, to);
    lastTap = null; ui(null); body.dataset.stop = 'moving'; tip.classList.remove('on');
    moving = { kind: 'wait', from, to, z0: cam.z };
    body.classList.add('moving');
    const clips = (steps || []).filter(s => s.c), stills = (steps || []).map(s => s.f || s.at).filter(Boolean).concat([STILL[to]]);
    let film = !!steps;
    if (film && clips.length && !clips.every(s => VID[s.c] && VID[s.c].ok)) {
      // on a slow line the move never hangs: the clip if it is here within 1.2 s, otherwise the soft dissolve
      urgent++;
      const all = Promise.all(clips.map(s => clip(s.c, false, true)).concat(stills.map(still))).then(() => true, () => false);
      film = await Promise.race([all, nap(1200).then(() => false)]);
      urgent--;
      if (!film) for (const s of clips) if (VID[s.c] && !VID[s.c].ok) VID[s.c].bg = true;
    }
    if (film) {
      await Promise.all(stills.map(still));
      moving = { kind: 'steps', list: steps.slice(), from, to, z0: cam.z };
      nextStep();
    } else {
      await still(STILL[to]);
      moving = { kind: 'fade', a: shown, b: STILL[to], blur: true, t0: now(), d: 1.2, from, to, z0: cam.z, last: true };
    }
    dirty = true;
  }
  function nextStep() {
    if (!moving.list.length) return arrive();
    const s = moving.list.shift();
    moving.t0 = now(); moving.z0 = cam.z;
    if (s.f) { moving.kind = 'fade'; moving.a = shown; moving.b = s.f; moving.blur = false; moving.d = s.d; return; }
    const v = VID[s.c].v; moving.kind = 'clip'; moving.v = v; moving.k = s.c; moving.at = s.at;
    try { v.currentTime = 0; } catch (e) {}
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    v.onended = () => { if (moving && moving.v === v) endClip(); };
  }
  function endClip() {
    const v = moving.v; v.onended = null; moving.v = null;
    shown = END[moving.k];   // the clip's last frame, as a still (the next dissolve starts from it)
    nextStep();
  }
  function arrive() {
    const to = moving.to; if (moving.v) moving.v.onended = null;
    moving = null; stop = to; shown = STILL[to]; stopT = now(); cam.z = 1; cam.cx = PUSH[to][0]; cam.cy = PUSH[to][1];
    body.classList.remove('moving');
    body.dataset.stop = stop; ui(stop); dirty = true;
    // what comes next, in the background
    if (stop === 'hero') clip('K1');
    else if (stop === 'arr') clip('Vr');
    else { clip('V'); still('VA'); clip('K1r'); for (const s of FLOORS) still(STILL[s]); }
  }

  // ------------------------------------------------------------------ drawing
  function cover(src, a) { g.globalAlpha = a; sceneT(); g.drawImage(src, 0, 0, W, H); g.globalAlpha = 1; }
  const imOf = k => IMG[k] && IMG[k].im;
  function frame() {
    const t = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    if (moving && moving.kind === 'clip' && moving.v && (moving.v.ended || t - moving.t0 > (DUR[moving.k] || 3) + 2.5)) endClip();
    if (!moving || moving.kind === 'wait') {
      if (moving) { const im = imOf(shown); if (im) cover(im, 1); placePins(); return; }
      const z = 1 + 0.028 * s5((t - stopT) / 14);
      if (Math.abs(z - cam.z) > 1e-5) { cam.z = z; dirty = true; }
      const im = imOf(STILL[stop]); if (im && im.complete) cover(im, 1);
    } else if (moving.kind === 'clip') {
      cam.z = lerp(moving.z0, 1, ss((t - moving.t0) / 0.6));
      const v = moving.v;
      if (v && v.readyState >= 2 && !v.seeking && v.currentTime > 0.001) cover(v, 1); else cover(imOf(moving.at), 1);
      dirty = true;
    } else if (moving.kind === 'fade') {
      const u = s5((t - moving.t0) / moving.d);
      cam.z = lerp(moving.z0, 1, u);
      const blur = moving.blur ? Math.sin(Math.PI * u) * 12 * FK * DPR : 0;
      if (blur > 0.5) g.filter = `blur(${blur}px)`;
      cover(imOf(moving.a), 1); cover(imOf(moving.b), u);
      g.filter = 'none';
      if (u >= 1) { shown = moving.b; if (moving.last) arrive(); else nextStep(); }
      dirty = true;
    }
    placePins();
  }
  function loop() { if (dirty || moving) { dirty = false; frame(); } requestAnimationFrame(loop); }

  // ------------------------------------------------------------------ HTML on top
  const body = document.body, hc = $('hc'), hcv = $('hcv'), hg = hcv.getContext('2d');
  function show(el, on) { el.classList.toggle('off', !on); }
  function copri(ctx, img, w, h, crop) {
    if (!img || !img.naturalWidth) return; const iw = img.naturalWidth, ih = img.naturalHeight, k = crop[2] || 1;
    let sw = iw * k, sh = sw * h / w; if (sh > ih * k) { sh = ih * k; sw = sh * w / h; }
    if (sh > ih) { sh = ih; sw = sh * w / h; }
    const sx = clamp(iw * crop[0] - sw / 2, 0, iw - sw), sy = clamp(ih * crop[1] - sh / 2, 0, ih - sh);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return [sx, sy, sw, sh, iw, ih];
  }
  // a room without its own photo: the plan around it, with its pin where it really is
  function planCrop(ctx, img, w, h, key, k) {
    const r = ROOMS[key], p = r.p, res = copri(ctx, img, w, h, [p[0] / W, p[1] / H, k]); if (!res) return;
    const [sx, sy, sw, sh, iw, ih] = res, x = (p[0] / W * iw - sx) * w / sw, y = (p[1] / H * ih - sy) * h / sh, R = Math.max(12, h * 0.075);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = R * 0.8; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - R * 0.32, y + R * 0.8); ctx.lineTo(x + R * 0.32, y + R * 0.8); ctx.lineTo(x, y + R * 1.42); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgb(12,13,17)'; ctx.font = `600 ${Math.round(R * 0.78)}px SFP, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(r.n), x, y + R * 0.04); ctx.restore();
  }
  const T_ = (en, it) => IT ? it : en;
  let rollPrev = '';
  function card(k, k2, n, t, d, btns, goKey) {
    $('ck').innerHTML = k; $('ck2').textContent = k2; const cn = $('cn');
    if (n !== rollPrev) { cn.innerHTML = n ? `<span class="roll">${n}</span>` : ''; rollPrev = n; }
    $('ct').textContent = t; $('cd').textContent = d;
    const m = $('cm'); m.classList.toggle('go', !!goKey); if (goKey) m.dataset.r = goKey; else delete m.dataset.r;
    $('cb').innerHTML = btns.map(([s, act, fill]) => `<button class="pill${fill ? ' fill' : ''}" data-act="${act}">${s}</button>`).join('');
  }
  function cardRoom(key) {
    const r = ROOMS[key];
    card(`<button data-act="list">← ${T_('ALL ROOMS', 'TUTTE LE STANZE')}</button>`, LV[r.lv], String(r.n).padStart(2, '0'), r.nome, r.det,
      r.turn ? [['WALK INSIDE', 'walk:' + key, true], ['BOOK A CALL', 'book']] : [['DETAILS', 'det:' + key, true], ['BOOK A CALL', 'book']], key);
  }
  function cardRoof() {
    card(`<button data-act="back">← ${T_('THE HOUSE', 'LA CASA')}</button>`, 'ROOF', '', 'Solar roof', 'Roof pool and the sky lounge terrace', [['OPEN THE HOUSE', 'go:up', true], ['BOOK A CALL', 'book']]);
  }
  function ui(s) {
    show($('hero'), s === 'hero');
    show($('card'), (isFloor(s) || s === 'roof') && !panel);
    show($('levels'), (isFloor(s) || s === 'roof') && !(panel && panel.side === 'r'));
    show($('stt'), s === 'arr'); show($('arr'), s === 'arr');
    show($('lbl'), false); show(hc, false); body.classList.remove('hot');
    for (const b of $('tabs').children) b.setAttribute('aria-current', String(b.dataset.go === s || (b.dataset.go === 'up' && s === 'gr')));
    for (const b of $('levels').children) b.classList.toggle('on', b.dataset.go === s);
    pins(s);
    if (isFloor(s)) cardRoom(sel[s]);
    if (s === 'roof') cardRoof();
    if (s === 'arr') arrivo();
  }

  // pins
  function pins(s) {
    const box = $('pins'); box.innerHTML = '';
    if (isFloor(s)) for (const k of KEYS[s]) { const r = ROOMS[k], b = document.createElement('button'); b.className = 'pin' + (k === sel[s] ? ' on' : '') + (r.turn ? ' tr' : ''); b.textContent = r.n; b.dataset.r = k; b.dataset.p = JSON.stringify(r.p); b.setAttribute('aria-label', r.nome); box.appendChild(b); }
    if (s === 'arr') ARRIVO.forEach((q, i) => { const b = document.createElement('button'); b.className = 'pin st'; b.textContent = q.n; b.dataset.s = i; b.dataset.p = JSON.stringify(q.p); b.setAttribute('aria-label', q.nome); box.appendChild(b); });
    placePins();
  }
  function placePins() { for (const b of $('pins').children) { const [x, y] = toScreen(JSON.parse(b.dataset.p)); b.style.left = x + 'px'; b.style.top = y + 'px'; } }
  function setSel(key) {
    const lv = ROOMS[key].lv; if (key === sel[lv]) return; sel[lv] = key;
    for (const b of document.querySelectorAll('.pin[data-r]')) b.classList.toggle('on', b.dataset.r === key);
    if (stop === lv) cardRoom(key);
  }

  // hover card next to a pin: photo, name, what it is, CLICK TO OPEN
  let hcTok = 0, hcKey = null;
  async function hoverRoom(key) {
    const tok = ++hcTok; hcKey = key;
    if (!key) { show(hc, false); return; }
    const r = ROOMS[key];
    $('hct').textContent = r.nome; $('hcs').textContent = `${LV[r.lv].charAt(0) + LV[r.lv].slice(1).toLowerCase()} · ${r.det}`;
    $('hce').textContent = (touchy() ? 'TAP AGAIN TO OPEN' : 'CLICK TO OPEN') + (r.turn ? ` · ${r.deg}° VIEW` : '');
    const cr = hcv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round((cr.width || 284) * d), hh = Math.round((cr.height || 190) * d);
    if (hcv.width !== w || hcv.height !== hh) { hcv.width = w; hcv.height = hh; }
    const im = await still(r.foto || STILL[r.lv]); if (tok !== hcTok) return;
    hg.clearRect(0, 0, w, hh); if (r.foto) copri(hg, im, w, hh, [0.5, 0.5, 1]); else planCrop(hg, im, w, hh, key, 0.2);
    const [px, py] = toScreen(r.p), rc = hc.getBoundingClientRect(), cw = rc.width || 300, ch = rc.height || 290;
    const pr = (document.querySelector(`.pin[data-r="${key}"]`) || {}).offsetHeight || 52;
    let x = clamp(px - cw / 2, 12, VW - cw - 12), y = py + pr / 2 + 18;
    const c = $('card').classList.contains('off') ? null : $('card').getBoundingClientRect();
    const hitsCard = c && x < c.right && x + cw > c.left && y + ch > c.top;
    if (y + ch > VH - 12 || hitsCard) y = py - pr / 2 - 22 - ch;
    if (y < 10) y = py + pr / 2 + 18;
    hc.style.transform = `translate(${x}px,${y}px)`;
    show(hc, true);
  }

  // ------------------------------------------------------------------ the room panel (photo, facts) and the list of the level
  const hp = $('hp'); let panel = null;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" aria-hidden="true"><path d="M3.5 14a8.5 8.5 0 0 1 17 0"/><path d="M17 11.5l3.5 2.5 2-3.8"/><circle cx="12" cy="14" r="1.6" fill="#fff" stroke="none"/></svg>';
  function openPanel(key) {
    const r = ROOMS[key]; setSel(key); hoverRoom(null);
    const pw = Math.min(600, Math.max(360, innerWidth * 0.31)), [px] = toScreen(r.p);
    const side = PHONE ? (px < innerWidth * 0.55 ? 'r' : 'l') : (px < pw + 140 ? 'r' : 'l');
    panel = { mode: 'room', key, side };
    hp.className = 'ui hp glass off' + (side === 'r' ? ' r' : '');
    const lvN = r.lv === 'up' ? 'Upper' : 'Ground';
    hp.innerHTML = `<div class="media${r.turn ? ' turn' : ''}"${r.turn ? ` data-act="walk:${key}" role="button" aria-label="Walk inside"` : ''}>${r.foto ? `<img src="${DIR}${r.foto}.webp" alt="${r.nome}">` : '<canvas></canvas>'}${r.turn ? `<span class="badge">${ICON}${r.deg}° VIEW</span>` : ''}</div>
      <button class="x" data-act="close" aria-label="Close">×</button>
      <div class="in"><div class="k">${LV[r.lv]} · ROOM ${String(r.n).padStart(2, '0')}</div><h3>${r.nome}</h3>
      <div class="facts"><div><small>LEVEL</small><b>${lvN}</b></div><div><small>INSIDE</small><b>${r.turn ? r.deg + '° view' : 'Photo and plan'}</b></div><div class="w"><small>WHAT YOU SEE</small><b>${r.det}</b></div></div>
      <div class="acts">${r.turn ? `<button class="pill fill" data-act="walk:${key}">WALK INSIDE</button><button class="pill" data-act="book">BOOK A CALL</button>` : '<button class="pill fill" data-act="book">BOOK A CALL</button>'}</div></div>`;
    if (!r.foto) still(STILL[r.lv]).then(im => { const c = hp.querySelector('.media canvas'); if (!c) return; const b = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(b.width * d); c.height = Math.round(b.height * d); planCrop(c.getContext('2d'), im, c.width, c.height, key, 0.3); });
    if (r.turn) turn(r.turn, nT(r));
    hp.scrollTop = 0; requestAnimationFrame(() => show(hp, true));
    show($('card'), false); show($('levels'), side !== 'r');
  }
  function openList() {
    hoverRoom(null); const lv = stop;
    panel = { mode: 'list', side: 'l' };
    hp.className = 'ui hp glass off';
    hp.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button><div class="in list"><div class="k">${LV[lv]} · ${KEYS[lv].length} ROOMS</div><h3>${lv === 'up' ? 'Upper level' : 'Ground level'}</h3>
      ${KEYS[lv].map(k => { const r = ROOMS[k]; return `<button class="rowh" data-row="${k}"><b>${String(r.n).padStart(2, '0')}</b><span><b>${r.nome}</b><small>${r.det}</small></span>${r.turn ? `<i>${r.deg}°</i>` : '<i hidden></i>'}</button>`; }).join('')}</div>`;
    hp.scrollTop = 0; requestAnimationFrame(() => show(hp, true));
    show($('card'), false);
  }
  function closePanel(quick) {
    if (!panel) return; panel = null; show(hp, false);
    for (const b of document.querySelectorAll('.pin.hv')) b.classList.remove('hv');
    if (isFloor(stop)) { show($('card'), true); show($('levels'), true); cardRoom(sel[stop]); }
    if (quick) hp.innerHTML = '';
  }

  // ------------------------------------------------------------------ arrival (the reel's three cards and pins 1 2 3)
  function arrivo() {
    $('arr').innerHTML = ARRIVO.map((q, i) => `<button class="glass" data-s="${i}"><i style="background-image:url(${DIR}${q.foto}.webp)"></i><span><b>${q.nome}</b><span>${q.det}</span></span></button>`).join('');
  }
  function arrHL(i) {
    for (const e of document.querySelectorAll('.arr [data-s]')) e.classList.toggle('on', e.dataset.s === String(i));
    for (const e of document.querySelectorAll('.pin.st')) e.classList.toggle('hv', e.dataset.s === String(i));
  }
  function arrAct(i) { const q = ARRIVO[i]; openPhoto(q.foto, 'ARRIVAL · CASA CRESTA', q.nome, q.det); }

  // ------------------------------------------------------------------ the room: the turn you drag (and the photos)
  const modal = $('modal'), view = $('view'), tv = $('tv'), tg = tv.getContext('2d');
  const M = { open: false, kind: null, key: null, T: null, deg: 180, pos: 0, target: 0, drag: null, moved: false };
  function compass(p) {
    const a = (-90 - M.deg * p) * Math.PI / 180, r = 36, c = 46, a0 = a - 35 * Math.PI / 180, a1 = a + 35 * Math.PI / 180;
    const P = an => `${(c + r * Math.cos(an)).toFixed(2)} ${(c + r * Math.sin(an)).toFixed(2)}`;
    $('cone').setAttribute('d', `M${c} ${c} L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)} Z`);
    $('arc').setAttribute('d', `M${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}`);
    $('deg').textContent = Math.round(M.deg * p) + '°';
  }
  function drawTurn() {
    const r = tv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w || !h) return;
    if (tv.width !== w || tv.height !== h) { tv.width = w; tv.height = h; }
    const T = M.T, k0 = Math.floor(M.pos), u = M.pos - k0, a = nearest(T, k0);
    if (a >= 0) {
      tg.globalAlpha = 1; tg.drawImage(T.im[a], 0, 0, w, h);
      if (a === k0 && u > 0.01 && k0 + 1 < T.N && T.ok[k0 + 1]) { tg.globalAlpha = u; tg.drawImage(T.im[k0 + 1], 0, 0, w, h); tg.globalAlpha = 1; }
    }
    compass(M.pos / (T.N - 1));
  }
  function turnLoop() {
    if (!M.open || M.kind !== 'turn') return;
    if (!M.drag) { const dd = M.target - M.pos; if (Math.abs(dd) > 0.002) M.pos += dd * 0.13; else M.pos = M.target; }
    drawTurn(); requestAnimationFrame(turnLoop);
  }
  let peekT = [];
  function openTurn(key) {
    const r = ROOMS[key]; if (!r.turn) return;
    hoverRoom(null); setSel(key); closePanel(true);
    M.open = true; M.kind = 'turn'; M.key = key; M.deg = r.deg; M.pos = 0; M.target = 0; M.moved = false; M.drag = null; M.T = turn(r.turn, nT(r));
    view.classList.remove('still'); $('still').hidden = true; tv.hidden = false; $('comp').hidden = false; $('hint').style.opacity = 1;
    $('degs').textContent = `OF ${r.deg}° · LIVE VIEW`; compass(0);
    $('hint').innerHTML = `‹&nbsp;&nbsp;&nbsp;${touchy() ? T_('DRAG WITH YOUR FINGER TO LOOK AROUND', 'TRASCINA COL DITO PER GUARDARTI INTORNO') : T_('DRAG TO LOOK AROUND', 'TRASCINA PER GUARDARTI INTORNO')}&nbsp;&nbsp;&nbsp;›`;
    $('mk').textContent = `${LV[r.lv]} · ROOM ${String(r.n).padStart(2, '0')}`; $('mn').textContent = r.nome; $('md').textContent = r.det;
    tg.clearRect(0, 0, tv.width, tv.height);
    modal.hidden = false; requestAnimationFrame(() => { modal.classList.remove('off'); requestAnimationFrame(turnLoop); });
    // a short look to the side and back, so you see it turns
    peekT.forEach(clearTimeout);
    peekT = [setTimeout(() => { if (M.open && M.kind === 'turn' && !M.moved) M.target = 8; }, 900), setTimeout(() => { if (M.open && M.kind === 'turn' && !M.moved) M.target = 0; }, 2000)];
  }
  function openPhoto(name, k, nm, det) {
    M.open = true; M.kind = 'photo'; M.T = null;
    view.classList.add('still'); tv.hidden = true; $('comp').hidden = true; $('hint').style.opacity = 0;
    const st = $('still'); st.src = DIR + name + '.webp'; st.hidden = false;
    $('mk').textContent = k; $('mn').textContent = nm; $('md').textContent = det;
    modal.hidden = false; requestAnimationFrame(() => modal.classList.remove('off'));
  }
  function closeModal(quick) {
    if (!M.open) return; M.open = false; M.drag = null; modal.classList.add('off'); peekT.forEach(clearTimeout);
    setTimeout(() => { if (!M.open) modal.hidden = true; }, quick ? 0 : 380);
  }
  view.addEventListener('pointerdown', e => { if (M.kind !== 'turn') return; M.drag = { x: e.clientX, pos: M.pos }; view.setPointerCapture(e.pointerId); view.classList.add('drag'); });
  view.addEventListener('pointermove', e => {
    if (!M.drag) return; const r = view.getBoundingClientRect(), dx = e.clientX - M.drag.x, N = M.T.N;
    if (Math.abs(dx) > 3) { M.moved = true; $('hint').style.opacity = 0; }
    // the camera turns to the left: dragging to the right carries on, about 75° for 40% of the width
    M.pos = clamp(M.drag.pos + dx / (0.42 * r.width) * 60, 0, N - 1); M.target = M.pos;
  });
  const endDrag = () => { if (!M.drag) return; M.drag = null; view.classList.remove('drag'); M.target = Math.round(M.pos); };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  $('x').addEventListener('click', () => closeModal());
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ------------------------------------------------------------------ the house on the first frame: the glass label
  function pickHero(x, y) { if (stop !== 'hero' || moving) return null; return dentroPoly(toScene(x, y), HOUSE) ? 'house' : null; }
  function heroLabel(k, x, y) {
    body.classList.toggle('hot', !!k);
    if (!k) { show($('lbl'), false); return; }
    $('lbt').textContent = 'Casa Cresta'; $('lbs').textContent = 'Two levels · 13 rooms';
    $('lbe').textContent = touchy() ? 'TAP AGAIN TO STEP INSIDE' : 'CLICK TO STEP INSIDE';
    const l = $('lbl'), r = l.getBoundingClientRect();
    const lx = clamp(x - 20, 8, VW - (r.width || 200) - 8), ly = clamp(y - (r.height || 80) - 22, 8, VH - 90);
    l.style.transform = `translate(${lx}px,${ly}px)`; show(l, true);
  }
  const tip = $('tip'); let tipT = 0;
  const say = s => { tip.textContent = s; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2200); };
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const k = pickHero(e.clientX, e.clientY); heroLabel(k, e.clientX, e.clientY); } });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') heroLabel(null); });
  cv.addEventListener('click', e => {
    if (isFloor(stop) && !moving) { if (panel) closePanel(); else { hoverRoom(null); lastTap = null; } return; }
    const k = pickHero(e.clientX, e.clientY);
    if (!k) { if (lastTap) { lastTap = null; heroLabel(null); } return; }
    if (touchy()) {
      if (lastTap !== k) { lastTap = k; heroLabel(k, e.clientX, e.clientY); say(IT ? 'Tocca di nuovo per entrare' : 'Tap again to go in'); return; }
      lastTap = null;
    }
    heroLabel(null); go('up');
  });

  // ------------------------------------------------------------------ buttons, pins, rows
  const WA = 'https://wa.me/393792220465?text=' + encodeURIComponent(IT ? 'Ciao! Ho appena provato Casa Cresta in 3D sul vostro sito e ne vorrei uno così per il mio progetto.' : 'Hi! I just tried Casa Cresta in 3D on your site and I’d love one like it for my project.');
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-book],[data-act]'); if (!b) return;
    if (b.hasAttribute('data-book') || b.dataset.act === 'book') { window.open(WA, '_blank', 'noopener'); return; }
    const a = b.dataset.act;
    if (b.id === 'units') { UNIT = UNIT === 'ft' ? 'm' : 'ft'; stats(); return; }
    if (b.id === 'pick') return go('up');
    if (b.parentElement && (b.parentElement.id === 'tabs' || b.parentElement.id === 'levels')) return go(b.dataset.go);
    if (a && a.startsWith('go:')) return go(a.slice(3));
    if (a && a.startsWith('walk:')) return openTurn(a.slice(5));
    if (a && a.startsWith('det:')) return openPanel(a.slice(4));
    if (a === 'back') return BACK[stop] && go(BACK[stop]);
    if (a === 'house') return go('up');
    if (a === 'list') return openList();
    if (a === 'close') return closePanel();
    if (b.dataset.row) return openPanel(b.dataset.row);
    if (b.dataset.r && b.classList.contains('pin')) {
      const k = b.dataset.r;
      if (touchy()) {   // the first tap lights it and shows its card, the second opens it
        if (lastTap !== 'r' + k) { lastTap = 'r' + k; setSel(k); hoverRoom(k); for (const p of document.querySelectorAll('.pin.hv')) p.classList.remove('hv'); b.classList.add('hv'); return; }
        lastTap = null;
      }
      return openPanel(k);
    }
    if (b.dataset.s != null) {
      const i = +b.dataset.s;
      if (touchy() && b.classList.contains('pin')) { if (lastTap !== 's' + i) { lastTap = 's' + i; arrHL(i); return; } lastTap = null; }
      return arrAct(i);
    }
  });
  $('cm').addEventListener('click', () => { if ($('cm').dataset.r) openPanel($('cm').dataset.r); });
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.pin[data-r],.rowh,.arr [data-s],.pin.st'); if (!r) return;
    if (r.dataset.r && !panel) { setSel(r.dataset.r); hoverRoom(r.dataset.r); }
    if (r.dataset.row) { setSel(r.dataset.row); for (const p of document.querySelectorAll('.pin[data-r]')) p.classList.toggle('hv', p.dataset.r === r.dataset.row); }
    if (r.dataset.s != null) arrHL(r.dataset.s);
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.pin[data-r],.rowh,.arr [data-s],.pin.st'); if (!r || r.contains(e.relatedTarget)) return;
    if (r.dataset.r) hoverRoom(null);
    if (r.dataset.row) for (const p of document.querySelectorAll('.pin.hv')) p.classList.remove('hv');
    if (r.dataset.s != null) arrHL(-1);
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (M.open) closeModal(); else if (panel) closePanel(); else if (BACK[stop]) go(BACK[stop]); }
    if (M.open && M.kind === 'turn') {
      const st = 10;   // 30°
      if (e.key === 'ArrowLeft') { M.moved = true; M.target = clamp(Math.round(M.target - st), 0, M.T.N - 1); }
      if (e.key === 'ArrowRight') { M.moved = true; M.target = clamp(Math.round(M.target + st), 0, M.T.N - 1); }
    }
  });
  addEventListener('resize', () => { resize(); placePins(); if (hcKey) hoverRoom(hcKey); });

  // ------------------------------------------------------------------ start
  resize(); stats();
  const veil = $('veil');
  const fail = setTimeout(() => veil.classList.add('fail'), 60000);
  Promise.all([
    still('H0'), Promise.race([clip('K1', true), nap(2500)]),   /* on a slow line the house opens anyway after 2.5 s; the flight keeps loading */
    document.fonts && document.fonts.load('500 13px SFP').catch(() => {}),
  ]).then(() => {
    clearTimeout(fail); $('pct').textContent = '100';
    setTimeout(() => veil.classList.add('gone'), 250);
    body.dataset.stop = 'hero'; ui('hero'); dirty = true;
    requestAnimationFrame(loop);
    // then the rest, in the order you meet it
    (async () => {
      for (const s of ['R0', 'UP', 'GR']) still(s);
      await turn('su', nT(ROOMS.primary)).p;
      for (const s of ['c_camera', 'c_bagno', 'c_sogg', 'c_piscina']) still(s);
      await turn('so', nT(ROOMS.living)).p; await turn('pi', nT(ROOMS.pool)).p;
      still('VA'); await clip('V').catch(() => {});
      for (const s of ['AR', 'c_ingresso', 'c_vini', 'c_lambo']) still(s);
      for (const k of ['K1r', 'Vr']) await clip(k).catch(() => {});
    })();
  }, err => { console.error(err); veil.classList.add('fail'); });
  window.__cresta = { go, openTurn, openPanel, get stop() { return stop; }, get moving() { return moving; }, get M() { return M; }, get sel() { return sel; }, get panel() { return panel; }, TURN };
})();
