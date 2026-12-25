import { clamp, ease } from '../core/math.js';
import { FILE } from './map.js';
export const ROWS = [{ dx: 1, k: [['up', 'W']] }, { dx: 0, k: [['left', 'A'], ['down', 'S'], ['right', 'D']] }, { dx: 0, k: [['fast', 'Shift', 2], ['act', 'E']] }];
export function hud(H, sim, s, input, o = {}) {
  const u = H.u, m = 64 * u, top = (o.top ?? 150) * u, wide = H.w > H.h, bw = 330 * u, mode = o.mode || 2;
  if (o.who !== false) H.eye(m, top, 74 * u, mode === 2 ? '保安' : '自己');
  if (o.bars !== false) { const a = clamp(s.alert), col = a > 0.6 ? '#ff4636' : a > 0.25 ? '#ffb03a' : '#dfe8f0'; H.bar(H.w - m - bw, top, bw, '警戒度', Math.round(a * 100) + '%', a, { color: col }); const d = Math.hypot(s.yx - FILE.x, s.yz - FILE.z); H.text('目标距离', H.w - m - bw, top + 82 * u, 30, { color: 'rgba(255,255,255,.78)', space: 2 }); H.text(Math.max(0, d - 0.7).toFixed(1) + ' m', H.w - m, top + 84 * u, 36, { align: 'right', num: true, weight: 700 }); }
  if (o.keys !== false) H.keys(m, H.h - (wide ? 300 : (o.keyY ?? 470)) * u, ROWS, input);
  if (sim.canTake && s.tt < 0 && sim.state === 'play' && o.tips) H.title('', o.take || '按 E 拿文件', 1, { y: 0.66 });
  if (sim.state === 'lost') H.title('被发现', o.tips ? o.again || '按 R 重来' : '', ease((s.over - 0.55) / 0.35), { color: '#ffffff', y: o.ty });
  if (sim.state === 'won') H.title('文件到手', o.tips ? '他没看见你 · ' + (o.again || '按 R 重来') : '', ease((s.over - 0.3) / 0.35), { y: o.ty });
}
