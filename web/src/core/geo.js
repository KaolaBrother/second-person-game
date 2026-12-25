import { v, q, PI, hex, clamp } from './math.js';
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.col = []; this.idx = []; }
  add(g, color = '#ffffff', p = [0, 0, 0], r = null, s = 1) {
    const c = typeof color === 'string' ? hex(color) : color, base = this.pos.length / 3;
    const rq = !r ? null : r.length === 4 ? r : q.euler(...r), S = typeof s === 'number' ? [s, s, s] : s;
    const flip = S[0] * S[1] * S[2] < 0;
    for (let i = 0; i < g.pos.length; i += 3) {
      let a = [g.pos[i] * S[0], g.pos[i + 1] * S[1], g.pos[i + 2] * S[2]];
      let n = v.norm([g.nor[i] / S[0], g.nor[i + 1] / S[1], g.nor[i + 2] / S[2]]);
      if (rq) { a = q.rot(rq, a); n = q.rot(rq, n); }
      this.pos.push(a[0] + p[0], a[1] + p[1], a[2] + p[2]); this.nor.push(n[0], n[1], n[2]);
      this.uv.push(g.uv[i / 3 * 2] ?? 0, g.uv[i / 3 * 2 + 1] ?? 0);
      if (g.col.length) this.col.push(g.col[i] * c[0], g.col[i + 1] * c[1], g.col[i + 2] * c[2]); else this.col.push(c[0], c[1], c[2]);
    }
    for (let i = 0; i < g.idx.length; i += 3) {
      if (flip) this.idx.push(base + g.idx[i], base + g.idx[i + 2], base + g.idx[i + 1]);
      else this.idx.push(base + g.idx[i], base + g.idx[i + 1], base + g.idx[i + 2]);
    }
    return this;
  }
  addMat(g, M) {
    const base = this.pos.length / 3, d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], X = [M[0], M[1], M[2]], Y = [M[4], M[5], M[6]], Z = [M[8], M[9], M[10]], k = [1 / d(X, X), 1 / d(Y, Y), 1 / d(Z, Z)];
    for (let i = 0; i < g.pos.length; i += 3) { const [x, y, z] = [g.pos[i], g.pos[i + 1], g.pos[i + 2]], [a, b, c] = [g.nor[i] * k[0], g.nor[i + 1] * k[1], g.nor[i + 2] * k[2]]; for (let r = 0; r < 3; r++) this.pos.push(X[r] * x + Y[r] * y + Z[r] * z + M[12 + r]); this.nor.push(...v.norm([0, 1, 2].map((r) => X[r] * a + Y[r] * b + Z[r] * c))); this.uv.push(g.uv[i / 3 * 2] ?? 0, g.uv[i / 3 * 2 + 1] ?? 0); if (g.col.length) this.col.push(g.col[i], g.col[i + 1], g.col[i + 2]); else this.col.push(1, 1, 1); }
    for (const i of g.idx) this.idx.push(base + i); return this;
  }
  wuv(k = 1, turn = false) {
    const p = this.pos, n = this.nor, c = [[2, 1], [2, 0], [1, 0]];
    for (let i = 0; i < p.length; i += 3) { const a = [Math.abs(n[i]), Math.abs(n[i + 1]), Math.abs(n[i + 2])], m = a[1] > a[0] && a[1] > a[2] ? 1 : a[0] > a[2] ? 0 : 2; let u = p[i + c[m][0]], w = p[i + c[m][1]]; if (turn) [u, w] = [w, u]; this.uv[i / 3 * 2] = u * k; this.uv[i / 3 * 2 + 1] = w * k; }
    return this;
  }
  prim() {
    const f = (a, d) => a.map((x) => Math.round(x * d) / d);
    return { shape: 'custom_mesh', positions: f(this.pos, 1e5), normals: f(this.nor, 1e4), uvs: f(this.uv, 1e4), indices: this.idx, colors: f(this.col, 1e4) };
  }
}
const G = () => new Geo();
function grid(nu, nv, fn, wrapU = false) {
  const g = G();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const o = fn(i / nu, j / nv, i, j); g.pos.push(...o.p); g.nor.push(...o.n); g.uv.push(...(o.uv || [i / nu, j / nv])); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; g.idx.push(a, b, d, a, d, c); }
  return g;
}
export function rbox(w, h, d, r = 0.02, n = 3) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H);
  const g = G(), ks = [];
  for (let i = 0; i <= n; i++) ks.push([-1, -Math.tan((1 - i / n) * PI / 4)]);
  for (let i = 0; i <= n; i++) ks.push([1, Math.tan(i / n * PI / 4)]);
  for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const b = (ax + 1) % 3, c = (ax + 2) % 3, base = g.pos.length / 3, m = ks.length;
    for (const [sj, tj] of ks) for (const [si, ti] of ks) {
      const N = [0, 0, 0]; N[ax] = sg; N[b] = ti; N[c] = tj * 1; const nn = v.norm(N), P = [0, 0, 0];
      P[ax] = sg * (H[ax] - r) + nn[ax] * r; P[b] = si * (H[b] - r) + nn[b] * r; P[c] = sj * (H[c] - r) + nn[c] * r;
      g.pos.push(...P); g.nor.push(...nn); g.uv.push(0.5 + P[b] / (2 * H[b]), 0.5 + P[c] / (2 * H[c]));
    }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
      const A = base + j * m + i, B = A + 1, C = A + m, D = C + 1;
      if (sg > 0) g.idx.push(A, B, D, A, D, C); else g.idx.push(A, D, B, A, C, D);
    }
  }
  return g;
}
export function lathe(prof, n = 32, a0 = 0, a1 = 2 * PI) {
  const pts = [];
  const segN = prof.slice(1).map((p, i) => { const dx = p[0] - prof[i][0], dy = p[1] - prof[i][1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  for (let i = 0; i < prof.length; i++) {
    const A = segN[i - 1], B = segN[i];
    if (!A) pts.push([prof[i], B]); else if (!B) pts.push([prof[i], A]);
    else if (A[0] * B[0] + A[1] * B[1] < 0.72) { pts.push([prof[i], A]); pts.push([prof[i], B, true]); }
    else { const s = [A[0] + B[0], A[1] + B[1]], l = Math.hypot(...s); pts.push([prof[i], [s[0] / l, s[1] / l]]); }
  }
  const g = G();
  pts.forEach(([p, nn], j) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, c = Math.cos(a), s = Math.sin(a); g.pos.push(p[0] * c, p[1], p[0] * s); g.nor.push(nn[0] * c, nn[1], nn[0] * s); g.uv.push(i / n, j / pts.length); } });
  for (let j = 0; j < pts.length - 1; j++) { if (pts[j + 1][2]) continue; for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; g.idx.push(a, c, d, a, d, b); } }
  return g;
}
export function cyl(r, h, b = 0.01, n = 32, r2 = r) {
  const e = Math.min(b, r * 0.99, r2 * 0.99, h / 2), p = [[0, -h / 2], [r - e, -h / 2]];
  for (let i = 1; i <= 4; i++) { const a = i / 4 * PI / 2; p.push([r - e + Math.sin(a) * e, -h / 2 + e - Math.cos(a) * e]); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; p.push([r2 - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e]); }
  p.push([0, h / 2]); return lathe(p, n);
}
export const ball = (rx, ry = rx, rz = rx, n = 24, m = 16) => {
  const g = grid(n, m, (a, b) => { const th = -a * 2 * PI, ph = (b - 0.5) * PI, d = [Math.cos(ph) * Math.cos(th), Math.sin(ph), Math.cos(ph) * Math.sin(th)]; return { p: [d[0] * rx, d[1] * ry, d[2] * rz], n: v.norm([d[0] / rx, d[1] / ry, d[2] / rz]) }; });
  return g;
};
export const torus = (R, r, n = 40, m = 14, arc = 2 * PI) => grid(n, m, (a, b) => { const A = a * arc, B = b * 2 * PI, c = [Math.cos(A), Math.sin(A), 0], d = [Math.cos(B) * c[0], Math.cos(B) * c[1], Math.sin(B)]; return { p: [c[0] * R + d[0] * r, c[1] * R + d[1] * r, d[2] * r], n: d }; });
const cr = (a, b, c, d, t) => [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t));
export function curve(P, k = 8) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; for (let j = 0; j < k; j++) o.push(cr(a, b, c, d, j / k)); } o.push(P[P.length - 1]); return o; }
export function bend(P, R = 0.1, k = 8) {
  const o = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const a = v.norm(v.sub(P[i - 1], P[i])), b = v.norm(v.sub(P[i + 1], P[i])), A = v.add(P[i], v.mul(a, R)), B = v.add(P[i], v.mul(b, R));
    for (let j = 0; j <= k; j++) { const t = j / k; o.push(v.add(v.add(v.mul(A, (1 - t) ** 2), v.mul(P[i], 2 * t * (1 - t))), v.mul(B, t * t))); }
  }
  o.push(P[P.length - 1]); return o;
}
export function tube(P, r, n = 14, cap = true) {
  const R = typeof r === 'function' ? r : () => r, g = G(), m = P.length, ring0 = m > 8 && v.len(v.sub(P[0], P[m - 1])) < 1e-6, T = P.map((_, i) => v.norm(v.sub(P[ring0 && i === m - 1 ? 1 : Math.min(m - 1, i + 1)], P[ring0 && i === 0 ? m - 2 : Math.max(0, i - 1)])));
  let X = v.norm(v.cross(Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], T[0]));
  const rings = [];
  const ring = (c, X, Y, rad, tilt, Tn) => rings.push(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * PI, d = v.add(v.mul(X, Math.cos(a)), v.mul(Y, Math.sin(a))); return [v.add(c, v.mul(d, rad)), v.norm(v.add(v.mul(d, Math.cos(tilt)), v.mul(Tn, Math.sin(tilt))))]; }));
  for (let i = 0; i < m; i++) {
    X = v.norm(v.sub(X, v.mul(T[i], v.dot(X, T[i])))); const Y = v.cross(T[i], X), rad = R(i / (m - 1));
    if (i === 0 && cap) for (let k = 0; k < 5; k++) { const a = (1 - k / 5) * PI / 2; ring(v.add(P[0], v.mul(T[0], -Math.sin(a) * rad)), X, Y, Math.cos(a) * rad, -a, T[0]); }
    ring(P[i], X, Y, rad, 0, T[i]);
    if (i === m - 1 && cap) for (let k = 1; k <= 5; k++) { const a = k / 5 * PI / 2; ring(v.add(P[i], v.mul(T[i], Math.sin(a) * rad)), X, Y, Math.cos(a) * rad, a, T[i]); }
  }
  rings.forEach((rr, j) => rr.forEach(([p, nn], i) => { g.pos.push(...p); g.nor.push(...nn); g.uv.push(i / n, j / rings.length); }));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; g.idx.push(a, b, d, a, d, c); }
  return g;
}
export function loft(S, n = 28, k = 5) {
  const F = S.map((s) => [s.y, s.rx, s.rz, s.x || 0, s.z || 0, s.e || 2]), rows = [];
  for (let i = 0; i < F.length - 1; i++) { const a = F[Math.max(0, i - 1)], b = F[i], c = F[i + 1], d = F[Math.min(F.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k; rows.push(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t))); } }
  rows.push(F[F.length - 1]);
  const P = (r, a) => { const c = Math.cos(a), s = Math.sin(a), e = 2 / r[5]; return [r[3] + Math.max(1e-4, r[1]) * Math.sign(c) * Math.abs(c) ** e, r[0], r[4] + Math.max(1e-4, r[2]) * Math.sign(s) * Math.abs(s) ** e]; };
  return grid(n, rows.length - 1, (u, _, i, j) => {
    const a = -u * 2 * PI, r = rows[j], p = P(r, a), h = 0.02, tu = v.sub(P(r, a - h), P(r, a + h));
    const j0 = Math.max(0, j - 1), j1 = Math.min(rows.length - 1, j + 1), tv = v.sub(P(rows[j1], a), P(rows[j0], a));
    let nn = v.cross(tu, tv); if (v.len(nn) < 1e-9) nn = [0, j === 0 ? -1 : 1, 0];
    if (j === 0 && r[1] < 0.004) nn = [0, -1, 0]; if (j === rows.length - 1 && r[1] < 0.004) nn = [0, 1, 0];
    return { p, n: v.norm(nn) };
  });
}
function ears(P) {
  const area = P.reduce((s, p, i) => { const n = P[(i + 1) % P.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  const I = P.map((_, i) => i); if (area < 0) I.reverse(); const T = [];
  const cr2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 0;
  while (I.length > 3 && guard++ < 5000) for (let i = 0; i < I.length; i++) {
    const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length];
    if (cr2(P[a], P[b], P[c]) <= 1e-12) continue;
    if (I.some((k) => k !== a && k !== b && k !== c && cr2(P[a], P[b], P[k]) >= -1e-12 && cr2(P[b], P[c], P[k]) >= -1e-12 && cr2(P[c], P[a], P[k]) >= -1e-12)) continue;
    T.push(a, b, c); I.splice(i, 1); break;
  }
  T.push(I[0], I[1], I[2]); return { T, ccw: area > 0 };
}
export function extrude(P, d, b = 0.004) {
  const { T, ccw } = ears(P); if (!ccw) { P = [...P].reverse(); return extrude(P, d, b); }
  const g = G(), n = P.length;
  const N = P.map((p, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n]; const e1 = v.norm([p[1] - a[1], a[0] - p[0], 0]), e2 = v.norm([c[1] - p[1], p[0] - c[0], 0]); return { e1, e2, m: v.norm(v.add(e1, e2)), k: 1 / Math.max(0.35, Math.sqrt((1 + v.dot(e1, e2)) / 2)), smooth: v.dot(e1, e2) > 0.7 }; });
  const ins = P.map((p, i) => [p[0] - N[i].m[0] * b * N[i].k, p[1] - N[i].m[1] * b * N[i].k]);
  for (const s of [1, -1]) { const B = g.pos.length / 3; ins.forEach((p) => { g.pos.push(p[0], p[1], s * d / 2); g.nor.push(0, 0, s); g.uv.push(p[0], p[1]); }); for (let i = 0; i < T.length; i += 3) s > 0 ? g.idx.push(B + T[i], B + T[i + 1], B + T[i + 2]) : g.idx.push(B + T[i], B + T[i + 2], B + T[i + 1]); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, na = N[i].smooth ? N[i].m : N[i].e2, nb = N[j].smooth ? N[j].m : N[j].e1;
    const strip = [[ins, d / 2, 0.7], [P, d / 2 - b, 0.7], [P, d / 2 - b, 0], [P, -d / 2 + b, 0], [P, -d / 2 + b, -0.7], [ins, -d / 2, -0.7]];
    for (const [x, y] of [[0, 1], [2, 3], [4, 5]]) { const B = g.pos.length / 3; for (const s of [strip[x], strip[y]]) for (const [k, nn] of [[i, na], [j, nb]]) { g.pos.push(s[0][k][0], s[0][k][1], s[1]); g.nor.push(...v.norm([nn[0], nn[1], s[2]])); g.uv.push(0, 0); } g.idx.push(B, B + 2, B + 3, B, B + 3, B + 1); }
  }
  return g;
}
export const quad = (w, h) => { const g = G(); g.pos.push(-w / 2, -h / 2, 0, w / 2, -h / 2, 0, w / 2, h / 2, 0, -w / 2, h / 2, 0); g.nor.push(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1); g.uv.push(0, 1, 1, 1, 1, 0, 0, 0); g.idx.push(0, 1, 2, 0, 2, 3); return g; };
export const arcPts = (cx, cy, r, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
export function wallHole(w, h, holes, d = 0.12) {
  const xs = [...new Set([-w / 2, w / 2, ...holes.flatMap((o) => [o[0] - o[2] / 2, o[0] + o[2] / 2])])].sort((a, b) => a - b), ys = [...new Set([0, h, ...holes.flatMap((o) => [o[1] - o[3] / 2, o[1] + o[3] / 2])])].sort((a, b) => a - b), g = G();
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (holes.some((o) => Math.abs(cx - o[0]) < o[2] / 2 && Math.abs(cy - o[1]) < o[3] / 2)) continue; g.add(rbox(xs[i + 1] - xs[i], ys[j + 1] - ys[j], d, 0, 1), '#ffffff', [cx, cy, 0]); }
  g.col = []; return g;
}
export { clamp };
const hits = new Map();
export function shot(geo, ax, sgn) {
  const o = [0, 1, 2].filter((k) => k !== ax), key = ax + '|' + sgn; let m = hits.get(geo); if (!m) hits.set(geo, m = {}); if (m[key]) return m[key];
  const T = []; for (let i = 0; i < geo.idx.length; i += 3) { const t = [0, 1, 2].map((k) => geo.idx[i + k] * 3), a = t.map((b) => [geo.pos[b + o[0]], geo.pos[b + o[1]], geo.pos[b + ax] * sgn]), D = (a[1][0] - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (a[1][1] - a[0][1]); if (Math.abs(D) > 1e-12 && Math.max(a[0][2], a[1][2], a[2][2]) > 0) T.push([a, D, t, Math.min(a[0][0], a[1][0], a[2][0]), Math.max(a[0][0], a[1][0], a[2][0]), Math.min(a[0][1], a[1][1], a[2][1]), Math.max(a[0][1], a[1][1], a[2][1])]); }
  return m[key] = (x, y) => { let best = null; for (const [a, D, t, x0, x1, y0, y1] of T) { if (x < x0 - 1e-6 || x > x1 + 1e-6 || y < y0 - 1e-6 || y > y1 + 1e-6) continue; const u = ((x - a[0][0]) * (a[2][1] - a[0][1]) - (a[2][0] - a[0][0]) * (y - a[0][1])) / D, w = ((a[1][0] - a[0][0]) * (y - a[0][1]) - (x - a[0][0]) * (a[1][1] - a[0][1])) / D, s = 1 - u - w; if (u < -1e-5 || w < -1e-5 || s < -1e-5) continue; const h = s * a[0][2] + u * a[1][2] + w * a[2][2]; if (!best || h > best.h) best = { h, n: v.norm([0, 1, 2].map((c) => s * geo.nor[t[0] + c] + u * geo.nor[t[1] + c] + w * geo.nor[t[2] + c])) }; } if (!best) return null; const p = [0, 0, 0]; p[o[0]] = x; p[o[1]] = y; p[ax] = best.h * sgn; return { p, n: best.n }; };
}
export function decal(geo, ax, sgn, c, hw, hh, e = 4, up = 0.002, R = 14, N = 72) {
  const f = shot(geo, ax, sgn), g = new Geo(), rows = [];
  for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { const r = j === R ? 1 : j / R * 0.985, a = i / N * 2 * PI, C = Math.cos(a), S = Math.sin(a), k = r, x = c[0] + hw * k * Math.sign(C) * Math.abs(C) ** (2 / e), y = c[1] + hh * k * Math.sign(S) * Math.abs(S) ** (2 / e), h = f(x, y); if (!h) return new Geo(); rows.push(1); const q0 = v.add(h.p, v.mul(h.n, j === R ? -up : up)); g.pos.push(...q0); g.nor.push(...h.n); g.uv.push(0.5 + 0.5 * k * C, 0.5 + 0.5 * k * S); }
  const P3 = (i) => g.pos.slice(i * 3, i * 3 + 3); for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N, d = a + N, w = b + N; for (const t of [[a, d, w], [a, w, b]]) { const z = v.cross(v.sub(P3(t[1]), P3(t[0])), v.sub(P3(t[2]), P3(t[0]))), m = g.nor.slice(t[1] * 3, t[1] * 3 + 3); g.idx.push(...(v.dot(z, m) >= 0 ? t : [t[0], t[2], t[1]])); } } return g;
}
export function rims(geo, r = 0.01) {
  const key = (i) => [0, 1, 2].map((c) => Math.round(geo.pos[i * 3 + c] * 2e3)).join(), E = new Map(), at = new Map(); for (let i = 0; i < geo.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = key(geo.idx[i + k]), b = key(geo.idx[i + (k + 1) % 3]); at.set(a, geo.pos.slice(geo.idx[i + k] * 3, geo.idx[i + k] * 3 + 3)); if (a === b) continue; const u = a < b ? a + '|' + b : b + '|' + a; E.set(u, (E.get(u) || 0) + 1); }
  const N = new Map(); for (const [u, n] of E) if (n === 1) { const [a, b] = u.split('|'); for (const [x, y] of [[a, b], [b, a]]) { if (!N.has(x)) N.set(x, []); N.get(x).push(y); } } const g = new Geo(), seen = new Set();
  for (const s of N.keys()) { if (seen.has(s)) continue; const L = [s]; seen.add(s); for (let c = s; ;) { const n = N.get(c).find((k) => !seen.has(k)); if (!n) break; seen.add(n); L.push(n); c = n; } if (L.length < 8) continue; const p = L.map((k) => at.get(k)); p.push(p[0]); g.add(tube(p, r, 8)); } return g;
}
export function skin(geo, ax, sgn, c, hw, hh, r, up, N = 72) {
  const f = shot(geo, ax, sgn), g = new Geo(), rr = Math.min(r, hw, hh), K = [-1, -1, -0.5, 0, 0.5, 1, 1], B = [-1], n = K.length;
  for (let i = 0; i <= 8; i++) B.push(-hh + rr * (1 - Math.cos(i / 8 * PI / 2))); for (let i = 1; i < N; i++) B.push(-hh + rr + (2 * hh - 2 * rr) * i / N); for (let i = 0; i <= 8; i++) B.push(hh - rr * (1 - Math.sin(i / 8 * PI / 2))); B.push(1);
  B.forEach((z0, i) => { const end = i === 0 || i === B.length - 1, z = end ? Math.sign(z0) * hh : z0, e = Math.max(0, Math.abs(z) - (hh - rr)), H = hw - rr + Math.sqrt(Math.max(0, rr * rr - e * e)); K.forEach((k, j) => { const h = f(c[0] + k * H, c[1] + z); if (!h) throw new Error('skin off body ' + [c, k * H, z]); const lip = end || j === 0 || j === n - 1; g.pos.push(...v.add(h.p, v.mul(h.n, lip ? -0.004 : up))); g.nor.push(...h.n); g.uv.push(i / B.length, j / n); }); });
  const at = (i) => g.pos.slice(i * 3, i * 3 + 3), m = (B.length >> 1) * n + 3, up1 = v.dot(v.cross(v.sub(at(m + n), at(m)), v.sub(at(m + n + 1), at(m))), g.nor.slice(m * 3, m * 3 + 3)) >= 0; for (let i = 0; i < B.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, d = a + n, w = d + 1; g.idx.push(...(up1 ? [a, d, w, a, w, b] : [a, w, d, a, b, w])); } return g;
}
export const onBody = (geo, ax, sgn, P, up = 0.001) => { const f = shot(geo, ax, sgn); return P.map(([a, b]) => f(a, b)).filter(Boolean).map((h) => v.add(h.p, v.mul(h.n, up))); };
