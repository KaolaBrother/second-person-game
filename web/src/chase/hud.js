import { ease } from '../core/math.js';
export const ROWS = [{ dx: 1, k: [['up', 'W']] }, { dx: 0, k: [['left', 'A'], ['down', 'S'], ['right', 'D']] }, { dx: 0, k: [['hand', '空格', 3]] }];
export function hud(H, sim, s, input, o = {}) {
  const u = H.u, m = 64 * u, top = (o.top ?? 150) * u, wide = H.w > H.h, bw = 330 * u;
  if (o.who !== false) H.eye(m, top, 74 * u, '警察');
  if (o.bars !== false) { H.text('你的车速', H.w - m - bw, top + 4 * u, 30, { color: 'rgba(255,255,255,.78)', space: 2 }); const w = H.text('km/h', H.w - m, top + 6 * u, 28, { align: 'right', num: true, color: 'rgba(255,255,255,.7)' }); H.text(String(Math.round(Math.hypot(s.vf, s.vl) * 3.6)), H.w - m - w - 10 * u, top + 8 * u, 54, { align: 'right', num: true, weight: 700 }); H.text('与目标距离', H.w - m - bw, top + 82 * u, 30, { color: 'rgba(255,255,255,.78)', space: 2 }); H.text(sim.state !== 'won' ? Math.max(0, s.far - 4.6).toFixed(0) + ' m' : '丢失', H.w - m, top + 84 * u, 36, { align: 'right', num: true, weight: 700 }); }
  if (o.keys !== false) H.keys(m, H.h - (wide ? 300 : (o.keyY ?? 470)) * u, ROWS, input);
  if (sim.state === 'won') H.title('甩掉了', o.tips ? o.again || '按 R 重来' : '', ease((s.over - 0.5) / 0.35), { y: o.ty });
  if (sim.state === 'lost') H.title('被截停', o.tips ? o.again || '按 R 重来' : '', ease((s.over - 0.3) / 0.35), { y: o.ty });
}
