// A small QR encoder: bytes, correction level M, versions 1 to 6. qr(text) gives the rows of the code, qrSvg(text) the drawing.
const T = [0, [26, 16, 1, 10], [44, 28, 1, 16], [70, 44, 1, 26], [100, 64, 2, 18], [134, 86, 2, 24], [172, 108, 4, 16]]; // all, data, blocks, correction per block
const E = new Uint8Array(512), G = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { E[i] = E[i + 255] = x; G[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? E[G[a] + G[b]] : 0);
const corr = (d, n) => { let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; for (let j = 0; j < g.length; j++) h[j + 1] ^= mul(g[j], E[i]); g = h; } const r = [...d, ...Array(n).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; if (f) for (let j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], f); } return r.slice(d.length); };
export function qr(testo) {
  const b = [...new TextEncoder().encode(testo)]; let v = 1; while (v < 7 && T[v][1] < b.length + 2) v++; if (v > 6) throw new Error('qr: too long');
  const [, dati, blocchi, ec] = T[v], bit = []; const metti = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push(x >> i & 1); }; metti(4, 4); metti(b.length, 8); b.forEach((x) => metti(x, 8)); metti(0, Math.min(4, dati * 8 - bit.length)); while (bit.length % 8) bit.push(0);
  const cw = []; for (let i = 0; i < bit.length; i += 8) cw.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let i = 0; cw.length < dati; i++) cw.push(i % 2 ? 17 : 236);
  const per = dati / blocchi, D = Array.from({ length: blocchi }, (_, i) => cw.slice(i * per, i * per + per)), C = D.map((d) => corr(d, ec)), tutti = []; for (let i = 0; i < per; i++) D.forEach((d) => tutti.push(d[i])); for (let i = 0; i < ec; i++) C.forEach((c) => tutti.push(c[i]));
  const n = 17 + 4 * v, M = Array.from({ length: n }, () => Array(n).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) M[r][c] = x; };
  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const q = Math.max(Math.abs(i - 3), Math.abs(j - 3)); set(r + i, c + j, q === 3 || q < 2 ? 1 : 0); }
  if (v > 1) { const p = n - 7; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) set(p + i, p + j, Math.max(Math.abs(i), Math.abs(j)) === 1 ? 0 : 1); }
  for (let i = 8; i < n - 8; i++) M[6][i] = M[i][6] = i % 2 ? 0 : 1; M[n - 8][8] = 1;
  const fmt = []; for (let i = 0; i < 9; i++) { fmt.push([8, i], [i, 8]); if (i < 8) fmt.push([8, n - 1 - i], [n - 1 - i, 8]); } fmt.forEach(([r, c]) => { if (M[r][c] === null) M[r][c] = 0; });
  const lib = M.map((r) => r.map((x) => x === null)); let k = 0; for (let c = n - 1, su = true; c > 0; c -= 2, su = !su) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = su ? n - 1 - i : i; for (const q of [c, c - 1]) if (lib[r][q]) { M[r][q] = k < tutti.length * 8 ? tutti[k >> 3] >> (7 - k % 8) & 1 : 0; k++; } } }
  const F = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + (c / 3 | 0)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
  const pena = (m) => { let p = 0, neri = 0; for (const L of [m, m[0].map((_, c) => m.map((r) => r[c]))]) for (const r of L) { const s = r.join(''); for (const x of s.match(/0{5,}|1{5,}/g) || []) p += x.length - 2; for (let i = 0; i < n - 10; i++) { const w = s.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') p += 40; } } for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { neri += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; } return p + 10 * Math.floor(Math.abs(neri * 20 - n * n * 10) / (n * n)); };
  let best = null, bp = 1e9; F.forEach((f, q) => { const m = M.map((r, i) => r.map((x, j) => (lib[i][j] && !f(i, j) ? x ^ 1 : x))); let d = q, R = d << 10; for (let i = 14; i > 9; i--) if (R >> i & 1) R ^= 1335 << (i - 10); const w = (d << 10 | R) ^ 21522, g = (i) => w >> i & 1; // level M is 00
    for (let i = 0; i < 6; i++) m[i][8] = g(i); m[7][8] = g(6); m[8][8] = g(7); m[8][7] = g(8); for (let i = 9; i < 15; i++) m[8][14 - i] = g(i); for (let i = 0; i < 8; i++) m[8][n - 1 - i] = g(i); for (let i = 8; i < 15; i++) m[n - 15 + i][8] = g(i); m[n - 8][8] = 1;
    const p = pena(m); if (p < bp) { bp = p; best = m; } });
  return best;
}
export const qrSvg = (testo, colore = '#1c1d20') => { const m = qr(testo), n = m.length; let d = ''; m.forEach((r, y) => { for (let x = 0; x < n; x++) if (r[x]) { let w = 1; while (r[x + w]) w++; d += `M${x} ${y}h${w}v1h-${w}z`; x += w; } }); return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR"><path fill="${colore}" d="${d}"/></svg>`; };
