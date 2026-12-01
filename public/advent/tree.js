// The Omnya Advent tree (1/12/2026, Nico: «l'albero fatto molto più figo, stupiscimi»).
// One WebGL scene: a dark fir made of thousands of needles in drooping tiers, a garland of warm lights and a gold
// ribbon that climb the tree in the opening, the star that lights up, 21 glass baubles with one of our projects inside
// (days 1-21) and three gifts under the tree (22, 23, 24). The opening is the same every day; ?at=<ISO> previews a day.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const root = document.querySelector('[data-xmas]');
const canvas = root.querySelector('[data-canvas]');
const DOORS = JSON.parse(root.dataset.doors);
const qs = new URLSearchParams(location.search);
const pv = Date.parse((qs.get('at') || '').replace(' ', '+')), T0 = Date.now();
const now = () => (isNaN(pv) ? Date.now() : pv + (Date.now() - T0));
const END = Date.parse(root.dataset.end);
const isOpen = (d) => now() >= Date.parse(d.at) && now() < END;
const todayDay = () => { let t = 0; DOORS.forEach((d) => { if (isOpen(d)) t = d.day; }); return t; };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches || qs.get('fermo') === '1';
const MOBILE = matchMedia('(pointer: coarse)').matches || innerWidth < 700;

// ---------- renderer
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) { root.classList.add('xm-nogl'); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;

function discTexture(soft = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(soft, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const DISC = discTexture(0.35), GLOW = discTexture(0.18);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0506);
scene.fog = new THREE.FogExp2(0x0b0506, 0.035);
const pmrem = new THREE.PMREMGenerator(renderer);
{
  const env = new THREE.Scene(); env.background = new THREE.Color(0x050203);
  const soft = discTexture(0.25);
  const panel = (r, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(c).multiplyScalar(k), transparent: true, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  panel(3.2, -3, 7, 8, 0xfff1dc, 1.6); panel(2.2, -9, 3, 3, 0xffc98a, 0.8); panel(2.2, 9, 2, -1, 0xffd9b0, 0.6); panel(5, 0, -4, -8, 0x7a1220, 1.2);
  scene.environment = pmrem.fromScene(env, 0.02).texture;
}

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
const LOOK = new THREE.Vector3(0, 3.35, 0);

// ---------- small helpers
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeOut = (x) => 1 - Math.pow(1 - x, 3);
const backOut = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };


// ---------- the fir: tiers of needles that droop at the tips
const tree = new THREE.Group(); scene.add(tree);
const Y0 = 0.55, H = 5.75, R = 2.35;
const rAt = (y) => R * Math.max(0, 1 - (y - Y0) / H);
{
  const N = MOBILE ? 7000 : 11000, TIERS = 11;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), rev = new Float32Array(N);
  const c1 = new THREE.Color(0x0c2417), c2 = new THREE.Color(0x1f4a2d), c3 = new THREE.Color(0x3b6b45);
  for (let i = 0; i < N; i++) {
    const k = Math.floor(Math.pow(Math.random(), 0.85) * TIERS);
    const yTop = Y0 + H * (1 - k / TIERS) - 0.05, tierR = R * (k + 1) / TIERS * 1.04;
    const u = Math.pow(Math.random(), 0.55), a = Math.random() * Math.PI * 2;
    const r = tierR * (0.18 + 0.82 * u);
    const droop = Math.pow(u, 1.7) * (H / TIERS) * 1.15;
    const y = yTop - droop + rnd(-0.06, 0.06) - (1 - u) * 0.12;
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * r;
    const cc = c1.clone().lerp(u > 0.85 ? c3 : c2, Math.random() * (0.4 + 0.6 * u));
    col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b;
    rev[i] = (y - Y0) / H;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aRev', new THREE.BufferAttribute(rev, 1));
  var needleMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: DISC }, uReveal: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uSize: { value: MOBILE ? 0.095 : 0.088 }, uWarm: { value: new THREE.Color(0xffb46b) } },
    vertexColors: true, transparent: true, depthWrite: false,
    vertexShader: `attribute float aRev; uniform float uReveal, uPR, uSize; varying vec3 vC; varying float vA;
      void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        vA = smoothstep(aRev-0.25, aRev, uReveal*1.25);
        gl_PointSize = uSize * uPR * 520. / -mv.z; }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uWarm; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); if(t.a < .08) discard; gl_FragColor = vec4(vC*1.35 + uWarm*0.05, t.a*vA*0.95); }`,
  });
  tree.add(new THREE.Points(g, needleMat));
}

