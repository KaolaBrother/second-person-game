import { Node, bake } from '../core/stage.js';
import * as G from '../core/geo.js';
import { M, E, P } from '../core/mats.js';
import { PI, rng } from '../core/math.js';
import { asset } from '../core/engine.js';
import { W, H, L, GX, NICHE, BAYS, FILE } from './map.js';
const T = (n) => asset('tex/' + n), rep = { wrap_s: 'repeat', wrap_t: 'repeat', texture_repeat: [1, 1] };
const pbr = (n, m) => ({ ...m, texture: T(n + '_diff.jpg'), normal_texture: T(n + '_nor.jpg'), ...rep });
export const materials = () => ({
  floor: pbr('hangar_concrete_floor', M(0.42, 0.44, 0.47, 0.42)), wall: pbr('painted_plaster_wall', M(0.74, 0.77, 0.78, 0.82)), dado: pbr('painted_plaster_wall', M(0.17, 0.235, 0.25, 0.55)), ceil: pbr('painted_plaster_wall', M(0.5, 0.52, 0.54, 0.9)),
  frame: M(0.045, 0.05, 0.055, 0.4, 0.4), door: M(0.085, 0.10, 0.115, 0.5), steel: M(0.5, 0.52, 0.54, 0.3, 0.9), white: M(0.62, 0.64, 0.64, 0.45), dark: M(0.03, 0.032, 0.036, 0.5), red: M(0.42, 0.03, 0.025, 0.35), wood: M(0.20, 0.115, 0.06, 0.5), brass: M(0.62, 0.42, 0.16, 0.32, 0.85), paper: M(0.72, 0.67, 0.55, 0.85), kraft: M(0.46, 0.28, 0.12, 0.8), stamp: M(0.55, 0.04, 0.03, 0.7),
  pane: { albedo: [0, 0, 0, 1], roughness: 0.1, metallic: 0, transparent: true, opacity: 0.02 }, lamp: E(1, 0.78, 0.5, 5), tube: E(0.55, 0.75, 1, 1.4), exit: E(0.15, 1, 0.45, 1.5), beacon: E(1, 0.05, 0.03, 1), print: { ...M(0.012, 0.013, 0.015, 0.06), transparent: true, opacity: 0.62 },
});
const box = (n, mat, w, h, d, p, r = 0.006, ro) => n.node(p, ro).mesh(mat, G.rbox(w, h, d, r, 2));
export function room(root) {
  const base = root.node(), win = root.node(), move = {};
  const big = (n, mat, w, h, d, p, k = 0.4) => { const g = new G.Geo().add(G.rbox(w, h, d, 0, 1), '#ffffff', p); g.wuv(k); n.mesh(mat, g); };
  big(base, 'floor', 2 * W + 0.4, 0.2, L + 0.4, [0, -0.1, L / 2], 0.42); big(base, 'ceil', 2 * W + 0.4, 0.2, L + 0.4, [0, H + 0.1, L / 2], 0.35);
  for (const n of NICHE) { big(base, 'floor', n.d + 0.1, 0.2, 2 * n.w, [-W - n.d / 2 - 0.05, -0.101, n.z], 0.42); big(base, 'ceil', n.d + 0.1, 0.2, 2 * n.w, [-W - n.d / 2, 2.35, n.z], 0.35); }
  for (const [z, s] of [[-0.1, 1], [L + 0.1, -1]]) { big(base, 'wall', 2 * W + 0.4, H - 1.0, 0.2, [0, (H + 1.0) / 2, z]); big(base, 'dado', 2 * W + 0.4, 1.0, 0.2, [0, 0.5, z]); }
  const cut = []; let z0 = 0; for (const n of NICHE) { cut.push([z0, n.z - n.w]); z0 = n.z + n.w; } cut.push([z0, L]);
  for (const [a, b] of cut) { const c = (a + b) / 2, d = b - a; big(base, 'wall', 0.2, H - 1.0, d, [-W - 0.1, (H + 1.0) / 2, c]); big(base, 'dado', 0.2, 1.0, d, [-W - 0.1, 0.5, c]); box(base, 'dark', 0.018, 0.035, d, [-W + 0.009, 1.0, c], 0.005); box(base, 'dark', 0.02, 0.1, d, [-W + 0.01, 0.05, c], 0.005); }
  for (const n of NICHE) {
    const bx = -W - n.d; big(base, 'wall', 0.2, H - 2.25, 2 * n.w, [-W - 0.1, (H + 2.25) / 2, n.z]);
    for (const s of [-1, 1]) { big(base, 'wall', n.d + 0.1, 1.25, 0.12, [-W - n.d / 2 - 0.05, 1.625, n.z + s * (n.w + 0.06)]); big(base, 'dado', n.d + 0.1, 1.0, 0.12, [-W - n.d / 2 - 0.05, 0.5, n.z + s * (n.w + 0.06)]); }
    big(base, 'wall', 0.1, 2.3, 2 * n.w + 0.2, [bx - 0.05, 1.15, n.z]); const d = base.node([bx + 0.03, 0, n.z]);
    box(d, 'frame', 0.1, 2.12, 0.07, [0, 1.06, -0.5]); box(d, 'frame', 0.1, 2.12, 0.07, [0, 1.06, 0.5]); box(d, 'frame', 0.1, 0.07, 1.07, [0, 2.12, 0]); box(d, 'door', 0.05, 2.06, 0.92, [0, 1.04, 0], 0.004); box(d, 'steel', 0.006, 0.22, 0.84, [0.028, 0.16, 0]); box(d, 'dark', 0.01, 0.62, 0.18, [0.025, 1.52, -0.22], 0.004); box(d, 'steel', 0.012, 0.18, 0.05, [0.03, 1.02, 0.38]); d.node([0.075, 1.05, 0.34]).mesh('steel', G.rbox(0.022, 0.022, 0.13, 0.009, 3)); d.node([0.05, 1.05, 0.395]).mesh('steel', G.rbox(0.05, 0.02, 0.02, 0.008, 3)); box(d, 'white', 0.008, 0.09, 0.2, [0.03, 1.72, 0.2], 0.003);
  }
  const wz = (z, w, y, h, mat = 'wall') => big(win, mat, 0.26, h, w, [W + 0.13, y, z]);
  wz(L / 2, L + 0.4, (H + 2.42) / 2, H - 2.42); wz(L / 2, L + 0.4, 0.43, 0.86, 'dado');
  let p = 0; for (const b of BAYS) { const a = b.z - b.hw; wz((p + a) / 2, a - p, 1.64, 1.56); p = b.z + b.hw; } wz((p + L) / 2, L - p, 1.64, 1.56);
  for (const b of BAYS) {
    const f = win.node([GX, 0, b.z]); for (const y of [b.y0 + 0.03, b.y1 - 0.03]) box(f, 'frame', 0.07, 0.06, 2 * b.hw, [0, y, 0]); for (const z of [-b.hw + 0.03, b.hw - 0.03]) box(f, 'frame', 0.07, b.y1 - b.y0, 0.06, [0, (b.y0 + b.y1) / 2, z]); box(f, 'frame', 0.05, b.y1 - b.y0, 0.045, [0, (b.y0 + b.y1) / 2, 0]);
    box(win, 'white', 0.22, 0.035, 2 * b.hw + 0.1, [W + 0.02, b.y0 + 0.012, b.z], 0.012); f.node([-0.045, 1.55, 0.06]).mesh('steel', G.rbox(0.02, 0.13, 0.025, 0.008, 3));
    const r = win.node([W - 0.06, 0, b.z]); for (let i = -8; i <= 8; i++) r.node([0, 0.42, i * 0.075]).mesh('white', G.rbox(0.085, 0.5, 0.052, 0.022, 3)); for (const y of [0.2, 0.64]) r.node([0, y, 0], [PI / 2, 0, 0]).mesh('white', G.cyl(0.02, 1.32, 0.005, 12)); for (const z of [-0.5, 0.5]) box(r, 'white', 0.05, 0.18, 0.03, [0, 0.09, z]);
  }
  for (const [x, r] of [[-1.42, 0.045], [-1.29, 0.03], [-1.2, 0.022]]) { base.node([x, H - 0.12, L / 2], [PI / 2, 0, 0]).mesh('white', G.cyl(r, L, 0.004, 18)); for (let z = 1.4; z < L; z += 2.4) base.node([x, H - 0.12, z], [PI / 2, 0, 0]).mesh('steel', G.cyl(r + 0.006, 0.03, 0.003, 18)); }
  for (let z = 2; z < L; z += 4) { const f = base.node([0.25, H - 0.03, z]); box(f, 'white', 0.34, 0.06, 1.3, [0, 0, 0], 0.01); for (const x of [-0.08, 0.08]) f.node([x, -0.045, 0], [PI / 2, 0, 0]).mesh(z === 10 || z === 22 ? 'tube' : 'white', G.cyl(0.014, 1.2, 0.004, 12)); }
  const cart = base.node([-1.34, 0, 9.22]); for (const y of [0.16, 0.5, 0.86]) box(cart, 'steel', 0.46, 0.025, 0.95, [0, y, 0], 0.008); for (const x of [-0.21, 0.21]) for (const z of [-0.45, 0.45]) { cart.node([x, 0.5, z]).mesh('steel', G.cyl(0.013, 0.86, 0.003, 12)); cart.node([x, 0.045, z], [0, 0, PI / 2]).mesh('dark', G.cyl(0.045, 0.026, 0.008, 18)); }
  const cr = rng(5); for (let i = 0; i < 9; i++) box(cart, ['white', 'kraft', 'dark', 'paper'][i % 4], 0.28 + cr() * 0.06, 0.035 + cr() * 0.03, 0.22, [-0.01, 0.535 + (i % 3) * 0.055, -0.3 + Math.floor(i / 3) * 0.29], 0.004, [0, cr() * 0.2 - 0.1, 0]); for (let i = 0; i < 3; i++) box(cart, 'kraft', 0.32, 0.22, 0.24, [0, 0.285, -0.3 + i * 0.3], 0.004); box(cart, 'kraft', 0.3, 0.12, 0.34, [0, 0.935, -0.22], 0.004, [0, 0.12, 0]);
  const bench = base.node([1.36, 0, 15.1]); for (let i = 0; i < 4; i++) box(bench, 'wood', 0.095, 0.035, 1.36, [-0.155 + i * 0.104, 0.44, 0], 0.01); for (const z of [-0.55, 0.55]) { box(bench, 'dark', 0.4, 0.03, 0.05, [0, 0.405, z]); for (const x of [-0.17, 0.17]) box(bench, 'dark', 0.035, 0.4, 0.05, [x, 0.2, z]); }
  const bin = base.node([1.4, 0, 20.85]); bin.node([0, 0.3, 0]).mesh('steel', G.cyl(0.17, 0.6, 0.02, 32)); bin.node([0, 0.605, 0]).mesh('dark', G.cyl(0.175, 0.03, 0.01, 32));
  for (const z of [4.6, 16.4]) { const e = base.node([-W + 0.11, 0.62, z]); e.node([0, 0, 0]).mesh('red', G.lathe([[0, -0.25], [0.07, -0.25], [0.078, -0.235], [0.078, 0.15], [0.07, 0.19], [0.03, 0.225], [0.03, 0.25], [0, 0.25]], 28)); e.node([0, 0.275, 0]).mesh('dark', G.rbox(0.035, 0.05, 0.12, 0.008, 3)); e.node([0, 0, 0]).mesh('dark', G.tube(G.curve([[0, 0.255, 0.05], [0, 0.24, 0.11], [0, 0.1, 0.13], [0, -0.12, 0.115]], 6), 0.012, 10)); box(e, 'white', 0.004, 0.1, 0.075, [0.078, 0, 0], 0.001); box(base, 'red', 0.012, 0.26, 0.2, [-W + 0.008, 1.45, z], 0.003); box(base, 'white', 0.014, 0.05, 0.12, [-W + 0.009, 1.5, z], 0.002); }
  for (const z of [7.9, 14.5]) { const b = base.node([-W + 0.02, 1.6, z]); box(b, 'frame', 0.03, 0.72, 1.0, [0, 0, 0], 0.006); box(b, 'kraft', 0.012, 0.66, 0.94, [0.014, 0, 0], 0.002); const r = rng(z * 10); for (let i = 0; i < 6; i++) box(b, i % 4 === 3 ? 'white' : 'paper', 0.002, 0.24, 0.17, [0.021, 0.14 - Math.floor(i / 3) * 0.3 + r() * 0.03, -0.3 + (i % 3) * 0.29 + r() * 0.03], 0.0005, [r() * 0.08 - 0.04, 0, 0]); }
  const desk = base.node([0.215, 0, 25.58]); box(desk, 'wood', 1.62, 0.04, 0.8, [0, 0.76, 0], 0.012); for (const x of [-0.6, 0.6]) { box(desk, 'dark', 0.38, 0.7, 0.7, [x, 0.37, 0], 0.008); for (let i = 0; i < 3; i++) { box(desk, 'frame', 0.34, 0.2, 0.012, [x, 0.6 - i * 0.225, -0.355], 0.004); box(desk, 'steel', 0.1, 0.014, 0.02, [x, 0.62 - i * 0.225, -0.367], 0.005); } }
  box(desk, 'dark', 0.8, 0.45, 0.02, [0, 0.5, 0.25]); const lamp = desk.node([-0.5, 0.78, 0.08]); lamp.node([0, 0.012, 0]).mesh('brass', G.cyl(0.085, 0.024, 0.006, 32)); lamp.node([0, 0, 0]).mesh('brass', G.tube(G.curve([[0, 0.02, 0], [0, 0.2, 0.01], [0.03, 0.34, 0], [0.1, 0.38, -0.03]], 8), 0.008, 12)); lamp.node([0.12, 0.36, -0.035], [0, 0, -0.3]).mesh('door', G.lathe([[0.018, 0.06], [0.03, 0.055], [0.085, -0.03], [0.083, -0.033], [0.028, 0.05], [0.016, 0.054]], 32)); lamp.node([0.118, 0.345, -0.035]).mesh('lamp', G.ball(0.026, 0.03, 0.026, 18, 12));
  const cab = base.node([-1.18, 0, 25.6]); box(cab, 'door', 0.7, 1.32, 0.6, [0, 0.67, 0], 0.01); for (let i = 0; i < 4; i++) { box(cab, 'frame', 0.63, 0.29, 0.014, [0, 0.2 + i * 0.315, -0.303], 0.005); box(cab, 'steel', 0.16, 0.016, 0.03, [0, 0.27 + i * 0.315, -0.318], 0.006); box(cab, 'paper', 0.09, 0.045, 0.004, [0, 0.2 + i * 0.315, -0.312], 0.001); }
  move.file = root.node([FILE.x, 0.79, FILE.z + 0.3], [0, 0.14, 0]); box(move.file, 'kraft', 0.235, 0.012, 0.32, [0, 0, 0], 0.003); box(move.file, 'paper', 0.215, 0.012, 0.3, [0.004, 0.0065, 0.004], 0.002); box(move.file, 'kraft', 0.235, 0.004, 0.32, [0, 0.0145, 0], 0.0015); box(move.file, 'stamp', 0.12, 0.0008, 0.035, [0, 0.0172, -0.04], 0.0002, [0, 0.2, 0]);
  for (const z of [0.012, L - 0.012]) { const s = z < 1 ? 1 : -1, d = base.node([z < 1 ? -0.55 : 1.02, 0, z], [0, z < 1 ? 0 : PI, 0]); if (z < 1) { box(d, 'frame', 1.12, 2.2, 0.06, [0, 1.1, 0]); box(d, 'door', 0.96, 2.08, 0.07, [0, 1.05, 0]); box(d, 'steel', 0.84, 0.05, 0.05, [0, 1.02, 0.07], 0.02); } const e = base.node([z < 1 ? -0.55 : 0, 2.42, z + s * 0.03]); box(e, 'dark', 0.42, 0.17, 0.05, [0, 0, 0], 0.01); box(e, 'exit', 0.36, 0.11, 0.01, [0, 0, s * 0.024], 0.003); }
  move.beacon = []; for (const z of [8, 20]) { const b = base.node([-0.55, H - 0.04, z]); b.node([0, 0, 0]).mesh('dark', G.cyl(0.08, 0.06, 0.01, 28)); const m = root.node([-0.55, H - 0.115, z]).mesh('beacon', G.lathe([[0, -0.06], [0.035, -0.055], [0.055, -0.03], [0.06, 0.045]], 28), { cast: false }); m.em = [0, 0, 0]; move.beacon.push(m); }
  const out = new Node(), A = bake(base), B = bake(win); for (const [m, g] of B) { if (A.has(m)) A.get(m).add(g); else A.set(m, g); }
  root.kids = root.kids.filter((k) => k !== base && k !== win);
  for (const [m, g] of A) out.mesh(m, g);
  root.kids.push(out); const mir = root.node(); buildBase(base, mir);
  root.mesh('pane', new G.Geo().add(G.quad(L, 1.6), '#ffffff', [GX + 0.03, 1.64, L / 2], [0, -PI / 2, 0]), { cast: true, receive: false });
  move.mirror = mir; return move;
}
function buildBase(base, to) { for (const [m, g] of bake(base)) { const o = new G.Geo().add(g, '#ffffff', [2 * GX, 0, 0], null, [-1, 1, 1]); to.mesh(m, o, { cast: false }); } }
const half = (z) => (z > 0 ? 0.051 - 0.02 * (z / 0.145) ** 4 : 0.037 + 0.004 * Math.cos(z * 24)) * Math.sqrt(Math.max(0, 1 - (z / 0.147) ** 6));
export function printGeo() { const g = new G.Geo(); for (const [a, b] of [[-0.145, -0.055], [-0.03, 0.0], [0.012, 0.04], [0.052, 0.08], [0.092, 0.145]]) { const n = 8, P = []; for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; P.push([half(z), z]); } for (let i = n; i >= 0; i--) { const z = a + (b - a) * i / n; P.push([-half(z), z]); } g.add(G.extrude(P, 0.001, 0.0002), '#ffffff', [0, 0, 0], [PI / 2, 0, 0]); } return g; }
