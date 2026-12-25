import { clamp, PI, rng } from '../core/math.js';
import { track, ROAD, WALK } from './track.js';
export const DT = 1 / 30;
export const KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], hand: ['Space'] };
const wrap = (d) => { d %= 2 * PI; return d > PI ? d - 2 * PI : d < -PI ? d + 2 * PI : d; };
export class Chase {
  constructor({ seed = 11 } = {}) { this.seed = seed; this.scene = 'play'; this.T = track(seed); this.reset(); }
  reset() {
    this.k = 0; this.rnd = rng(this.seed + 1); this.state = 'play'; this.events = []; this.hid = 0; this.close = 0; this.seen = true; this.ps = 6; this.pd = -1.7; this.qs = 21; this.hitT = 0;
    const a = this.T.at(21), b = this.T.at(6); this.v = { x: a.x - 1.7, z: a.z, a: 0, vf: 17, vl: 0, st: 0, roll: 0, pit: 0, slip: 0, wh: 0, gas: 0, brk: 0, px: b.x - 1.7, pz: b.z, pa: 0, pv: 17, pst: 0, pr: 0, pp: 0, look: 0, far: 15, over: 0 }; this.p = { ...this.v };
  }
  mix(u) { const o = {}; for (const k in this.v) o[k] = this.p[k] + (this.v[k] - this.p[k]) * u; o.t = (this.k - 1 + u) * DT; return o; }
  step(I) { this.p = { ...this.v }; this.events = []; this.k++; this.car(I); this.cop(); this.rule(); return this.events; }
  car(I) {
    const v = this.v, T = this.T, live = this.state !== 'lost', st = live ? (I.left ? 1 : 0) - (I.right ? 1 : 0) : 0, gas = live && I.up ? 1 : 0, brk = !live || I.down ? 1 : 0, hand = live && I.hand && v.vf > 5;
    v.st += clamp(st - v.st, -0.17, 0.17); v.gas += (gas - v.gas) * 0.25; v.brk += (Math.max(brk, hand ? 0.6 : 0) - v.brk) * 0.35;
    const wm = hand ? 1.85 : Math.min(v.vf * 0.095, 14 / Math.max(6, v.vf)) * (Math.abs(v.vl) > 3 ? 1.15 : 1), w = v.st * wm * clamp(v.vf / 4); v.a += w * DT; const c = Math.cos(w * DT), s = Math.sin(w * DT), f0 = v.vf, l0 = v.vl; v.vf = f0 * c + l0 * s; v.vl = l0 * c - f0 * s;
    const e0 = Math.hypot(v.vf, v.vl), grip = hand ? 1.0 : Math.abs(v.vl) > 2.2 ? 3.4 : 9; v.vl *= Math.exp(-grip * DT); const e1 = Math.hypot(v.vf, v.vl); if (v.vf > 0) v.vf += (e0 - e1) * 0.62;
    const acc = gas * 8.2 * (1 - v.vf / 29.5) - (gas ? 0 : 1.6) - (brk ? 15 : 0) - (hand ? 3.2 : 0); v.vf = Math.max(0, v.vf + acc * DT);
    const sn = Math.sin(v.a), cs = Math.cos(v.a); v.x += (sn * v.vf + cs * v.vl) * DT; v.z += (cs * v.vf - sn * v.vl) * DT;
    const q = T.near(v.x, v.z, this.qs); if (q) { this.qs = q.s; const p = T.at(q.s), arc = Math.abs(p.k) > 0 || (p.g.k === 'line' && (q.s - p.g.s < 13 || p.g.s + p.g.len - q.s < 13)), lim = arc ? (q.d * p.k < 0 ? 9.2 : 6.3) : 4.9; if (Math.abs(q.d) > lim) { const o = Math.abs(q.d) - lim, sg = Math.sign(q.d); v.x -= Math.cos(p.a) * sg * o; v.z += Math.sin(p.a) * sg * o; const h = wrap(v.a - p.a); if (h * sg > 0.02) { v.a -= h * 0.35; if (this.hitT <= 0) { v.vf *= 1 - Math.min(0.85, Math.abs(Math.sin(h)) * 2.1 + 0.08); this.events.push({ type: 'hit', f: Math.abs(Math.sin(h)) * v.vf }); this.hitT = 0.5; } v.vl = 0; } } } this.hitT -= DT;
    v.slip = Math.atan2(v.vl, Math.max(4, v.vf)); const lat = w * v.vf; v.roll += (clamp(lat * 0.0042, -0.06, 0.06) - v.roll) * 0.2; v.pit += (clamp(-acc * 0.0022, -0.02, 0.03) - v.pit) * 0.2; v.wh += v.vf * DT / 0.35; if (hand && Math.abs(v.vl) > 2.5 && !this.sk) { this.sk = true; this.events.push({ type: 'skid' }); } if (!hand && Math.abs(v.vl) < 1) this.sk = false;
  }
  cop() {
    const v = this.v, T = this.T; let lim = 28.2; for (let d = 0; d < 46; d += 4) { const p = T.at(this.ps + d); if (Math.abs(p.k) > 0) lim = Math.min(lim, Math.sqrt(11.2 ** 2 + 2 * 8.5 * Math.max(0, d - 3))); }
    if (this.state === 'won') lim = Math.min(lim, Math.max(6, 20 - v.over * 7)); if (this.state === 'lost') lim = 0; const gap = this.qs - this.ps; if (gap < 14) lim = Math.min(lim, v.vf + (gap - 10) * 0.8);
    v.pv = Math.max(0, v.pv + clamp(lim - v.pv, -11 * DT, 5.6 * DT)); this.ps = Math.min(T.len - 1, this.ps + v.pv * DT); const p = T.at(this.ps), q = T.near(v.x, v.z, this.qs); const want = Math.abs(p.k) > 0 ? Math.sign(p.k) * 1.6 : this.seen && q ? clamp(q.d, -3.2, 3.2) : 0; const dd = clamp((want - this.pd) * 0.8, -1.9, 1.9); this.pd += dd * DT;
    v.px = p.x + Math.cos(p.a) * this.pd; v.pz = p.z - Math.sin(p.a) * this.pd; const ah = T.at(this.ps + 2.6 + v.pv * 0.10), a = ah.a + Math.atan2(dd, Math.max(6, v.pv)), da = wrap(a - v.pa), w0 = clamp(da * 5, -1.4, 1.4); v.pa += w0 * DT; v.pst += (clamp(w0 * 2.4 / Math.max(5, v.pv) * 6, -1, 1) - v.pst) * 0.16; v.pr += (clamp(w0 * v.pv * 0.0035, -0.05, 0.05) - v.pr) * 0.12; v.pp += (clamp((lim - v.pv) * -0.0016, -0.012, 0.022) - v.pp) * 0.1;
  }
  rule() {
    const v = this.v, dx = v.x - v.px, dz = v.z - v.pz; v.far = Math.hypot(dx, dz); this.seen = v.far < 160 && this.T.clear(v.px, v.pz, v.x, v.z, this.ps); const rel = wrap(Math.atan2(dx, dz) - v.pa), ahead = wrap(this.T.at(this.ps + 16).a - v.pa); let g = this.seen ? clamp(rel, -0.75, 0.75) : clamp(ahead * 0.75, -0.6, 0.6); if (this.state === 'won') g = Math.sin(v.over * 1.7) * 0.32; v.look += clamp((g - v.look) * 0.16, -0.045, 0.045);
    if (this.state !== 'play') { v.over += DT; return; } this.hid = this.seen ? 0 : this.hid + DT; this.close = v.far < 7.4 ? this.close + DT : Math.max(0, this.close - DT); if (this.hid > 2.6 && this.qs - this.ps > 45) { this.state = 'won'; this.events.push({ type: 'won' }); } else if (this.close > 1.6 || (this.qs > this.T.len - 12)) { this.state = 'lost'; this.events.push({ type: 'lost' }); }
  }
}
export { ROAD, WALK };