// ---------- the garland of warm lights (it climbs the tree in the opening)
const TURNS = 6.2;
const helix = (u, off = 0, k = 1.06) => { const y = Y0 + 0.12 + u * (H - 0.55); const a = u * TURNS * Math.PI * 2 + off; const r = rAt(y) * k; return new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); };
let lightMat;
{
  const NG = MOBILE ? 600 : 900, NS = MOBILE ? 200 : 340, N = NG + NS;
  const pos = new Float32Array(N * 3), au = new Float32Array(N), ph = new Float32Array(N), sz = new Float32Array(N), hue = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let p, u;
    if (i < NG) { u = i / NG; p = helix(u, 0, 1.04).add(new THREE.Vector3(rnd(-0.04, 0.04), rnd(-0.05, 0.05), rnd(-0.04, 0.04))); }
    else { const y = rnd(Y0 + 0.2, Y0 + H - 0.6), a = rnd(0, Math.PI * 2), r = rAt(y) * rnd(0.75, 1.05); p = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); u = (y - Y0) / H; }
    pos.set([p.x, p.y, p.z], i * 3); au[i] = u; ph[i] = Math.random() * 6.28; sz[i] = i < NG ? rnd(0.75, 1.1) : rnd(0.45, 0.8); hue[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aU', new THREE.BufferAttribute(au, 1));
  g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  g.setAttribute('aSz', new THREE.BufferAttribute(sz, 1));
  g.setAttribute('aHue', new THREE.BufferAttribute(hue, 1));
  lightMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: GLOW }, uT: { value: 0 }, uP: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aU, aPh, aSz, aHue; uniform float uT, uP, uPR; varying float vB; varying vec3 vC;
      void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mv;
        float on = smoothstep(aU-0.015, aU, uP);
        float head = exp(-pow((aU-uP)*42., 2.)) * step(uP, 0.995) * 0.6;
        float tw = 0.72 + 0.28*sin(uT*2.1 + aPh) * sin(uT*0.7 + aPh*1.7);
        vB = on*tw + head*2.2;
        vC = mix(vec3(1.0,0.72,0.38), vec3(1.0,0.9,0.72), aHue);
        gl_PointSize = min((0.15 + head*0.12) * aSz * uPR * 520. / -mv.z, 13. * uPR); }`,
    fragmentShader: `uniform sampler2D uMap; varying float vB; varying vec3 vC;
      void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * vB * 1.6, t.a * clamp(vB,0.,1.)); }`,
  });
  tree.add(new THREE.Points(g, lightMat));
}

// ---------- the gold ribbon
let ribbon, ribbonSegs = 900, ribbonRadial = 6;
{
  const pts = []; for (let i = 0; i <= 240; i++) pts.push(helix(i / 240, Math.PI * 0.9, 1.0).setY(helix(i / 240).y - 0.18));
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, ribbonSegs, 0.026, ribbonRadial, false);
  const mat = new THREE.MeshStandardMaterial({ color: 0xe8c98a, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
  ribbon = new THREE.Mesh(geo, mat); tree.add(ribbon);
  geo.setDrawRange(0, 0);
}

// ---------- the star
const star = new THREE.Group(); star.position.set(0, Y0 + H + 0.12, 0); tree.add(star);
{
  const s = new THREE.Shape(), P = 5, ro = 0.42, ri = 0.18;
  for (let i = 0; i < P * 2; i++) { const a = (i / (P * 2)) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? ri : ro; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath();
  const pts = s.getPoints(); const D = 0.13, pos = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.19 : 0.44, b = ((i + 1) / 10) * Math.PI * 2 + Math.PI / 2, r2 = (i + 1) % 2 ? 0.19 : 0.44;
    const p1 = [Math.cos(a) * r, Math.sin(a) * r, 0], p2 = [Math.cos(b) * r2, Math.sin(b) * r2, 0];
    pos.push(0, 0, D, ...p1, ...p2, 0, 0, -D, ...p2, ...p1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
  var starMat = new THREE.MeshStandardMaterial({ color: 0xf0c878, emissive: 0xc8862a, emissiveIntensity: 0, metalness: 0.9, roughness: 0.2, envMapIntensity: 1.2, flatShading: true });
  star.add(new THREE.Mesh(geo, starMat));
  var starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffd28a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  starGlow.scale.set(1.3, 1.3, 1); star.add(starGlow);
  var starLight = new THREE.PointLight(0xffc46b, 0, 9, 1.6); star.add(starLight);
}

// ---------- baubles: glass with one of our projects inside
const loader = new THREE.TextureLoader();
const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6, specularIntensity: 0.9, depthWrite: false });
const goldMat = new THREE.MeshStandardMaterial({ color: 0xd8b06a, metalness: 0.85, roughness: 0.34, envMapIntensity: 0.9, emissive: 0x2a1a06, emissiveIntensity: 0.5 });
const satin = new THREE.MeshStandardMaterial({ color: 0xd9b46a, metalness: 0.3, roughness: 0.4, emissive: 0x4a300a, emissiveIntensity: 0.55, envMapIntensity: 0.8 });
const photoVS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const photoFS = `uniform sampler2D uMap, uNum; uniform float uLock, uA, uGlow, uDim; varying vec2 vUv;
  void main(){ vec2 d = vUv-.5; float r = length(d)*2.;
    vec3 c = texture2D(uMap, vUv).rgb;
    float g = dot(c, vec3(.299,.587,.114));
    vec3 locked = mix(vec3(g)*vec3(.5,.22,.2), vec3(.30,.03,.06), .72);
    c = mix(c*1.22*uDim, locked, uLock);
    vec4 n = texture2D(uNum, vUv); c = mix(c, n.rgb, n.a*uLock);
    vec2 nu = (vUv - vec2(.5,.2))*3.4 + .5; if (uLock < .5 && nu.x > 0. && nu.x < 1. && nu.y > 0. && nu.y < 1.) { vec4 m = texture2D(uNum, nu); c = mix(c, c*.35, smoothstep(.0,.6,m.a)*.6); c = mix(c, vec3(1.,.86,.55), m.a); }
    c *= 1. - smoothstep(.62, 1., r)*.35;
    c += vec3(1.,.8,.5)*uGlow*.25*(1.-r);
    if (r > .98) discard;
    gl_FragColor = vec4(c, 1.); }`;
function numberTexture(n, ink = '#e8c98a') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '800 132px "Inter Tight", "Helvetica Neue", Arial, sans-serif'; g.fillText(String(n), 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const todayGold = new THREE.MeshStandardMaterial({ color: 0xe6bd6e, metalness: 1, roughness: 0.16, envMapIntensity: 1.6, emissive: 0x5a3a0a, emissiveIntensity: 0.4 });
const EMPTY = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); EMPTY.needsUpdate = true;
const baubles = [];
// 1/12 (Nico): the baubles must never touch, with the tree standing still: staggered rows, even gaps measured
// on the front of the tree (x), never further round than 1 rad so the side ones don't stack behind the front ones
const ROWS = [1, 2, 3, 4, 3, 4, 4];
const yTop = Y0 + H - 0.72, yLow = 1.62, step = (yTop - yLow) / (ROWS.length - 1);
let k = 0;
ROWS.forEach((n, row) => {
  const y = yTop - row * step;
  const r = rAt(y);
  const br = 0.2 + row * 0.012;
  const dx = n === 1 ? 0 : Math.min((2 * r * Math.sin(1.0)) / (n - 1), 2.9 * br);
  for (let j = 0; j < n; j++) {
    const d = DOORS[k++];
    const x = (j - (n - 1) / 2) * dx;
    const a = Math.asin(Math.max(-0.99, Math.min(0.99, x / Math.max(r, 0.01))));
    const hook = new THREE.Group();
    hook.position.set(Math.sin(a) * r * 0.99, y + 0.12, Math.cos(a) * r * 0.99 + 0.08);
    tree.add(hook);
    const body = new THREE.Group(); body.position.y = -br - 0.05; hook.add(body);
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(br, 40, 28), glassMat); body.add(sphere);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.26, br * 0.3, br * 0.28, 20), goldMat); cap.position.y = br * 0.98; body.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(br * 0.12, br * 0.03, 8, 20), goldMat); ring.position.y = br * 1.2; body.add(ring);
    const tex = d.img ? loader.load(d.img, (t) => { t.colorSpace = THREE.SRGBColorSpace; }) : EMPTY;
    const pm = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uNum: { value: numberTexture(d.day) }, uLock: { value: 1 }, uA: { value: 1 }, uGlow: { value: 0 }, uDim: { value: 1 } }, vertexShader: photoVS, fragmentShader: photoFS, transparent: true, depthTest: false });
    const photo = new THREE.Mesh(new THREE.CircleGeometry(br * 0.8, 48), pm); photo.renderOrder = 2; body.add(photo);
    const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffffff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); shine.renderOrder = 3; shine.scale.set(br * 0.7, br * 0.5, 1); shine.position.set(-br * 0.32, br * 0.4, br * 0.6); body.add(shine);
    const todayNum = new THREE.Mesh(new THREE.CircleGeometry(br * 0.62, 40), new THREE.MeshBasicMaterial({ map: numberTexture(d.day, '#3a1606'), transparent: true, depthTest: false })); todayNum.renderOrder = 4; todayNum.visible = false; body.add(todayNum);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffcf8a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); halo.renderOrder = 5;
    halo.scale.set(br * 3.6, br * 3.6, 1); halo.position.z = -0.02; body.add(halo);
    sphere.userData.day = d.day;
    baubles.push({ d, hook, body, sphere, photo, pm, halo, shine, todayNum, br, row, ph: Math.random() * 6.28, pop: 0 });
  }
});

// ---------- the three gifts under the tree (22, 23, 24)
const gifts = [];
{
  const velvet = new THREE.MeshPhysicalMaterial({ color: 0x7a1220, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0xff8a8a), sheenRoughness: 0.5, envMapIntensity: 0.6 });
  const spots = [[-1.55, 0.62, 1.55, 0.7, 0.55, 0.62], [1.6, 0.55, 1.45, 0.62, 0.5, 0.58], [0.05, 0.82, 2.05, 0.95, 0.75, 0.85]];
  DOORS.slice(21).forEach((d, i) => {
    const [x, w, z, h, dd, rot] = [spots[i][0], spots[i][1] * 1.2, spots[i][2], spots[i][3], spots[i][4] * 1.2, spots[i][5]];
    const g = new THREE.Group(); g.position.set(x, Y0 - 0.55, z); g.rotation.y = (i - 1) * 0.35; tree.add(g);
    const box = new THREE.Mesh(new RoundedBoxGeometry(w, h, dd, 4, 0.04), velvet); box.position.y = h / 2; g.add(box);
    const r1 = new THREE.Mesh(new RoundedBoxGeometry(w * 1.012, h * 1.012, dd * 0.14, 2, 0.01), satin); r1.position.y = h / 2; g.add(r1);
    const r2 = new THREE.Mesh(new RoundedBoxGeometry(w * 0.14, h * 1.012, dd * 1.012, 2, 0.01), satin); r2.position.y = h / 2; g.add(r2);
    for (const s of [-1, 1]) { const bow = new THREE.Mesh(new THREE.TorusGeometry(h * 0.2, h * 0.055, 12, 32), satin); bow.position.set(s * h * 0.16, h + h * 0.13, 0); bow.rotation.set(0, Math.PI / 2, s * 0.6); bow.scale.set(1, 0.7, 1); g.add(bow); }
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(h * 0.62, h * 0.62), new THREE.MeshBasicMaterial({ map: numberTexture(d.day), transparent: true, depthWrite: false }));
    lab.position.set(w * 0.27, h * 0.55, dd / 2 + 0.006); g.add(lab);
    box.userData.day = d.day; r1.userData.day = d.day; r2.userData.day = d.day;
    gifts.push({ d, g, box, pick: [box, r1, r2], h, pop: 0 });
  });
}

// ---------- snow on the ground and snow that falls
{
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    uniforms: { uA: { value: 0 } }, fragmentShader: `uniform float uA; varying vec2 vUv; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ float r = length(vUv-.5)*2.; float n = h(floor(vUv*420.))*.06; vec3 c = vec3(.62,.62,.68) + n; float a = pow(1.-smoothstep(0.,1.,r),1.6)*.8*uA; gl_FragColor = vec4(c*.6, a); }` });
  const g = new THREE.Mesh(new THREE.CircleGeometry(4.6, 64), m); g.rotation.x = -Math.PI / 2; g.position.y = Y0 - 0.55; tree.add(g); var groundMat = m;
}
const snow = (() => {
  const N = MOBILE ? 600 : 1100, pos = new Float32Array(N * 3), sp = new Float32Array(N), sz = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set([rnd(-9, 9), rnd(-0.5, 11), rnd(-7, 9)], i * 3); sp[i] = rnd(0.25, 0.7); sz[i] = rnd(0.5, 1.3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSz', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uMap: { value: DISC }, uPR: { value: renderer.getPixelRatio() }, uA: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `attribute float aSz; uniform float uPR; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = 0.06*aSz*uPR*520./-mv.z; }`,
    fragmentShader: `uniform sampler2D uMap; uniform float uA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vec3(1.), t.a*.85*uA); }` });
  const p = new THREE.Points(g, m); scene.add(p);
  return { p, pos, sp, m, N };
})();

// ---------- today's bauble calls you: gold rings that ripple out from it every 1.7 s
const RING = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = 'rgba(255,228,170,1)'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const rings = [0, 1].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: RING, color: 0xffd894, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); sp.renderOrder = 5; scene.add(sp); return sp; });

// ---------- the gift opens: the bauble swells and bursts into gold dust
const burstN = 360, bPos = new Float32Array(burstN * 3), bVel = new Float32Array(burstN * 3);
const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
const bMat = new THREE.PointsMaterial({ map: GLOW, color: 0xffd58f, size: 0.3, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
const burstPts = new THREE.Points(bGeo, bMat); burstPts.renderOrder = 6; burstPts.frustumCulled = false; scene.add(burstPts);
const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffe3a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false })); flash.renderOrder = 7; scene.add(flash);
let burstT = -1, burstB = null;
function burst(day) {
  const b = baubles.find((x) => x.d.day === day) || null; burstB = b; burstT = 0;
  const c = new THREE.Vector3(); (b ? b.body : gifts.find((g) => g.d.day === day)?.g || star).getWorldPosition(c);
  for (let i = 0; i < burstN; i++) {
    bPos.set([c.x, c.y, c.z], i * 3); flash.position.copy(c);
    const v = new THREE.Vector3(rnd(-1, 1), rnd(-0.6, 1.2), rnd(-1, 1)).normalize().multiplyScalar(rnd(1.4, 3.6));
    bVel.set([v.x, v.y, v.z], i * 3);
  }
  bGeo.attributes.position.needsUpdate = true;
}
function burstStep(dt) {
  if (burstT < 0) return;
  burstT += dt;
  for (let i = 0; i < burstN; i++) {
    bPos[i * 3] += bVel[i * 3] * dt; bPos[i * 3 + 1] += bVel[i * 3 + 1] * dt; bPos[i * 3 + 2] += bVel[i * 3 + 2] * dt;
    bVel[i * 3 + 1] -= 1.6 * dt; bVel[i * 3] *= 0.97; bVel[i * 3 + 2] *= 0.97;
  }
  bGeo.attributes.position.needsUpdate = true;
  bMat.opacity = Math.max(0, 1 - burstT / 1.3);
  const fk = Math.min(1, burstT / 0.12); flash.scale.setScalar(0.4 + fk * 2.4); flash.material.opacity = Math.max(0, 1 - burstT / 0.5) * 0.9;
  if (burstB) { const k = burstT < 0.18 ? 1 + burstT * 2.6 : Math.max(0.0001, 1.47 - (burstT - 0.18) * 6); burstB.burst = k; }
  if (burstT > 1.4) { burstT = -1; if (burstB) burstB.burst = 1; burstB = null; }
}

// ---------- lights
scene.add(new THREE.AmbientLight(0xffe2c4, 0.22));
const key = new THREE.SpotLight(0xffd7a8, 60, 30, 0.6, 0.7, 1.4); key.position.set(3.5, 9, 10); key.target.position.copy(LOOK); scene.add(key, key.target);
const rim = new THREE.DirectionalLight(0x9fb4ff, 0.7); rim.position.set(-5, 6, -7); scene.add(rim);
const warm = new THREE.PointLight(0xffa54d, 2.2, 6, 1.8); warm.position.set(0, 2.6, 1.2); scene.add(warm);

// ---------- post
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.62, 0.5, 0.7); composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- size and framing (the whole tree always fits, portrait or landscape)
let W = 1, Hh = 1, DIST = 12;
function resize() {
  const r = canvas.getBoundingClientRect(); W = Math.max(1, r.width); Hh = Math.max(1, r.height);
  renderer.setSize(W, Hh, false); composer.setSize(W, Hh); bloom.setSize(Math.round(W / 2), Math.round(Hh / 2));
  camera.aspect = W / Hh;
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const wide = camera.aspect > 1.15;
  const needH = wide ? 8.5 : 9.3, needW = 6.2;
  // 1/12 sera (Nico: «il testo va sopra alla stella»): on portrait the tree fits in the space under the title and the countdown
  let topPx = 0;
  if (!wide) { const hd = root.querySelector('.xm-top'); if (hd) { const cr = canvas.getBoundingClientRect(), hr = hd.getBoundingClientRect(); topPx = Math.max(0, hr.bottom - cr.top + 6); } }
  const kH = Hh / Math.max(Hh * 0.55, Hh - topPx);
  DIST = Math.max((needH * kH / 2) / tanV, (needW / 2) / (tanV * camera.aspect));
  const Hv = 2 * DIST * tanV;
  LOOK.y = (wide ? -0.1 : -0.125) * Hv + Hv / 2;
  // wide screens: the title sits on the left, the tree moves to the right third
  if (wide) camera.setViewOffset(W, Hh, -W * 0.17, 0, W, Hh); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- interaction: a little drag and parallax, tap on a bauble or a gift
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let rotT = 0, rot = 0, parX = 0, parY = 0, down = null, moved = 0;
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, r: rotT }; moved = 0; });
addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  parX = ((e.clientX - r.left) / r.width - 0.5); parY = ((e.clientY - r.top) / r.height - 0.5);
  if (down) { const dx = e.clientX - down.x; moved = Math.max(moved, Math.abs(dx)); rotT = Math.max(-0.55, Math.min(0.55, down.r + dx * 0.004)); }
});
addEventListener('pointerup', (e) => {
  const was = down; down = null;
  if (!was || moved > 8) return;
  if (!introDone) { skip(); return; }
  const r = canvas.getBoundingClientRect();
  mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects([...baubles.map((b) => b.sphere), ...gifts.flatMap((g) => g.pick)], false)[0];
  if (hit) root.dispatchEvent(new CustomEvent('xm:tap', { detail: { day: hit.object.userData.day } }));
});

// ---------- states of the doors
function paint() {
  const td = todayDay();
  baubles.forEach((b) => { const open = isOpen(b.d); b.open = open; b.today = open && b.d.day === td; b.pm.uniforms.uLock.value = open ? 0 : 1;
    b.sphere.material = b.today ? todayGold : glassMat; b.photo.visible = !b.today; b.todayNum.visible = b.today; b.shine.visible = !b.today; });
  gifts.forEach((g) => { g.open = isOpen(g.d); g.today = g.open && g.d.day === td; });
}
paint(); setInterval(paint, 30000);

// ---------- the opening (same every day): lights climb, ribbon, star, baubles, gifts
let FIX = qs.get('it'); let t = 0, introT = REDUCED ? 99 : 0, introDone = REDUCED, last = performance.now();
const INTRO = 2.7;   // the title shows here (intro time); 1/12 sera: the whole opening runs 1.6× faster (Nico: «ci mette troppo»)
const SPEED = 1.6;
function skip() { introT = 99; }
const tapEl = root.querySelector('[data-tap]');
const v3 = new THREE.Vector3();
let visible = true;
new IntersectionObserver((e) => { visible = e[0].isIntersecting; }, { threshold: 0.02 }).observe(canvas);
function frame(nowMs) {
  if (!visible) { last = nowMs; requestAnimationFrame(frame); return; }
  const dt = Math.min(0.05, (nowMs - last) / 1000); last = nowMs; t += dt; introT = FIX !== null ? parseFloat(FIX) : introT + dt * SPEED;
  const it = introT;
  // camera: close to the base, it follows the spark up the tree while the tree turns, then pulls back to the whole tree
  const follow = REDUCED ? 1 : easeIO(clamp01((it - 0.05) / 1.85));
  const settle = REDUCED ? 1 : easeIO(clamp01((it - 1.5) / 1.9));
  const lookY = (Y0 + 0.5 + follow * (H - 0.9)) * (1 - settle) + LOOK.y * settle;
  const dist = DIST * (0.64 + 0.36 * (REDUCED ? 1 : easeIO(clamp01(it / 3.3))));
  rot += (rotT - rot) * 0.08;
  const spin = 0;
  tree.rotation.y = rot + spin;
  camera.position.set(parX * 0.6, lookY + 0.35 * settle - 0.25 * (1 - settle) - parY * 0.35, dist);
  camera.lookAt(0, lookY, 0);
  // needles and lights
  needleMat.uniforms.uReveal.value = REDUCED ? 1 : clamp01(0.25 + it / 1.6);
  const lp = REDUCED ? 1.2 : easeIO(clamp01((it - 0.05) / 1.85)) * 1.02;
  lightMat.uniforms.uP.value = lp; lightMat.uniforms.uT.value = t;
  ribbon.geometry.setDrawRange(0, Math.floor(clamp01(lp) * ribbonSegs) * ribbonRadial * 6);
  // star
  const sk = REDUCED ? 1 : clamp01((it - 1.8) / 0.6);
  star.scale.setScalar(sk ? backOut(sk) : 0.0001);
  star.rotation.y = Math.sin(t * 0.5) * 0.26;
  starMat.emissiveIntensity = 0.85 * sk + 0.15 * Math.sin(t * 2.2) * sk;
  starGlow.material.opacity = 0.5 * sk * (0.85 + 0.15 * Math.sin(t * 1.8));
  starLight.intensity = 6 * sk;
  bloom.strength = 0.6 + (REDUCED ? 0 : Math.exp(-Math.pow((it - 2.1) / 0.25, 2)) * 0.8);
  // baubles pop in from the top, then swing
  baubles.forEach((b, i) => {
    const p = REDUCED ? 1 : clamp01((it - (2.0 + i * 0.03)) / 0.45);
    b.pop = p; b.k = (b.k || 1) + ((b.today ? 1.24 : 1) - (b.k || 1)) * 0.08; b.body.scale.setScalar(p ? backOut(p) * b.k * (b.burst ?? 1) : 0.0001);
    b.pm.uniforms.uDim.value = b.today ? 1.08 : 0.86;
    const sw = (b.today ? 0.07 : 0.035) * Math.sin(t * (b.today ? 1.6 : 1.1) + b.ph);
    b.hook.rotation.z = REDUCED ? 0 : sw; b.hook.rotation.x = REDUCED ? 0 : sw * 0.5;
    b.body.updateWorldMatrix(true, false); const pq = new THREE.Quaternion(); b.body.getWorldQuaternion(pq); pq.invert();
    b.photo.quaternion.copy(camera.quaternion).premultiply(pq); b.todayNum.quaternion.copy(b.photo.quaternion);
    if (b.today) { b.todayNum.position.set(0, 0, 0); const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(b.photo.quaternion); b.todayNum.position.copy(fwd.multiplyScalar(b.br * 1.02)); }
    const glow = b.today ? 0.5 + 0.5 * Math.sin(t * 2.2) : 0;
    b.pm.uniforms.uGlow.value = 0; b.halo.material.opacity = 0; if (b.today) { todayGold.emissiveIntensity = 0.35 + 0.65 * glow; b.halo.material.opacity = 0.18 + 0.22 * glow; }
  });
  gifts.forEach((g, i) => { const p = REDUCED ? 1 : clamp01((it - (2.6 + i * 0.1)) / 0.45); g.g.scale.setScalar(p ? backOut(p) : 0.0001); });
  groundMat.uniforms.uA.value = REDUCED ? 1 : 0.45 + 0.55 * settle;
  // snow
  snow.m.uniforms.uA.value = REDUCED ? 0.6 : clamp01(it / 0.8);
  for (let i = 0; i < snow.N; i++) {
    let y = snow.pos[i * 3 + 1] - snow.sp[i] * dt * (REDUCED ? 0.3 : 1);
    if (y < -0.6) y = 11; snow.pos[i * 3 + 1] = y; snow.pos[i * 3] += Math.sin(t * 0.6 + i) * 0.0015;
  }
  snow.p.geometry.attributes.position.needsUpdate = true;
  // the opening ends: the page shows the title and the "today" bubble
  if (!introDone && it > INTRO) { introDone = true; root.classList.add('xm-ready'); }
  if (introDone && tapEl) {
    const b = baubles.find((x) => x.today);
    if (b) { b.body.getWorldPosition(v3); v3.project(camera); const py = (-v3.y * 0.5 + 0.5) * Hh; const px = (v3.x * 0.5 + 0.5) * W; tapEl.classList.add('side'); tapEl.classList.toggle('left', px > W * 0.5 && W < 900); tapEl.style.transform = `translate(${(v3.x * 0.5 + 0.5) * W}px, ${py}px)`; tapEl.hidden = false; }
    else tapEl.hidden = true;
  }
  burstStep(dt);
  { const b = introDone && burstT < 0 ? baubles.find((x) => x.today) : null;
    rings.forEach((rg, i) => { if (!b) { rg.material.opacity = 0; return; }
      b.body.getWorldPosition(rg.position); const ph = ((t + i * 0.85) % 1.7) / 1.7;
      rg.scale.setScalar(b.br * (2.4 + ph * 3.4)); rg.material.opacity = (1 - ph) * 0.75; }); }
  composer.render();
  requestAnimationFrame(frame);
}
root.classList.add('xm-gl');
if (introDone) root.classList.add('xm-ready');
requestAnimationFrame(frame);
window.__xm = { skip, baubles, gifts, burst, freeze: (v) => { FIX = v === null ? null : String(v); } };
