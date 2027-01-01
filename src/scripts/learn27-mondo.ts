// What is on the table: loads public/learn27/tavolo.glb (names and numbers in tavolo.json), gives each thing its picture
// (baked light, covers, real pages, the film on the laptop, the club on the phone) and the few movements that belong to
// the things themselves. Nothing is lit here: the light was baked once, so it looks real and costs nothing.
import {
  BoxGeometry, BufferGeometry, Color, CustomBlending, DataTexture, Float32BufferAttribute, DoubleSide, Group, Mesh, MeshBasicMaterial, Object3D, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Quaternion, MirroredRepeatWrapping, RepeatWrapping, SrcAlphaFactor, SRGBColorSpace, Texture,
  TextureLoader, Vector3, VideoTexture, type BufferAttribute, type Material, type WebGLRenderer,
  ShaderMaterial, InstancedBufferAttribute, InstancedBufferGeometry,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import dati from './learn27-dati.json';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const DIR = '/learn27/';
const J = dati as any; // names, places and colours of the desk, written with the 3D (learn3d/fin2.py)
const IDS = ['white-to-real', 'reel', 'before-it-exists'] as const;
type View = { az: number; el: number; w: number; h: number };
export type Stop = { at: Vector3; atM?: Vector3; d: View; m: View };
const e3 = (x: number) => { x = Math.min(1, Math.max(0, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** tavolo.bin is tavolo.glb gzipped (a third lighter: the host does not compress .glb), opened by the browser itself. */
async function model() {
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  if (!('DecompressionStream' in globalThis)) return gltf.loadAsync(DIR + 'tavolo.glb');
  const r = await fetch(DIR + (innerWidth < 900 ? 'tavolo-m.bin' : 'tavolo.bin')); // phones: fewer leaves on the tower
  if (!r.ok || !r.body) return gltf.loadAsync(DIR + 'tavolo.glb');
  return gltf.parseAsync(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), '');
}

export async function world(lang: 'en' | 'it') {
  const small = innerWidth < 900;
  const load = new TextureLoader();
  const all = new Set<Texture>();
  let card: WebGLRenderer | null = null; // once the scene is on, every new picture goes to the card before it is used
  /** A picture, unpacked away from the main thread, so the scroll never waits for it. */
  const pic = async (u: string, gltf = false): Promise<Texture> => {
    let t: Texture;
    if ('createImageBitmap' in globalThis) {
      const r = await fetch(u);
      if (!r.ok) throw new Error(u);
      t = new Texture(await createImageBitmap(await r.blob(), { imageOrientation: gltf ? 'none' : 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
      t.flipY = false; t.needsUpdate = true;
    } else { t = await load.loadAsync(u); if (gltf) t.flipY = false; }
    t.colorSpace = SRGBColorSpace; t.anisotropy = small ? 4 : 8;
    all.add(t);
    card?.initTexture(t);
    return t;
  };
  // materials that get their picture later start with one white dot: same shader, nothing to compile on the way
  const dot = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); dot.colorSpace = SRGBColorSpace; dot.needsUpdate = true; all.add(dot);
  const [glb, cotto, luce, pietra, acqua, oTorre, oPagine, oLibro, oAperto, fondo, gesso, ...mini] = await Promise.all([
    model(),
    pic(DIR + (small ? 'cotto-m.webp' : 'cotto.webp'), true),
    pic(DIR + 'luce.webp', true), // light alone, for desk and covers
    pic(DIR + (small ? 'pietra-m.webp' : 'pietra.webp'), true), pic(DIR + 'acqua.webp', true),
    pic(DIR + 'ombra-torre.webp', true), pic(DIR + 'ombra-pagine.webp', true), pic(DIR + 'ombra-libro.webp', true),
    pic(DIR + 'ombra-aperto.webp', true),
    // behind the desk: the city through the window, or a wall with its light and the hand of its plaster
    pic(DIR + (J.citta ? 'citta.webp' : 'luce-parete.webp'), true), J.citta ? null : pic(DIR + 'intonaco.webp', true),
    // the covers are there from the first frame (a few KB each), then the sharp ones take their place: never a grey book
    ...IDS.map((id) => pic(`${DIR}mini_${id}_${lang}.webp`, true)),
  ]);
  // covers, laptop and phone are further along the table: their pictures come with the first movement of the hand
  const wait: Array<(done: () => void) => Promise<void>> = [];
  const put = (m: MeshBasicMaterial, u: string, set?: (t: Texture) => void) => wait.push((done) => pic(u, true).then((t) => { set?.(t); m.map = t; m.color.set('#fff'); done(); }).catch(() => {}));
  let asked: Promise<unknown> | null = null;
  const root = glb.scene as unknown as Group;
  const get = (n: string) => { const o = root.getObjectByName(n); if (!o) throw new Error('tavolo.glb: manca ' + n); return o as Mesh; };

  /* ---- materials ---- */
  const veil = { value: 0 }, paper = { value: new Color(J.parete_colore) };
  const sun = { value: new Vector3(-0.8, 0.6, 0.52).normalize() };
  /** What lies behind a book in the hand goes a little towards the paper. */
  const V = <M extends Material>(m: M, v = veil, extra?: (s: any) => void, key = '') => {
    m.side = DoubleSide; // the mirrored room turns every face around
    m.onBeforeCompile = (s) => {
      s.uniforms.uVeil = v; s.uniforms.uPaper = paper;
      s.fragmentShader = 'uniform float uVeil;uniform vec3 uPaper;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, uPaper, uVeil);');
      extra?.(s);
    };
    m.customProgramCacheKey = () => 'l27' + key;
    return m;
  };
  const at = (t: Texture, ch: number) => { const c = t.clone(); c.channel = ch; all.add(c); return c; };
  const light1 = at(luce, 1);
  const LM = Math.PI * J.luce_scala;
  pietra.wrapS = pietra.wrapT = RepeatWrapping;
  pietra.repeat.setScalar(1 / J.pietra_metri);
  if (gesso) gesso.wrapS = gesso.wrapT = RepeatWrapping;
  acqua.wrapS = acqua.wrapT = RepeatWrapping;
  acqua.repeat.set(J.acqua_ripeti[0], J.acqua_ripeti[1]);

  const pages = { value: 0 };
  /* ---- the big book opens: its left half swings over the spine, in the vertex shader ---- */
  const fold = { value: 0 }; // 1 closed, 0 open
  const H0 = 0.0285; // height of the spine the pages turn around
  const FOLD = `uniform float uFold;
    vec3 fold27(vec3 p) {
      if (p.x >= 0.0) return p;
      float a = uFold * 3.14159265, y = p.y - ${H0}, c = cos(a), s = sin(a);
      return vec3(p.x * c + y * s, ${H0} - p.x * s + y * c, p.z);
    }\n`;
  const folds = (sheet: boolean) => (s: any) => {
    s.uniforms.uFold = fold;
    s.vertexShader = FOLD + 'varying float vF27;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelMatrix * vec4(transformed, 1.0);
      ${sheet ? `{ // the two loose sheets lie on the page under them until the book is open
        float t27 = max(mvPosition.x, 0.0) / 0.24, y27 = 0.004 + 0.02 * (1.0 - 0.34 * exp(-max(mvPosition.x, 0.0) / 0.011)) + 0.0035 * sin(min(1.0, t27 * 1.05) * 3.14159) - 0.078 * pow(max(0.0, t27 - 0.72), 2.0);
        mvPosition.y = mix(mvPosition.y, y27 + 0.0007 + 0.06 * (mvPosition.y - y27), smoothstep(0.0, 0.3, uFold)); }` : ''}
      vF27 = mvPosition.x < 0.0 ? uFold : 0.0;
      mvPosition.xyz = fold27(mvPosition.xyz);
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = 'varying float vF27;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight *= 0.5 + 0.5 * clamp((-0.8 * sin(vF27 * 3.14159) + 0.6 * cos(vF27 * 3.14159)) / 0.6, 0.0, 1.0);
      #include <opaque_fragment>`);
  };

  // the tower: flat on the page like the drawing, then it rises floor after floor
  const T = J.torre;
  const grow = { value: 0 }, base = { value: T.pos[1] + 0.001 }, tall = { value: T.alta + 0.03 };
  const rise = (s: any) => {
    s.uniforms.uGrow = grow; s.uniforms.uBase = base; s.uniforms.uTall = tall;
    s.vertexShader = 'uniform float uGrow,uBase,uTall;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = modelMatrix * vec4(transformed, 1.0);
      float sY = mvPosition.y - uBase, sW = uTall * 0.13, sA = uGrow * (uTall + sW) - sW;
      if (uGrow < 1.0 && sY > max(sA, 0.0)) mvPosition.y = uBase + max(0.0, sA + sW - sW * exp(-(sY - sA) / sW));
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  // glass: a little of the window in it, and it moves while you turn the tower
  const shine = (s: any) => {
    rise(s);
    s.uniforms.uSun = sun;
    s.vertexShader = 'varying vec3 vN27,vP27;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvN27 = mat3(modelMatrix) * normal; vP27 = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = 'uniform vec3 uSun;varying vec3 vN27,vP27;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 n27 = normalize(vN27), e27 = normalize(vP27 - cameraPosition), r27 = reflect(e27, n27);
      float f27 = 0.06 + 0.5 * pow(1.0 - abs(dot(e27, n27)), 4.0), w27 = smoothstep(0.55, 0.98, dot(r27, uSun));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.95, 0.96), f27 * 0.55) + vec3(1.0, 0.86, 0.66) * w27 * 0.34;`);
  };
  // the printed cover: a soft light runs over it while the book turns in the hand
  const satin = (s: any) => {
    s.uniforms.uSun = sun;
    s.vertexShader = 'varying vec3 vN27,vP27;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvN27 = mat3(modelMatrix) * normal; vP27 = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = 'uniform vec3 uSun;varying vec3 vN27,vP27;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      float s27 = max(dot(reflect(normalize(vP27 - cameraPosition), normalize(vN27)), uSun), 0.0);
      outgoingLight += vec3(1.0, 0.93, 0.82) * (0.16 * pow(s27, 9.0) + 0.03 * s27);
      #include <opaque_fragment>`);
  };
  const shadow = (t: Texture) => V(new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const sTorre = shadow(oTorre), sPagine = shadow(oPagine);
  // the shadow of the open book: its left part comes with the page that lies down
  const sAperto = V(new MeshBasicMaterial({ map: oAperto, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), veil, (s) => {
    s.uniforms.uFold = fold;
    s.vertexShader = 'varying float vX27;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvX27 = (modelMatrix * vec4(position, 1.0)).x;');
    s.fragmentShader = 'uniform float uFold;varying float vX27;\n' + s.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(0.0, 0.34, uFold) * (1.0 - smoothstep(-0.05, 0.005, vX27));');
  }, 'aperto');
  const made: Record<string, () => Material> = {
    cotto: () => V(new MeshBasicMaterial({ map: cotto })),
    vertici: () => V(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide })),
    // walnut: the grain, its light, a thread of brass let into it. It is lacquered: seen from low it lets through what was
    // drawn under it, the mirrored room (see mirror)
    pietra: () => V(new MeshBasicMaterial({ map: pietra, lightMap: light1, lightMapIntensity: LM, dithering: true,
      // drawn first of all, over the mirrored room, so nothing under the desk can cover it
      blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor }), veil, (s) => {
      s.vertexShader = 'varying vec3 vP27;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP27 = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = 'varying vec3 vP27;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 v27 = normalize(vP27 - cameraPosition);
        float g27 = dot(diffuseColor.rgb, vec3(0.3333)), li27 = dot(reflectedLight.indirectDiffuse, vec3(0.3333)) / max(g27, 0.01);
        ${(J.filo as number[]).map((z) => `{ float d = abs(vP27.z - ${z.toFixed(4)}), w = max(fwidth(vP27.z), 0.0002), k = 1.0 - smoothstep(0.00225 - w * 0.5, 0.00225 + w * 0.5, d);
          outgoingLight = mix(outgoingLight, vec3(0.62, 0.40, 0.17) * li27 * (0.95 + 0.75 * smoothstep(0.5, 1.0, sin(vP27.x * 2.1 + v27.x * 5.0))), k); }`).join('\n')}
        #include <opaque_fragment>
        gl_FragColor.a = 1.0 - (0.012 + ${J.lucido.toFixed(3)} * pow(1.0 - min(1.0, abs(v27.y)), 5.0)) * (0.8 + 1.6 * g27);`);
    }, 'legno'),
    citta: () => V(new MeshBasicMaterial({ map: fondo, dithering: true })),
    // a wall: its colour, the hand of the plaster, the window on it
    parete: () => V(new MeshBasicMaterial({ color: J.parete_colore, lightMap: fondo, lightMapIntensity: LM, dithering: true }), veil, (s) => {
      s.uniforms.uGesso = { value: gesso };
      s.vertexShader = 'varying vec3 vP27;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP27 = (modelMatrix * vec4(position, 1.0)).xyz;');
      s.fragmentShader = 'uniform sampler2D uGesso;varying vec3 vP27;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight *= 2.0 * texture2D(uGesso, vP27.xy / 1.3).r;
      #include <opaque_fragment>`);
    }, 'parete'),
    ombra_torre: () => sTorre,
    ombra_pagine: () => sPagine,
    ombra_aperto: () => sAperto,
    libro: () => V(new MeshBasicMaterial({ map: cotto }), veil, folds(false), 'libro'),
    foglio: () => V(new MeshBasicMaterial({ map: cotto }), veil, folds(true), 'foglio'),
  };
  const inTower: Record<string, () => Material> = {
    cotto: () => V(new MeshBasicMaterial({ map: cotto }), veil, rise, 'su'),
    cotto_vetro: () => V(new MeshBasicMaterial({ map: cotto }), veil, shine, 'vetro'),
    vertici: () => V(new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }), veil, rise, 'su'),
    acqua: () => V(new MeshBasicMaterial({ map: acqua, vertexColors: true, color: new Color(1.5, 1.5, 1.5), transparent: true, depthWrite: false }), veil, rise, 'su'),
  };
  const torre = root.getObjectByName('torre')!;
  const flatOnes: Object3D[] = []; // desk, shadows and what is under them: not in the mirror
  const tower = new Set<Object3D>();
  torre.traverse((o) => { if (!o.name.startsWith('ombra')) tower.add(o); });
  const done = new Map<string, Material>();
  root.traverse((o) => {
    const m = o as Mesh;
    if (!m.isMesh) return;
    // by the name of the thing, not of its material: compressing the file may merge equal materials
    const n = ({ tavolo: 'pietra', parete: 'parete', torre_vetri: 'cotto_vetro', torre_acqua: 'acqua', ombra_torre: 'ombra_torre', ombra_pagine: 'ombra_pagine', ombra_aperto: 'ombra_aperto', pagine: 'libro', taglio_libro: 'libro', fogli: 'foglio' } as Record<string, string>)[o.name] ?? (m.geometry.attributes.color ? 'vertici' : 'cotto');
    const up = tower.has(o) && inTower[n];
    const f = up || made[n];
    if (!f) return;
    const k = (up ? 't ' : '') + n;
    if (!done.has(k)) done.set(k, f());
    m.material = done.get(k)!;
  });
  // the shadows stay on the page while the tower turns
  root.updateMatrixWorld(true);
  for (const n of ['ombra_torre', 'ombra_pagine', 'ombra_aperto']) { const o = root.getObjectByName(n); if (o) { root.attach(o); o.renderOrder = 1; } }
  // tall screens look past the near edge of the table: the same stone goes on, lit like its edge
  {
    const t = get('tavolo'), G = t.geometry, v = new Vector3();
    const q = Array.from({ length: G.attributes.position.count }, (_, i) => ({ p: v.fromBufferAttribute(G.attributes.position as BufferAttribute, i).applyMatrix4(t.matrixWorld).clone(), u: [G.attributes.uv.getX(i), G.attributes.uv.getY(i)], l: [G.attributes.uv1.getX(i), G.attributes.uv1.getY(i)] })).sort((a, b) => b.p.z - a.p.z || a.p.x - b.p.x);
    const [a, b, c0] = q, far = q[3], more = 3, back = c0.p.x < far.p.x ? c0 : far, k = more / (a.p.z - back.p.z);
    const row = (o: typeof a, z: number) => [o.p.x, o.p.y, o.p.z + z];
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([...row(a, 0), ...row(b, 0), ...row(a, more), ...row(b, more)], 3));
    const du = [(a.u[0] - back.u[0]) * k, (a.u[1] - back.u[1]) * k];
    g.setAttribute('uv', new Float32BufferAttribute([...a.u, ...b.u, a.u[0] + du[0], a.u[1] + du[1], b.u[0] + du[0], b.u[1] + du[1]], 2));
    g.setAttribute('uv1', new Float32BufferAttribute([...a.l, ...b.l, ...a.l, ...b.l], 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const more_ = new Mesh(g, t.material as Material);
    more_.renderOrder = t.renderOrder = -1;
    root.add(more_);
    flatOnes.push(t, more_);
  }
  const turn0 = torre.rotation.y;
  // the city: one picture, mirrored at the sides and with more sky above, so even the widest screen never sees its end
  let city: Group | null = null;
  const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
  root.getObjectByName('citta')?.removeFromParent();
  if (J.citta) {
    fondo.wrapS = MirroredRepeatWrapping;
    const im = fondo.image as { width: number; height: number }, w = J.citta.w, h = (w * im.height) / im.width;
    // in two halves, over and under the desk: the lacquer must only mirror the one over it
    city = new Group();
    const part = (y0: number, y1: number) => {
      const g = new PlaneGeometry(w * 3, y1 - y0), u = g.attributes.uv as BufferAttribute;
      for (let i = 0; i < 4; i++) u.setXY(i, u.getX(i) * 3 - 1, 1 - (mixed(y0, y1, u.getY(i)) - J.citta.giu) / h);
      const m = new Mesh(g, made.citta() as Material);
      m.position.y = (y0 + y1) / 2;
      city!.add(m);
      return m;
    };
    part(0, J.citta.giu + h * 1.5);
    flatOnes.push(part(J.citta.giu, 0));
    city.position.set(J.citta.x0 + w / 2, 0, J.citta.z);
    root.add(city);
  }
  const cityX = city?.position.x ?? 0;

  /* ---- what you see only while it opens: the cloth cover, its spine, the pages that turn one after the other ---- */
  const hard = root.getObjectByName('cartone_libro')!;
  const opening = new Group();
  {
    const cloth = new Color(J.tela), sh = { uFold: fold, uCol: { value: cloth }, uVeil: veil, uPaper: paper };
    const lit = `float lum27(vec3 n) { return 0.42 + 0.62 * clamp(dot(n, vec3(-0.742, 0.557, 0.371)), 0.0, 1.0); }`;
    const end = '\n#include <colorspace_fragment>\n}';
    const PW = 0.252, PD = 0.33, T0 = 0.0038;
    const board = (left: boolean) => { const g = new BoxGeometry(PW, T0, PD); g.translate(left ? -PW / 2 - 0.0005 : PW / 2 + 0.0005, T0 / 2, 0); return g; };
    const bm = new ShaderMaterial({ uniforms: sh, side: DoubleSide, vertexShader: FOLD + lit + `varying float vL; varying vec3 vQ;
      void main() { vec3 n = normal; vQ = vec3(abs(position.x), position.z, -normal.y); if (position.x < 0.0) { float a = uFold * 3.14159265; n = vec3(n.x * cos(a) + n.y * sin(a), -n.x * sin(a) + n.y * cos(a), n.z); }
        vL = lum27(n); gl_Position = projectionMatrix * viewMatrix * vec4(fold27(position), 1.0); }`,
      // linen, with a thin line of gold pressed along the edge
      fragmentShader: `uniform vec3 uCol, uPaper; uniform float uVeil; varying float vL; varying vec3 vQ;
      void main() {
        vec2 c = floor(vQ.xy * 1100.0); float h = fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453), w = fwidth(vQ.x) + fwidth(vQ.y);
        vec3 col = uCol * vL * (1.0 + 0.10 * (h - 0.5) * smoothstep(0.004, 0.0006, w));
        float d = min(min(vQ.x - 0.018, 0.252 - vQ.x), 0.165 - abs(vQ.y)) - 0.014;
        col = mix(col, vec3(0.80, 0.55, 0.26) * (0.55 + 0.6 * vL), step(0.5, vQ.z) * (1.0 - smoothstep(0.0005, 0.0005 + w * 0.6, abs(d))));
        gl_FragColor = vec4(mix(col, uPaper, uVeil), 1.0);` + end });
    opening.add(new Mesh(board(true), bm), new Mesh(board(false), bm));
    // the spine: round when the book is closed, flat on the table when it is open
    const sp = new PlaneGeometry(1, PD, 10, 1); sp.rotateX(-Math.PI / 2);
    opening.add(new Mesh(sp, new ShaderMaterial({ uniforms: sh, side: DoubleSide, vertexShader: lit + `uniform float uFold; varying float vL;
      void main() { float a = (position.x + 0.5) * 3.14159265, k = uFold;
        vec3 c = vec3(-sin(a) * 0.011, ${H0} - cos(a) * ${H0}, position.z), o = vec3(position.x * 0.02, 0.0012, position.z);
        vL = lum27(normalize(vec3(-sin(a), -cos(a) * k + (1.0 - k), 0.0)));
        gl_Position = projectionMatrix * viewMatrix * vec4(mix(o, c, k), 1.0); }`,
      fragmentShader: 'uniform vec3 uCol, uPaper; uniform float uVeil; varying float vL; void main() { gl_FragColor = vec4(mix(uCol * vL, uPaper, uVeil), 1.0);' + end })));
    const N = small ? 12 : 18;
    const pg = new InstancedBufferGeometry(), strip = new PlaneGeometry(1, 1, 16, 1);
    pg.index = strip.index; pg.setAttribute('position', strip.getAttribute('position')); pg.instanceCount = N;
    pg.setAttribute('k', new InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, i) => i / (N - 1))), 1));
    pages.value = 0;
    opening.add(new Mesh(pg, new ShaderMaterial({ uniforms: { uT: pages, uVeil: veil, uPaper: paper }, side: DoubleSide, vertexShader: `uniform float uT; attribute float k; varying float vL; varying vec2 vU;
      void main() {
        float q = clamp((uT - 0.06 - 0.27 * k) / 0.55, 0.0, 1.0); q = q * q * (3.0 - 2.0 * q);
        float th = 3.14159265 * q, c = -1.5 * sin(th) * (0.7 + 0.5 * k) / 0.24, u = (position.x + 0.5) * 0.238;
        float a = th + c * u, y0 = mix(mix(0.0268 + 0.0100 * (1.0 - k), 0.0185, q), ${H0}, sin(th));
        vec2 p = abs(c) < 0.05 ? u * vec2(cos(th), sin(th)) : vec2(sin(a) - sin(th), cos(th) - cos(a)) / c;
        vec2 n = vec2(-sin(a), cos(a));
        vL = 0.60 + 0.40 * abs(dot(n, vec2(-0.8, 0.6))); vU = vec2(u, k);
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x, y0 + p.y, position.y * 0.318, 1.0); }`,
      fragmentShader: 'uniform vec3 uPaper; uniform float uVeil; varying float vL; varying vec2 vU; void main() { gl_FragColor = vec4(mix(vec3(0.86, 0.79, 0.68) * vL * (0.72 + 0.28 * smoothstep(0.0, 0.05, vU.x)), uPaper, uVeil), 1.0);' + end })));
    for (const o of opening.children) o.frustumCulled = false;
    root.add(opening);
  }

  /* ---- the three books ---- */
  const touch: Object3D[] = [];
  const shade = get('ombra_libro');
  root.attach(shade);
  const reel = J.libri.reel.pos;
  const books = IDS.map((id, i) => {
    const node = root.getObjectByName('libro_' + id)!;
    const hinge = root.getObjectByName('perno_' + id)!;
    const own = { value: 0 };
    const body = V(new MeshBasicMaterial({ map: cotto }), own);
    node.traverse((o) => { o.userData.id = id; const m = o as Mesh; if (m.isMesh) m.material = body; });
    const cover = get('cop_' + id);
    const cm = (cover.material = V(new MeshBasicMaterial({ map: mini[i], lightMap: light1, lightMapIntensity: LM }), own, satin, 'satinata'));
    put(cm, `/studio/book_${id}_${lang}_mobile.webp`);
    const heap = J.pila[id];
    const page = get('pagina_' + id);
    page.material = V(new MeshBasicMaterial({ color: '#f6f2ea', map: dot }), own, undefined, 'carta');
    // the other real page, printed inside the cover
    const g = new PlaneGeometry(0.205, 0.274);
    g.rotateX(-Math.PI / 2);
    g.rotateZ(Math.PI);
    const inner = new Mesh(g, V(new MeshBasicMaterial({ color: '#efe9de', map: dot }), own, undefined, 'carta'));
    inner.position.set(0.1055, -0.0008, 0);
    hinge.add(inner);
    touch.push(node);
    // its own shadow on the stone
    const sh = i === 1 ? shade : shade.clone();
    const sm = (sh.material = shadow(oLibro));
    const [x, y, z] = J.libri[id].pos;
    const row = new Vector3(x, y, z), q1 = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), J.libri[id].gira_y);
    const pile = new Vector3(...(heap.pos as [number, number, number])), q0 = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), heap.gira_y);
    node.position.set(x, y, z);
    node.rotation.set(0, J.libri[id].gira_y, 0);
    if (i !== 1) root.add(sh);
    const sx = sh.position.x + x - reel[0], sz = sh.position.z + z - reel[2];
    sh.position.x = sx; sh.position.z = sz;
    sh.renderOrder = 1;
    flatOnes.push(sh);
    return {
      id, node, page, inner, cover, w: J.libro.w as number, h: J.libro.h as number, pos: node.position.clone(), quat: node.quaternion.clone(),
      face: new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2),
      /** From the pile to its place in the row, while you arrive (0 to 1). */
      place(t: number) {
        this.pos.lerpVectors(pile, row, t); this.pos.y += Math.sin(Math.PI * t) * 0.035;
        this.quat.slerpQuaternions(q0, q1, t);
        sh.position.x = sx + this.pos.x - x; sh.position.z = sz + this.pos.z - z;
      },
      low: 1,
      open(t: number) { hinge.rotation.z = t * 2.74; },
      air(t: number, up: number) { own.value = veil.value * Math.max(0, 1 - t * 14); sm.opacity = Math.max(0, 1 - t * 3.2) * (1 - up * 0.3) * Math.max(0.15, 1 - this.pos.y * 22); sh.visible = sm.opacity > 0.004; },
      got: false,
    };
  });

  for (const n of ['ombra_torre', 'ombra_pagine', 'ombra_aperto']) { const o = root.getObjectByName(n); if (o) flatOnes.push(o); }
  /* ---- laptop and phone ---- */
  const lid = root.getObjectByName('portatile_perno')!, lid0 = lid.quaternion.clone(), lidQ = new Quaternion(), lidX = new Vector3(1, 0, 0);
  const scr = get('schermo'), tel = get('schermo_telefono');
  const crop = (t: Texture, img: number, hole: number) => { const k = hole / img; t.repeat.set(k < 1 ? k : 1, k < 1 ? 1 : 1 / k); t.offset.set((1 - t.repeat.x) / 2, (1 - t.repeat.y) / 2); };
  // the film takes the place of its picture inside the same shader (nothing to compile while you scroll)
  const vid = { value: dot as Texture }, vidOn = { value: 0 };
  const scrMat = (scr.material = V(new MeshBasicMaterial({ color: '#15171a', map: dot }), veil, (s) => {
    s.uniforms.uVid = vid; s.uniforms.uOn = vidOn;
    s.fragmentShader = 'uniform sampler2D uVid;uniform float uOn;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (uOn > 0.0) { vec3 f27 = texture2D(uVid, vMapUv).rgb; diffuseColor.rgb = mix(pow((f27 + 0.055) / 1.055, vec3(2.4)), f27 / 12.92, vec3(lessThanEqual(f27, vec3(0.04045)))); }`);
  }, 'film'));
  put(scrMat, '/interactive/kilvan-800.webp', (t) => crop(t, 16 / 9, 1.6));
  let video: HTMLVideoElement | null = null, vt: VideoTexture | null = null, on = false, stop = 0;
  let part = 1;
  let club: Texture | null = null;
  put((tel.material = V(new MeshBasicMaterial({ color: '#f6f6f4', map: dot }))), DIR + (small ? 'club-m.webp' : 'club.webp'), (t) => { const i = t.image as HTMLImageElement; club = t; part = (2.198 * i.width) / i.height; t.repeat.set(1, part); });

  const P = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const S = J.soggetti;
  // the phone leans back on its stand: the camera looks at it almost straight on, so the covers read
  tel.geometry.computeBoundingBox();
  const telAt = tel.localToWorld(tel.geometry.boundingBox!.getCenter(new Vector3()));
  const telN = (() => {
    const a = tel.geometry.attributes.position as BufferAttribute, i = tel.geometry.index, k = (n: number) => tel.localToWorld(new Vector3().fromBufferAttribute(a, i ? i.getX(n) : n));
    const o = k(0), n = k(1).sub(o).cross(k(2).sub(o)).normalize();
    return n.z < 0 ? n.negate() : n;
  })();
  const telAz = Math.atan2(telN.x, telN.z), telEl = Math.asin(telN.y);
  const c = (k: string) => P(...(S[k].centro as [number, number, number]));
  const stops: Stop[] = [
    { at: c('apertura'), d: { az: S.apertura.az, el: S.apertura.el, w: 0.56, h: 0.49 }, m: { az: -0.05, el: 0.17, w: 0.52, h: 0.49 } },
    { at: c('libri'), d: { az: 0, el: S.libri.el, w: 0.8, h: 0.5 }, m: { az: 0, el: 0.98, w: 0.74, h: 0.36 } },
    { at: c('lezioni'), d: { az: S.lezioni.az, el: S.lezioni.el, w: 0.46, h: 0.33 }, m: { az: -0.14, el: 0.27, w: 0.39, h: 0.29 } },
    { at: telAt, d: { az: telAz, el: telEl * 0.95, w: 0.12, h: 0.17 }, m: { az: telAz, el: telEl * 0.95, w: 0.11, h: 0.166 } },
    { at: new Vector3(telAt.x - 0.5, 0.36, telAt.z - 0.1), d: { az: -0.1, el: 0.05, w: 1.5, h: 0.86 }, m: { az: -0.1, el: 0.05, w: 0.6, h: 0.95 } },
  ];

  return {
    root, stops, books, touch, back: J.fondo as string,
    tower(g: number, spin: number) {
      const e = 1 - Math.pow(1 - g, 2);
      grow.value = e;
      torre.visible = g > 0.002;
      torre.rotation.y = turn0 + spin;
      sTorre.opacity = sPagine.opacity = e;
      acqua.offset.y = g * 0.9 + spin * 0.12;
    },
    /** The city is far away: it goes almost along with you. */
    follow(x: number) { if (city) city.position.x = cityX + 0.86 * (x + 0.081); },
    /** On while the room under the desk is drawn. */
    mirror(on: boolean) { for (const o of flatOnes) if (on) { o.userData.was = o.visible; o.visible = false; } else o.visible = o.userData.was; },
    /** The book: 0 closed, 1 open and flat. */
    book(t: number) {
      const on = t < 1;
      fold.value = 1 - sm(sm(t / 0.72));
      pages.value = t;
      opening.visible = on; hard.visible = !on;
    },
    /** The laptop opens while you come to it. */
    laptop(t: number) { lid.quaternion.copy(lid0).multiply(lidQ.setFromAxisAngle(lidX, 1.5 * (1 - t))); },
    veil(v: number) { veil.value = v * 0.46; },
    /** The list of the courses on the phone: 0 the first, 1 the last. */
    phone(s: number) { if (club) club.offset.y = (1 - part) * s; },
    /** The glass of the phone, and how many times taller than it the list is. */
    glass: tel, list: () => 1 / part,
    film(play: boolean, frame: () => void) {
      if (play === on) return;
      on = play;
      if (!play) { video?.pause(); return; }
      if (!video) {
        video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: small ? '/interactive/kilvan-m.mp4' : '/interactive/kilvan.mp4' });
        const v = video;
        const next = () => {
          if (v !== video) return;
          if (!vt) { vt = new VideoTexture(v); vt.flipY = false; vid.value = vt; vidOn.value = 1; }
          frame();
          stop = v.requestVideoFrameCallback?.(next) ?? 0;
        };
        stop = v.requestVideoFrameCallback?.(next) ?? 0;
      }
      video.play().catch(() => {});
    },
    /** The book you take: its cover at full size and two real pages of it. */
    fetchPages(id: string, again: () => void) {
      const b = books.find((x) => x.id === id)!;
      if (b.got) return;
      b.got = true;
      const l = id === 'reel' ? 'en' : lang; // playbook 02 exists in English only
      const page = (mesh: Mesh, u: string, gltf: boolean) => pic(u, gltf).then((t) => { const m = mesh.material as MeshBasicMaterial; m.map = t; m.color.set('#fff'); again(); }).catch(() => {});
      page(b.page, `${DIR}pagina_${id}_${l}.webp`, true);
      page(b.inner, `${DIR}interno_${id}_${l}.webp`, false);
      if (!small) page(b.cover, `/studio/book_${id}_${lang}.webp`, true);
    },
    rest(done: () => void) { return (asked ??= Promise.all(wait.map((f) => f(done)))); },
    warm(gl: WebGLRenderer) { card = gl; all.forEach((t) => gl.initTexture(t)); },
    dispose() {
      if (video) { if (stop) video.cancelVideoFrameCallback?.(stop); video.pause(); video.removeAttribute('src'); video.load(); video = null; }
      root.traverse((o) => { const m = o as Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as Material).dispose(); } });
      vt?.dispose();
      all.forEach((t) => t.dispose());
    },
  };
}
