import { v, q, clamp, ease, lerp, PI } from '../core/math.js';
import { asset } from '../core/engine.js';
import { materials, city, carGeo, hero, cabin } from './world.js';
import { code, NL } from './fx.js';
const WT = 1.45, OM = 2 * PI / WT;
export class ChaseView {
  constructor(E, T) { this.E = E; this.T = T; }
  async prep() { const n = ['coupe', 'sedan', 'suv', 'hatch'], g = await Promise.all(n.map(carGeo)); this.cars = Object.fromEntries(n.map((k, i) => [k, g[i]])); }
  config(o = {}) {
    const root = this.E.stage.root, C = this.cars; this.city = city(root, this.T, C); this.hero = hero(root, C.coupe); this.cab = cabin(root, C.sedan, this.T); const b = this.city.box;
    return { bg: [0.012, 0.014, 0.02], sky: 'sky/night.hdr', exposure: 1.3, env: 0.10, shadowSpots: 1, lights: { p: 5, s: 3 }, mats: materials(), near: 0.06, far: 420, bloom: { threshold: 1.0, strength: 0.42, radius: 0.65 }, gtao: { radius: 0.4 },
      water: [{ id: 'wet', position: [(b[0] + b[1]) / 2, 0.008, (b[2] + b[3]) / 2], plane_size: [b[1] - b[0], b[3] - b[2]], normals: 'tex/waternormals.jpg', water_normals_wrap: ['repeat', 'repeat'], water_color: [0.001, 0.0012, 0.0016], sun_color: [0, 0, 0], sun_direction: [0, 1, 0], distortion_scale: 0.45, alpha: 0.42, size: 1.4, resolution_scale: 1, reflection_roughness: 0.32, reflection_intensity: 1 }], ...o };
  }
  async load() { this.dr = await this.E.person(asset('people/driver.glb'), 'driver'); }
  async draw(sim, s, t, o = {}) {
    const E = this.E, asp = o.aspect || 0.5625, H = this.hero, K = this.cab, ti = s.t + 40;
    const gone = sim.state === 'won' ? 0 : 1; H.n.vis = !!gone; H.n.p = [s.x, 0, s.z]; H.n.q = q.euler(0, s.a, 0); H.b.q = q.euler(s.pit, 0, s.roll); H.b.p = [0, -0.01 + 0.006 * Math.sin(ti * 11) * clamp(s.vf / 25), 0]; for (const w of H.w) { w.h.q = q.euler(0, w.front ? clamp(s.st * 0.42 - s.slip * 0.9, -0.62, 0.62) : 0, 0); w.s.q = q.euler(s.wh % (2 * PI), 0, 0); } H.tail.em = H.bar.em = [1.5 + 2.6 * s.brk, 0.012 + 0.02 * s.brk, 0.006 + 0.012 * s.brk]; const soft = clamp(s.far / 26, 0.22, 1);
    const bump = (Math.sin(ti * 7.3) * 0.004 + Math.sin(ti * 12.7 + 1) * 0.0022) * clamp(s.pv / 20), cq = q.mul(q.axis([0, 1, 0], s.pa), q.euler(s.pp + bump * 0.25, 0, s.pr)), cp = [s.px, bump, s.pz]; K.n.p = cp; K.n.q = cq; const L2 = (p) => v.add(cp, q.rot(cq, p)), D2 = (d) => q.rot(cq, d);
    const wa = -clamp(s.pst, -1, 1) * 1.45; K.dial(0, clamp(s.pv * 3.6 / 160)); K.dial(1, clamp(0.16 + (s.pv * 3.6 % 38) / 38 * 0.5)); K.wh.q = q.euler(0, 0, wa); const ph = (ti * OM) % (2 * PI), th = 1.42 - 1.60 * (0.5 - 0.5 * Math.cos(ph)); for (const w of K.wip) w.q = q.euler(0, 0, th);
    const ct = (clamp(wa / (100 * PI / 180), -1, 1) * 0.5 + 0.5) * 2; E.pose(this.dr, L2([0.37, 0, 0]), cq, 'steer', ct, 'steer2', ct, 0);
    const eye = L2([0.37, 1.245 + bump * 0.6, -0.02]), pd = -0.022 + (o.pitch || 0), look = s.look * (o.gaze ?? 0.8), at0 = D2([Math.sin(look) * Math.cos(pd), Math.sin(pd), Math.cos(look) * Math.cos(pd)]), up = v.norm(v.lerp([0, 1, 0], D2([0, 1, 0]), 0.6)); let at = v.add(eye, at0), fov = asp < 1 ? 66 : 54; const j = o.jit || [0, 0]; if (j[0] || j[1]) { const r = v.norm(v.cross(at0, up)), u = v.cross(r, at0), k = Math.tan(fov * PI / 360); at = v.add(v.add(at, v.mul(r, j[0] * k * asp)), v.mul(u, j[1] * k)); }
    const mid = v.add(eye, v.mul([at0[0], 0, at0[2]], 22)), near = this.city.lamps.map((l) => [l, (l[0] - mid[0]) ** 2 + (l[2] - mid[2]) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, NL).map(([l, d]) => [l, clamp(1 - Math.max(0, Math.sqrt(d) - 62) / 26)]);
    const fl = 1.15, r1 = Math.max(0, Math.sin(ti * 2 * PI * fl)) ** 2, b1 = Math.max(0, -Math.sin(ti * 2 * PI * fl)) ** 2, hr = (p) => v.add([s.x, 0, s.z], q.rot(H.n.q, p)), hd = (d) => q.rot(H.n.q, d);
    const P5 = near.slice(0, 3).map(([l, k]) => ({ p: [l[0], l[1] - 0.25, l[2]], c: [1, 0.76, 0.50], i: 95 * k, r: 36 })); E.lights([...P5, { p: hr([0, 0.72, -2.75]), c: [1, 0.05, 0.03], i: (1.4 + 4 * s.brk) * gone, r: 12 }, { p: L2([r1 > b1 ? 1.6 : -1.6, 2.3, 7.5]), c: r1 > b1 ? [1, 0.05, 0.03] : [0.05, 0.16, 1], i: 34 * Math.max(r1, b1 * 1.3), r: 34 },
      { p: L2([0.3, 0.78, 2.75]), dir: D2([0.0, -0.035, 1]), c: [1, 0.94, 0.84], i: 95 * soft, r: 95, a: 0.42, pen: 0.9 }, { p: L2([-0.55, 0.78, 2.75]), dir: D2([-0.05, -0.03, 1]), c: [1, 0.94, 0.84], i: 40 * soft, r: 70, a: 0.55, pen: 0.9 }, { p: hr([0, 0.65, 2.6]), dir: hd([0, -0.05, 1]), c: [1, 0.95, 0.88], i: 210 * gone, r: 80, a: 0.5, pen: 0.8 }]);
    const U = { T: [t, s.pv, ph, OM], O: cp, X: D2([1, 0, 0]), Y: D2([0, 1, 0]), Z: D2([0, 0, 1]), H: [...hr([0.72, 0.70, -2.42]), (0.007 + 0.016 * s.brk) * gone], G: [...hr([-0.72, 0.70, -2.42]), 0], J: [...hr([Math.sin(-s.slip) * 0.4, 0.42, -2.9]), clamp(s.vf / 26) * 0.75 + Math.min(1.2, Math.abs(s.slip) * 2.4) * gone].map((x, i) => i === 3 ? x * gone : x), F: [r1, b1, 0, 0] }; near.forEach(([l, k], i) => { U['S' + i] = [l[0], l[1], l[2], k]; });
    E.setFx([{ type: 'shader', name: 'air', stage: 'hdr', uniforms: Object.fromEntries(Object.entries(U).map(([k, x]) => [k, { value: x }])), fragment_wgsl: code }]);
    E.camera(eye, at, up, fov); await E.frame(1 + t); return { eye, at, fov };
  }
}
