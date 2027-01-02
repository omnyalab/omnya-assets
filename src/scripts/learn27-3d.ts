// The desk of the Learn page (public/learn27). Its light is baked, so nothing is lit here: the camera moves along it with
// the page, the big book opens and the tower grows out of it, the playbooks slide into a row, one lifts and opens in your
// hand, the laptop opens as you come. It draws only while something moves, and draws less finely if the device is slow.
import { Color, Matrix4, NoToneMapping, PerspectiveCamera, Quaternion, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { world as makeWorld } from './learn27-mondo';
import { PLATE, type Frame } from './learn27';

export type Table = {
  /** Where things are in the page (measured once, not at every scroll). */
  layout(f: Frame): void;
  /** p: where the camera is along the desk; y: how far the page has scrolled; club: how far down the list of the courses. */
  go(p: number, y: number, club: number, now?: boolean): void;
  /** How much of the page one pixel of the hand on the phone is worth, to keep the list under the finger. */
  list(): number;
  pick(id: string | null): void;
  /** Ready and drawn. `at` tells how far the film of the opening has got, in seconds. */
  turn(): void;
  show(at: () => number): Promise<void>;
  plate(w: number, h: number, t: number): string;
  still(t: number): void;
  destroy(): void;
};
type Opt = { lang: 'en' | 'it'; reduced: boolean; badges: HTMLElement[]; onPick(id: string | null): void; onHand(k: 'turn' | 'touch', on: boolean): void; onPhone(k: 'down' | 'move' | 'up', dy: number): void; onLost(): void };

const IDS = ['white-to-real', 'reel', 'before-it-exists'] as const;
/** The opening, in seconds. At the first picture the book is already almost open and the tower is on its way up
    (from: how far they are, 0 to 1), then the last pages lie down and it stands. */
export const TIME = { book: 0.85, end: 1.5, from: { book: 0.735, tower: 0.13 } };
const D0 = 1.5; // the opening is always seen from the same place, so its film and the 3D are the same picture
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixLog = (a: number, b: number, t: number) => Math.exp(mix(Math.log(a), Math.log(b), t));
const smooth = (x: number) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const ease = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outQuart = (x: number) => 1 - Math.pow(1 - clamp(x), 4);
const inOut = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
/** Frame-rate independent ease towards a value. */
const damp = (a: number, b: number, k: number, dt: number) => mix(b, a, Math.exp(-k * dt));

export async function makeTable(canvas: HTMLCanvasElement, o: Opt): Promise<Table> {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = NoToneMapping;
  const scene = new Scene();
  const cam = new PerspectiveCamera(26, 1, 0.05, 12);
  const world = await makeWorld(o.lang);
  scene.add(world.root);
  gl.setClearColor(new Color(world.back), 1);

  /* ---- state ---- */
  let W = 1, H = 1, dead = false, raf = 0, last = 0, seen = true, ready = false;
  let F: Frame | null = null;
  let p = 0, pS = 0, pV = 0, y = 0, yS = 0; // pV: the camera has a weight, it leaves and arrives softly
  let t = o.reduced ? 99 : 0; // seconds of the opening
  let spin = 0, spinV = 0, drag = false;
  let picked: string | null = null;
  const held = Object.fromEntries(IDS.map((id) => [id, { t: 0, open: 0, hover: 0 }])) as Record<string, { t: number; open: number; hover: number }>;
  let hover: string | null = null, turned = false;
  let film = () => 0;
  let veil = 0, club = 0, clubS = 0, nod = -1, tug = false;
  let wave = -1; // the three books nod once, the first time you get to them

  /* ---- camera: each stop has a subject, a direction and the free part of the screen it must fill ---- */
  const TAN = Math.tan((26 * Math.PI) / 360);
  type Shot = { at: Vector3; dir: Vector3; dist: number; f: number; x: number; y: number };
  const way = (k: { az: number; el: number }) => new Vector3(Math.sin(k.az) * Math.cos(k.el), Math.sin(k.el), Math.cos(k.az) * Math.cos(k.el));
  let tall = false;
  const A: Shot = { at: new Vector3(), dir: new Vector3(), dist: 1, f: 1, x: 0, y: 0 };
  const B: Shot = { at: new Vector3(), dir: new Vector3(), dist: 1, f: 1, x: 0, y: 0 };
  const win = { x: 0, y: 0, w: 1, h: 1 }; // the free window over the books, for the one in the hand
  // the free window of each stop follows its card softly: a book that opens in the list never makes the camera jump
  const free = Array.from({ length: 5 }, () => ({ x: 0, y: 0, w: 1, h: 1 }));
  /** Fills a shot for the stop i as the page stands now. */
  const shoot = (i: number, s: Shot) => {
    const S = world.stops[i], k = tall ? S.m : S.d;
    s.at.copy(S.at); s.dir.copy(way(k));
    if (i === 0) {
      const b = F!.plate, K = tall ? PLATE.m : PLATE.d;
      s.dist = D0; s.f = (b.w / K.w) * D0;
      s.x = b.x + K.left * (b.w / K.w); s.y = b.y + K.up * (b.w / K.w);
      return;
    }
    const r = free[i];
    if (i === 1) Object.assign(win, r);
    s.f = H / 2 / TAN;
    s.dist = Math.max((k.h * s.f) / r.h, (k.w * s.f) / r.w);
    s.x = r.x + r.w / 2; s.y = r.y + r.h / 2;
  };
  const look = (a: Shot, b: Shot, f: number) => {
    at.lerpVectors(a.at, b.at, f);
    dir.lerpVectors(a.dir, b.dir, f).normalize();
    // between two stops the camera backs off and rises a little: you see the desk go by
    const arc = Math.sin(Math.PI * f);
    if (tall) { dir.y += 0.12 * arc; dir.normalize(); }
    const d = mixLog(a.dist, b.dist, f) * (1 + (tall ? 0.2 : 0.1) * arc), F_ = mixLog(a.f, b.f, f);
    cam.fov = (Math.atan(H / 2 / F_) * 360) / Math.PI;
    cam.position.copy(at).addScaledVector(dir, d);
    cam.lookAt(at);
    cam.setViewOffset(W, H, W / 2 - mix(a.x, b.x, f), H / 2 - mix(a.y, b.y, f), W, H);
    cam.updateMatrixWorld();
    world.follow(cam.position.x);
  };
  const at = new Vector3(), dir = new Vector3();
  const aim = () => {
    if (!F) return;
    const i = Math.min(3, Math.max(0, Math.floor(pS)));
    shoot(i, A); shoot(i + 1, B);
    look(A, B, clamp(pS - i));
  };

  /* ---- a book in the hand: in front of the camera, in the middle of the free space ---- */
  const q0 = new Quaternion(), q1 = new Quaternion(), v0 = new Vector3(), v1 = new Vector3(), qx = new Quaternion();
  const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
  const placeBooks = () => {
    const fov = Math.tan((cam.fov * Math.PI) / 360);
    world.books.forEach((b, i) => {
      const h = held[b.id];
      const t = inOut(h.t);
      b.place(o.reduced ? 1 : ease((pS - 0.18 - 0.1 * i) / (tall ? 0.62 : 0.56)));
      const nod = wave >= 0 ? Math.sin(Math.PI * clamp((wave - i * 0.16) / 0.62)) * 0.8 : 0;
      const up = Math.max(h.hover, nod);
      b.node.position.copy(b.pos);
      b.node.quaternion.copy(b.quat);
      b.node.scale.setScalar(1);
      b.node.position.y += 0.03 * up * (1 - t);
      if (up > 0) b.node.quaternion.multiply(qx.setFromAxisAngle(X, 0.09 * up * (1 - t)));
      if (t > 0) {
        // open, the book is twice as wide: it must fit the free part with air around
        const ratio = Math.max((b.h * 1.28) / win.h, (b.w * 2.3) / win.w);
        const far = (ratio * H) / (2 * fov);
        // never further than the table: if the space is small the book comes closer and shrinks the same amount
        const d = Math.min(far, B.dist * 0.62, A.at.x > 0.5 ? A.dist * 0.62 : 9);
        const k = d / far;
        const open = inOut(h.open);
        b.node.scale.setScalar(mix(1, k, t));
        v1.set(k * b.w * mix(-0.5, -0.04, open), 0, -d).applyQuaternion(cam.quaternion).add(cam.position);
        q1.copy(cam.quaternion).multiply(qx.setFromAxisAngle(Y, mix(-0.5, -0.16, open))).multiply(q0.setFromAxisAngle(X, -0.09)).multiply(b.face);
        b.node.position.lerpVectors(b.node.position, v1, t);
        // it leaves the table upwards first, then comes to you
        b.node.position.y += Math.sin(Math.PI * clamp(h.t)) * 0.07;
        b.node.quaternion.slerp(q1, smooth(clamp(h.t * 1.15 - 0.1)));
      }
      b.open(Math.max(inOut(h.open), 0.085 * up * (1 - t))); // a crack: it is a book, it opens
      b.air(t, up);
      b.node.renderOrder = h.t > 0.5 ? 5 : 0;
    });
  };

  /* ---- the small sign at the corner of each book ---- */
  const badges = () => {
    const on = ready && !picked && veil < 0.5 && Math.abs(pS - 1) < 0.16;
    world.books.forEach((b, i) => {
      const el = o.badges[i];
      if (!el) return;
      el.classList.toggle('is-on', on);
      el.classList.toggle('is-hot', hover === b.id);
      if (!on) return;
      b.node.updateMatrixWorld();
      v0.set(b.w * 0.87, 0.022, b.h * 0.4); b.node.localToWorld(v0).project(cam);
      el.style.transform = `translate3d(${((v0.x / 2 + 0.5) * W).toFixed(1)}px, ${((0.5 - v0.y / 2) * H).toFixed(1)}px, 0)`;
    });
  };

  /* ---- drawing, only when needed ---- */
  let q = 1, slow = 0, run = 0; // quality: it goes down by itself when the frames come late
  const ratio = () => Math.min(devicePixelRatio || 1, W < 900 ? 2 : 1.75) * q;
  const wake = () => { if (!raf && !dead && seen && !document.hidden) { last = performance.now(); run = 0; raf = requestAnimationFrame(tick); } };
  const tick = (now: number) => {
    raf = 0;
    const gap = now - last;
    const dt = clamp(gap / 1000, 0, 0.05);
    last = now;
    if (++run > 12 && gap < 250) {
      slow = mix(slow, gap, 0.08);
      if (slow > 21 && (ratio() > 1 || q >= 0.7)) { q *= 0.8; slow = 14; gl.setPixelRatio(Math.max(1, ratio())); }
    }
    let busy = false;
    const step = (v: number, to: number, k: number, eps = 0.0004) => {
      if (o.reduced || Math.abs(v - to) < eps) return to;
      busy = true;
      return damp(v, to, k, dt);
    };
    if (o.reduced || (Math.abs(p - pS) < 0.0004 && Math.abs(pV) < 0.002)) { pS = p; pV = 0; }
    else {
      const k = 7.2, n = Math.max(1, Math.ceil(dt / 0.009)), h = dt / n;
      for (let i = 0; i < n; i++) { pV += (k * k * (p - pS) - 2 * k * pV) * h; pS += pV * h; }
      busy = true;
    }
    if (F) free.forEach((r, i) => { for (const k of ['x', 'y', 'w', 'h'] as const) r[k] = step(r[k], F!.rects[i][k], 8, 0.3); });
    clubS = step(clubS, club, tug ? 40 : 16, 0.00005);
    yS = step(yS, y, 9, 0.3);
    if (t < TIME.end) { t = Math.max(t + dt, film()); busy = true; // never behind the film while one fades into the other
       if (t >= TIME.end && !turned) o.onHand('turn', true); }
    if (!drag && Math.abs(spinV) > 0.002) { spin += spinV * dt; spinV *= Math.exp(-2.6 * dt); busy = true; }
    for (const id of IDS) {
      const h = held[id];
      const on = picked === id;
      const go = (v: number, to: number, s: number) => { if (v === to) return v; if (o.reduced) return to; busy = true; return to > v ? Math.min(to, v + dt / s) : Math.max(to, v - dt / s); };
      h.t = on ? go(h.t, 1, 0.95) : h.open > 0.35 ? h.t : go(h.t, 0, 0.8);
      h.open = on ? (h.t > 0.6 ? go(h.open, 1, 1.05) : h.open) : go(h.open, 0, 0.55);
      h.hover = step(h.hover, hover === id && !picked ? 1 : 0, 11, 0.004);
    }
    veil = step(veil, picked ? 1 : 0, 5, 0.004);
    if (wave < 0 && wave > -2 && !o.reduced && pS > (tall ? 0.9 : 0.97) && pS < 1.2 && !picked) wave = 0;
    if (wave >= 0) { wave += dt; busy = true; if (wave > 1.1) wave = -2; }
    // the first time you get to the phone the list moves a little by itself: it can be scrolled
    if (nod < 0 && nod > -2 && !o.reduced && pS > 2.96) nod = club > 0.004 ? -2 : 0;
    if (nod >= 0) { nod += dt; busy = true; if (nod > 1.5 || club > 0.02) nod = -2; }
    draw();
    if (busy) raf = requestAnimationFrame(tick);
  };
  const pose = () => {
    world.book(t >= TIME.book ? 1 : mix(TIME.from.book, 0.885, 1 - Math.pow(1 - t / TIME.book, 1.7)));
    const g = mix(TIME.from.tower, 1, clamp(t / TIME.end));
    world.tower(g, spin + yS * (tall ? 0.0021 : 0.0012) - 1.1 * (1 - outQuart(g))); // it turns into place while it grows
  };
  /* ---- the lacquer: the room is drawn upside down first, the desk on top lets a little of it through ---- */
  const mir = new PerspectiveCamera(); mir.matrixAutoUpdate = mir.matrixWorldAutoUpdate = false;
  const UP = new Matrix4().makeScale(1, -1, 1);
  const paint = () => {
    mir.matrixWorld.multiplyMatrices(UP, cam.matrixWorld);
    mir.matrixWorldInverse.copy(mir.matrixWorld).invert();
    mir.projectionMatrix.copy(cam.projectionMatrix); mir.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    if (q < 0.7) { gl.autoClear = true; gl.render(scene, cam); return; } // slow device: only the plain shine of the lacquer
    world.mirror(true); gl.autoClear = true; gl.render(scene, mir);
    world.mirror(false); gl.autoClear = false; gl.clearDepth(); gl.render(scene, cam);
  };
  const draw = () => {
    if (!F) return;
    aim();
    pose();
    placeBooks();
    world.veil(veil);
    world.laptop(o.reduced ? 1 : ease((pS - 1.3) / 0.62));
    world.phone(clubS + (nod > 0 ? 0.085 * Math.pow(Math.sin(Math.PI * clamp(nod / 1.5)), 2) : 0));
    world.film(Math.abs(pS - 2) < 0.55 && seen && !document.hidden && !o.reduced, wakeDraw);
    paint();
    badges();
  };
  // a new frame of the lesson on the laptop: one picture, without waking the whole loop
  const wakeDraw = () => { if (!raf && !dead && seen && !document.hidden) paint(); };

  /* ---- the hand ---- */
  const zone = () => (pS < 0.5 ? 0 : pS < 1.5 ? 1 : pS < 2.5 ? 2 : pS < 3.5 ? 3 : 4);
  const ray = new Raycaster();
  const m2 = new Vector2();
  const hit = (e: PointerEvent): string | null => {
    const r = canvas.getBoundingClientRect();
    m2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, cam);
    const on = ray.intersectObjects(world.touch, true).find((x) => x.object.userData.id)?.object.userData.id as string | undefined;
    if (on || e.pointerType === 'mouse') return on ?? null;
    // a finger is less precise: a book counts also a little outside its edges
    for (const b of world.books) {
      const xs: number[] = [], ys: number[] = [];
      for (const [x, z] of [[0, -0.5], [1, -0.5], [0, 0.5], [1, 0.5]]) { v0.set(x * b.w, 0.02, z * b.h); b.node.localToWorld(v0).project(cam); xs.push((v0.x / 2 + 0.5) * r.width); ys.push((0.5 - v0.y / 2) * r.height); }
      const px = e.clientX - r.left, py = e.clientY - r.top;
      if (px > Math.min(...xs) - 6 && px < Math.max(...xs) + 6 && py > Math.min(...ys) - 24 && py < Math.max(...ys) + 28) return b.id;
    }
    return null;
  };
  const onGlass = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    m2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, cam);
    return ray.intersectObject(world.glass).length > 0;
  };
  /** Height of the glass on the screen, in pixels. */
  const tallGlass = () => {
    const b = world.glass.geometry.boundingBox!, ys: number[] = [];
    for (const x of [b.min.x, b.max.x]) for (const yy of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) ys.push((0.5 - v0.set(x, yy, z).applyMatrix4(world.glass.matrixWorld).project(cam).y / 2) * H);
    return Math.max(...ys) - Math.min(...ys);
  };
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  let sx = 0, sy = 0, lx = 0, lt = 0, down = false, moved = false;
  canvas.addEventListener('pointerdown', (e) => {
    // the phone: the mouse drags the list. A finger there scrolls the page, and the list goes with it
    tug = e.pointerType === 'mouse' && e.button === 0 && zone() === 3 && onGlass(e);
    if (tug) { canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-grab'); o.onPhone('down', 0); }
    down = true; moved = false; sx = lx = e.clientX; sy = e.clientY; lt = e.timeStamp; spinV = 0; }, opt);
  canvas.addEventListener('pointermove', (e) => {
    if (!down) {
      if (e.pointerType !== 'mouse') return;
      const id = zone() === 1 ? hit(e) : null;
      if (id !== hover) { hover = id; wake(); }
      canvas.classList.toggle('is-book', !!id);
      canvas.classList.toggle('is-still', !id && zone() > 0 && !(zone() === 3 && onGlass(e)));
      return;
    }
    if (tug) { o.onPhone('move', e.clientY - sy); return; }
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
    if (!moved) { moved = true; if (zone() === 0) { drag = true; if (!turned) { turned = true; o.onHand('turn', false); } canvas.setPointerCapture(e.pointerId); canvas.classList.add('is-grab'); } }
    if (!drag) return;
    const dx = e.clientX - lx;
    spin += dx * 0.0085;
    const dtt = Math.max(8, e.timeStamp - lt) / 1000;
    spinV = mix(spinV, (dx * 0.0085) / dtt, 0.35);
    lx = e.clientX; lt = e.timeStamp;
    wake();
  }, opt);
  /** A quarter of a turn, slowing down by itself: another touch while it turns adds to it. */
  const quarter = () => { spinV = Math.min(9, Math.max(0, spinV) + (Math.PI / 2) * 2.6); wake(); };
  const up = (e: PointerEvent) => {
    if (tug) { tug = down = false; canvas.classList.remove('is-grab'); o.onPhone('up', 0); return; }
    if (down && !moved && e.type === 'pointerup') {
      const id = zone() === 1 ? hit(e) : null;
      if (picked) { if (id !== picked) o.onPick(id); } else if (id) o.onPick(id);
      else if (zone() === 0) quarter(); // a touch on the tower turns it, no dragging needed (Nico, 2/1/2027)
    }
    if (drag && e.timeStamp - lt > 90) spinV = 0;
    down = drag = false;
    canvas.classList.remove('is-grab');
    wake();
  };
  canvas.addEventListener('pointerup', up, opt);
  canvas.addEventListener('pointercancel', up, opt);
  canvas.addEventListener('pointerleave', () => { if (hover) { hover = null; wake(); } }, opt);
  o.badges.forEach((el, i) => {
    el.addEventListener('click', () => o.onPick(IDS[i]), opt);
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = IDS[i]; wake(); } }, opt);
  });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!dead) o.onLost(); }, opt);
  document.addEventListener('visibilitychange', () => { if (document.hidden) world.film(false, wakeDraw); wake(); }, opt);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) world.film(false, wakeDraw); wake(); });
  io.observe(canvas);

  const size = () => {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    tall = W < 900;
    gl.setPixelRatio(Math.max(1, ratio()));
    gl.setSize(W, H, false);
    cam.aspect = W / H;
  };
  size();

  return {
    layout(f) {
      const fresh = !F || !ready || canvas.clientWidth !== W || canvas.clientHeight !== H;
      if (canvas.clientWidth !== W || canvas.clientHeight !== H) size();
      F = f;
      if (fresh || o.reduced) free.forEach((r, i) => Object.assign(r, f.rects[i]));
      if (ready) wake();
    },
    go(v, n, c, now) { p = v; y = n; club = c; if (now || o.reduced) { pS = v; pV = 0; yS = n; clubS = c; } if (ready) wake(); },
    list: () => tallGlass() * (world.list() - 1),
    pick(id) { picked = id; hover = null; if (id && wave >= 0) wave = -2; canvas.classList.remove('is-book'); if (id) world.fetchPages(id, wake); wake(); },
    async show(f) {
      film = f;
      // everything goes to the card before it is seen: nothing stutters on the way
      aim(); pose();
      await gl.compileAsync(scene, cam);
      world.warm(gl);
      if (dead) return;
      // who arrives further down finds the tower already standing
      t = o.reduced || pS > 0.6 ? 99 : Math.max(t, film());
      draw();
      ready = true;
      wake();
      // covers at full size, laptop and phone: at the first sign of life, well before you get to them
      if (pS > 0.2 || y > 10) world.rest(wake);
      else for (const e of ['scroll', 'pointermove', 'pointerdown', 'keydown']) addEventListener(e, () => world.rest(wake), { ...opt, once: true, passive: true });
      if (t >= TIME.end) o.onHand('turn', true);
    },
    turn: () => quarter(),
    still(s) { t = s; draw(); },
    // one frame of the film of the opening, framed like its plate (only used to make the film)
    plate(w, h, s) {
      const K = tall ? PLATE.m : PLATE.d, keep = { W, H, F };
      W = w; H = h;
      gl.setPixelRatio(1); gl.setSize(w, h, false); cam.aspect = w / h;
      F = { ...keep.F!, plate: { x: 0, y: 0, w, h: (w * K.h) / K.w } };
      pS = 0; y = yS = 0; t = s;
      shoot(0, A); look(A, A, 0); pose(); placeBooks(); paint();
      const url = canvas.toDataURL('image/png');
      ({ W, H, F } = keep); size();
      return url;
    },
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      ac.abort();
      io.disconnect();
      o.badges.forEach((el) => el.classList.remove('is-on'));
      world.dispose();
      gl.dispose();
      gl.forceContextLoss();
    },
  };
}
