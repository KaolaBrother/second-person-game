import { v, q, clamp, ease, lerp, PI } from '../core/math.js';
import { asset } from '../core/engine.js';
import { setInst } from '../core/stage.js';
import { materials, room, printGeo } from './world.js';
import { code } from './fx.js';
import { GX, FILE } from './map.js';
const Y = (a) => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], cyc = (x) => ((x % 1) + 1) % 1, NP = 90;
export class StealthView {
  constructor(E, tracks) { this.E = E; this.tr = tracks; this.mode = 2; }
  config(o = {}) {
    this.parts = room(this.E.stage.root); this.prints = this.E.stage.root.mesh('print', printGeo(), { count: NP, cast: false }); this.shown = -1;
    return { bg: [0, 0, 0], sky: 'sky/night.hdr', exposure: 1.25, env: 0.11, shadowSpots: 2, lights: { p: 4, s: 2 }, mats: materials(), near: 0.04, far: 80, bloom: { threshold: 1.1, strength: 0.4, radius: 0.6 }, gtao: { radius: 0.5 },
      water: [{ id: 'wet', position: [0, 0.003, 13], plane_size: [3.2, 26], normals: 'tex/waternormals.jpg', water_normals_wrap: ['repeat', 'repeat'], water_color: [0.001, 0.0013, 0.0016], sun_color: [0, 0, 0], sun_direction: [0, 1, 0], distortion_scale: 0.05, alpha: 0.32, size: 3, resolution_scale: 1, reflection_roughness: 0.25, reflection_intensity: 1 }], ...o };
  }
  async load() { const E = this.E, L = async (k, f) => { this[k] = await E.person(asset('people/' + f + '.glb'), k); }; await L('you', 'you'); await L('youE', 'you_eyes'); await L('youM', 'you_mirror'); await L('gd', 'guard'); await L('gdE', 'guard_eyes'); await L('gdM', 'guard_mirror'); }
  tk(o, k, t, key) { const a = o[k], n = a.n - 1, x = clamp(t * 30, 0, n), i = Math.min(n - 1, Math.floor(x)), u = x - i, A = a[key][i], B = a[key][i + 1]; return [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)]; }
  body(s, mode) {
    const Yt = this.tr.you, dI = (Yt.idle.n - 1) / 30, dS = (Yt.sneak.n - 1) / 30, ti = ((s.t + 99) % dI), ts = cyc(s.yp) * dS; let A = 'idle', ta = ti, B = mode === 1 ? 'fp' : 'sneak', tb = ts, w = s.ym;
    if (mode === 1) { A = 'fp'; w = 1; }
    if (s.ct >= 0) { B = 'caught'; tb = s.ct; w = ease(s.ct / 0.3); if (s.ym > 0.05 && s.ct < 0.2) { A = 'sneak'; ta = ts; } } else if (s.tt >= 0) { B = 'take'; tb = s.tt * 1.1; w = ease(s.tt / 0.25); }
    const eye = v.lerp(this.tk(Yt, A, ta, 'eye'), this.tk(Yt, B, tb, 'eye'), w); return { A, ta, B, tb, w, eye };
  }
  man(s) { const G = this.tr.guard, dI = (G.idle.n - 1) / 30, dW = (G.walk.n - 1) / 30, ta = (s.t + 99) % dI, tb = cyc(s.gp) * dW, w = s.gm, m = (k) => v.lerp(this.tk(G, 'idle', ta, k), this.tk(G, 'walk', tb, k), w); return { A: 'idle', ta, B: 'walk', tb, w, eye: m('eye'), at: m('at'), to: v.norm(m('to')) }; }
  async draw(sim, s, t, o = {}) {
    const E = this.E, mode = o.mode || this.mode, asp = o.aspect || 0.5625, yb = this.body(s, mode), gb = this.man(s), yq = Y(s.ya), gq = Y(s.ga), yp = [s.yx, 0, s.yz], gp = [s.gx, 0, s.gz];
    const eY = v.add(yp, q.rot(yq, yb.eye)), eG = v.add(gp, q.rot(gq, [gb.eye[0] * 0.5, 1.68 + (gb.eye[1] - 1.68) * 0.6, gb.eye[2]])), Lp = v.add(gp, q.rot(gq, gb.at)), Ld = q.rot(gq, gb.to), mx = (p) => [2 * GX - p[0], p[1], p[2]];
    let eye, at, fov = asp < 1 ? 68 : 56;
    if (mode === 1) { eye = v.add(yp, q.rot(yq, [yb.eye[0] * 0.4, 1.285 + (yb.eye[1] - 1.285) * 0.5, 0.55])); at = v.add(eye, q.rot(yq, [0, -0.02, 1])); }
    else if (mode === 3) { const b = q.rot(yq, [-0.38, 1.78, -1.85]); eye = v.add(yp, b); eye[0] = clamp(eye[0], -1.45, 1.45); eye[2] = Math.max(0.15, eye[2]); at = v.add(yp, q.rot(yq, [-0.12, 1.12, 2.2])); }
    else { const p = -0.075 + (o.pitch || 0); eye = eG; at = v.add(eye, q.rot(gq, [0.02, Math.sin(p), Math.cos(p)])); }
    const ex = o.jit || [0, 0]; if (ex[0] || ex[1]) { const f = v.norm(v.sub(at, eye)), r = v.norm(v.cross(f, [0, 1, 0])), u = v.cross(r, f), k = Math.tan(fov * PI / 360); at = v.add(v.add(v.add(eye, f), v.mul(r, ex[0] * k * asp)), v.mul(u, ex[1] * k)); }
    E.show(this.you, mode !== 1); E.show(this.youE, mode === 1); E.show(this.gd, mode !== 2); E.show(this.gdE, mode === 2);
    for (const [p, on] of [[this.you, mode !== 1], [this.youE, mode === 1]]) if (on) E.pose(p, yp, yq, yb.A, yb.ta, yb.B, yb.tb, yb.w); const yf = mode === 1 ? this.body(s, 2) : yb; E.pose(this.youM, mx(yp), Y(-s.ya), yf.A, yf.ta, yf.B, yf.tb, yf.w);
    for (const [p, on] of [[this.gd, mode !== 2], [this.gdE, mode === 2], [this.gdM, true]]) if (on) { const m = p === this.gdM; E.pose(p, m ? mx(gp) : gp, m ? Y(-s.ga) : gq, gb.A, gb.ta, gb.B, gb.tb, gb.w); }
    const n = sim.prints.length; if (n !== this.shown) { for (let i = 0; i < NP; i++) { const e = sim.prints[n - 1 - i]; if (e) setInst(this.prints, i, [e.x, 0.0065, e.z], Y(e.yaw), e.side === 'L' ? [-1, 1, 1].map((x) => x * 1) && [1, 1, 1] : [1, 1, 1]); else setInst(this.prints, i, [0, -5, 0]); } this.shown = n; }
    const al = sim.state === 'lost' ? ease((s.over - 0.35) / 0.4) : 0, ph = (s.over - 0.35) * 2 * PI * 0.95, pul = al * (0.5 - 0.5 * Math.cos(ph)); this.parts.beacon.forEach((m, i) => { m.em = [0.25 * al + 6 * pul, 0, 0]; });
    if (s.tt >= 0) { const r = 0.5, k = clamp((s.tt - r) / 0.35); const h = v.add(yp, q.rot(yq, [-0.1, 0.98, 0.72])); this.parts.file.p = v.lerp([FILE.x, 0.79, FILE.z + 0.3], h, ease(k)); } else this.parts.file.p = [FILE.x, 0.79, FILE.z + 0.3];
    const hx = Ld[0] > 0.05 ? (1.6 - Lp[0]) / Ld[0] : 99, hz = Lp[2] + Ld[2] * hx, pz = Math.abs(hz - 5.4 - 3 * Math.round((hz - 5.4) / 3)), dim = 95 * (1 - 0.72 * (1 - ease((pz - 0.18) / 0.55)) * (1 - ease((hx - 1.6) / 2.4))), amb = o.amb ?? 1, zc = clamp(eye[2], 3, 23); E.lights([{ p: Lp, dir: Ld, c: [1, 0.87, 0.68], i: dim, r: 40, a: 0.30, pen: 0.75 }, { p: mx(Lp), dir: [-Ld[0], Ld[1], Ld[2]], c: [1, 0.87, 0.68], i: dim, r: 40, a: 0.30, pen: 0.75 }, { p: [-0.35, 1.12, 25.5], c: [1, 0.68, 0.36], i: 2.4 * amb, r: 7 }, { p: [0.2, 2.5, zc], c: [0.55, 0.72, 1], i: 0.55 * amb, r: 9 }, { p: [-0.55, 2.6, 8], c: [1, 0.06, 0.04], i: 26 * pul, r: 15 }, { p: [-0.55, 2.6, 20], c: [1, 0.06, 0.04], i: 26 * pul, r: 15 }]);
    E.setFx([{ type: 'shader', name: 'air', stage: 'hdr', uniforms: { L: { value: Lp }, D: { value: Ld }, T: { value: [t, 0, 0, 0] }, K: { value: [0.035, 7.0, 0.42, 0] }, A: { value: [1, 0.05, 0.03, pul] } }, fragment_wgsl: code }]);
    E.camera(eye, at, [0, 1, 0], fov); await E.frame(1 + t); return { eye, at, fov };
  }
}
