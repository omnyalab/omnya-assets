// Marina Wave · live (9/12/2026, Nico: the Marina Wave card of the site opens the reel, made touchable).
// The reel «Giro 16x9» (Finale vero v2, drawn by ui2.py) made live: the scene is a canvas (the real giro of the reel and
// the frames where the camera stops), everything else is HTML on top. Same build as /demo/alta-selva/.
// Stops of the chain: hero (the facade) → homes (level 5 opens, the reel's pause) → roof (the sky pool) → street.
// Two stops next to each other are joined by a clip (forwards or backwards, each one starts and stops softly), homes and
// street by the two clips in a row (as in the reel); the hero and a far stop by a soft blurred dissolve, never through black.
// Homes 504 and 506 open a 180° turn (the Kling clips of the reel, 61 frames evenly spaced in angle) that you drag.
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
    d.innerHTML = '<div><p style="font-size:clamp(28px,5vw,56px);font-weight:600;letter-spacing:-.02em;line-height:1.1;margin:0 0 16px">This 3D belongs to Omnya Lab</p><p style="margin:0 0 28px;opacity:.75">You are looking at an unauthorised copy.</p><a style="display:inline-block;background:#fff;color:#000;padding:14px 26px;border-radius:999px;text-decoration:none;font-weight:600" href="https://www.omnyalab.com/demo/marina-wave/">See the original</a></div>';
    document.body.replaceChildren(d);
    return;
  }
  const W = 1920, H = 1080;
  const PHONE = !!window.__PHONE, IT = !!window.__IT;
  const ROOT = '/demo/marina-wave/a/', DIR = ROOT + (PHONE ? 'm/' : 'd/');
  const $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
  const s5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
  const lerp = (a, b, u) => a + (b - a) * u;
  const now = () => performance.now() / 1000;

  // ------------------------------------------------------------------ data (the reel's: ui2.py, profile «marina»)
  // pins: ui.json of the giro at frame 141 (homes) and 330 (street), in the 1920x1080 frame
  const HOMES = {
    501: { nome: 'Corner residence', ft: 1582, side: 'Boulevard', p: [539, 384] },
    502: { nome: 'Boulevard residence', ft: 1582, side: 'Boulevard', p: [704, 506] },
    503: { nome: 'Boulevard residence', ft: 1582, side: 'Boulevard', p: [1105, 801] },
    504: { nome: 'Corner residence', ft: 1582, side: 'Boulevard', p: [1358, 988], foto: ['c504_sogg'], turn: '504', v: 1 },
    505: { nome: 'Marina corner residence', ft: 1582, side: 'Marina', p: [1532, 759] },
    506: { nome: 'Marina residence', ft: 1281, side: 'Marina', p: [1315, 621], foto: ['c506_sogg', 'c506_camera', 'c506_cucina'], turn: '506', v: -1, bed: '1 + study' },
    507: { nome: 'Marina residence', ft: 1281, side: 'Marina', p: [877, 343] },
    508: { nome: 'Marina corner residence', ft: 1582, side: 'Marina', p: [732, 252] },
  };
  const NUMS = Object.keys(HOMES).map(Number);
  const STRADA = [
    { n: '1', nome: 'Residential lobby', ft: 2150, foto: 'n_lobby', p: [1061, 697] },
    { n: '2', nome: 'Sky pool', ft: 15150, go: 'roof', p: [1430, 680], crop: [0.69, 0.3, 0.46] },
    { n: '3', nome: 'Marina Walk', det: 'Promenade', foto: 'marina', p: [883, 705] },
  ];
  const LIVELLI = ['L8', 'L7', 'L6', 'L5', 'L4', 'L3', 'L2', 'L1'];
  // the building in the first frame: the roof, the facade, and level 5 (the reel clicked it at 1195,566; the slope of its homes)
  const ROOF = [[115, 428], [205, 398], [400, 372], [530, 322], [645, 318], [1075, 262], [1080, 244], [1200, 244], [1205, 292], [1300, 292], [1368, 322], [1368, 340], [245, 592]];
  const FACADE = [[115, 428], [245, 592], [1368, 340], [1372, 700], [1290, 770], [1200, 800], [1200, 1080], [350, 1080], [300, 1000], [230, 900], [150, 520]];
  const L5 = x => 566 + 0.295 * (1195 - x);

  // ------------------------------------------------------------------ the chain
  const ORDER = ['hero', 'homes', 'roof', 'street'];
  const STILL = { hero: 'F001', homes: 'F141', roof: 'F262', street: 'F330' };
  const CLIP = { 'hero>homes': 'S1', 'homes>hero': 'S1r', 'homes>roof': 'S2', 'roof>homes': 'S2r', 'roof>street': 'S3', 'street>roof': 'S3r' };
  const DUR = { S1: 2.5, S1r: 2.5, S2: 1.93, S2r: 1.93, S3: 1.87, S3r: 1.87 };
  // where the camera leans in while you look (the reel's slow push, capped)
  const PUSH = { hero: [760, 640], homes: [1020, 600], roof: [1150, 430], street: [1150, 620] };
  const BACK = { homes: 'hero', roof: 'homes', street: 'homes' };

  // ------------------------------------------------------------------ units (the reel's FT² / M² pill, here it works)
  let UNIT = 'ft';
  const fmt = n => n.toLocaleString('en-US');
  const aN = ft => UNIT === 'ft' ? fmt(ft) : fmt(Math.round(ft * 0.09290304));
  const uS = () => UNIT === 'ft' ? 'ft²' : 'm²';
  const area = ft => aN(ft) + ' ' + uS();

  // ------------------------------------------------------------------ loading (the veil counts the bytes)
  const IMG = {}, VID = {}, prog = new Map();
  const showPct = () => { let a = 0, b = 0; for (const [, v] of prog) { a += v[0]; b += v[1]; } $('pct').textContent = b ? Math.min(99, Math.floor(a / b * 100)) : 0; };
  // 9/12 (Nico: «caricarsi tutto super bene, senza casini»): what you are waiting for always comes first. While something
  // is wanted now (urgent > 0) the clips loading for later stop reading, and at most two of them load at once,
  // so a connection is always free for what you asked for.
  let urgent = 0, bgOn = 0;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function needNow(pr) { urgent++; const done = () => { urgent--; }; pr.then(done, done); return pr; }
  async function grab(url, type, need, ref) {
    let slot = false;
    while (ref && ref.bg && bgOn >= 2) await nap(150);
    if (ref && ref.bg) { bgOn++; slot = true; }
    try {
      const r = await fetch(url, { priority: need || !ref || !ref.bg ? 'high' : 'low' }); if (!r.ok || !r.body) throw new Error(url);
      const tot = +r.headers.get('content-length') || 3e6, rd = r.body.getReader(), parts = [];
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
  // bg: a clip loaded for later, which gives way; asking for it with now = true makes it wanted
  function clip(k, need, now) {
    if (VID[k]) { if (now || need) VID[k].bg = false; return VID[k].p; }
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    VID[k] = { v, ok: false, p: null, bg: !(now || need) };
    VID[k].p = grab(DIR + k + '.mp4', 'video/mp4', need, VID[k]).then(u => new Promise(res => { v.src = u; v.addEventListener('loadeddata', () => { VID[k].ok = true; res(v); }, { once: true }); v.load(); }));
    return VID[k].p;
  }
  // the 180° turns: 61 frames each, the first one first, then coarse to fine so a quick drag already finds frames
  const NT = 61, TURN = {};
  function turn(n) {
    if (TURN[n]) return TURN[n];
    const T = TURN[n] = { im: new Array(NT), ok: new Array(NT).fill(false), n: 0, p: null };
    const load = k => new Promise(res => {
      const im = new Image(); im.decoding = 'async'; im.src = `${DIR}t${n}/${String(k).padStart(2, '0')}.webp`;
      im.decode().then(() => { T.im[k] = im; T.ok[k] = true; T.n++; res(); }, () => res());
    });
    const order = [0]; for (const st of [12, 6, 3, 1]) for (let k = 0; k < NT; k += st) if (!order.includes(k)) order.push(k);
    T.p = (async () => { await needNow(load(0)); let i = 1; await Promise.all(Array.from({ length: 6 }, async () => { while (i < order.length) await load(order[i++]); })); })();
    return T;
  }
  function nearest(T, k) { if (T.ok[k]) return k; for (let d = 1; d < NT; d++) { if (k - d >= 0 && T.ok[k - d]) return k - d; if (k + d < NT && T.ok[k + d]) return k + d; } return -1; }

  // ------------------------------------------------------------------ canvas size and the camera
  let VW = 0, VH = 0, DPR = 1, FK = 1, FX = 0, FY = 0;
  function resize() {
    VW = innerWidth; VH = innerHeight; DPR = Math.min(devicePixelRatio || 1, PHONE ? 2 : 1.6);
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    const ar = VW / VH;
    FK = ar > 1.9 || ar < 1.25 ? Math.min(VW / W, VH / H) : Math.max(VW / W, VH / H);   // very wide or tall: the whole picture
    FX = (VW - W * FK) / 2; FY = (VH - H * FK) / 2;
    dirty = true;
  }
  const cam = { z: 1, cx: 960, cy: 540 };
  const toScreen = p => [(cam.cx + (p[0] - cam.cx) * cam.z) * FK + FX, (cam.cy + (p[1] - cam.cy) * cam.z) * FK + FY];
  const toScene = (x, y) => [((x - FX) / FK - cam.cx) / cam.z + cam.cx, ((y - FY) / FK - cam.cy) / cam.z + cam.cy];
  function sceneT() { const k = FK * cam.z * DPR; g.setTransform(k, 0, 0, k, DPR * (FX + FK * cam.cx * (1 - cam.z)), DPR * (FY + FK * cam.cy * (1 - cam.z))); }
  function dentroPoly(p, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; }

  // ------------------------------------------------------------------ state
  let stop = 'hero', moving = null, dirty = true, stopT = now();
  let sel = 504, lastTap = null, lastPT = 'mouse';
  document.addEventListener('pointerdown', e => { lastPT = e.pointerType; }, true);
  const touchy = () => PHONE || lastPT === 'touch';

  // ------------------------------------------------------------------ moves
  function route(a, b) {
    const i = ORDER.indexOf(a), j = ORDER.indexOf(b);
    if (Math.abs(i - j) !== 1 && (i === 0 || j === 0)) return null;   // from or to the facade, not next to it: dissolve
    const out = [], st = j > i ? 1 : -1;
    for (let k = i; k !== j; k += st) out.push([CLIP[ORDER[k] + '>' + ORDER[k + st]], ORDER[k]]);
    return out;
  }
  async function go(to) {
    if (moving || to === stop || !STILL[to]) return;
    closeModal(true); closePanel(true);
    const from = stop, p = route(from, to);
    lastTap = null; ui(null); body.dataset.stop = 'moving'; tip.classList.remove('on');
    moving = { kind: 'wait', from, to, z0: cam.z };
    body.classList.add('moving');
    let film = !!p;
    if (film && !p.every(([k]) => VID[k] && VID[k].ok)) {
      // 9/12: on a slow line the move never hangs: the clip if it is here within 1.2 s, otherwise the soft crossfade
      urgent++;
      const all = Promise.all(p.map(([k]) => clip(k, false, true)).concat(p.map(([, s]) => still(STILL[s])), [still(STILL[to])])).then(() => true, () => false);
      film = await Promise.race([all, new Promise(r => setTimeout(() => r(false), 1200))]);
      urgent--;
      if (!film) for (const [k] of p) if (VID[k] && !VID[k].ok) VID[k].bg = true;
    }
    if (film) {
      await Promise.all(p.map(([, s]) => still(STILL[s])).concat([still(STILL[to])]));
      moving = { kind: 'clip', list: p.slice(), from, to, z0: cam.z };
      playNext();
    } else {
      await still(STILL[to]);
      moving = { kind: 'fade', from, to, t0: now(), d: 1.2, z0: cam.z };
    }
    dirty = true;
  }
  function playNext() {
    const [k, at] = moving.list.shift(), v = VID[k].v;
    moving.v = v; moving.k = k; moving.at = at; moving.t0 = now();
    try { v.currentTime = 0; } catch (e) {}
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
    v.onended = () => { if (moving && moving.v === v) { if (moving.list.length) playNext(); else arrive(); } };
  }
  function arrive() {
    const to = moving.to; if (moving.v) moving.v.onended = null;
    moving = null; stop = to; stopT = now(); cam.z = 1; cam.cx = PUSH[to][0]; cam.cy = PUSH[to][1];
    body.classList.remove('moving');
    body.dataset.stop = stop; ui(stop); dirty = true;
    // the next clips in the background, nearest first
    const i = ORDER.indexOf(stop); for (const n of [ORDER[i + 1], ORDER[i - 1]]) { if (!n) continue; const k = CLIP[stop + '>' + n]; if (k) clip(k); still(STILL[n]); }
  }

  // ------------------------------------------------------------------ drawing
  function cover(src, a) { g.globalAlpha = a; sceneT(); g.drawImage(src, 0, 0, W, H); g.globalAlpha = 1; }
  function frame() {
    const t = now();
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
    g.fillStyle = '#000'; g.fillRect(0, 0, cv.width, cv.height);
    if (moving && moving.kind === 'clip' && moving.v && (moving.v.ended || t - moving.t0 > (DUR[moving.k] || 3) + 2.5)) {
      const v = moving.v; v.onended = null; if (moving.list.length) playNext(); else { arrive(); }
    }
    if (moving && moving.kind === 'clip' && moving.v) {
      // the lean of the camera goes back to straight in the first half second of the move
      const u = ss((t - moving.t0) / 0.6); cam.z = lerp(moving.z0, 1, u);
      const v = moving.v;
      // until the clip really shows a frame of its own, the still where it starts (the same picture)
      if (v.readyState >= 2 && !v.seeking && v.currentTime > 0.001) cover(v, 1); else cover(IMG[STILL[moving.at]].im, 1);
      dirty = true;
    } else if (moving && moving.kind === 'fade') {
      const u = s5((t - moving.t0) / moving.d);
      cam.z = lerp(moving.z0, 1, u);
      const blur = Math.sin(Math.PI * u) * 12 * FK * DPR;
      if (blur > 0.5) g.filter = `blur(${blur}px)`;
      cover(IMG[STILL[moving.from]].im, 1); cover(IMG[STILL[moving.to]].im, u);
      g.filter = 'none';
      if (u >= 1) arrive();
      dirty = true;
    } else {
      // standing still: a very slow lean in, capped
      const z = 1 + 0.028 * s5((t - stopT) / 14);
      if (Math.abs(z - cam.z) > 1e-5) { cam.z = z; dirty = true; }
      const im = IMG[STILL[stop]] && IMG[STILL[stop]].im;
      if (im && im.complete) cover(im, 1);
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
  // a home without photos: the plan around it, with its pin where it really is (white, like the chosen pin)
  function planCrop(ctx, img, w, h, num, k) {
    const p = HOMES[num].p, r = copri(ctx, img, w, h, [p[0] / W, p[1] / H, k]); if (!r) return;
    const [sx, sy, sw, sh, iw, ih] = r, x = (p[0] / W * iw - sx) * w / sw, y = (p[1] / H * ih - sy) * h / sh, R = Math.max(12, h * 0.075);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = R * 0.8; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - R * 0.32, y + R * 0.8); ctx.lineTo(x + R * 0.32, y + R * 0.8); ctx.lineTo(x, y + R * 1.42); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgb(12,13,17)'; ctx.font = `600 ${Math.round(R * 0.78)}px SFP, -apple-system, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(num), x, y + R * 0.04); ctx.restore();
  }
  const T_ = (en, it) => IT ? it : en;
  let rollPrev = '';
  function card(k, k2, n, t, d, btns, goNum) {
    $('ck').innerHTML = k; $('ck2').textContent = k2; const cn = $('cn');
    if (n !== rollPrev) { cn.innerHTML = n ? `<span class="roll">${n}</span>` : ''; rollPrev = n; }
    $('ct').textContent = t; $('cd').textContent = d;
    const m = $('cm'); m.classList.toggle('go', !!goNum); if (goNum) m.dataset.h = goNum; else delete m.dataset.h;
    $('cb').innerHTML = btns.map(([s, act, fill]) => `<button class="pill${fill ? ' fill' : ''}" data-act="${act}">${s}</button>`).join('');
  }
  function cardHome(num) {
    const h = HOMES[num];
    card(`<button data-act="list">← HOME LIST</button>`, 'HOME', String(num), h.nome, `${area(h.ft)} · Floor 5 · ${h.side}`,
      h.turn ? [['WALK INSIDE', 'walk:' + num, true], ['BOOK A CALL', 'book']] : [['DETAILS', 'det:' + num, true], ['BOOK A CALL', 'book']], num);
  }
  function cardRoof() {
    card(`<button data-act="back">← HOMES</button>`, 'ROOFTOP', '', 'Sky pool', `${area(15150)} · sky deck with pool`, [['STREET LEVEL', 'go:street', true], ['BOOK A CALL', 'book']]);
  }
  function stats() {
    $('st2').innerHTML = `${aN(15150)}<sup>${uS()}</sup>`; $('st3').innerHTML = `${aN(1582)}<sup>${uS()}</sup>`;
    for (const s of $('units').querySelectorAll('span')) s.classList.toggle('on', s.dataset.u === UNIT);
  }
  function ui(s) {
    show($('hero'), s === 'hero');
    show($('card'), (s === 'homes' || s === 'roof') && !panel);
    show($('levels'), s === 'homes' && !(panel && panel.side === 'r'));
    show($('stt'), s === 'street'); show($('arr'), s === 'street');
    show($('lbl'), false); show(hc, false); body.classList.remove('hot');
    for (const b of $('tabs').children) b.setAttribute('aria-current', String(b.dataset.go === s));
    pins(s);
    if (s === 'homes') cardHome(sel);
    if (s === 'roof') cardRoof();
    if (s === 'street') strada();
  }
  $('levels').innerHTML = LIVELLI.map(l => `<span${l === 'L5' ? ' class="on"' : ''}>${l}</span>`).join('');

  // pins
  function pins(s) {
    const box = $('pins'); box.innerHTML = '';
    if (s === 'homes') for (const n of NUMS) { const b = document.createElement('button'); b.className = 'pin' + (n === sel ? ' on' : ''); b.textContent = n; b.dataset.h = n; b.dataset.p = JSON.stringify(HOMES[n].p); b.setAttribute('aria-label', `Home ${n} · ${HOMES[n].nome}`); box.appendChild(b); }
    if (s === 'street') STRADA.forEach((q, i) => { const b = document.createElement('button'); b.className = 'pin st'; b.textContent = q.n; b.dataset.s = i; b.dataset.p = JSON.stringify(q.p); b.setAttribute('aria-label', q.nome); box.appendChild(b); });
    placePins();
  }
  function placePins() { for (const b of $('pins').children) { const [x, y] = toScreen(JSON.parse(b.dataset.p)); b.style.left = x + 'px'; b.style.top = y + 'px'; } }
  function setSel(num) {
    if (num === sel) return; sel = num;
    for (const b of document.querySelectorAll('.pin[data-h]')) b.classList.toggle('on', +b.dataset.h === num);
    if (stop === 'homes') cardHome(num);
  }

  // hover card next to a pin (the reel's: photo, «Home 504 · Corner residence», size and side, CLICK TO OPEN)
  let hcTok = 0, hcNum = null;
  async function hoverHome(num) {
    const tok = ++hcTok, h = HOMES[num]; hcNum = num;
    if (!num) { show(hc, false); return; }
    $('hct').textContent = `Home ${num} · ${h.nome}`; $('hcs').textContent = `${area(h.ft)} · ${h.side}`;
    $('hce').textContent = (touchy() ? 'TAP AGAIN TO OPEN' : 'CLICK TO OPEN') + (h.turn ? ' · 180° VIEW' : '');
    const cr = hcv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round((cr.width || 284) * d), hh = Math.round((cr.height || 190) * d);
    if (hcv.width !== w || hcv.height !== hh) { hcv.width = w; hcv.height = hh; }
    const im = await still(h.foto ? h.foto[0] : STILL.homes); if (tok !== hcTok) return;
    hg.clearRect(0, 0, w, hh); if (h.foto) copri(hg, im, w, hh, [0.5, 0.5, 1]); else planCrop(hg, im, w, hh, num, 0.2);
    const [px, py] = toScreen(h.p), r = hc.getBoundingClientRect(), cw = r.width || 300, ch = r.height || 290;
    const pr = (document.querySelector(`.pin[data-h="${num}"]`) || {}).offsetHeight || 52;
    let x = clamp(px - cw / 2, 12, VW - cw - 12), y = py + pr / 2 + 18;
    const c = $('card').classList.contains('off') ? null : $('card').getBoundingClientRect();
    const hitsCard = c && x < c.right && x + cw > c.left && y + ch > c.top;
    if (y + ch > VH - 12 || hitsCard) y = py - pr / 2 - 22 - ch;
    if (y < 10) y = py + pr / 2 + 18;
    hc.style.transform = `translate(${x}px,${y}px)`;
    show(hc, true);
  }

  // ------------------------------------------------------------------ the home panel (the reel's card with photo, facts, thumbnails) and the list
  const hp = $('hp'); let panel = null;
  const ICON180 = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" aria-hidden="true"><path d="M3.5 14a8.5 8.5 0 0 1 17 0"/><path d="M17 11.5l3.5 2.5 2-3.8"/><circle cx="12" cy="14" r="1.6" fill="#fff" stroke="none"/></svg>';
  function openPanel(num) {
    const h = HOMES[num]; setSel(num); hoverHome(null);
    const pw = Math.min(600, Math.max(360, innerWidth * 0.31)), [px] = toScreen(h.p);
    const side = PHONE ? (px < innerWidth * 0.55 ? 'r' : 'l') : (px < pw + 140 ? 'r' : 'l');
    panel = { mode: 'home', num, side, ph: 0 };
    hp.className = 'ui hp glass off' + (side === 'r' ? ' r' : '');
    hp.innerHTML = `<div class="media${h.turn ? ' turn' : ''}"${h.turn ? ` data-act="walk:${num}" role="button" aria-label="Walk inside"` : ''}>${h.foto ? `<img src="${DIR}${h.foto[0]}.webp" alt="${h.nome}">` : '<canvas></canvas>'}${h.turn ? `<span class="badge">${ICON180}180° VIEW</span>` : ''}</div>
      <button class="x" data-act="close" aria-label="Close">×</button>
      <div class="in"><div class="k">HOME ${num} · LEVEL 5</div><h3>${h.nome}</h3>
      <div class="facts"><div><small>SIZE</small><b>${area(h.ft)}</b></div><div><small>FACES</small><b>${h.side}</b></div><div><small>FLOOR</small><b>5</b></div>${h.bed ? `<div><small>BEDROOMS</small><b>${h.bed}</b></div>` : ''}</div>
      <div class="acts">${h.turn ? `<button class="pill fill" data-act="walk:${num}">WALK INSIDE</button><button class="pill" data-act="book">BOOK A CALL</button>` : '<button class="pill fill" data-act="book">BOOK A CALL</button>'}</div>
      ${h.foto && h.foto.length > 1 ? `<div class="thumbs">${h.foto.map((f, i) => `<button data-th="${i}"${i === 0 ? ' aria-current="true"' : ''} style="background-image:url(${DIR}${f}.webp)" aria-label="Photo ${i + 1}"></button>`).join('')}</div>` : ''}</div>`;
    if (!h.foto) still(STILL.homes).then(im => { const c = hp.querySelector('.media canvas'); if (!c) return; const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); planCrop(c.getContext('2d'), im, c.width, c.height, num, 0.3); });
    if (h.turn) turn(h.turn);
    hp.scrollTop = 0; requestAnimationFrame(() => show(hp, true));
    show($('card'), false); show($('levels'), side !== 'r');
  }
  function openList() {
    hoverHome(null);
    panel = { mode: 'list', side: 'l' };
    hp.className = 'ui hp glass off';
    hp.innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button><div class="in list"><div class="k">LEVEL 5 · 8 HOMES</div><h3>Home list</h3>
      ${NUMS.map(n => { const h = HOMES[n]; return `<button class="rowh" data-row="${n}"><b>${n}</b><span><b>${h.nome}</b><small>${area(h.ft)} · ${h.side}</small></span>${h.turn ? '<i>180°</i>' : '<i hidden></i>'}</button>`; }).join('')}</div>`;
    hp.scrollTop = 0; requestAnimationFrame(() => show(hp, true));
    show($('card'), false);
  }
  function thumb(i) {
    if (!panel || panel.mode !== 'home') return; const h = HOMES[panel.num]; if (!h.foto || i === panel.ph) return;
    panel.ph = i;
    const media = hp.querySelector('.media'), old = media.querySelector('img'), im = new Image();
    im.src = `${DIR}${h.foto[i]}.webp`; im.alt = h.nome; im.style.opacity = 0; media.insertBefore(im, old.nextSibling);
    im.decode().catch(() => {}).then(() => { requestAnimationFrame(() => { im.style.opacity = 1; }); setTimeout(() => old.remove(), 380); });
    for (const b of hp.querySelectorAll('.thumbs button')) b.setAttribute('aria-current', String(+b.dataset.th === i));
    media.classList.toggle('turn', i === 0); media.querySelector('.badge') && (media.querySelector('.badge').hidden = i !== 0);
    if (i === 0) media.dataset.act = 'walk:' + panel.num; else delete media.dataset.act;   // only the first photo is the start of the turn
  }
  function closePanel(quick) {
    if (!panel) return; panel = null; show(hp, false);
    for (const b of document.querySelectorAll('.pin.hv')) b.classList.remove('hv');
    if (stop === 'homes') { show($('card'), true); show($('levels'), true); cardHome(sel); }
    if (quick) hp.innerHTML = '';
  }

  // ------------------------------------------------------------------ street (the reel's cards and pins 1 2 3)
  function strada() {
    still(STILL.roof).then(im => {
      $('arr').innerHTML = STRADA.map((q, i) => {
        const bg = q.foto ? `background-image:url(${DIR}${q.foto}.webp)` : `background-image:url(${im.src});background-size:${100 / q.crop[2]}% auto;background-position:${(q.crop[0] - q.crop[2] / 2) / (1 - q.crop[2]) * 100}% ${(q.crop[1] - q.crop[2] / 2) / (1 - q.crop[2]) * 100}%`;
        return `<button class="glass" data-s="${i}"><i style="${bg}"></i><span><b>${q.nome}</b><span>${q.ft ? area(q.ft) : q.det}</span></span></button>`;
      }).join('');
    });
  }
  function streetHL(i) {
    for (const e of document.querySelectorAll('.arr [data-s]')) e.classList.toggle('on', e.dataset.s === String(i));
    for (const e of document.querySelectorAll('.pin.st')) e.classList.toggle('hv', e.dataset.s === String(i));
  }
  function streetAct(i) {
    const q = STRADA[i]; if (q.go) return go(q.go);
    openPhoto(q.foto, 'STREET LEVEL · MARINA WAVE', q.nome, q.ft ? area(q.ft) : q.det);
  }

  // ------------------------------------------------------------------ the room: the 180° turn you drag (and the street photos)
  const modal = $('modal'), view = $('view'), tv = $('tv'), tg = tv.getContext('2d');
  const M = { open: false, kind: null, num: null, T: null, v: 1, pos: 0, target: 0, drag: null, moved: false };
  function compass(p) {
    const a = (-90 - M.v * 180 * p) * Math.PI / 180, r = 36, c = 46, a0 = a - 35 * Math.PI / 180, a1 = a + 35 * Math.PI / 180;
    const P = an => `${(c + r * Math.cos(an)).toFixed(2)} ${(c + r * Math.sin(an)).toFixed(2)}`;
    $('cone').setAttribute('d', `M${c} ${c} L${P(a0)} A${r} ${r} 0 0 1 ${P(a1)} Z`);
    $('arc').setAttribute('d', `M${P(a0)} A${r} ${r} 0 0 1 ${P(a1)}`);
    $('deg').textContent = Math.round(180 * p) + '°';
  }
  function drawTurn() {
    const r = tv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w || !h) return;
    if (tv.width !== w || tv.height !== h) { tv.width = w; tv.height = h; }
    const T = M.T, k0 = Math.floor(M.pos), u = M.pos - k0, a = nearest(T, k0);
    if (a >= 0) {
      tg.globalAlpha = 1; tg.drawImage(T.im[a], 0, 0, w, h);
      if (a === k0 && u > 0.01 && k0 + 1 < NT && T.ok[k0 + 1]) { tg.globalAlpha = u; tg.drawImage(T.im[k0 + 1], 0, 0, w, h); tg.globalAlpha = 1; }
    }
    compass(M.pos / (NT - 1));
  }
  function turnLoop() {
    if (!M.open || M.kind !== 'turn') return;
    if (!M.drag) { const dd = M.target - M.pos; if (Math.abs(dd) > 0.002) M.pos += dd * 0.13; else M.pos = M.target; }
    drawTurn(); requestAnimationFrame(turnLoop);
  }
  let peekT = [];
  function openTurn(num) {
    const h = HOMES[num]; if (!h.turn) return;
    hoverHome(null); setSel(num);
    M.open = true; M.kind = 'turn'; M.num = num; M.v = h.v; M.pos = 0; M.target = 0; M.moved = false; M.drag = null; M.T = turn(h.turn);
    view.classList.remove('still'); $('still').hidden = true; tv.hidden = false; $('comp').hidden = false; $('hint').style.opacity = 1; compass(0);
    $('hint').innerHTML = `‹&nbsp;&nbsp;&nbsp;${touchy() ? T_('DRAG WITH YOUR FINGER TO LOOK AROUND', 'TRASCINA COL DITO PER GUARDARTI INTORNO') : T_('DRAG TO LOOK AROUND', 'TRASCINA PER GUARDARTI INTORNO')}&nbsp;&nbsp;&nbsp;›`;
    $('mk').textContent = `HOME ${num} · LEVEL 5`; $('mn').textContent = h.nome; $('md').textContent = `${area(h.ft)} · ${h.side}`;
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
    if (!M.drag) return; const r = view.getBoundingClientRect(), dx = e.clientX - M.drag.x;
    if (Math.abs(dx) > 3) { M.moved = true; $('hint').style.opacity = 0; }
    M.pos = clamp(M.drag.pos + M.v * dx / (0.42 * r.width) * (NT - 1), 0, NT - 1); M.target = M.pos;
  });
  const endDrag = () => { if (!M.drag) return; M.drag = null; view.classList.remove('drag'); M.target = Math.round(M.pos); };
  view.addEventListener('pointerup', endDrag); view.addEventListener('pointercancel', endDrag);
  $('x').addEventListener('click', () => closeModal());
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  // ------------------------------------------------------------------ the building on the facade: the reel's glass label
  function pickHero(x, y) {
    if (stop !== 'hero' || moving) return null;
    const p = toScene(x, y);
    if (dentroPoly(p, ROOF)) return 'roof';
    if (dentroPoly(p, FACADE)) return Math.abs(p[1] - L5(p[0])) < 34 ? 'l5' : 'fac';
    return null;
  }
  const LBL = { roof: ['Rooftop', 'Sky pool', 'go'], l5: ['Level 5', '8 homes', 'open'], fac: ['Homes', '56 homes on seven floors', 'pick'] };
  let heroK = null;
  function heroLabel(k, x, y) {
    heroK = k; body.classList.toggle('hot', !!k);
    if (!k) { show($('lbl'), false); return; }
    const [t, s, a] = LBL[k], tap = touchy();
    $('lbt').textContent = t; $('lbs').textContent = s;
    $('lbe').textContent = a === 'go' ? (tap ? 'TAP AGAIN TO GO UP' : 'CLICK TO GO UP') : a === 'open' ? (tap ? 'TAP AGAIN TO OPEN' : 'CLICK TO OPEN') : (tap ? 'TAP AGAIN TO PICK A HOME' : 'CLICK TO PICK A HOME');
    const l = $('lbl'), r = l.getBoundingClientRect();
    const lx = clamp(x - 20, 8, VW - (r.width || 200) - 8), ly = clamp(y - (r.height || 80) - 22, 8, VH - 90);
    l.style.transform = `translate(${lx}px,${ly}px)`; show(l, true);
  }
  const tip = $('tip'); let tipT = 0;
  const say = s => { tip.textContent = s; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(() => tip.classList.remove('on'), 2200); };
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const k = pickHero(e.clientX, e.clientY); heroLabel(k, e.clientX, e.clientY); } });
  cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') heroLabel(null); });
  cv.addEventListener('click', e => {
    if (stop === 'homes' && !moving) { if (panel) closePanel(); else { hoverHome(null); lastTap = null; } return; }
    const k = pickHero(e.clientX, e.clientY);
    if (!k) { if (lastTap) { lastTap = null; heroLabel(null); } return; }
    if (touchy()) {   // a finger: the first tap shows the label, the second goes
      if (lastTap !== k) { lastTap = k; heroLabel(k, e.clientX, e.clientY); say(IT ? 'Tocca di nuovo per entrare' : 'Tap again to go in'); return; }
      lastTap = null;
    }
    heroLabel(null); go(k === 'roof' ? 'roof' : 'homes');
  });

  // ------------------------------------------------------------------ buttons, pins, rows
  const WA = 'https://wa.me/393792220465?text=' + encodeURIComponent(IT ? 'Ciao! Ho appena provato Marina Wave in 3D sul vostro sito e ne vorrei uno così per il mio progetto.' : 'Hi! I just tried Marina Wave in 3D on your site and I’d love one like it for my project.');
  document.addEventListener('click', e => {
    const b = e.target.closest('button,[data-book],[data-act]'); if (!b) return;
    if (b.hasAttribute('data-book') || b.dataset.act === 'book') { window.open(WA, '_blank', 'noopener'); return; }
    const a = b.dataset.act;
    if (b.id === 'units') { UNIT = UNIT === 'ft' ? 'm' : 'ft'; refreshUnits(); return; }
    if (b.id === 'pick') return go('homes');
    if (b.parentElement && b.parentElement.id === 'tabs') return go(b.dataset.go);
    if (a && a.startsWith('go:')) return go(a.slice(3));
    if (a && a.startsWith('walk:')) return openTurn(+a.slice(5));
    if (a && a.startsWith('det:')) return openPanel(+a.slice(4));
    if (a === 'back') return BACK[stop] && go(BACK[stop]);
    if (a === 'building') return go('homes');
    if (a === 'list') return openList();
    if (a === 'close') return closePanel();
    if (b.id === 'cm' && b.dataset.h) return openPanel(+b.dataset.h);
    if (b.dataset.th != null && b.closest('.thumbs')) return thumb(+b.dataset.th);
    if (b.dataset.row) return openPanel(+b.dataset.row);
    if (b.dataset.h && b.classList.contains('pin')) {
      const n = +b.dataset.h;
      if (touchy()) {   // the first tap lights it and shows its card, the second opens it
        if (lastTap !== 'h' + n) { lastTap = 'h' + n; setSel(n); hoverHome(n); for (const p of document.querySelectorAll('.pin.hv')) p.classList.remove('hv'); b.classList.add('hv'); return; }
        lastTap = null;
      }
      return openPanel(n);
    }
    if (b.dataset.s != null) {
      const i = +b.dataset.s;
      if (touchy() && b.classList.contains('pin')) { if (lastTap !== 's' + i) { lastTap = 's' + i; streetHL(i); return; } lastTap = null; }
      return streetAct(i);
    }
  });
  // the number and the name of the card open the details
  $('cm').addEventListener('click', () => { if ($('cm').dataset.h) openPanel(+$('cm').dataset.h); });
  // the mouse on pins, rows and cards lights the matching things
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.pin[data-h],.rowh,.arr [data-s],.pin.st'); if (!r) return;
    if (r.dataset.h && !panel) { setSel(+r.dataset.h); hoverHome(+r.dataset.h); }
    if (r.dataset.row) { setSel(+r.dataset.row); for (const p of document.querySelectorAll('.pin[data-h]')) p.classList.toggle('hv', p.dataset.h === r.dataset.row); }
    if (r.dataset.s != null) streetHL(r.dataset.s);
  });
  document.addEventListener('pointerout', e => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest('.pin[data-h],.rowh,.arr [data-s],.pin.st'); if (!r || r.contains(e.relatedTarget)) return;
    if (r.dataset.h) hoverHome(null);
    if (r.dataset.row) for (const p of document.querySelectorAll('.pin.hv')) p.classList.remove('hv');
    if (r.dataset.s != null) streetHL(-1);
  });
  function refreshUnits() {
    stats();
    if (stop === 'homes') cardHome(sel); if (stop === 'roof') cardRoof(); if (stop === 'street') strada();
    if (panel && panel.mode === 'home') { const n = panel.num, ph = panel.ph; openPanel(n); if (ph) thumb(ph); }
    else if (panel && panel.mode === 'list') openList();
    if (hcNum) hoverHome(hcNum);
    if (M.open && M.kind === 'turn') $('md').textContent = `${area(HOMES[M.num].ft)} · ${HOMES[M.num].side}`;
  }
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (M.open) closeModal(); else if (panel) closePanel(); else if (BACK[stop]) go(BACK[stop]); }
    const st = (NT - 1) / 9;
    if (e.key === 'ArrowLeft' && M.open && M.kind === 'turn') { M.moved = true; M.target = clamp(Math.round(M.target - st * M.v), 0, NT - 1); }
    if (e.key === 'ArrowRight' && M.open && M.kind === 'turn') { M.moved = true; M.target = clamp(Math.round(M.target + st * M.v), 0, NT - 1); }
  });
  addEventListener('resize', () => { resize(); placePins(); if (hcNum) hoverHome(hcNum); });

  // ------------------------------------------------------------------ start
  resize(); stats();
  const veil = $('veil');
  const fail = setTimeout(() => veil.classList.add('fail'), 60000);
  Promise.all([
    still('F001'), Promise.race([clip('S1', true), nap(2500)]),   /* 9/12: on a slow line the scene opens anyway after 2.5 s; the first move keeps loading */
    document.fonts && document.fonts.load('500 13px SFP').catch(() => {}),
  ]).then(() => {
    clearTimeout(fail); $('pct').textContent = '100';
    setTimeout(() => veil.classList.add('gone'), 250);
    body.dataset.stop = 'hero'; ui('hero'); dirty = true;
    requestAnimationFrame(loop);
    // then the rest, in the order you meet it
    (async () => {
      still('F141'); await clip('S2').catch(() => {});
      for (const s of ['F262', 'F330', 'c504_sogg', 'c506_sogg']) still(s);
      await clip('S3').catch(() => {}); await clip('S1r').catch(() => {});
      await turn('504').p; await turn('506').p;
      for (const s of ['c506_camera', 'c506_cucina', 'n_lobby', 'marina']) still(s);
      for (const k of ['S2r', 'S3r']) await clip(k).catch(() => {});
    })();
  }, err => { console.error(err); veil.classList.add('fail'); });
  window.__marina = { go, openTurn, openPanel, get stop() { return stop; }, get moving() { return moving; }, get M() { return M; }, get sel() { return sel; }, get panel() { return panel; }, TURN, NT };
})();
