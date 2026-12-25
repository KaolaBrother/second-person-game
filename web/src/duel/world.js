import { setInst } from '../core/stage.js';
import * as G from '../core/geo.js';
import { M } from '../core/mats.js';
import { PI, rng, clamp, lerp, v, q } from '../core/math.js';
import { asset } from '../core/engine.js';
const T = (n) => asset('tex/' + n), rep = { wrap_s: 'repeat', wrap_t: 'repeat', texture_repeat: [1, 1] };
export const materials = () => ({
  snow: { ...M(0.80, 0.86, 0.96, 0.62), texture: T('snow_02_diff.jpg'), normal_texture: T('snow_02_nor.jpg'), ...rep }, cap: M(0.74, 0.80, 0.90, 0.75), bark: { ...M(0.050, 0.043, 0.040, 0.9), normal_texture: T('painted_plaster_wall_nor.jpg'), ...rep }, straw: M(0.30, 0.215, 0.115, 0.85), rock: { ...M(0.105, 0.11, 0.12, 0.8), normal_texture: T('asphalt_02_nor.jpg'), ...rep },
});
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), a), lerp(h2(i, j + 1), h2(i + 1, j + 1), a), b); };
const st = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const SINK = 0.035;
export const height = (x, z) => { const r = Math.hypot(x, z - 3), lane = st(0.9, 3.4, Math.abs(x)), a = Math.abs(x); return SINK + lane * ((nz(x * 0.55 + 9, z * 0.55) - 0.42) * 0.16 + (nz(x * 0.16, z * 0.16 + 4) - 0.35) * 0.55 * st(2, 9, a)) + st(14, 60, r) * (nz(x * 0.045 + 3, z * 0.045) * 5.2 - 0.6) * st(3, 16, a) + st(30, 90, r) * 2.2; };
function ground() {
  const g = new G.Geo(), N = 210, ax = (i) => { const u = i / N * 2 - 1; return Math.sign(u) * (Math.abs(u) * 14 + Math.abs(u) ** 4 * 90); };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = ax(i), z = ax(j) + 4, e = 0.05, y = height(x, z), n = v.norm([height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)]), k = 0.90 + 0.12 * nz(x * 0.8 + 30, z * 0.8); g.pos.push(x, y, z); g.nor.push(...n); g.uv.push(x * 0.42 + 0.06 * nz(x * 0.3, z * 0.3), z * 0.42); g.col.push(k, k, k); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; g.idx.push(a, d, b, a, c, d); } return g;
}
function tree(seed) {
  const r = rng(seed), wood = new G.Geo(), cap = new G.Geo(); let n = 0;
  const grow = (p, d, len, rad, lv) => {
    const k = lv === 0 ? 7 : lv < 3 ? 5 : 3, P = [p]; let c = p, a = d; const jit = lv === 0 ? 0.13 : 0.24; for (let i = 0; i < k; i++) { a = v.norm(v.add(a, [(r() - 0.5) * jit * 2, (r() - 0.35) * jit + (lv > 1 ? 0.05 : 0.08), (r() - 0.5) * jit * 2])); c = v.add(c, v.mul(a, len / k)); P.push(c); }
    const R = (u) => rad * (1 - 0.62 * u) * (lv === 0 ? 1 + 0.9 * Math.exp(-u * 11) : 1), sides = [10, 7, 5, 4, 3][lv]; wood.add(G.tube(P, R, sides, false)); n++;
    if (lv > 0) { const Q = P.map((x, i) => { const s = v.norm(v.sub(P[Math.min(k, i + 1)], P[Math.max(0, i - 1)])), flat = Math.sqrt(Math.max(0, 1 - s[1] * s[1])); return [v.add(x, [0, R(i / k) * 0.62 * flat, 0]), flat]; }); cap.add(G.tube(Q.map((x) => x[0]), (u) => { const f = Q[Math.min(k, Math.round(u * k))][1]; return Math.max(0.001, (R(u) * 0.82 + 0.004) * st(0.25, 0.8, f)); }, Math.max(3, sides - 1), false)); }
    if (lv >= 4 || rad < 0.006) return; const m = lv === 0 ? 7 : lv === 1 ? 5 : lv === 2 ? 4 : 2, s0 = r() * 6.28;
    for (let i = 0; i < m; i++) { const u = lv === 0 ? 0.34 + 0.66 * (i + r() * 0.6) / m : 0.25 + 0.75 * (i + r() * 0.7) / m, f = Math.min(k - 1e-3, u * k), j = Math.floor(f), q0 = v.lerp(P[j], P[j + 1], f - j), t = v.norm(v.sub(P[j + 1], P[j])), az = s0 + i * 2.4 + r(), X = v.norm(v.cross(Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], t)), Y = v.cross(t, X), sp = 0.62 + r() * 0.42, dd = v.norm(v.add(v.mul(t, Math.cos(sp)), v.add(v.mul(X, Math.cos(az) * Math.sin(sp)), v.mul(Y, Math.sin(az) * Math.sin(sp))))); grow(q0, dd, len * (0.40 + r() * 0.24), R(u) * (0.52 + r() * 0.14), lv + 1); }
  };
  grow([0, -0.25, 0], v.norm([(r() - 0.5) * 0.2, 1, (r() - 0.5) * 0.2]), 4.6 + r() * 1.6, 0.15 + r() * 0.05, 0); return [wood.wuv(0.7), cap];
}
function tuft(seed) {
  const r = rng(seed), g = new G.Geo(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = r() * 0.10, h = 0.24 + r() * 0.42, l = 0.10 + r() * 0.24, w = 0.0022 + r() * 0.0022, o = [Math.cos(a) * d, -0.05, Math.sin(a) * d], P = [0, 0.35, 0.7, 1].map((u) => [o[0] + Math.cos(a) * l * u * u, o[1] + h * u * (1 - 0.18 * u), o[2] + Math.sin(a) * l * u * u]); g.add(G.tube(P, (u) => w * (1 - 0.8 * u), 3, false), [0.7 + r() * 0.5, 0.7 + r() * 0.45, 0.7 + r() * 0.4]); if (r() < 0.35) g.add(G.ball(0.006, 0.026, 0.006, 5, 4), [1.1, 0.95, 0.8], P[3]); } return g;
}
function stone(seed) { const g = G.ball(1, 1, 1, 26, 18), s = new G.Geo(), cap = new G.Geo(), f = (d) => 0.72 + 0.42 * nz(d[0] * 1.6 + seed, d[1] * 1.6 + d[2] * 1.3) + 0.10 * nz(d[0] * 5 + seed, d[2] * 5 + d[1] * 4), mk = (o, up, y0) => { const P = []; for (let i = 0; i < g.pos.length; i += 3) { const d = v.norm([g.pos[i], g.pos[i + 1], g.pos[i + 2]]), e = up ? st(0.12, 0.5, d[1]) : 0, k = f(d) + (up ? up * e - 0.012 * (1 - e) : 0); P.push([d[0] * k, d[1] * k * 0.7 + 0.02 * e, d[2] * k]); } for (const p of P) o.pos.push(...p); o.uv.push(...g.uv); o.nor = new Array(o.pos.length).fill(0); for (let i = 0; i < g.idx.length; i += 3) { const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]; if (up && t.some((q0) => P[q0][1] < y0)) continue; const c = v.cross(v.sub(P[t[1]], P[t[0]]), v.sub(P[t[2]], P[t[0]])); for (const q0 of t) for (let a = 0; a < 3; a++) o.nor[q0 * 3 + a] += c[a]; o.idx.push(...t); } for (let i = 0; i < o.nor.length; i += 3) { const n = v.norm(o.nor.slice(i, i + 3)); [o.nor[i], o.nor[i + 1], o.nor[i + 2]] = n; } }; mk(s, 0, 0); mk(cap, 0.05, 0.0); return [s.wuv(1.2), cap]; }
export function world(root) {
  root.mesh('snow', ground(), { cast: false }); const r = rng(21), put = (n, f) => { const o = []; let g = 0; while (o.length < n && g++ < 9000) { const p = f(); if (p && !o.some((k) => Math.hypot(k[0] - p[0], k[1] - p[1]) < p[2])) o.push(p); } return o; };
  const trees = [[-3.7, 9.6, 0], [4.6, 12.4, 0], [-6.2, 15.5, 0], [2.7, 19.5, 0], ...put(74, () => { const a = r() * 6.28, d = 13 + r() ** 0.7 * 62, x = Math.sin(a) * d, z = 4 + Math.cos(a) * d; return Math.abs(x) < 2.6 + d * 0.035 ? null : [x, z, 2.4]; })]; const K = 5; for (let k = 0; k < K; k++) { const [w, c] = tree(40 + k * 7), L = trees.filter((_, i) => i % K === k), a = root.mesh('bark', w, { count: L.length }), b = root.mesh('cap', c, { count: L.length }); L.forEach(([x, z], i) => { const s = 0.85 + r() * 0.65, p = [x, height(x, z), z], R = q.euler(0, r() * 6.28, 0); setInst(a, i, p, R, s); setInst(b, i, p, R, s); }); }
  const grass = put(230, () => { const x = (r() - 0.5) * 22, z = -3 + r() * 24; return Math.abs(x) < 1.15 || nz(x * 0.5 + 40, z * 0.5) < 0.42 ? null : [x, z, 0.16]; }); const blades = []; for (let k = 0; k < 4; k++) { const L = grass.filter((_, i) => i % 4 === k), m = root.mesh('straw', tuft(90 + k), { count: L.length }); L.forEach(([x, z], i) => { const o = { m, i, p: [x, height(x, z), z], a: r() * 6.28, s: 0.8 + r() * 0.8, f: r() * 6 }; blades.push(o); setInst(m, i, o.p, q.euler(0, o.a, 0), o.s); }); }
  const rocks = put(26, () => { const x = (r() - 0.5) * 34, z = 2 + r() * 34; return Math.abs(x) < 2.4 ? null : [x, z, 1.6]; }); for (let k = 0; k < 3; k++) { const [a, b] = stone(3 + k * 5), L = rocks.filter((_, i) => i % 3 === k), m = root.mesh('rock', a, { count: L.length }), c = root.mesh('cap', b, { count: L.length }); L.forEach(([x, z], i) => { const s = 0.22 + r() ** 2 * 0.75, p = [x, height(x, z) + s * 0.05, z], R = q.euler(0, r() * 6.28, 0); setInst(m, i, p, R, s); setInst(c, i, p, R, s); }); }
  return { grass: blades };
}
export function sway(W, t) { for (const g of W.grass) { if (Math.hypot(g.p[0], g.p[2] - 4) > 11) continue; const a = 0.07 * Math.sin(t * 2.1 + g.p[0] * 0.8 + g.f * 0.3) + 0.035 * Math.sin(t * 5.3 + g.f); setInst(g.m, g.i, g.p, q.mul(q.axis([0, 0, 1], a + 0.08), q.euler(0, g.a, 0)), g.s); } }
