export const PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (t, a, b) => ease((t - a) / (b - a));
export const lin = (t, a, b) => clamp((t - a) / (b - a));
export const bump = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d));
export const v = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
export const q = {
  id: () => [0, 0, 0, 1],
  axis: (ax, a) => { const n = v.norm(ax), s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; },
  mul: (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ],
  inv: (a) => [-a[0], -a[1], -a[2], a[3]],
  rot: (r, p) => {
    const [x, y, z, w] = r, u = [x, y, z];
    const t = v.mul(v.cross(u, p), 2);
    return v.add(v.add(p, v.mul(t, w)), v.cross(u, t));
  },
  euler: (x, y, z) => q.mul(q.axis([0, 1, 0], y), q.mul(q.axis([1, 0, 0], x), q.axis([0, 0, 1], z))),
  basis: (X, Y, Z) => {
    const m00 = X[0], m10 = X[1], m20 = X[2], m01 = Y[0], m11 = Y[1], m21 = Y[2], m02 = Z[0], m12 = Z[1], m22 = Z[2];
    const tr = m00 + m11 + m22;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; return [(m21 - m12) / s, (m02 - m20) / s, (m10 - m01) / s, s / 4]; }
    if (m00 > m11 && m00 > m22) { const s = Math.sqrt(1 + m00 - m11 - m22) * 2; return [s / 4, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]; }
    if (m11 > m22) { const s = Math.sqrt(1 + m11 - m00 - m22) * 2; return [(m01 + m10) / s, s / 4, (m12 + m21) / s, (m02 - m20) / s]; }
    const s = Math.sqrt(1 + m22 - m00 - m11) * 2; return [(m02 + m20) / s, (m12 + m21) / s, s / 4, (m10 - m01) / s];
  },
  down: (dir, fwd) => {
    const Y = v.mul(v.norm(dir), -1);
    let X = v.cross(Y, fwd);
    if (v.len(X) < 1e-4) X = v.cross(Y, [1, 0, 0]);
    X = v.norm(X);
    return q.basis(X, Y, v.cross(X, Y));
  },
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
    if (d < 0) { d = -d; c = [-b[0], -b[1], -b[2], -b[3]]; }
    let k0 = 1 - t, k1 = t;
    if (d < 0.9995) { const th = Math.acos(d), s = Math.sin(th); k0 = Math.sin((1 - t) * th) / s; k1 = Math.sin(t * th) / s; }
    const r = [a[0] * k0 + c[0] * k1, a[1] * k0 + c[1] * k1, a[2] * k0 + c[2] * k1, a[3] * k0 + c[3] * k1];
    const l = Math.hypot(...r); return r.map((x) => x / l);
  },
};
export const rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const hex = (h) => { if (h.length === 4) h = '#' + [...h.slice(1)].map((c) => c + c).join(''); const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map((c) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); };
export const smin = (a, b, k) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
