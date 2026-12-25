export function sound(S, sim, s, events) {
  if (!S.on) return; const t = S.ac.currentTime, out = 1 - 0.8 * s.lid; S.loop('wind', { type: 'bandpass', f: 420, q: 0.9 }).set((0.11 + 0.05 * Math.sin(t * 0.7) + 0.03 * Math.sin(t * 1.9)) * out, 380 + 160 * Math.sin(t * 0.43)); S.loop('hiss', { type: 'highpass', f: 5200 }).set(0.010 * out);
  const calm = sim.state === 'won' ? Math.max(0, 1 - s.over / 2.6) : 1, rate = sim.state === 'won' ? 1.4 + s.over * 0.5 : 1.05 - 0.35 * s.gaze; if (t - (S.beat || 0) > rate && calm > 0.05 && s.d < 3.4) { S.beat = t; S.tone({ f: 58, d: 0.13, gain: 0.30 * calm }); S.tone({ f: 48, d: 0.16, gain: 0.22 * calm, at: 0.19 }); }
  if (t - (S.air || 0) > 3.1 && sim.state !== 'won') { S.air = t; S.burst({ f: 900, to: 420, d: 0.8, gain: 0.028, q: 0.8 }); }
  const far = 1 / (0.6 + s.d * 0.35);
  for (const e of events) {
    if (e.type === 'foot') { S.burst({ f: 2300, to: 900, d: 0.16, gain: 0.16 * far, q: 0.8 }); S.burst({ f: 3400, to: 1700, d: 0.1, gain: 0.08 * far, at: 0.07, q: 1 }); }
    if (e.type === 'swing') S.burst({ f: 700, to: 3000, d: 0.2, gain: e.who === 'foe' ? 0.16 : 0.12, q: 1.5, at: e.who === 'foe' ? (e.soon ? 0.1 : 0.52) : 0.12 });
    if (e.type === 'clash') { for (const [f, d, k] of [[2130, 1.3, 0.12], [3370, 1.0, 0.09], [5210, 0.7, 0.06], [1240, 0.8, 0.07]]) S.tone({ f, d, gain: k }); S.burst({ f: 5200, to: 2200, d: 0.07, gain: 0.5, q: 0.7 }); }
    if (e.type === 'win') { S.burst({ f: 1500, to: 260, d: 0.16, gain: 0.4, q: 0.8 }); S.tone({ f: 74, d: 0.4, gain: 0.4 }); S.burst({ f: 800, to: 300, d: 0.9, gain: 0.10, at: 0.25, q: 0.8 }); }
    if (e.type === 'lose') { S.burst({ f: 1700, to: 300, d: 0.18, gain: 0.35, q: 0.8 }); S.burst({ f: 420, to: 120, d: 0.4, gain: 0.35, at: 0.95, type: 'lowpass' }); }
  }
}
