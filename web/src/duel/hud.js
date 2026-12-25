import { clamp, ease } from '../core/math.js';
export const ROWS = [{ dx: 0, k: [['up', 'W'], ['hit', 'J 出剑', 2]] }, { dx: 0, k: [['down', 'S'], ['block', 'K 格挡', 2]] }];
const tone = (k) => k > 0.5 ? '#f2f5f8' : k > 0.25 ? '#ffb24a' : '#ff5a3c';
export function hud(H, sim, s, input, o = {}) {
  const u = H.u, m = 64 * u, top = (o.top ?? 150) * u, wide = H.w > H.h, bw = 330 * u, a = 1 - clamp((s.lid - 0.25) / 0.4), g = H.g; if (a > 0.01) { g.save(); g.globalAlpha = a; if (o.who !== false) H.eye(m, top, 74 * u, '对手', a);
    if (o.bars !== false) { H.bar(H.w - m - bw, top + 14 * u, bw, '你的架势', '', s.yp, { color: tone(s.yp) }); H.bar(H.w - m - bw, top + 92 * u, bw, '对手架势', '', s.fp, { color: tone(s.fp) }); }
    if (o.keys !== false) H.keys(m, H.h - (wide ? 220 : (o.keyY ?? 400)) * u, ROWS, input); g.restore(); }
  if (sim.state === 'won') H.title('胜利', o.tips && s.over > 4 ? o.again || '按 R 重来' : '', ease((s.over - 2.3) / 0.7), { y: o.ty ?? 0.46, size: 210 });
  if (sim.state === 'lost') H.title('败北', o.tips ? o.again || '按 R 重来' : '', ease((s.over - 0.9) / 0.4), { y: o.ty });
}
