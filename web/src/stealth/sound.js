export function sound(S, sim, s, events) {
  if (!S.on) return; S.loop('rain', { type: 'bandpass', f: 1500, q: 0.35 }).set(0.05); S.loop('hum', { osc: 'sine', f: 58, cut: 200 }).set(0.03);
  const rel = (x, z) => { const dx = x - s.gx, dz = z - s.gz, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - s.ga; return { pan: -Math.sin(a) * Math.min(1, d / 1.2), g: 1 / (1 + d * 0.28) }; };
  for (const e of events) {
    if (e.type === 'step') { const r = rel(e.x, e.z), me = e.who === 'you'; S.burst({ f: me ? 420 : 210, to: me ? 260 : 90, d: 0.09, gain: (me ? 0.5 : 0.35) * r.g, pan: r.pan, q: 0.8 }); if (me) S.burst({ f: 2600, to: 1500, d: 0.05, gain: 0.16 * r.g, pan: r.pan, q: 0.7, at: 0.02 }); }
    if (e.type === 'heard') S.burst({ f: 500, to: 900, d: 0.25, gain: 0.12 });
    if (e.type === 'take') S.burst({ f: 3200, to: 1200, d: 0.35, gain: 0.25, q: 0.5, at: 0.45 });
    if (e.type === 'lost') { S.tone({ f: 92, to: 60, d: 0.9, gain: 0.5 }); for (let i = 0; i < 3; i++) { S.tone({ f: 620, to: 610, d: 0.42, gain: 0.13, type: 'square', at: 0.4 + i }); S.tone({ f: 470, to: 465, d: 0.42, gain: 0.13, type: 'square', at: 0.88 + i }); } }
  }
}
