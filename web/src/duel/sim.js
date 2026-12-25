import { clamp, rng, v as V } from '../core/math.js';
export const DT = 1 / 30;
export const KEYS = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], block: ['KeyK', 'Mouse2', 'ShiftLeft'], hit: ['KeyJ', 'Mouse0', 'Space'] };
export const NEAR = 2.1, REACH = 2.5, FAR = 7.5, HIT = 0.80, LAND = 0.34, TELL = 0.42;
const mod = (x, n) => ((x % n) + n) % n;
export class Duel {
  constructor(tr, { seed = 4, start = 6.2 } = {}) { this.T = tr; this.seed = seed; this.start = start; this.scene = 'play'; this.reset(); }
  reset() {
    this.k = 0; this.rnd = rng(this.seed); this.state = 'play'; this.events = []; this.last = {}; this.Y = { a: 'idle', b: 'idle', l: 0 }; this.F = { a: 'idle', b: 'idle', l: 0 }; this.ph = 'watch'; this.pt = 0; this.wait = 1.7; this.res = ''; this.clash = -9; this.hitAt = -9;
    this.v = { d: this.start, sp: 0, ph: 0, yt: 0, yb: 0, yw: 0, ft: 0.6, fb: 0, fw: 0, yp: 1, fp: 1, gaze: 0, over: 0, lid: 0, heat: 0 }; this.p = { ...this.v };
  }
  mix(u) { const o = {}; for (const k in this.v) o[k] = this.p[k] + (this.v[k] - this.p[k]) * u; o.t = (this.k - 1 + u) * DT; return o; }
  dur(w, c) { return (this.T[w][c].n - 1) / 30; }
  play(w, c, l, t0 = 0) { const A = w === 'you' ? this.Y : this.F, [t, b, k] = w === 'you' ? ['yt', 'yb', 'yw'] : ['ft', 'fb', 'fw'], v = this.v, p = this.p; A.b = A.a; v[b] = p[b] = v[t]; A.a = c; A.l = l; v[t] = p[t] = t0; v[k] = p[k] = 1; }
  at(w, s, key) {
    const A = w === 'you' ? this.Y : this.F, [t, b, k] = w === 'you' ? [s.yt, s.yb, s.yw] : [s.ft, s.fb, s.fw];
    const g = (c, x) => { const T = this.T[w][c], P = T[key], n = P.length - 1, f = clamp(this.time(w, c, x) * 30, 0, n - 1e-4), i = Math.floor(f), u = f - i; return P[i].map((q, j) => q + (P[i + 1][j] - q) * u); };
    const a = g(A.a, t); if (k < 1e-4) return a; const o = g(A.b, b); return a.map((q, j) => q + (o[j] - q) * k);
  }
  time(w, c, t) { const d = this.dur(w, c); return c === 'idle' || c === 'guard' || c === 'walk' || c === 'gwalk' ? mod(t, d) : clamp(t, 0, d - 1e-3); }
  step(I) {
    this.p = { ...this.v }; this.events = []; this.k++; const v = this.v; v.yt += DT; v.ft += DT; v.yb += DT * 0.4; v.fb += DT * 0.4; v.yw = Math.max(0, v.yw - DT / this.Y.l || 0); v.fw = Math.max(0, v.fw - DT / this.F.l || 0);
    this.you(I); this.foe(); v.yp = clamp(v.yp + (this.state === 'play' ? 0.045 * DT : 0)); v.fp = clamp(v.fp + (this.state === 'play' ? 0.03 * DT : 0)); v.heat *= Math.exp(-3.2 * DT); if (this.state !== 'play') { v.over += DT; if (this.state === 'won') v.lid = lid(v.over); } this.last = { ...I }; return this.events;
  }
  you(I) {
    const v = this.v, Y = this.Y, live = this.state === 'play', edge = live && I.hit && !this.last.hit && this.k > 9; let want = 0;
    if (this.state === 'won') { if (Y.a === 'thrust' && v.over > 0.42) this.play('you', 'idle', 0.45); return; } if (this.state === 'lost') { v.sp = 0; return; }
    if (Y.a === 'thrust') { if (v.yt > 0.14 && v.d < REACH) v.d += (NEAR - v.d) * 0.3; if (!this.res && v.yt >= LAND - 0.08) { this.res = v.d >= REACH ? 'short' : this.open() ? 'win' : 'foil'; if (this.res === 'foil') { this.play('foe', 'parry', 0.05); this.ph = v.yp <= 0.21 ? 'punish' : 'watch'; this.pt = 0; this.wait = 0.75 + this.rnd() * 0.6; } } if (v.yt >= LAND && this.res === 'win') return this.win(); if (v.yt >= LAND && this.res === 'foil') { v.yp = Math.max(0, v.yp - 0.4); this.hitSword(1); this.play('you', 'foiled', 0.05); } else if (v.yt >= 0.62) this.play('you', 'idle', 0.3); return; }
    if (Y.a === 'foiled' || Y.a === 'parry') { if (v.yt < this.dur('you', Y.a) * (Y.a === 'parry' ? 0.45 : 0.9)) return; }
    if (edge) { this.res = ''; v.sp = 0; this.play('you', 'thrust', 0.08); this.events.push({ type: 'swing', who: 'you' }); return; }
    want = (I.up && v.d > NEAR + 0.02 ? 1 : 0) - (I.down && v.d < FAR ? 0.7 : 0); if (want > 0) want *= clamp((v.d - NEAR) / 0.35, 0.25, 1); v.sp += clamp(want * 0.92 - v.sp, -0.07, 0.07); const W = this.T.you.walk.dist; v.d = Math.max(NEAR, v.d - v.sp * DT); const o = v.ph; v.ph += v.sp * DT / W; if (Math.floor(o * 2 + 0.2) !== Math.floor(v.ph * 2 + 0.2)) this.events.push({ type: 'foot', f: Math.abs(v.sp) });
    const mv = Math.abs(v.sp) > 0.06 || want !== 0, c = I.block ? (mv ? 'gwalk' : 'guard') : mv ? 'walk' : 'idle'; if (c !== Y.a) this.play('you', c, I.block ? 0.12 : 0.28); if (mv) { const k = this.dur('you', 'walk'); v.yt = v.ph * k; if (this.p.yt > v.yt + 1 || this.p.yt < v.yt - 1 || v.yw === 1) this.p.yt = v.yt; }
  }
  put(s, w) { const you = w === 'you'; return (key) => { const p = this.at(w, s, key); return you ? (key === 'to' ? [-p[0], p[1], -p[2]] : [-p[0], p[1], s.d - p[2]]) : p; }; }
  contact(s) { const Y = this.put(s, 'you'), F = this.put(s, 'foe'), a = Y('at'), u = Y('to'), b = F('at'), w = F('to'), r = V.sub(a, b), A = V.dot(u, u), B = V.dot(u, w), C = V.dot(w, w), D = V.dot(u, r), E = V.dot(w, r), den = A * C - B * B || 1e-6, m = clamp((B * E - C * D) / den, -0.7, 0.08), n = clamp((A * E - B * D) / den, -0.7, 0.08), p = V.add(a, V.mul(u, m)), o = V.add(b, V.mul(w, n)); return { p: V.lerp(p, o, 0.5), gap: V.len(V.sub(p, o)) }; }
  open() { return this.ph === 'tell' || (this.ph === 'strike' && this.v.ft < HIT) || this.v.fp <= 0.02 || (this.F.a === 'parry' && this.v.fp < 0.4 && this.v.ft < 0.7); }
  hitSword(k) { this.clash = this.k; this.spark = this.contact(this.v).p; this.v.heat = 1; this.events.push({ type: 'clash', f: k }); }
  win() { const v = this.v; this.state = 'won'; this.hitAt = this.k; this.ph = 'end'; this.play('foe', 'struck', 0.07); this.events.push({ type: 'win' }); }
  foe() {
    const v = this.v, F = this.F; let g = 0; this.pt += DT;
    if (this.state === 'lost') { if (F.a === 'strike' && v.ft > 1.65) this.play('foe', 'idle', 0.3); v.gaze += (0.25 - v.gaze) * 0.08; return; } if (this.state === 'won') { v.gaze += (0 - v.gaze) * 0.10; return; }
    if (this.ph === 'watch') { if (F.a !== 'idle' && v.ft > this.dur('foe', F.a) - 0.05) this.play('foe', 'idle', 0.2); if (v.d < 2.75 && this.Y.a !== 'thrust') this.wait -= DT; if (this.wait <= 0 && F.a === 'idle') { this.ph = 'tell'; this.pt = 0; this.events.push({ type: 'tell' }); } }
    if (this.ph === 'tell') { g = 1; if (this.pt > TELL) { this.ph = 'strike'; this.play('foe', 'strike', 0.08); this.events.push({ type: 'swing', who: 'foe' }); } }
    if (this.ph === 'punish' && this.pt > 0.28) { this.ph = 'strike'; this.play('foe', 'strike', 0.1, 0.44); this.events.push({ type: 'swing', who: 'foe', soon: 1 }); }
    if (this.ph === 'strike') { g = v.ft < HIT + 0.1 ? 1 : 0; if (v.ft >= HIT && this.p.ft < HIT) this.blow(); if (v.ft > 1.6) { this.ph = 'watch'; this.wait = 1.1 + this.rnd() * 1.3; this.play('foe', 'idle', 0.15); } }
    v.gaze += (g - v.gaze) * (g ? 0.20 : 0.10);
  }
  blow() {
    const v = this.v, Y = this.Y, up = (Y.a === 'guard' || Y.a === 'gwalk') && v.yw < 0.35; if (v.d >= REACH) return; 
    if (up && v.yp > 0.02) { v.yp = Math.max(0, v.yp - 0.2); v.fp = Math.max(0, v.fp - 0.34); this.hitSword(1); this.play('you', 'parry', 0.05); this.play('foe', 'parry', 0.17); this.ph = 'watch'; this.wait = 1.5 + this.rnd() * 1.1; return; }
    this.state = 'lost'; this.play('you', 'down', 0.07); this.events.push({ type: 'lose' });
  }
}
const S = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lid = (o) => 0.42 * S(o, 0.45, 1.0) - 0.24 * S(o, 1.05, 1.45) + 0.82 * S(o, 1.55, 3.0);
