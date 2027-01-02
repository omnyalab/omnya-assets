// Studio from the floor plan (1/1/2027). Everything you see is a function of one number, x: how far the page is scrolled,
// in steps. 0 plan, 1 rough 3D, 2 the client's note, 3 photos, 4 film, 5 interactive 3D, 6 the sea and the contacts.
// Only the film runs on its own clock. Light and materials are baked, so a surface is one lookup; it draws only when needed.
import { Color, DoubleSide, EdgesGeometry, Group, LinearFilter, LinearMipmapLinearFilter, LineBasicMaterial, LineSegments, Box3, Mesh, MeshBasicMaterial, NoColorSpace, Object3D, PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, ShaderMaterial, Texture, Vector3, Matrix4, VideoTexture, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { onDestroy } from './anim';
import { lenis, reduced } from './core';

type R4 = { x: number; y: number; w: number; h: number };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, out = (a: number, b: number, x: number) => 1 - Math.pow(1 - clamp((x - a) / (b - a)), 3);
const mixR = (a: R4, b: R4, t: number): R4 => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
const LEN = [1.15, 1.42, 1.3, 1.45, 1.42, 5]; // screens of scroll for each step
const VERT = /* glsl */ `varying vec2 vUv; varying vec3 vW;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = /* glsl */ `precision highp float; uniform sampler2D tA, tFine; uniform float uW, uD, uFine, uNear, uAlpha; varying vec2 vUv; varying vec3 vW;
void main(){
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))), m = abs(n);
  // the rough 3D: plain grey, one tone per face, as a model is before materials
  float g = m.y * .97 + m.z * .8 + m.x * .68; g /= (m.x + m.y + m.z); vec3 raw = vec3(.905, .9, .885) * g;
  vec3 c = texture2D(tA, vUv).rgb;
  #ifdef CLOTH
    vec2 f = m.x > m.y && m.x > m.z ? vW.zy : m.y > m.z ? vW.xz : vW.xy; c *= mix(vec3(1.), pow(2. * texture2D(tFine, f / uFine).rgb, vec3(.4545)), uNear);
  #endif
  #ifdef GRAIN
    c *= mix(vec3(1.), pow(2. * texture2D(tFine, vec2(vW.x, -vW.z) / uFine).rgb, vec3(.4545)), uNear); c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), .14);
  #endif
  #ifdef STONE
    c *= mix(vec3(1.), pow(2. * texture2D(tFine, (vW.xy + vec2(0., .3)) / uFine).rgb, vec3(.4545)), uNear);
  #endif
  c = mix(c, pow(c, vec3(.94)) * vec3(.965, 1.015, 1.11), uD);
  float d = vW.x + vW.z * .35 - uW, k = smoothstep(.35, -.35, d);
  gl_FragColor = vec4(mix(raw, c, k) + vec3(1., .86, .66) * exp(-d * d * 9.) * .3, uAlpha);
}`;
const PIC = /* glsl */ `precision highp float; uniform sampler2D tA, tB; uniform float uD; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(texture2D(tA, vUv).rgb, texture2D(tB, vUv).rgb, uD), 1.); }`;

class House {
  scene = new Scene(); cam = new PerspectiveCamera(40, 1, 0.05, 400); gl: WebGLRenderer; path: any[] = []; ready = false; skin = false; onready?: () => void;
  U = { uW: { value: -30 }, uD: { value: 0 }, uNear: { value: 0 } }; items: { g: Group; lay: string; o: number }[] = []; walls: Group[] = []; floors: ShaderMaterial[] = []; inner: Object3D[] = []; edges = new LineBasicMaterial({ color: new Color(0x2b2824), transparent: true, opacity: 0.42, depthWrite: false }); glass: Object3D[] = []; shade?: Mesh; tv?: HTMLVideoElement; screen?: ShaderMaterial;
  constructor(public canvas: HTMLCanvasElement, public dir: string, public small: boolean, public kick: () => void) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.gl.setClearAlpha(0);
  }
  async tex(name: string, tile = false) {
    const r = await fetch(`${this.dir}${name}.webp`); if (!r.ok) throw new Error(name);
    const t = new Texture((await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })) as any);
    t.flipY = false; t.colorSpace = NoColorSpace; t.anisotropy = 8; t.minFilter = LinearMipmapLinearFilter; if (tile) t.wrapS = t.wrapT = RepeatWrapping; t.needsUpdate = true; this.gl.initTexture(t); return t;
  }
  async load() {
    const early = (window as any).__spq as Record<string, Promise<Response | undefined>> | undefined; // already on their way since the top of the page (astro.config, scriptsAtOnce): a link preload is downloaded twice by Safari
    const get = async (f: string) => { let r = await early?.[f]; if (early) delete early[f]; if (!r?.ok || r.bodyUsed) r = await fetch(this.dir + f); if (!r.ok) throw new Error(f); return r; };
    const [b, j] = await Promise.all([get('stanza.glb').then((r) => r.arrayBuffer()), get('stanza.json').then((r) => r.json())]);
    // the light of the rooms downloads while the model is being read
    const skins: Record<string, Promise<Texture>> = {}; new Set<string>(Object.values(j.zone)).forEach((z) => { (skins[z] = this.tex(`z-${z}-A-rovere-sera${this.small ? '-m' : ''}`)).catch(() => {}); });
    const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder as any).parseAsync(b, this.dir);
    this.path = j.giro.A; const grey = new Texture(); const maps: Record<string, { value: Texture }> = {}, fine: Record<string, { value: Texture }> = {}; const order: string[] = j.ordine_arrivo;
    const mat = (name: string, parent: string) => {
      const z = j.zone[name] || j.zone[parent] || 'salotto', d: any = Object.values(j.dettagli).find((q: any) => q.nodi.includes(name) || q.nodi.includes(parent)), file = d?.file.replace('{materiale}', 'rovere').replace('.webp', ''); maps[z] ||= { value: grey };
      if (file) fine[file] ||= { value: grey };
      return new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, defines: d ? { [d.piano === 'stoffa' ? 'CLOTH' : d.piano === 'parete' ? 'STONE' : 'GRAIN']: '' } : {}, uniforms: { ...this.U, tA: maps[z], tFine: fine[file] || { value: grey }, uFine: { value: typeof d?.metri === 'number' ? d.metri : 3 }, uAlpha: { value: 1 } } });
    };
    const nodes: Object3D[] = [], open = (o: Object3D) => { if (!(o as Mesh).isMesh && o.children.length && (o === g.scene || /^(fissi|mobili|casa|scena|stanza|muri$|pavimento$)/i.test(o.name))) [...o.children].forEach(open); else if (o !== g.scene) nodes.push(o); };
    this.scene.add(g.scene); g.scene.updateMatrixWorld(true); open(g.scene);
    const sea = new ShaderMaterial({ vertexShader: VERT.replace('}', 'if (uv.y < .0005) { vUv.y = -1.1; gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0., 1.2, 0.), 1.); } gl_Position.z = gl_Position.w * .99999; }'), fragmentShader: PIC, side: DoubleSide, depthWrite: false, uniforms: { tA: { value: grey }, tB: { value: grey }, uD: this.U.uD } });
    const tv = (this.screen = new ShaderMaterial({ vertexShader: VERT, fragmentShader: 'precision highp float; uniform sampler2D tA; uniform float uA; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tA, vUv).rgb, uA); }', side: DoubleSide, transparent: true, uniforms: { tA: { value: grey }, uA: { value: 0 } } }));
    for (const o of nodes) {
      const n = o.name, ms: Mesh[] = []; o.traverse((c) => { if ((c as Mesh).isMesh) ms.push(c as Mesh); });
      if (/^(ombra|ritratto|cornice)/.test(n)) { o.visible = false; continue; }
      if (/^mare/.test(n)) { ms.forEach((q) => { q.material = sea; q.renderOrder = -5; q.frustumCulled = false; }); this.inner.push(o); continue; }
      if (/^schermo/.test(n)) { ms.forEach((q) => (q.material = tv)); this.inner.push(o); continue; }
      if (/^vetri/.test(n)) { ms.forEach((q) => { q.material = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false }); q.renderOrder = 5; }); this.glass.push(o); continue; }
      const m = mat(n, o.parent?.name || ''); ms.forEach((q) => (q.material = m));
      if (/^(soffitto|muro_davanti)/.test(n)) { this.inner.push(o); continue; }
      const floor = /^(pavimento|soletta)/.test(n);
      if (!/^(ulivo|f_pianta|f_terrazza)/.test(n) && !floor) ms.forEach((q) => { const e = new LineSegments(new EdgesGeometry(q.geometry, 32), this.edges); e.renderOrder = 3; q.add(e); });
      if (floor) { m.transparent = true; ms.forEach((q) => (q.renderOrder = -1)); this.floors.push(m); continue; }
      const b = new Box3().setFromObject(o), c = b.getCenter(new Vector3()); c.y = 0; const w = new Group(); w.position.copy(c); this.scene.add(w); w.updateMatrixWorld(true); w.attach(o);
      if (/^(muri|infissi|f_tende|parapetto)/.test(n)) this.walls.push(w);
      else this.items.push({ g: w, lay: /^m([AB])_/.exec(n)?.[1] || '', o: /^m[AB]_/.test(n) ? 16 + ['tappeto', 'divano', 'tavolino', 'poltrona1', 'poltrona2', 'lampada'].indexOf(n.slice(3)) : Math.max(0, order.indexOf(n)) });
    }
    (['A', 'B'] as const).forEach((l) => { const q = this.items.filter((i) => l === 'A' ? i.lay !== 'B' : i.lay === 'B').sort((a, b) => a.o - b.o); q.forEach((i, k) => (i.o = l === 'A' ? k / q.length : 0.62 + 0.38 * (k / q.length))); });
    this.tex('ombra').then((t) => { const p = (this.shade = new Mesh(new PlaneGeometry(20, 14).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }))); p.position.y = -0.252; p.renderOrder = -2; t.flipY = true; this.scene.add(p); this.kick(); }).catch(() => {});
    this.ready = true; this.onready?.(); this.kick();
    await Promise.all(Object.keys(maps).map(async (z) => { maps[z].value = await (skins[z] ||= this.tex(`z-${z}-A-rovere-sera${this.small ? '-m' : ''}`)); }));
    this.skin = true; this.gl.compile(this.scene, this.cam); this.kick(); // the shaders of the rooms are ready before you get there
    await Promise.all([this.tex('mare-sera').then((t) => (sea.uniforms.tA.value = t)), this.tex('mare-giorno').then((t) => (sea.uniforms.tB.value = t)), this.tex('tv').then((t) => (tv.uniforms.tA.value = t)), ...Object.keys(fine).map((f) => this.tex(f, true).then((t) => (fine[f].value = t)))]);
    this.U.uNear.value = 1; this.kick();
    const v = (this.tv = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none', src: `${this.dir}tv.mp4` }));
    v.addEventListener('playing', () => { const t = new VideoTexture(v); t.flipY = false; t.colorSpace = NoColorSpace; t.minFilter = LinearFilter; tv.uniforms.tA.value = t; }, { once: true });
  }
  at(t: number) { const P = this.path; if (P.length < 2) return { p: new Vector3(-2.05, 1.56, 2.95), l: new Vector3(-4.2, 1.14, 0.92), f: 50, m: 70 }; /* not loaded yet */ let i = 0; while (i < P.length - 2 && P[i + 1].t < t) i++; const a = P[i], b = P[i + 1], k = clamp((t - a.t) / (b.t - a.t || 1)), L = (q: 'posizione' | 'guarda') => new Vector3().fromArray(a[q]).lerp(new Vector3().fromArray(b[q]), k); return { p: L('posizione'), l: L('guarda'), f: mix(a.fov, b.fov, k), m: mix(a.fov_m, b.fov_m, k) }; }
  /** How far the walk has gone at t, where one is 80 cm or 14 degrees: from the tv to the terrace there are few steps but half a
   *  turn, and by distance alone it flew past (Nico, 2/1/2027). near() is the way back. */
  steps: number[] = [];
  far(t: number) { if (!this.steps.length && this.path.length > 1) { let a = this.at(0), n = 0; const yaw = (q: typeof a) => Math.atan2(q.l.x - q.p.x, q.l.z - q.p.z); for (let i = 0; i <= 400; i++) { const b = this.at(i / 400), d = Math.abs(Math.atan2(Math.sin(yaw(b) - yaw(a)), Math.cos(yaw(b) - yaw(a)))); n += b.p.distanceTo(a.p) / 0.8 + d / 0.24 + 0.0005; this.steps.push(n); a = b; } } const q = clamp(t) * 400, i = Math.min(399, Math.floor(q)); return this.steps.length ? mix(this.steps[i], this.steps[i + 1], q - i) : t; }
  near(u: number) { const S = this.steps; if (!S.length) return u; let a = 0, b = 400; while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= u) a = m; else b = m; } return (a + clamp((u - S[a]) / (S[b] - S[a] || 1))) / 400; }
  destroy() { this.tv?.pause(); this.gl.dispose(); this.scene.traverse((o) => { (o as Mesh).geometry?.dispose?.(); }); }
}

const OFF = [[1.24, 1.5], [3.19, 3.34], [3.98, 4.16], [4.94, 5.1]]; // the room is changing side: the words leave, and come back in the other corner
// the film is one walk along the same line as the interactive 3D, so the 3D starts from the very frame the film has reached
const OLIVE = 0.662; // from here on, where the olive tree shows up, nobody scrolls any more: it walks out to the terrace and the contacts come (Nico, 2/1/2027)
const TV = 0.592, PACE = 4; // where you stand in front of the tv, and the fastest you ever walk or turn (House.far)
const FILM = [0.327, 0.6], DUR = 13, END = 0.7797, morning = (t: number) => 1 - sm(0.38, 0.7, t);
// phones: one swipe is one step, and the animation runs by itself at its own pace up to the next stop. So it never depends on
// how long the swipe is or how often the phone tells us it scrolled. WAIT: what has to be loaded before going further
// The last one goes from the living room out to the terrace and, there, the way to contact us comes by itself (Nico, 2/1/2027)
// The second one waits for the materials on the 3D (x 2.78 to 3.16), before the photos (Nico: «nel 3D ci saranno già tutte le texture»)
const STOP = [0, 1.2, 3.17, 3.85, 4.6, 5.14, 5.52, 6], TIME = [1.8, 3.9, 1.9, 1.4, 1.2, 2, 5.4];
const DOLL = { p: new Vector3(10.868, 16.201, 23.306), l: new Vector3(0, 0.75, 0), f: 20 }, TOP = { p: new Vector3(0, 34, 0.3), l: new Vector3(0, 0, 0), f: 18 };

function init() {
  const root = document.querySelector<HTMLElement>('[data-sp]'); if (!root || root.dataset.on) return; root.dataset.on = '1';
  // it always starts from the plan, also coming back with the arrow of the browser (Nico, 2/1/2027)
  if (!location.hash) { if (lenis) lenis.scrollTo(0, { immediate: true, force: true }); scrollTo({ top: 0, behavior: 'instant' }); }
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!, $$ = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const ac = new AbortController(), opt = { signal: ac.signal };
  const dia = document.querySelector<HTMLDialogElement>('[data-sp-dialog]')!; $$('[data-sp-open-sheet]').forEach((b) => b.addEventListener('click', () => { dia.showModal(); lenis?.stop(); }, opt)); dia.addEventListener('close', () => lenis?.start(), opt); dia.addEventListener('click', (e) => { if (e.target === dia || (e.target as Element).closest('[data-sp-close]')) dia.close(); }, opt);
  onDestroy(() => ac.abort());
  const flat = () => { root.classList.remove('is-live'); root.style.height = ''; };
  if (reduced) return flat();
  root.classList.add('is-live'); // coming back to this page the small script inside it does not run again
  const scene = $('[data-sp-scene]'), view = $('[data-sp-view]'), plan = $('[data-sp-plan]').firstElementChild as SVGElement, layer = $('[data-sp-layer]'), room = $('[data-sp-room]'), phs = $$('[data-sp-ph]'), note = $('[data-sp-note]'), time = $('[data-sp-time]'), says = $$('[data-sp-say]'), cellE = $$('[data-sp-cell]'), drag = $('[data-sp-drag]'), logo = $('[data-sp-logo]'), cue = $('[data-sp-cue]'), rooms = $$('[data-sp-rooms] button'), openH = $('[data-sp-open]'), end = $('[data-sp-end]');
  const phone = () => innerWidth < 900; let raf = 0, dead = false, W = 0, H = 0, V = 0, T: number[] = [], top0 = 0, x = -1, seen = true, last = 0, film = 0, play = false, from = FILM[0], pt = FILM[0], was = 0; let Q: R4 = { x: 0, y: 0, w: 1, h: 1 }, RQ: R4[] = [Q, Q, Q, Q, Q], F = Q, cells: R4[] = [];
  let ratio = 2, slow = 16, cut = 0, prev = 0; let house: House; const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  try { house = new House($('[data-sp-canvas]'), root.dataset.dir!, phone(), kick); } catch { return flat(); }
  house.onready = () => phs.forEach((e) => { (e as HTMLImageElement).src = `${e.dataset.f}${phone() ? '-m' : ''}.webp`; }); // the three photos come after the model, they are three steps away
  let cur = 0, s = 0, sv = 0, lastRaw = 0, roam: number | null = null;
  const along = (q: number) => { const i = Math.min(STOP.length - 2, Math.max(0, Math.floor(q))); return mix(STOP[i], STOP[i + 1], q - i); }, back = (k: number) => { let i = 0; while (i < STOP.length - 2 && k >= STOP[i + 1]) i++; return i + (k - STOP[i]) / (STOP[i + 1] - STOP[i]); };
  const step = () => { // the stop this swipe asks for: it answers as soon as the finger has moved a little
    const raw = clamp((scrollY - top0) / V, 0, STOP.length - 1), was = cur;
    if (raw > lastRaw) cur = Math.max(cur, Math.ceil(raw - 0.1)); else if (raw < lastRaw) cur = Math.min(cur, Math.floor(raw + (cur === STOP.length - 1 ? 0.5 : 0.1))); // the last page does not run away at the first touch
    lastRaw = raw; if (cur !== was) { roam = null; aim = -1; }
  };
  const run = (dt: number) => {
    const max = !house.ready ? 0.16 : !house.skin ? back(2.66) : 9, to = Math.min(cur, max), d = to - s, ad = Math.abs(d), v0 = 1.3 / TIME[Math.min(TIME.length - 1, Math.max(0, Math.floor(d > 0 ? s : s - 0.0001)))], vm = v0 * (1 + Math.max(0, ad - 1) * 1.5);
    const tv = Math.sign(d) * Math.min(vm, Math.sqrt(3.4 * v0 * ad)); sv += (tv - sv) * (1 - Math.exp(-dt * 8)); s += sv * dt; if (ad < 0.0015 && Math.abs(sv) < 0.02) { s = to; sv = 0; }
    return along(s);
  };
  const scrollOf = (k: number) => { if (phone()) return top0 + Math.round(back(k)) * V; const i = Math.min(LEN.length - 1, Math.floor(k)); return top0 + T[i] + (k - i) * LEN[i] * V; }, want = () => { const y = scrollY - top0; let i = 0; while (i < LEN.length - 1 && y >= T[i + 1]) i++; return clamp(i + (y - T[i]) / (LEN[i] * V), 0, 6); };
  const size = () => {
    const keep = x; V = layer.clientHeight; T = []; const stops = phone(); LEN.reduce((a, l) => (T.push(a * V), a + l), 0); root.style.height = stops ? '' : `${(LEN.reduce((a, b) => a + b, 0) + 1) * V}px`; root.classList.toggle('is-steps', stops); top0 = root.getBoundingClientRect().top + scrollY;
    const s = scene.getBoundingClientRect(); W = s.width; H = s.height; house.gl.setPixelRatio(Math.min(devicePixelRatio, phone() ? ratio : 1.75)); house.gl.setSize(W, H, false);
    const L = layer.getBoundingClientRect(), of = (at: string) => { const was = root.dataset.at; root.dataset.at = at; const r = room.getBoundingClientRect(); root.dataset.at = was; return { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height }; }; RQ = ['0', '1', '2', '3', '4'].map(of);
    // phones: the plan stands in the middle of the free space, between the words and the scroll line (Nico, 1/1/2027)
    if (phone()) { const b = openH.offsetTop + openH.offsetHeight + (innerHeight < 660 ? 14 : 30), c = cue.offsetTop - (innerHeight < 660 ? 12 : 22); if (c - b > 70) RQ[0] = { x: 2, y: b, w: W - 4, h: c - b }; } F = RQ[4]; const was = root.dataset.at; root.dataset.at = '3'; cells = cellE.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height }; }); root.dataset.at = was; x = keep; rooms.length; kick();
  };
  const put = (i: number) => { const s = String(i); if (root.dataset.at === s) return; root.dataset.at = s;  };
  /* ---- looking around, in the interactive part ---- */
  let wv = 0, yaw = 0, pit = 0, vy = 0, vp = 0, held: [number, number] | null = null, used = false; layer.addEventListener('pointerdown', (e) => { if (x < 5.05 || x > 5.97 || (e.target as Element).closest('button,a')) return; held = [e.clientX, e.clientY]; layer.setPointerCapture(e.pointerId); layer.classList.add('is-held'); }, opt);
  layer.addEventListener('pointermove', (e) => { if (!held) return; const k = (phone() ? 2.3 : 1.35) / W; vy += (e.clientX - held[0]) * k; vp = clamp(vp + (e.clientY - held[1]) * k * 0.7, -0.5, 0.5); held = [e.clientX, e.clientY]; if (!used) { used = true; drag.classList.add('is-used'); } kick(); }, opt); (['pointerup', 'pointercancel'] as const).forEach((n) => layer.addEventListener(n, () => { held = null; layer.classList.remove('is-held'); }, opt));
  let y0 = scrollY, dir = 1, auto = false, aim = -1, holdY = -1, holdT = 0; const dusk = $('[data-sp-dusk]'); // aim: the room just pressed, lit at once
  const v3 = new Vector3(), v4 = new Vector3(), px = (p: number[]) => { v3.fromArray(p).project(house.cam); return [(v3.x * 0.5 + 0.5) * W, (-v3.y * 0.5 + 0.5) * H]; };
  const frame = (now: number) => {
    raf = 0; if (dead || V < 2 || W < 2) return; /* the page is still behind the curtain: size() calls back */ const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; const steps = phone(); let g: number;
    if (steps) { if (!(x >= 0)) { sv = 0; cur = Math.round(clamp((scrollY - top0) / V, 0, STOP.length - 1)); s = cur; lastRaw = cur; x = along(s); } step(); x = run(dt); g = s === Math.min(cur, 9) ? x : x + 1; }
    else { g = want(); if (!(x >= 0)) x = g; x += (g - x) * (1 - Math.exp(-dt * 9)); if (Math.abs(g - x) < 0.0004) x = g; }
    // a phone that cannot keep up gets a slightly lighter picture, never a slower one
    if (steps && (g !== x || play)) { const ms = now - prev; if (ms < 120) { slow += (ms - slow) * 0.06; if (slow > 21 && ratio > 1.2 && now - cut > 900) { ratio -= 0.25; cut = now; slow = 16; house.gl.setPixelRatio(Math.min(devicePixelRatio, ratio)); house.gl.setSize(W, H, false); } } } prev = now;
    const ins = x > 4.3, small = phone(), h = house; if (scrollY > y0 + 0.5) dir = 1; else if (scrollY < y0 - 0.5) { dir = -1; auto = false; } if (holdY >= 0) { if (now > holdT) holdY = -1; else if (Math.abs(scrollY - holdY) > 2) scrollTo({ top: holdY, behavior: 'instant' }); } const fine = (x > 5.87 || auto) && Math.abs(pt - END) < 0.02; put(x < 0.45 ? 0 : x < 1.45 ? 1 : x < 3.26 ? 2 : x < 4.1 ? 3 : x < 5.08 ? 4 : !fine ? 5 : 6);
    says.forEach((e) => e.classList.toggle('is-on', e.dataset.spSay === root.dataset.at && !OFF.some((o) => x > o[0] && x < o[1])));
    openH.style.setProperty('--o', String(1 - sm(0.12, 0.4, x))); openH.style.setProperty('--y', `${-sm(0.05, 0.45, x) * 70}px`); openH.classList.toggle('is-away', x > 0.41); cueAt(auto || (steps ? Math.abs(cur - s) > 0.25 || drift : Math.abs(g - x) > 0.02 || drift)); end.classList.toggle('is-on', fine); if (fine === dusk.hasAttribute('data-header-off')) { dusk.toggleAttribute('data-header-off', !fine); dispatchEvent(new Event('om:header')); }
    /* where the camera is, and which part of the screen it looks through */
    const full: R4 = { x: 0, y: 0, w: W, h: H }, opened = sm(4.93, 5.14, x), q = ins ? mixR(F, full, opened) : mixR(mixR(mixR(RQ[0], RQ[1], sm(0.1, 0.7, x)), RQ[2], sm(1.24, 1.54, x)), RQ[3], sm(3.12, 3.38, x)), a = q.w / q.h; let half: number, day = 0, moving = false, drift0 = false;
    playing(x > 4.34 && x < 5.0);
    if (!ins) {
      const u = sm(0.38, 1.12, x), turn = sm(1.0, 3.3, x) * 0.16 - 0.1 * u; const p = v3.copy(DOLL.p).applyAxisAngle(UP, turn); h.cam.position.copy(TOP.p).lerp(p, u); const r = mix(34, 30.2, u); h.cam.position.setLength(r + Math.sin(u * Math.PI) * 1.5); h.cam.up.set(0, 1 - (1 - u) * 0.999, -(1 - u)).normalize(); h.cam.lookAt(v4.copy(TOP.l).lerp(DOLL.l, u)); half = Math.tan((mix(TOP.f, DOLL.f, u) * Math.PI) / 360) * (small ? 1.02 : 1) * Math.max(1, mix(1.72, 1.5, u) / a) * (small ? mix(0.94, 0.86, u) : mix(0.84, 0.78, u));
    } else {
      const walk = x >= 4.93;
      if (walk && was < 4.93) { from = Math.min(pt, TV); wv = 0; } // the film stops here, and from here you walk
      if (!walk && was >= 4.93) film = clamp((pt - FILM[0]) / (FILM[1] - FILM[0])) * DUR;
      if (walk) { const k = clamp((x - 5.12) / 0.8), u = h.far(pt), to = auto ? h.far(END) : roam !== null ? h.far(roam) : k < 0.5 ? h.far(mix(from, TV, k * 2)) : mix(h.far(TV), h.far(END), clamp((k * 2 - 1) / 0.86)), d = to - u; wv += (clamp(d * 3.2, -PACE, PACE) - wv) * (1 - Math.exp(-dt * 13)); drift0 = Math.abs(d) > 0.5; if (Math.abs(d) < 0.002 && Math.abs(wv) < 0.02) { pt = h.near(to); wv = 0; } else { pt = h.near(u + wv * dt); moving = true; }
        if (!auto && dir > 0 && roam === null && pt > OLIVE && x < 5.995) { auto = true; moving = true; }
        if (auto && pt > END - 0.004) { auto = false; if (x < 5.995) last1(); } } // the page catches up with the walk: nothing moves on the screen
      else { if (play) film = (film + dt) % DUR; pt = mix(FILM[0], FILM[1], film / DUR); }
      const o = h.at(pt); h.cam.up.copy(UP); h.cam.position.copy(o.p); if (walk) { if (scrollY !== y0) { vy *= Math.exp(-dt * 2.2); vp *= Math.exp(-dt * 2.2); } yaw += (vy - yaw) * (1 - Math.exp(-dt * 12)); pit += (vp - pit) * (1 - Math.exp(-dt * 12)); const d = v4.copy(o.l).sub(o.p).normalize(), yy = Math.atan2(d.x, d.z) + yaw - sm(0.735, END, pt) * (small ? 0.1 : 0.26), pp = clamp(Math.asin(d.y) + pit + (small ? sm(0.72, 0.776, pt) * 0.1 : 0) + sm(0.735, END, pt) * 0.05, -0.9, 0.9); h.cam.lookAt(v4.set(Math.sin(yy) * Math.cos(pp), Math.sin(pp), Math.cos(yy) * Math.cos(pp)).add(o.p)); } else { yaw = pit = vy = vp = 0; h.cam.lookAt(o.l); }
      half = Math.tan(((W / H < 1 ? mix(50, o.m, opened) : 50) * Math.PI) / 360) * mix(Math.min(1, 1.6 / a), 1, opened); day = morning(pt); if (h.screen) h.screen.uniforms.uA.value = sm(5.06, 5.22, x);
    }
    drift = drift0; was = x; y0 = scrollY; h.U.uD.value = day; h.cam.fov = (Math.atan((half * H) / q.h) * 360) / Math.PI; h.cam.aspect = W / H; h.cam.setViewOffset(W, H, W / 2 - (q.x + q.w / 2), H / 2 - (q.y + q.h / 2), W, H); h.cam.updateProjectionMatrix(); h.cam.updateMatrixWorld();
    /* the plan, drawn on the same floor the 3D stands on */
    const M = v5.multiplyMatrices(h.cam.projectionMatrix, h.cam.matrixWorldInverse).elements, col = (i: number) => { const X = M[i * 4], Y = M[i * 4 + 1], w = M[i * 4 + 3]; return [(X + w) * 0.5 * W, (w - Y) * 0.5 * H, w]; }, cx = col(0), cz = col(2), c0 = col(3), o = [0, 1, 2].map((k) => c0[k] - 7.2 * cx[k] - 4.5 * cz[k]); // plan units are centimetres from the corner (-7.2, -4.5)
    plan.style.transform = `matrix3d(${[cx[0] / 100, cx[1] / 100, 0, cx[2] / 100, cz[0] / 100, cz[1] / 100, 0, cz[2] / 100, 0, 0, 1, 0, o[0], o[1], 0, o[2]].map((n) => n.toFixed(7)).join()})`; plan.style.opacity = String(1 - sm(0.95, 1.25, x)); plan.style.visibility = x > 1.25 ? 'hidden' : 'visible';
    /* it grows: floor, walls, then one piece after the other */
    if (h.ready) {
      const wall = out(0.5, 1.02, x); h.floors.forEach((m) => { m.uniforms.uAlpha.value = sm(0.45, 0.85, x); m.transparent = x < 0.9; }); h.walls.forEach((w) => { w.visible = wall > 0.002; w.scale.y = Math.max(0.002, wall); }); h.glass.forEach((o) => (o.visible = x > 1));
      const sw = (i: { lay: string; o: number }) => i.lay === 'B' ? 1 - sm(2.02 + (i.o - 0.62) * 0.35, 2.2 + (i.o - 0.62) * 0.35, x) : i.lay === 'A' ? out(2.16 + Math.max(0, i.o - 0.6) * 0.4, 2.42 + Math.max(0, i.o - 0.6) * 0.4, x) : 1;
      h.items.forEach((i) => { const s = (i.lay === 'A' ? 1 : out(0.78 + i.o * 0.5, 1.0 + i.o * 0.5, x)) * sw(i); i.g.visible = s > 0.004; i.g.scale.set(mix(0.86, 1, s), Math.max(0.004, s), mix(0.86, 1, s)); });
      const wave = h.skin ? sm(2.78, 3.16, x) : 0; h.U.uW.value = mix(-9.5, 9.5, wave) + (wave >= 1 ? 20 : 0); h.edges.opacity = 0.42 * (1 - sm(0.1, 0.9, wave)); h.edges.visible = wave < 0.98; h.inner.forEach((o) => (o.visible = ins && (x >= 4.93 || !/^schermo/.test(o.name)))); if (h.shade) { h.shade.visible = !ins; (h.shade.material as MeshBasicMaterial).opacity = sm(0.6, 1.3, x) * 0.9; }
    }
    /* the client's note, pinned to the sofa */
    const n = sm(1.5, 1.62, x) * (1 - sm(2.66, 2.76, x)); note.style.opacity = String(n); if (n > 0) { const [a0, b0] = px([2.2, 1.15, 0.5]); note.style.transform = `translate(${clamp(a0, 120, W - 130)}px,${b0}px) translate(-50%,-100%) scale(${mix(0.8, 1, n)})`; } note.classList.toggle('is-done', x > 2.42);
    /* three photos come out of the model; then one of them opens and is the film */
    phs.forEach((e, i) => { const s = out(3.22 + i * 0.13, 3.46 + i * 0.13, x), go = sm(4.02, 4.28, x), on = x > 3.2 + i * 0.13 && x < (i === 2 ? 4.42 : 4.3); e.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; if (!ins) SRC[i] = px([[2.3, 0.9, -0.3], [-1, 1, 0], [-4.2, 1.2, 0]][i]); const c = cells[i], f: R4 = { x: SRC[i][0] - 30, y: SRC[i][1] - 20, w: 60, h: 40 }; let r = mixR(f, c, s); if (i === 2) r = mixR(r, F, go); else r.y += sm(3.96, 4.14, x) * (H - r.y + 60); e.style.transform = `translate(${r.x}px,${r.y}px)`; e.style.width = `${r.w}px`; e.style.height = `${r.h}px`; e.style.opacity = String(i === 2 ? 1 - sm(4.36, 4.41, x) : Math.min(1, s * 4)); });
    /* the window the film plays in: it closes around the photo, then opens on the whole screen */
    const cl = ins ? 1 - opened : sm(4.02, 4.28, x); view.style.clipPath = cl > 0.001 ? `inset(${F.y * cl}px ${(W - F.x - F.w) * cl}px ${(H - F.y - F.h) * cl}px ${F.x * cl}px round ${28 * Math.min(1, cl * 4)}px)` : 'none';
    view.style.opacity = String(ins ? 1 : 1 - sm(3.5, 3.72, x));
    const tm = sm(4.36, 4.46, x) * (1 - sm(4.9, 4.95, x)); time.style.opacity = String(tm); time.style.transform = `translate(${F.x + 20}px,${F.y + F.h - 50}px)`; time.style.width = `${F.w - 40}px`; (time.firstElementChild as HTMLElement).style.setProperty('--p', String(film / DUR)); time.lastElementChild!.textContent = `0:${String(Math.floor((film / DUR) * 30)).padStart(2, '0')}`;
    if (x > 4.9) { const w = pt, k = w < 0.35 ? 0 : w < 0.43 ? 1 : w < 0.72 ? 2 : 3; if (aim >= 0 && Math.abs(pt - Number(rooms[aim].dataset.spRoom)) < 0.012) aim = -1; rooms.forEach((b, i) => b.classList.toggle('is-on', i === (aim >= 0 ? aim : k))); } else aim = -1; drag.classList.toggle('is-on', x > 5.13 && x < 5.9); logo.classList.toggle('is-on', x > 5.12 && !fine);
    layer.classList.toggle('is-walk', x > 5.05 && !fine); document.documentElement.classList.toggle('fab-away', x > 0.3);
    const tvOn = ins && x > 4.3 && x < 5.97; if (h.tv) { if (tvOn && h.tv.paused) h.tv.play().catch(() => {}); else if (!tvOn && !h.tv.paused) h.tv.pause(); }
    h.gl.render(h.scene, h.cam); root.classList.add('is-3d');
    if (seen && (Math.abs(g - x) > 0 || play || moving || tvOn || Math.abs(vy - yaw) + Math.abs(vp - pit) > 0.0005 || held)) kick();
  };
  // the scroll line is there from the first paint; it goes away while something moves and comes back as the movement is
  // about to end, up to the last screen: nobody waits to know that there is more (Nico, 2/1/2027)
  let cueT = 0, cueOn = true, drift = false;
  function cueAt(busy: boolean) {
    const ok = !busy && !held && x < 5.9;
    cue.dataset.tone = x > 5.1 ? 'light' : '';
    if (!ok) { clearTimeout(cueT); cueT = 0; if (cueOn) { cueOn = false; cue.classList.remove('is-on'); } }
    else if (!cueOn && !cueT) cueT = window.setTimeout(() => { cueT = 0; cueOn = true; cue.classList.add('is-on'); }, 60);
  }
  const SRC: number[][] = [[0, 0], [0, 0], [0, 0]], playing = (on: boolean) => { if (on && !play) film = 0; play = on; };
  const go = (k: number) => { const y = scrollOf(k); lenis ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  $$('[data-sp-go]').forEach((b) => b.addEventListener('click', () => { const k = Number(b.dataset.spGo); go(k === 1 ? 1.2 : k === 2 ? 2.1 : k === 3 ? 3.75 : k === 4 ? 4.6 : k); }, opt));
  const last1 = () => {
    roam = null; let y: number;
    if (phone()) { cur = STOP.length - 1; lastRaw = cur; y = top0 + cur * V; if (auto || pt > END - 0.02) { s = cur; sv = 0; } } else { y = scrollOf(6); x = 6; }
    if (scrollY < y) { y0 = y; if (phone()) { holdY = y; holdT = performance.now() + 700; } // a finger still scrolling on an iPhone must not undo it
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: 'instant' }); } kick();
  };
  // a room of the interactive 3D: the page goes to that point of the walk; going back, the walk starts again from the kitchen
  const press = (b: HTMLElement) => { const w = Number(b.dataset.spRoom); aim = rooms.indexOf(b); auto = false; rooms.forEach((r) => r.classList.toggle('is-on', r === b)); kick();
    if (w > 0.77) return phone() ? last1() : go(6); // the terrace is where the walk ends: from there the contacts come by themselves
    if (phone()) { roam = w; return kick(); } if (w < from + 0.01) from = FILM[0]; go(Math.max(5.13, 5.12 + (0.4 * (w - from)) / (TV - from))); };
  // on a phone they answer when the finger lifts, also while the room is still moving (Nico, 2/1/2027)
  let tp: { x: number; y: number } | null = null, tapped = 0;
  rooms.forEach((b) => {
    b.addEventListener('touchstart', (e) => { const f = e.touches[0]; tp = e.touches.length === 1 ? { x: f.clientX, y: f.clientY } : null; }, { ...opt, passive: true });
    b.addEventListener('touchend', (e) => { const f = e.changedTouches[0], k = tp; tp = null; if (!k || Math.hypot(f.clientX - k.x, f.clientY - k.y) > 16) return; if (e.cancelable) e.preventDefault(); tapped = e.timeStamp; press(b); }, { ...opt, passive: false });
    b.addEventListener('click', (e) => { if (e.timeStamp - tapped > 600) press(b); }, opt);
  });
  addEventListener('scroll', kick, { passive: true, signal: ac.signal }); const ro = new ResizeObserver(size); ro.observe(layer); const io = new IntersectionObserver((e) => { seen = e[0].isIntersecting; kick(); }); io.observe(root); size();
  house.load().catch((e) => { console.warn(e); }); (window as any).__sp = { go: (k: number) => { if (phone()) { s = back(k); cur = Math.round(s); lastRaw = cur; sv = 0; if (Math.abs(s - cur) > 0.001) { cur = s; } scrollTo(0, top0 + Math.round(s) * V); return kick(); } const y = scrollOf(k); lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); }, x: () => x, house };
  onDestroy(() => { document.documentElement.classList.remove('fab-away'); dead = true; clearTimeout(cueT); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); house.destroy(); });
}
const UP = new Vector3(0, 1, 0), v5 = new Matrix4();
document.addEventListener('astro:page-load', init);
