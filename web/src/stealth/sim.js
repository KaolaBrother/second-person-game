import { clamp, rng, PI } from '../core/math.js';
import { solid, sees, FILE, L } from './map.js';
export const DT = 1 / 30;
export const KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], fast: ['ShiftLeft', 'ShiftRight'], act: ['KeyE'] };
const near = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d; };
const PATROL = [{ go: 9.4 }, { wait: 1.6, listen: true }, { go: 16.55 }, { look: PI / 2, wait: 5.4 }, { go: 22.6 }, { look: -PI / 2, wait: 2 }, { go: 16 }, { wait: 1.2, listen: true }, { go: 9 }, { look: PI / 2, wait: 4 }, { go: 3.4 }, { wait: 1.5, listen: true }];
const SCRIPT = {
  play: { you: [-0.7, 1.3, 0], guard: [0.25, 5.6, 0], plan: PATROL, loop: true },
  intro: { you: [-0.35, 7.2, 0], guard: [0.35, 18.4, PI / 2], plan: [{ look: PI / 2, wait: 7.3 }, { look: PI, wait: 99 }], loop: false },
};
export class Stealth {
  constructor(tracks, { scene = 'play', seed = 7 } = {}) { this.tr = tracks; this.scene = scene; this.seed = seed; this.reset(); }
  reset() {
    const c = SCRIPT[this.scene]; this.rnd = rng(this.seed); this.k = 0; this.plan = c.plan; this.loop = c.loop; this.at = 0; this.hold = 0; this.state = 'play'; this.events = []; this.prints = []; this.why = ''; this.seen = false; this.noise = 0; this.alertAt = null; this.pace = 1;
    this.v = { yx: c.you[0], yz: c.you[1], ya: c.you[2], yp: 0, ym: 0, ct: -1, tt: -1, gx: c.guard[0], gz: c.guard[1], ga: c.guard[2], gp: 0, gm: 0, gw: 0, alert: 0, over: 0, wet: 1 }; this.p = { ...this.v };
  }
  mix(u) { const o = {}; for (const k in this.v) o[k] = this.p[k] + (this.v[k] - this.p[k]) * u; o.t = (this.k - 1 + u) * DT; return o; }
  step(I) {
    this.p = { ...this.v }; this.events = []; const v = this.v; this.k++; const t = this.k * DT;
    this.you(I, v, t); this.guard(v, t); this.look(v); if (this.state !== 'play') v.over += DT;
    return this.events;
  }
  feet(track, a, b, x, z, yaw, who) {
    for (const [s, side, ref, fx, fz, fa] of track.steps) { const n = Math.floor(b - s) - Math.floor(a - s); if (n < 1) continue; const f = fz + ((ref - s + 1) % 1) * track.dist, c = Math.cos(yaw), q = Math.sin(yaw); const e = { type: 'step', who, side, x: x + fx * c + f * q, z: z - fx * q + f * c, yaw: yaw + fa, k: this.k }; this.events.push(e); if (who === 'you') { this.prints.push({ ...e, wet: this.v.wet }); this.v.wet *= 0.975; } }
  }
  you(I, v, t) {
    const T = this.tr.you.sneak; let turn = (I.left ? 1 : 0) - (I.right ? 1 : 0), go = (I.up ? 1 : 0) - (I.down ? 0.7 : 0);
    if (this.state !== 'play' || v.tt >= 0) { turn = 0; go = 0; } if (this.state === 'lost' && v.ct > 0.12) { const d = near(0, Math.atan2(v.gx - v.yx, v.gz - v.yz) - v.ya); turn = clamp(d * 2.6, -2.6, 2.6); }
    this.rate = (this.rate || 0) + (turn * 1.9 - (this.rate || 0)) * 0.3; v.ya += this.rate * DT;
    const want = Math.abs(go) > 0 ? 1 : Math.abs(this.rate) > 0.4 && this.state === 'play' ? 0.8 : 0; v.ym += clamp(want - v.ym, -0.16, 0.16); this.pace += ((I.fast && go > 0 ? 1.75 : 1) - this.pace) * 0.2;
    const sp = go * 0.74 * this.pace * v.ym, dx = Math.sin(v.ya) * sp * DT, dz = Math.cos(v.ya) * sp * DT, r = 0.3; let mx = 0, mz = 0;
    if (!solid(v.yx + dx, v.yz, r)) { v.yx += dx; mx = dx; } if (!solid(v.yx, v.yz + dz, r)) { v.yz += dz; mz = dz; }
    const real = Math.sign(go) * Math.hypot(mx, mz), a = v.yp; if (v.ym > 0) v.yp += (Math.abs(real) > 1e-5 ? real : Math.abs(this.rate) * 0.22 * DT) / T.dist; if (v.yp > a) this.feet(T, a, v.yp, v.yx, v.yz, v.ya, 'you');
    this.noise = Math.max(0, this.noise - 0.03); if (I.fast && go > 0) this.noise = Math.min(1, this.noise + 0.055); this.moving = Math.hypot(mx, mz) > 0;
    const d = Math.hypot(v.yx - FILE.x, v.yz - FILE.z); this.canTake = d < 1.15; if (this.state === 'play' && v.tt < 0 && I.act && this.canTake) { v.tt = 0; this.events.push({ type: 'take' }); }
    if (v.tt >= 0) { v.tt += DT; if (v.tt > 1.1 && this.state === 'play') { this.state = 'won'; this.events.push({ type: 'won' }); } }
    if (v.ct >= 0) v.ct += DT;
  }
  guard(v, t) {
    const S = this.plan[this.at], T = this.tr.guard.walk; let yaw = v.ga, go = 0, look = Math.sin(t * 0.55) * 0.16 + Math.sin(t * 0.23 + 1) * 0.08;
    const dy = Math.hypot(v.yx - v.gx, v.yz - v.gz), to = Math.atan2(v.yx - v.gx, v.yz - v.gz);
    if (this.state === 'play' && !this.alertAt && this.noise > 0.55 && dy < 9) { this.alertAt = { a: to, t: 3.2, z: v.yz }; this.events.push({ type: 'heard' }); }
    if (this.state === 'lost') { yaw = near(v.ga, to - 0.1); look = 0; }
    else if (v.alert > 0.3 && this.seen) { yaw = near(v.ga, to - 0.1); look = 0; }
    else if (this.alertAt) { yaw = near(v.ga, this.alertAt.a); look *= 0.8; this.alertAt.t -= DT; if (this.alertAt.t < 0) { this.alertAt = null; } }
    else if (S && this.state === 'play') {
      if (S.go !== undefined) { const d = S.go - v.gz; yaw = near(v.ga, d > 0 ? 0 : PI); if (Math.abs(d) < 0.05) this.next(); else if (Math.abs(v.ga - yaw) < 0.5) go = 1; }
      else { this.hold += DT; if (S.look !== undefined) yaw = near(v.ga, S.look); if (S.listen) look += Math.sin(this.hold * 2.1) * 0.5; else look *= 0.5; if (this.hold > S.wait) this.next(); }
    }
    const a = yaw + look; this.gr = this.gr || 0; const f = this.state === 'lost' ? 30 : 13, acc = (a - v.ga) * f - this.gr * 2 * Math.sqrt(f); this.gr = clamp(this.gr + acc * DT, -2.05, 2.05); v.ga += this.gr * DT;
    v.gm += clamp((go || (Math.abs(this.gr) > 0.7 ? 0.45 : 0)) - v.gm, -0.075, 0.075); const s = go * 0.784 * v.gm * DT, b = v.gp; const nx = 0.25 - v.gx; if (go) { v.gz += Math.cos(yaw) * s; v.gx += clamp(nx, -0.004, 0.004); }
    v.gp += (s || v.gm * Math.abs(this.gr) * 0.25 * DT) / T.dist; this.feet(T, b, v.gp, v.gx, v.gz, v.ga, 'guard');
  }
  next() { this.at++; this.hold = 0; if (this.at >= this.plan.length) this.at = this.loop ? 0 : this.plan.length - 1; }
  look(v) {
    const ax = v.gx + Math.sin(v.ga) * 0.3, az = v.gz + Math.cos(v.ga) * 0.3, dx = v.yx - ax, dz = v.yz - az, d = Math.hypot(dx, dz), off = Math.abs(near(0, Math.atan2(dx, dz) - v.ga - 0.05));
    const inBeam = off < 0.36 && d < 15, inEye = off < 0.78 && d < 4.5, touch = Math.hypot(v.yx - v.gx, v.yz - v.gz) < 0.62; this.seen = touch || ((inBeam || inEye) && sees(ax, 1.65, az, v.yx, 1.15, v.yz));
    if (this.state !== 'play') { v.alert = this.state === 'lost' ? 1 : v.alert; return; }
    v.alert = clamp(v.alert + (this.seen ? (inBeam ? 1.2 + 1.8 / (1 + d * 0.4) : 0.8) : -0.12) * DT + (touch ? 0.2 : 0)); if (v.alert >= 1) { this.state = 'lost'; v.ct = 0; this.events.push({ type: 'lost' }); }
  }
}
export { FILE, L };
