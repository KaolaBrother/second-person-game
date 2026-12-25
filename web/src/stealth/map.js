export const W = 1.6, H = 2.8, L = 26, GX = 1.72;
export const NICHE = [6.2, 12.2, 18.2].map((z) => ({ z, w: 0.78, d: 0.82 }));
export const BAYS = Array.from({ length: 7 }, (_, i) => ({ z: 3.9 + i * 3, hw: 1.28, y0: 0.86, y1: 2.42 }));
export const FILE = { x: 0.35, z: 25.05 };
export const BLOCKS = [
  { x0: -1.6, x1: -1.08, z0: 8.7, z1: 9.75, h: 0.95 }, { x0: 1.12, x1: 1.6, z0: 14.4, z1: 15.8, h: 0.45 }, { x0: -0.62, x1: 1.05, z0: 25.15, z1: 26, h: 0.78 }, { x0: 1.2, x1: 1.6, z0: 20.6, z1: 21.1, h: 0.62 },
];
export function solid(x, z, r) {
  if (z < r || z > L - r) return true; if (x > W - r) return true;
  if (x < -W + r) { const n = NICHE.find((k) => Math.abs(z - k.z) < k.w - r); if (!n || x < -W - n.d + r) return true; }
  return BLOCKS.some((b) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r);
}
export function sees(ax, ay, az, bx, by, bz) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.08);
  for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (x < -W && !NICHE.some((k) => Math.abs(z - k.z) < k.w && x > -W - k.d)) return false; if (x > W) return false; if (BLOCKS.some((b) => y < b.h && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) return false; }
  return true;
}
