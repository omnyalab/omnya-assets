/* The Villa, Six Fisher Island: mappetta in tempo reale */
window.Mappa = (() => {
'use strict';
const TR = D.tr, box = document.getElementById('dove'), cv = box.querySelector('canvas'), g = cv.getContext('2d'), et = document.getElementById('stanza'), pi = document.getElementById('piano'), BASE = document.documentElement.dataset.media;
const L = document.documentElement.lang === 'it' ? 1 : 0, NOMI = Object.fromEntries(D.R.map(r => [r.id, r.n[L]])), T = L ? { c: 'Corridoio', g: 'Giardino', p: 'Piano terra' } : { c: 'Hallway', g: 'Garden', p: 'Ground floor' };
const giro = a => Math.atan2(Math.sin(a), Math.cos(a)), mix = (a, b, k) => a + (b - a) * k, sm = u => (u = Math.min(1, Math.max(0, u)), u * u * (3 - 2 * u));
const cat = (a, b, c, d, f) => .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
const punto = (n, q) => { const t = TR[n], N = (t.length - 1) / 4, x = Math.max(0, Math.min(N - 1, q / 2)), i = Math.min(N - 1, Math.floor(x)), f = x - i, v = (j, k) => t[1 + 4 * Math.max(0, Math.min(N - 1, j)) + k];
  return { x: cat(v(i - 1, 0), v(i, 0), v(i + 1, 0), v(i + 2, 0), f) / 100, z: cat(v(i - 1, 1), v(i, 1), v(i + 1, 1), v(i + 2, 1), f) / 100, y: cat(v(i - 1, 2), v(i, 2), v(i + 1, 2), v(i + 2, 2), f) / 1e3 }; };
// u = quanto del passaggio e' gia' andato, da 0 a 1
const clip = (k, u) => TR[k] ? punto(k, u * (TR[k][0] - 1)) : (k = k.split('-').reverse().join('-'), TR[k] ? punto(k, (1 - u) * (TR[k][0] - 1)) : null);
let sporco = true;
const mip = (src, x, z, w, h) => { const o = { x, z, w, h, L: [] }, i = new Image; i.src = BASE + src; i.onload = () => { let c = i, a = i.naturalWidth, b = i.naturalHeight; o.L.push([i, a]); while (a > 240) { a >>= 1; b >>= 1; const n = document.createElement('canvas'); n.width = a; n.height = b; const e = n.getContext('2d'); e.imageSmoothingQuality = 'high'; e.drawImage(c, 0, 0, a, b); o.L.push([n, a]); c = n; } sporco = true; }; return o; };
const IM = [mip('fondo.webp', -147, -220, 340, 300), mip('pianta.webp', -11, -38.5, 62, 74)];
const S = { x: 31.28, z: 15.92, y: 0 }, V = { x: 23.5, z: 15.5, s: .004 }, vv = { x: 0, z: 0, s: 0 };
let meta = null, salto = null, W = 0, H = 0, dpr = 1, prima = 0, scia = [], primo = true;
const tele = () => matchMedia('(max-width:900px)').matches;
new ResizeObserver(() => { const r = cv.getBoundingClientRect(); dpr = Math.min(3, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); sporco = true; }).observe(cv);
const riquadro = p => { let a; if (tele()) a = [p.x - 15, p.z - 15, p.x + 15, p.z + 15]; else { const k = sm((1.6 - p.z) / 7), c = [-3.5, -1.5, 50.5, 32.5], e = [-12, -39.5, 52.5, 5]; a = c.map((v, i) => mix(v, e[i], k)); }
  return { x: (a[0] + a[2]) / 2, z: (a[1] + a[3]) / 2, s: Math.min(W / (a[2] - a[0]), H / (a[3] - a[1])) || 1 }; };
const disegna = o => { if (!o.L.length) return; const s = V.s, w = o.w * s, px = w * dpr; let k = 0; while (k + 1 < o.L.length && o.L[k + 1][1] >= px) k++; g.drawImage(o.L[k][0], (o.x - V.x) * s + W / 2, (o.z - V.z) * s + H / 2, w, o.h * s); };
const molla = (k, b, dt, w) => { const d = V[k] - b, t = (vv[k] + w * d) * dt, e = Math.exp(-w * dt); V[k] = b + (d + t) * e; vv[k] = (vv[k] - w * t) * e; };
const nomeDi = p => { const r = D.stanze.find(r => p.x >= r[1] && p.x < r[3] && p.z >= r[2] && p.z < r[4]); return r ? NOMI[r[0]] || T.g : T.c; };
let ultimo = '';
const passo = (ora, p, nome) => {
  const dt = Math.min(.05, (ora - prima) / 1e3 || .016); prima = ora; if (!p || !W) return;
  if (meta && Math.hypot(p.x - meta.x, p.z - meta.z) > 1.2 + dt * 70 && !primo) { salto = { x: S.x, z: S.z, y: S.y, t: ora }; scia = []; } meta = { ...p };
  let q = p; if (salto) { const u = sm((ora - salto.t) / 900); q = { x: mix(salto.x, p.x, u), z: mix(salto.z, p.z, u), y: salto.y + giro(p.y - salto.y) * u }; if (u >= 1) salto = null; }
  const fermo = Math.hypot(q.x - S.x, q.z - S.z) < 5e-4 && Math.abs(giro(q.y - S.y)) < 5e-4; S.x = q.x; S.z = q.z; S.y = q.y;
  const b = riquadro(S); if (primo) { V.x = b.x; V.z = b.z; V.s = b.s; primo = false; } else { const w = tele() ? 9 : 6.5; molla('x', b.x, dt, w); molla('z', b.z, dt, w); V.s = Math.log(V.s); molla('s', Math.log(b.s), dt, w); V.s = Math.exp(V.s); }
  if (!fermo && !salto) { const u = scia[scia.length - 1]; if (!u || Math.hypot(u[0] - S.x, u[1] - S.z) * V.s > 1.2) scia.push([S.x, S.z, ora]); } while (scia.length && ora - scia[0][2] > 2600) scia.shift();
  const quieto = fermo && !sporco && !scia.length && !salto && Math.abs(V.x - b.x) + Math.abs(V.z - b.z) < .003 && Math.abs(V.s / b.s - 1) < 5e-4;
  const n = nome || nomeDi(S), zona = p.z < 2 ? T.g : T.p; if (n + zona !== ultimo) { ultimo = n + zona; et.textContent = n; pi.textContent = zona; } if (quieto) return;
  sporco = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#90b9c1'; g.fillRect(0, 0, W, H); IM.forEach(disegna);
  const X = x => (x - V.x) * V.s + W / 2, Z = z => (z - V.z) * V.s + H / 2, px = X(S.x), pz = Z(S.z); g.lineCap = 'round'; g.lineWidth = 3;
  for (let i = 1; i < scia.length; i++) { const a = scia[i - 1], c = scia[i]; g.strokeStyle = `rgba(200,85,27,${(.6 * (1 - (ora - c[2]) / 2600)).toFixed(3)})`; g.beginPath(); g.moveTo(X(a[0]), Z(a[1])); g.lineTo(X(c[0]), Z(c[1])); g.stroke(); }
  const R = Math.max(26, Math.min(46, W * .13)), a = S.y - Math.PI / 2, co = g.createRadialGradient(px, pz, 4, px, pz, R); co.addColorStop(0, 'rgba(200,85,27,.85)'); co.addColorStop(.55, 'rgba(200,85,27,.42)'); co.addColorStop(1, 'rgba(200,85,27,0)');
  g.fillStyle = co; g.beginPath(); g.moveTo(px, pz); g.arc(px, pz, R, a - .78, a + .78); g.closePath(); g.fill();
  g.shadowColor = 'rgba(11,47,51,.45)'; g.shadowBlur = 5; g.fillStyle = '#fff'; g.beginPath(); g.arc(px, pz, 7.5, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#c8551b'; g.beginPath(); g.arc(px, pz, 5, 0, 7); g.fill(); };
return { passo, clip, stato: () => ({ x: S.x, z: S.z, y: S.y, nome: et.textContent }) };
})();

/* guardarsi attorno: la stanza a 360 gradi, con la foto originale davanti */
const Gira = (() => {
const c = document.querySelector('#sfera'), g = c.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) return null;
const BASE = document.documentElement.dataset.media, LAT = 76 * Math.PI / 180, PI = Math.PI;
const S = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
g.attachShader(p, S(g.VERTEX_SHADER, '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}'));
g.attachShader(p, S(g.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 v;uniform sampler2D t,h;uniform vec4 u,w,b;uniform float r,n;out vec4 o;const float P=3.14159265;
void main(){vec2 q=vec2(v.x*u.z*u.w,v.y*u.z);q=mat2(cos(r),sin(r),-sin(r),cos(r))*q;vec3 d=normalize(vec3(q,-1.));float s=sin(u.y),k=cos(u.y);d=vec3(d.x,d.y*k-d.z*s,d.y*s+d.z*k);
float l=atan(d.x,-d.z)+u.x,L=b.y-b.x,x=l-b.x;x-=floor(x/(2.*P))*2.*P;if(b.w<.5&&x>L)x=x-L<P-.5*L?L:0.;
vec2 e=vec2(x/L,(b.z-asin(clamp(d.y,-1.,1.)))/(2.*b.z)),dx=dFdx(vec2(l/L,e.y)),dy=dFdy(vec2(l/L,e.y));dx.x-=round(dx.x*L/(2.*P))*2.*P/L;dy.x-=round(dy.x*L/(2.*P))*2.*P/L;vec3 c=textureGrad(t,e,dx,dy).rgb;
if(n>0.){float a=l-w.x,m0=length(d.xz);vec3 q3=vec3(sin(a)*m0,d.y,-cos(a)*m0);float s1=sin(w.y),k1=cos(w.y);q3=vec3(q3.x,q3.y*k1+q3.z*s1,-q3.y*s1+q3.z*k1);vec2 p=q3.xy/max(-q3.z,1e-4);
p=mat2(cos(w.z),-sin(w.z),sin(w.z),cos(w.z))*p;p/=vec2(w.w*16./9.,w.w);vec2 f=p*vec2(.5,-.5)+.5,fx=dFdx(f),fy=dFdy(f),g=smoothstep(vec2(0.),vec2(.045,.08),1.-abs(p));float m=q3.z<-.05?g.x*g.y*n:0.;c=mix(c,textureGrad(h,f,fx,fy).rgb,m);}o=vec4(c,1.);}`));
g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
const la = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(la); g.vertexAttribPointer(la, 2, g.FLOAT, false, 0, 0);
const [U, Ur, Uw, Un, Ub] = ['u', 'r', 'w', 'n', 'b'].map(k => g.getUniformLocation(p, k)), AF = g.getExtension('EXT_texture_filter_anisotropic'), MT = g.getParameter(g.MAX_TEXTURE_SIZE), V0 = 33.5 * PI / 180;
g.uniform1i(g.getUniformLocation(p, 't'), 0); g.uniform1i(g.getUniformLocation(p, 'h'), 1);
let FO = null, fo = 0, Tx = null, chi = '', o = { y: 0, p: 0, r: 0 }, arco = null, y = 0, q = 0, z = 1, ty = 0, tq = 0, tz = 1, giu = false, vivo = false, prima = 0, torna = null, dice = null;
const alt = () => Math.tan(V0) * Math.min(1, 16 / 9 / (innerWidth / innerHeight));
// quanto si vede ai lati quando si guarda in su o in giu': non si va oltre i bordi della stanza
const largo = (pp, h, v) => Math.atan2(h, Math.cos(pp) - v * Math.abs(Math.sin(pp)));
const limita = () => { const a = innerWidth / innerHeight; let v = alt() * tz, P = LAT - .03 - Math.atan(v);
  if (arco) { const m0 = (arco[1] - arco[0]) / 2 - .01; if (Math.atan(v * a) > m0) { tz *= Math.tan(m0) / (v * a); v = alt() * tz; } if (largo(P, v * a, v) > m0) { let A = 0, B = P; for (let i = 0; i < 18; i++) { const m = (A + B) / 2; largo(m, v * a, v) > m0 ? B = m : A = m; } P = A; } }
  tq = Math.max(-P, Math.min(P, tq)); if (arco) { const m = largo(tq, v * a, v) + .005; ty = Math.max(arco[0] + m, Math.min(arco[1] - m, ty)); } };
const dis = () => { if (!Tx) return; const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } g.viewport(0, 0, w, h);
  g.uniform4f(U, y, q, alt() * z, w / h); g.uniform1f(Ur, o.r * Math.max(0, 1 - Math.hypot(y - o.y, q - o.p) * 2)); g.uniform4f(Uw, o.y, o.p, o.r, Math.tan(V0)); g.uniform4f(Ub, arco ? arco[0] : -PI, arco ? arco[1] : PI, LAT, arco ? 0 : 1);
  fo = FO ? Math.min(1, fo + (vivo ? .12 : 1)) : 0; g.uniform1f(Un, fo); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, FO || Tx); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, Tx); g.drawArrays(g.TRIANGLES, 0, 3); };
const passo = t => { if (!vivo) return; const dt = Math.min(.05, (t - prima) / 1e3 || .016); prima = t;
  if (torna) { const k = Math.min(1, (t - torna.t) / torna.d), e = k * k * k * (k * (k * 6 - 15) + 10); y = ty = torna.y + (o.y - torna.y) * e; q = tq = torna.q + (o.p - torna.q) * e; z = tz = torna.z + (1 - torna.z) * e; if (k === 1) { const f = torna.f; torna = null; dis(); dice?.(y); f(); requestAnimationFrame(passo); return; } }
  else { limita(); const k = 1 - Math.exp(-dt * (giu ? 26 : 9)); y += (ty - y) * k; q += (tq - q) * k; z += (tz - z) * k; } dis(); dice?.(y); requestAnimationFrame(passo); };
const cassa = new Map, freni = new Map; let voluto = '', fatto = null;
const basta = id => { for (const [u, a] of [...freni]) if (!id || !u.startsWith(id)) { a.abort(); freni.delete(u); cassa.delete(u); } };
const prendi = (u, alta) => { if (cassa.has(u)) { const k = cassa.get(u); cassa.delete(u); cassa.set(u, k); return k; } const a = new AbortController; freni.set(u, a);
  const k = fetch(BASE + u, { signal: a.signal, priority: alta ? 'high' : 'low' }).then(r => { if (!r.ok) throw Error(u); return r.blob(); }).then(b => { freni.delete(u); return b; }); k.catch(() => { freni.delete(u); if (cassa.get(u) === k) cassa.delete(u); }); cassa.set(u, k);
  for (const n of [...cassa.keys()]) { if (cassa.size <= 14) break; if (!freni.has(n)) cassa.delete(n); } return k; };
const posa = async (u, id, gira) => { const b = await createImageBitmap(await prendi(u, true)); if (voluto !== id || b.width > MT) { b.close(); return null; }
  const W = b.width, H = b.height, N = g.createTexture(), s = W > 4096 ? 64 : 128, lega = () => { g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, N); }; lega(); g.texStorage2D(g.TEXTURE_2D, Math.floor(Math.log2(Math.max(W, H))) + 1, g.RGBA8, W, H); let t0 = performance.now();
  for (let y0 = 0; y0 < H; y0 += s) { const h = Math.min(s, H - y0), st = await createImageBitmap(b, 0, y0, W, h); if (voluto !== id) { st.close(); b.close(); g.deleteTexture(N); return null; } lega(); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y0, W, h, g.RGBA, g.UNSIGNED_BYTE, st); st.close(); if (performance.now() - t0 > 5) { await new Promise(r => requestAnimationFrame(r)); t0 = performance.now(); } }
  b.close(); lega(); g.generateMipmap(g.TEXTURE_2D); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, gira ? g.REPEAT : g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); if (AF) g.texParameterf(g.TEXTURE_2D, AF.TEXTURE_MAX_ANISOTROPY_EXT, 8); return N; };
const metti = (id, f, ini, lati) => { if (voluto === id && fatto) return fatto; if (vivo) return Promise.reject(); voluto = id; const mio = {}; fatto = mio;
  mio.pronta = (async () => { const N = await posa(f.p, id, !lati); if (!N) throw 0; if (Tx) g.deleteTexture(Tx); if (FO) g.deleteTexture(FO); Tx = N; FO = null; fo = 0; chi = id; arco = lati ? lati.map(v => v * PI / 180) : null; o = { y: ini[0], p: ini[1], r: ini[2] }; y = ty = o.y; q = tq = o.p; z = tz = 1; dis(); })();
  mio.davanti = mio.pronta.then(() => posa(f.v, id, false)).then(n => { if (n) { FO = n; fo = vivo ? 0 : 1; if (!vivo) dis(); } });
  mio.intera = mio.davanti.catch(() => {}).then(async () => { if (voluto !== id) throw 0; const n = await posa(f.g, id, !lati); if (!n) return; const v = Tx; Tx = n; g.deleteTexture(v); if (!vivo) dis(); });
  for (const k of [mio.pronta, mio.davanti, mio.intera]) k.catch(() => { if (fatto === mio) { fatto = null; if (chi !== id) voluto = ''; } }); return mio; };
const muovi = (dx, dy) => { const k = 2 * Math.atan(alt() * z) / innerHeight * 1.25; ty -= dx * k; tq += dy * k; limita(); }, zoom = k => { tz = Math.max(.42, Math.min(1.12, tz * k)); limita(); };
const D2 = new Map; let dist = 0, vx = 0, vy = 0, ut = 0;
c.addEventListener('pointerdown', e => { if (!vivo || torna) return; c.setPointerCapture(e.pointerId); D2.set(e.pointerId, [e.clientX, e.clientY]); giu = true; ty = y; tq = q; vx = vy = 0; ut = e.timeStamp; c.classList.add('giu'); if (D2.size === 2) { const [a, b] = [...D2.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
c.addEventListener('pointermove', e => { const m = D2.get(e.pointerId); if (!m || torna) return; const dx = e.clientX - m[0], dy = e.clientY - m[1]; D2.set(e.pointerId, [e.clientX, e.clientY]); if (D2.size === 2) { const [a, b] = [...D2.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) zoom(dist / n); dist = n; return; }
  const dt = Math.max(4, e.timeStamp - ut); ut = e.timeStamp; vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; muovi(dx, dy); });
const su = e => { if (!D2.delete(e.pointerId)) return; if (!D2.size) { giu = false; c.classList.remove('giu'); if (e.timeStamp - ut < 60 && !torna) muovi(vx * 170, vy * 110); } dist = 0; };
c.addEventListener('pointerup', su); c.addEventListener('pointercancel', su); c.addEventListener('wheel', e => { if (!vivo) return; e.preventDefault(); zoom(Math.exp(e.deltaY * (e.ctrlKey ? .008 : .0012))); }, { passive: false }); addEventListener('resize', () => { if (vivo) dis(); });
return { basta, prendi, metti, parti(f, ev) { dice = f; vivo = true; prima = performance.now(); if (ev) { D2.set(ev.pointerId, [ev.clientX, ev.clientY]); giu = true; ut = ev.timeStamp; try { c.setPointerCapture(ev.pointerId); } catch {} c.classList.add('giu'); } requestAnimationFrame(passo); },
  casa: () => new Promise(r => { while (y - o.y > PI) y -= 2 * PI; while (y - o.y < -PI) y += 2 * PI; D2.clear(); giu = false; const a = Math.hypot(y - o.y, q - o.p) + Math.abs(z - 1); if (a < .004) return r(); torna = { t: performance.now(), d: Math.min(1100, 350 + a * 330), y, q, z, f: r }; }),
  ferma() { vivo = false; D2.clear(); giu = false; c.classList.remove('giu'); }, gira: (a, b) => { ty += a; tq += b; limita(); }, stato: () => ({ chi, y, q, z, vivo, torna: !!torna }) };
})();

/* la visita */
(() => {
'use strict';
const $ = q => document.querySelector(q), HTML = document.documentElement, IT = HTML.lang === 'it', M = HTML.dataset.media, B = document.body, R = D.R.map(r => ({ ...r, n: r.n[IT ? 1 : 0] })), ix = Object.fromEntries(R.map((r, i) => [r.id, i])), E = new Set(D.E), ULT = R.at(-1).id, USCITA = '16';
const X = IT ? { g: ['Stanze', 'Giardino e acqua'], di: 'di', vai: 'Vai in giardino', walk: 'Cammina verso ', gir: 'Guardati attorno', foto: 'Torna alla foto', foto1: 'Foto', tvsu: 'Alza la TV', tvgiu: 'Abbassa la TV', tour: 'Giro completo', tour1: 'Giro', stop: 'Fermati qui', stop1: 'Ferma', ferma: 'Mi fermo a ', ferma1: 'Mi fermo', car: 'Carico', no: 'Questa vista non è disponibile', tr: 'Trascina per guardarti attorno', trz: 'Trascina per guardarti attorno, rotella per avvicinarti', trt: 'Trascina per guardarti attorno, pizzica per avvicinarti', trc: 'Trascina per guardarti attorno, o clicca una stanza per andarci', chiama: 'Contatta Beau', schermo: 'Schermo intero', esci: 'Esci' }
  : { g: ['Rooms', 'Garden and water'], di: 'of', vai: 'Go to the garden', walk: 'Walk to ', gir: 'Look around', foto: 'Back to the photo', foto1: 'Photo', tvsu: 'Raise the TV', tvgiu: 'Lower the TV', tour: 'Full tour', tour1: 'Tour', stop: 'Stop here', stop1: 'Stop', ferma: 'Stopping at ', ferma1: 'Stopping', car: 'Loading', no: 'This view is not available', tr: 'Drag to look around', trz: 'Drag to look around, scroll to zoom', trt: 'Drag to look around, pinch to zoom', trc: 'Drag to look around, or click a room to walk there', chiama: 'Contact Beau', schermo: 'Full screen', esci: 'Exit' };
const V = [$('#va'), $('#vb')], F = [$('#fa'), $('#fb')], lento = matchMedia('(prefers-reduced-motion:reduce)').matches, TOCCO = matchMedia('(pointer:coarse)').matches, PIC = TOCCO && Math.min(screen.width, screen.height) < 700;
const stretto = () => innerHeight < 520 || innerWidth < 700, dritto = () => innerHeight > innerWidth;
let daTasti = false; addEventListener('keydown', () => daTasti = true, true); addEventListener('pointerdown', () => daTasti = false, true); const fuoco = e => daTasti && e?.focus?.({ preventScroll: true });
let attiva = null, vivo = null, qui = D.inizio, tvSu = false, stato = 'foto', faccia = 0, coda = null, giro = 0, intorno = false, timer = 0, tour = false, visto = false;
const dorme = t => new Promise(r => setTimeout(r, t)), fotoDi = id => `${M}${id}${PIC ? '-m' : ''}.avif`;
// sul telefono in verticale il passaggio e' gia' tagliato sul centro; al ritorno c'e' una misura sola
const filmDi = k => { const avanti = k === '31t-31' || D.tr[k]; return `${M}${k}${avanti && PIC && dritto() ? '-m' : ''}.mp4`; };
const foto = async (id, t = .35) => { const a = F[faccia], b = F[1 - faccia]; b.src = fotoDi(id); try { await b.decode(); } catch {} b.style.setProperty('--t', t + 's'); b.style.zIndex = 3; a.style.zIndex = 2; void b.offsetWidth; b.style.opacity = 1; faccia = 1 - faccia; await dorme(t * 1e3 + 30); a.style.transition = 'none'; a.style.opacity = 0; void a.offsetWidth; a.style.transition = ''; };
const carica = (v, k) => { const u = filmDi(k); if (v.dataset.k !== k || v.getAttribute('src') !== u) { v.dataset.k = k; v.src = u; v.load(); } return v; };
const pieno = v => v.buffered.length && v.duration ? v.buffered.end(v.buffered.length - 1) / v.duration : 0;
const colmo = (v, ms) => new Promise(r => { const t0 = performance.now(), k = v.dataset.k, c = setInterval(() => { if (pieno(v) > .98 || v.dataset.k !== k || performance.now() - t0 > ms) { clearInterval(c); r(); } }, 80); });
const pronto = v => v.readyState >= 3 ? Promise.resolve() : new Promise((r, j) => { const via = f => () => { v.removeEventListener('canplay', s); v.removeEventListener('error', e); f(); }, s = via(r), e = via(() => j(Error('video'))); v.addEventListener('canplay', s); v.addEventListener('error', e); });
const primoQuadro = v => new Promise(r => { const t = setTimeout(r, 250); v.requestVideoFrameCallback ? v.requestVideoFrameCallback(() => { clearTimeout(t); r(); }) : setTimeout(r, 60); });
const dopoDi = id => R[ix[id] + 1]?.id, primaDi = id => R[ix[id] - 1]?.id;
const file360 = id => ({ p: id + '-360-s.webp', v: fotoDi(id).slice(M.length), g: id + '-360.avif' }), ha360 = id => !!Gira, puo360 = () => ha360(qui) && !(qui === ULT && tvSu);
const prepara360 = id => { try { const r = R[ix[id]]; return ha360(id) ? Gira.metti(id, file360(id), r.o, r.l) : Promise.reject(); } catch (e) { return Promise.reject(e); } };
// si prepara solo la fermata dopo, mai tutta la casa
const vicini = async () => { const q = qui, a = dopoDi(q), k = `${q}-${a}`, vale = () => q === qui && stato === 'foto';
  if (ha360(q)) await Promise.race([Promise.resolve(prepara360(q)).then(x => x.intera).catch(() => {}), dorme(5e3)]); if (!vale() || navigator.connection?.saveData) return;
  if (!a) { if (q === ULT) carica(V[0], '31-31t'); return; } if (E.has(k) && !lento) await colmo(V.find(v => v.dataset.k === k) || carica(V[0], k), 8e3); if (!vale()) return;
  const i = new Image; i.src = fotoDi(a); try { await i.decode(); } catch {} if (vale() && ha360(a)) { const f = file360(a); Gira.prendi(f.p).then(() => Gira.prendi(f.v)).then(() => vale() && Gira.prendi(f.g)).catch(() => {}); } };
const suona = async (k, mio, poi) => { Gira?.basta(poi); const v = V.find(x => x.dataset.k === k) || V.find(x => x.style.opacity !== '1') || V[0]; carica(v, k); const altro = V.find(x => x !== v), att = setTimeout(() => B.classList.add('attesa'), 220);
  try { await pronto(v); const t0 = performance.now(); while (v.readyState < 4 && performance.now() - t0 < 3e3) await dorme(60); } finally { clearTimeout(att); B.classList.remove('attesa'); } if (mio !== giro) return false;
  if (v.currentTime > .01) v.currentTime = 0; v.style.zIndex = 1; altro.style.zIndex = 0; v.style.opacity = 1; const q = primoQuadro(v); await v.play(); attiva = { v, k, t: 0 }; if (poi && ha360(poi)) colmo(v, 9e3).then(() => mio === giro && prepara360(poi)); await q;
  const f = F[faccia]; f.style.setProperty('--t', '.16s'); f.style.opacity = 0; await new Promise(r => { const fine = () => { v.removeEventListener('ended', fine); clearInterval(c); r(); }, c = setInterval(() => { if (mio !== giro || v.ended) fine(); }, 60); v.addEventListener('ended', fine); }); altro.style.opacity = 0; return mio === giro; };
const vai = async id => { if (!(id in ix) || id === qui && !intorno && stato === 'foto') return; if (stato !== 'foto') { coda = id; V.forEach(v => { if (!v.paused && v.duration) v.playbackRate = 2.5; }); return; }
  B.classList.remove('fine'); if (intorno) await esci360(); chiudi(); if (id === qui) return; const mio = ++giro; stato = 'clip'; B.classList.remove('inizio'); aiuto('');
  try { if (qui === ULT && tvSu) { mostraNome(ULT); await suona('31t-31', mio); await foto(ULT, .2); tvSu = false; } const k = `${qui}-${id}`, c = E.has(k) && !lento; mostraNome(id); if (c) await suona(k, mio, id); else { Gira?.basta(id); prepara360(id); } await foto(id, c ? .3 : lento ? .01 : .75); } catch { await foto(id, .5); }
  V.forEach(v => { v.pause(); v.playbackRate = 1; v.style.opacity = 0; }); attiva = null; qui = id; stato = 'foto'; disegna(); const c = coda; coda = null; if (c && c !== qui) vai(c); else { vicini(); if (qui === ULT && !visto) { visto = true; setTimeout(() => qui === ULT && stato === 'foto' && !intorno && !tour && finale(), lento ? 200 : 1300); } } };
const tv = async () => { if (stato !== 'foto' || qui !== ULT) return; if (intorno) await esci360(); const mio = ++giro; stato = 'clip'; const a = tvSu ? '31t' : '31', b = tvSu ? '31' : '31t'; try { if (!lento) await suona(`${a}-${b}`, mio); } catch {} await foto(b, lento ? .01 : .3); tvSu = !tvSu; V.forEach(v => { v.pause(); v.style.opacity = 0; }); attiva = null; stato = 'foto'; disegna(); const c = coda; coda = null; if (c) vai(c); else carica(V.find(v => v.dataset.k !== `${a}-${b}`) || V[0], `${b}-${a}`); };
/* in giro con lo sguardo */
const sfera = $('#sfera'), ST = Object.fromEntries(R.map(r => [r.id, r.s])); let dito = null;
const entra360 = async ev => { if (!puo360() || stato !== 'foto' || intorno) return; dito = ev || null; stato = 'carico'; const id = qui, lungo = setTimeout(() => $('#gira span').textContent = X.car, 600);
  try { const x = prepara360(id); if (!x.pronta) throw 0; await x.pronta; await Promise.race([x.davanti.catch(() => {}), dorme(350)]); } catch { clearTimeout(lungo); stato = 'foto'; disegna(); aiuto(X.no); return; } clearTimeout(lungo); const s = ST[id]; B.classList.remove('inizio', 'fine');
  Gira.parti(y => { vivo = { x: s[0], z: s[1], y: s[2] + y - R[ix[id]].o[0] }; }, dito); dito = null; sfera.style.zIndex = 4; sfera.style.opacity = 1; intorno = true; stato = 'foto'; B.classList.add('intorno'); disegna(); aiuto(TOCCO ? X.trt : X.trz); };
const esci360 = async () => { if (!intorno || stato === 'esce') return; stato = 'esce'; aiuto(''); await Gira.casa(); sfera.style.opacity = 0; await dorme(lento ? 30 : 380); Gira.ferma(); sfera.style.zIndex = 0; intorno = false; vivo = null; stato = 'foto'; B.classList.remove('intorno'); disegna(); };
/* giro completo: cammina da solo da una fermata all'altra */
const avviaFilm = async () => { if (stato !== 'foto' || tour) return; tour = true; if (intorno) await esci360(); chiudi(); aiuto(''); B.classList.remove('fine'); B.classList.add('film'); disegna(); if (qui === ULT) { if (tvSu) tvSu = false; await foto(D.inizio, lento ? .01 : .8); qui = D.inizio; disegna(); await dorme(900); } B.classList.remove('inizio');
  while (tour && dopoDi(qui)) { await vai(dopoDi(qui)); while (stato !== 'foto') await dorme(60); for (let i = 0; i < 24 && tour; i++) await dorme(100); } const arrivo = tour && qui === ULT; tour = false; B.classList.remove('film', 'fermo'); disegna(); if (arrivo) finale(); };
const fermaFilm = () => { if (!tour) return; tour = false; if (stato === 'clip') $('#film span').textContent = stretto() ? X.ferma1 : X.ferma + $('#nome').textContent; };
const finale = () => { if (stato !== 'foto') return; chiudi(); aiuto(''); B.classList.add('fine'); fuoco($('#beau')); };
const mostraNome = id => { $('#nome').textContent = R[ix[id]].n; $('#num').textContent = `${ix[id] + 1} ${X.di} ${R.length}`; const n = dopoDi(id); $('#prox').textContent = id === USCITA ? X.vai : n ? R[ix[n]].n : X.chiama; $('#prossima').hidden = id === USCITA || !n; $('#dopo').setAttribute('aria-label', id === USCITA ? X.vai : n ? X.walk + R[ix[n]].n : X.chiama); B.classList.toggle('esce', id === USCITA || !n); $('#prima').disabled = !primaDi(id); };
const aiuto = t => { const a = $('#aiuto'); clearTimeout(timer); if (t) { a.textContent = t; a.classList.add('si'); timer = setTimeout(() => a.classList.remove('si'), 6e3); } else a.classList.remove('si'); };
const disegna = () => { mostraNome(qui); const s = stretto(); $('#gira').hidden = !puo360(); $('#gira span').textContent = intorno ? s ? X.foto1 : X.foto : s ? '360°' : X.gir; $('#gira').setAttribute('aria-pressed', intorno); $('#tv').hidden = qui !== ULT; $('#tv span').textContent = s ? 'TV' : tvSu ? X.tvgiu : X.tvsu; $('#film span').textContent = tour ? s ? X.stop1 : X.stop : s ? X.tour1 : X.tour; document.querySelectorAll('[data-id]').forEach(b => b.classList.toggle('ora', b.dataset.id === qui)); };
/* pianta */
let prima0 = null;
const chiudi = () => { const f = $('#foglio'); if (f.hidden) return; f.hidden = true; fuoco(prima0); prima0 = null; };
const mini = id => { $('#mini img').src = `${M}${id}-s.webp`; $('#mini figcaption').textContent = R[ix[id]].n; document.querySelectorAll('[data-id]').forEach(b => b.classList.toggle('su', b.dataset.id === id)); };
const apri = () => { if (tour || B.classList.contains('inizio')) return; B.classList.remove('fine'); prima0 = document.activeElement; $('#foglio').hidden = false; mini(qui); fuoco($('#chiudi')); };
X.g.forEach((t, i) => { const d = document.createElement('div'); d.className = 'gr'; d.innerHTML = `<h2>${t}</h2>`; R.forEach((r, j) => { if (r.g !== i) return; const b = document.createElement('button'); b.dataset.id = r.id; b.innerHTML = `<i>${j + 1}</i>${r.n}`; d.append(b); }); $('#lista').append(d); });
R.forEach((r, j) => { const b = document.createElement('button'); b.className = 'punto'; b.dataset.id = r.id; b.textContent = j + 1; b.title = r.n; b.setAttribute('aria-label', r.n); b.style.left = r.p[0] * 100 + '%'; b.style.top = r.p[1] * 100 + '%'; $('.pianta').append(b); });
document.querySelectorAll('[data-id]').forEach(b => { b.onpointerenter = e => { if (e.pointerType === 'mouse') mini(b.dataset.id); }; b.onfocus = () => mini(b.dataset.id); b.onclick = () => { chiudi(); vai(b.dataset.id); }; });
$('#foglio').addEventListener('keydown', e => { if (e.key !== 'Tab') return; const L = [...$('#foglio').querySelectorAll('button')], a = L[0], z = L.at(-1); if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } });
/* tasti */
const bersaglio = () => R.find(r => r.n === $('#nome').textContent)?.id || qui;
const torna = async () => { B.classList.remove('fine'); if (intorno) await esci360(); chiudi(); await foto(D.inizio, lento ? .01 : .8); qui = D.inizio; tvSu = false; visto = false; disegna(); B.classList.add('inizio'); vicini(); };
$('#entra').onclick = () => vai(dopoDi(D.inizio)); $('#film0').onclick = avviaFilm; $('#film').onclick = () => tour ? fermaFilm() : avviaFilm(); $('#prima').onclick = () => { const p = primaDi(stato === 'foto' ? qui : bersaglio()); p && vai(p); };
$('#dopo').onclick = () => { if (stato !== 'foto') { const n = dopoDi(coda || bersaglio()); n && vai(n); return; } const n = dopoDi(qui); n ? vai(n) : finale(); };
$('.marchio').onclick = () => { if (stato === 'foto' && !tour) torna(); }; $('#mappa').onclick = $('#qui').onclick = $('#dove').onclick = apri; $('#chiudi').onclick = chiudi; $('#gira').onclick = () => intorno ? esci360() : entra360(); $('#tv').onclick = tv; $('#ancora').onclick = torna; $('#resta').onclick = () => { B.classList.remove('fine'); fuoco($('#dopo')); };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || B.classList.contains('carica')) return; const k = e.code, f = !$('#foglio').hidden;
  if (k === 'Escape') { if (f) chiudi(); else if (B.classList.contains('fine')) $('#resta').click(); else if (intorno) esci360(); else if (tour) fermaFilm(); } else if (f) { if (k === 'KeyM') chiudi(); }
  else if (intorno && e.shiftKey && /^Arrow/.test(k)) { e.preventDefault(); Gira.gira(k === 'ArrowLeft' ? -.25 : k === 'ArrowRight' ? .25 : 0, k === 'ArrowUp' ? .15 : k === 'ArrowDown' ? -.15 : 0); }
  else if (k === 'ArrowRight') { e.preventDefault(); if (!tour) B.classList.contains('inizio') ? vai(dopoDi(D.inizio)) : B.classList.contains('fine') || $('#dopo').click(); } else if (k === 'ArrowLeft') { e.preventDefault(); if (!tour && !B.classList.contains('inizio')) $('#prima').click(); } else if (k === 'KeyM') apri(); else if (k === 'KeyH') B.classList.toggle('muto'); });
let sonno = 0; const sveglio = () => { B.classList.remove('fermo'); clearTimeout(sonno); sonno = setTimeout(() => { if (tour) B.classList.add('fermo'); }, 2600); }; for (const e of ['pointermove', 'pointerdown', 'keydown']) addEventListener(e, sveglio); setInterval(() => { if (tour && !sonno) sveglio(); }, 1e3);
/* trascinare la foto apre la vista a 360 */
let giu = null; $('#palco').addEventListener('pointerdown', e => { giu = intorno || tour || B.classList.contains('carica') || !puo360() ? null : [e.clientX, e.clientY]; }); const mollato = () => { giu = null; dito = null; }; addEventListener('pointerup', mollato); addEventListener('pointercancel', mollato);
addEventListener('pointermove', e => { if (dito) dito = e; if (giu && Math.hypot(e.clientX - giu[0], e.clientY - giu[1]) > 8) { giu = null; entra360(e); } }); F.forEach(f => f.draggable = false);
/* ogni fotogramma: puntino sulla pianta e frecce nella stanza */
let prec = 0; const occhio = ora => { const dt = Math.min(.1, (ora - prec) / 1e3); prec = ora; let p, nome = ''; if (intorno && vivo) p = vivo; else if (attiva) { const v = attiva.v; if (attiva.t === 0 && v.currentTime > .2 || Math.abs(attiva.t - v.currentTime) > .12) attiva.t = v.currentTime; else if (!v.paused) attiva.t += dt * v.playbackRate + (v.currentTime - attiva.t) * .12; p = Mappa.clip(attiva.k.replace('31t-31', '31-31t'), Math.min(1, attiva.t / (v.duration || 1))); } if (!p) { const s = ST[qui]; p = { x: s[0], z: s[1], y: s[2] }; nome = R[ix[qui]].n; } Mappa.passo(ora, p, nome); segnaVie(); requestAnimationFrame(occhio); };
const VIE = $('#vie'), VS = 33.5 * Math.PI / 180; let vieDi = '', vieB = [];
const segnaVie = () => { const r = R[ix[qui]], si = stato === 'foto' && !tour && !!Gira && !(qui === ULT && tvSu) && !B.classList.contains('inizio') && !B.classList.contains('fine') && !B.classList.contains('carica') && $('#foglio').hidden; VIE.classList.toggle('si', si); if (!si) { vieDi = ''; return; }
  if (vieDi !== qui) { vieDi = qui; VIE.textContent = ''; vieB = (D.vie[qui] || []).map(([id, y]) => { const b = document.createElement('button'), av = id === dopoDi(qui), t = av && qui === USCITA ? X.vai : R[ix[id]].n; b.className = 'via' + (av ? ' avanti' : ''); b.innerHTML = '<i></i><span></span>'; b.lastChild.textContent = t; b.setAttribute('aria-label', X.walk + R[ix[id]].n); b.onclick = () => vai(id); VIE.append(b); return { b, y, av }; }); }
  const g = Gira.stato(), o = r.o, q = intorno ? g : { y: o[0], q: o[1], z: 1 }, W = innerWidth, H = innerHeight, LT = $('.lato').offsetTop || H - 330, t = Math.tan(VS) * Math.min(1, 16 / 9 / (W / H)) * q.z, s = Math.sin(q.q), c = Math.cos(q.q), P = [], pic = H < 520, tel = W <= 900 && !pic, basso = tel ? LT - 54 : H - 130, alto = tel ? 190 : 110;
  for (const v of vieB) { const a = v.y - q.y, p = o[1] < -.45 ? o[1] - .05 : -.2, dx = Math.sin(a) * Math.cos(p), dy = Math.sin(p), dz = -Math.cos(a) * Math.cos(p), w = dy * s - dz * c, x = W / 2 + dx / w / (t * W / H) * W / 2, y0 = H / 2 - (dy * c + dz * s) / w / t * H / 2, y = pic ? Math.min(H - 104, Math.max(70, y0)) : W > 900 && x > W - 270 && y0 > LT - 78 ? LT - 78 : W > 900 && x < W * .25 + 70 && y0 > H - 360 ? H - 360 : y0, ok = w > .15 && (pic ? x > 70 && x < W - 150 && y0 > 40 && y0 < H + 40 : x > 54 && x < W - 54 && y > alto && y < basso), lato = !ok && v.av;
    v.b.classList.toggle('su', ok || lato); v.b.tabIndex = ok || lato ? 0 : -1; v.b.classList.toggle('sx', lato && Math.sin(a) < 0); v.b.classList.toggle('dx', lato && Math.sin(a) >= 0); if (lato) { const e = v.b.lastChild.offsetWidth / 2 + (pic ? 62 : 18); v.b.style.transform = `translate(${(Math.sin(a) < 0 ? e : W - e).toFixed(1)}px,${(H * (pic ? .4 : .46)).toFixed(1)}px)`; } if (ok) { v.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; P.push([x, y, v]); } }
  if (P.length === 2 && Math.abs(P[0][0] - P[1][0]) < 190 && Math.abs(P[0][1] - P[1][1]) < 54) { const v = P.find(p => !p[2].av) || P[1]; v[2].b.style.transform = `translate(${v[0].toFixed(1)}px,${(v[1] - 78).toFixed(1)}px)`; } };
requestAnimationFrame(occhio);
/* cursore «Drag» */
const CUR = $('#cur'); if (matchMedia('(hover:hover) and (pointer:fine)').matches) { let cx = 0, cy = 0, mx = 0, my = 0, on = false; const puoi = () => stato === 'foto' && puo360() && !tour && !B.classList.contains('carica') && !B.classList.contains('inizio') && !B.classList.contains('fine');
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; const p = !!e.target.closest?.('#palco') && puoi(); if (p !== on) { on = p; CUR.classList.toggle('si', p); B.classList.toggle('mano', p); if (p) { cx = mx; cy = my; } } }); addEventListener('pointerdown', () => CUR.classList.add('giu')); addEventListener('pointerup', () => CUR.classList.remove('giu')); document.addEventListener('pointerleave', () => { on = false; CUR.classList.remove('si'); });
  const f = () => { cx += (mx - cx) * .32; cy += (my - cy) * .32; if (on && !puoi()) { on = false; CUR.classList.remove('si'); B.classList.remove('mano'); } CUR.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px)`; requestAnimationFrame(f); }; requestAnimationFrame(f); }
/* apertura: la foto c'e' subito, il segno si riempie sopra */
const caricamento = async () => { const box = $('#carico'), t0 = performance.now(), i = new Image; let fatto = false; i.src = fotoDi(D.inizio); i.decode().catch(() => {}).then(() => fatto = true); setTimeout(() => fatto = true, 6e3);
  await new Promise(fine => { let h = 0, prima = t0; const min = lento ? 100 : 850, f = t => { const dt = Math.min(.05, Math.max(0, t - prima) / 1e3); prima = t; const u = Math.min(1, Math.max(0, (t - t0) / min)), meta = Math.min(fatto ? 1 : .8, u * u * (3 - 2 * u)); h += (meta - h) * (1 - Math.exp(-dt * 12)); if (meta === 1 && h > .985) h = 1; box.style.setProperty('--h', h.toFixed(4)); h === 1 ? fine() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); box.classList.add('sfuma'); setTimeout(() => box.remove(), 1600); };
disegna(); (async () => { await caricamento(); foto(D.inizio, .2); B.classList.remove('carica'); vicini(); const h = location.hash.slice(1); if (h in ix && h !== D.inizio) vai(h); })();
let consiglio = setInterval(() => { if (stato === 'foto' && !tour && !B.classList.contains('inizio') && !B.classList.contains('carica')) { clearInterval(consiglio); if (!intorno) aiuto(TOCCO ? X.tr : X.trc); } }, 400);
if (TOCCO) { const chiedi = HTML.requestFullscreen || HTML.webkitRequestFullscreen, tutto = $('#tutto'), intero = () => !!(document.fullscreenElement || document.webkitFullscreenElement); if (chiedi && PIC) { tutto.hidden = false; const vedi = () => tutto.querySelector('span').textContent = intero() ? X.esci : stretto() ? 'Full' : X.schermo; if (IT) tutto.querySelector('span').textContent = X.schermo; tutto.onclick = async () => { try { intero() ? await (document.exitFullscreen || document.webkitExitFullscreen).call(document) : await chiedi.call(HTML, { navigationUI: 'hide' }); } catch {} }; document.addEventListener('fullscreenchange', vedi); } }
addEventListener('resize', () => { if (stato === 'foto') disegna(); });
window.villa = { vai, stato: () => ({ qui, stato, intorno, tvSu, tour, nome: $('#nome').textContent }), entra360, esci360, avviaFilm, fermaFilm, V };
})();
