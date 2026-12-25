import { PI, rng } from '../core/math.js';
export const R = 18, ROAD = 7.4, WALK = 11;
export function track(seed = 11) {
  const r = rng(seed), S = []; let x = 0, z = 0, a = 0, s = 0, side = 1; const N = 17;
  for (let i = 0; i < N; i++) {
    const len = i === 0 ? 198 : 74 + Math.floor(r() * 5) * 14 + (i % 2 ? 0 : 20); S.push({ k: 'line', s, len, x, z, a }); x += Math.sin(a) * len; z += Math.cos(a) * len; s += len; if (i === N - 1) break;
    const t = a === 0 ? (r() < 0.62 ? side : -side) : -Math.sign(a); if (a === 0) side = -t; const cx = x + Math.cos(a) * t * R, cz = z - Math.sin(a) * t * R, al = R * PI / 2; S.push({ k: 'arc', s, len: al, x, z, a, t, cx, cz }); a += t * PI / 2; s += al; const b = a; x = cx - Math.cos(b) * t * R; z = cz + Math.sin(b) * t * R; if (Math.abs(a) < 1e-6) a = 0;
  }
  const T = { S, len: s };
  T.at = (q) => { const u = Math.max(0, Math.min(s - 0.001, q)), g = S.find((k) => u < k.s + k.len) || S[S.length - 1], d = u - g.s; if (g.k === 'line') return { x: g.x + Math.sin(g.a) * d, z: g.z + Math.cos(g.a) * d, a: g.a, k: 0, g }; const b = g.a + g.t * d / R; return { x: g.cx - Math.cos(b) * g.t * R, z: g.cz + Math.sin(b) * g.t * R, a: b, k: g.t / R, g }; };
  T.near = (px, pz, hint) => { let best = null; for (const g of S) { if (g.s + g.len < hint - 60 || g.s > hint + 60) continue; let q, d; if (g.k === 'line') { const dx = px - g.x, dz = pz - g.z, l = dx * Math.sin(g.a) + dz * Math.cos(g.a); if (l < -0.01 || l > g.len + 0.01) continue; q = g.s + l; d = dx * Math.cos(g.a) - dz * Math.sin(g.a); } else { const dx = px - g.cx, dz = pz - g.cz, rr = Math.hypot(dx, dz), b = Math.atan2(g.t * dz, -g.t * dx); let e = (b - g.a) * g.t; while (e < -PI) e += 2 * PI; while (e > PI) e -= 2 * PI; if (e < -0.01 || e > PI / 2 + 0.01) continue; q = g.s + e * R; d = (R - rr) * g.t; } const c = Math.abs(d); if (!best || c < best.c) best = { s: q, d, c }; } return best; };
  T.clear = (ax, az, bx, bz, hint) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2.5); for (let i = 1; i < n; i++) { const p = T.near(ax + (bx - ax) * i / n, az + (bz - az) * i / n, hint + i * 2.5); if (!p || Math.abs(p.d) > WALK - 0.4) return false; } return true; };
  return T;
}
