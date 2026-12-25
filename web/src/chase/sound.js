export function sound(S, sim, s, events) {
  if (!S.on) return; const live = 1; S.loop('rain', { type: 'bandpass', f: 1900, q: 0.3 }).set(0.085); S.loop('road', { type: 'lowpass', f: 300 }).set(0.05 + s.pv * 0.007, 180 + s.pv * 16);
  const rpm = 48 + (s.pv * 3.6 % 38) * 1.7 + s.pv * 0.8; S.loop('eng', { osc: 'sawtooth', f: 60, cut: 260 }).set(0.075 * live, rpm, 220 + s.pv * 10); S.loop('eng2', { osc: 'triangle', f: 30, cut: 200 }).set(0.10, rpm / 2);
  const g = sim.state === 'won' ? 0 : 1 / (1 + s.far * 0.09), y = 70 + (s.vf * 3.6 % 34) * 3.2 + s.vf * 2; S.loop('you', { osc: 'sawtooth', f: 90, cut: 700 }).set(0.10 * g, y); S.loop('skid', { type: 'bandpass', f: 1150, q: 5 }).set(Math.min(0.22, Math.max(0, Math.abs(s.vl) - 2) * 0.05) * g * 2.2);
  const t = S.ac.currentTime; S.loop('siren', { osc: 'triangle', f: 620, cut: 1500 }).set(sim.state === 'won' ? 0.012 : 0.030, 640 + 240 * Math.sin(t * 2 * Math.PI * 0.32));
  if (t - (S.wipe || 0) > 0.725) { S.wipe = t; S.burst({ f: 900, to: 420, d: 0.3, gain: 0.045, q: 1.4 }); }
  if (t - (S.radio || 0) > 6.5) { S.radio = t; for (let i = 0; i < 9; i++) S.burst({ f: 700 + Math.random() * 900, d: 0.07, gain: 0.04, q: 4, at: i * 0.11, pan: -0.4 }); S.tone({ f: 1250, d: 0.09, gain: 0.03, at: 1.05, pan: -0.4 }); }
  for (const e of events) { if (e.type === 'hit') { S.burst({ f: 240, to: 60, d: 0.4, gain: Math.min(0.9, 0.2 + e.f * 0.08) * g * 2, type: 'lowpass' }); S.burst({ f: 3000, to: 900, d: 0.25, gain: 0.2 * g }); } if (e.type === 'won') { S.burst({ f: 180, to: 50, d: 0.9, gain: 0.16, type: 'lowpass', at: 1.0, pan: 0.5 }); S.burst({ f: 1500, to: 500, d: 0.5, gain: 0.03, at: 1.02, pan: 0.5 }); } if (e.type === 'lost') S.burst({ f: 900, to: 200, d: 0.8, gain: 0.4, q: 2 }); }
}
