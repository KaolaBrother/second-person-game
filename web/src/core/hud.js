import { clamp } from './math.js';
const FONT = '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif', NUM = '"DIN Alternate", "Avenir Next", "Roboto Condensed", system-ui, sans-serif';
export class Hud {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d', { willReadFrequently: false }); }
  begin(w, h) { if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.w = w; this.h = h; this.u = Math.min(w, h) / 1080 * (w > h ? 0.86 : 1); this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalAlpha = 1; this.g.clearRect(0, 0, w, h); return this; }
  text(s, x, y, size, o = {}) { const g = this.g; g.font = `${o.weight || 600} ${size * this.u}px ${o.num ? NUM : FONT}`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = `${(o.space || 0) * this.u}px`; g.shadowColor = 'rgba(0,0,0,.62)'; g.shadowBlur = 14 * this.u; g.shadowOffsetY = 2 * this.u; g.fillStyle = o.color || 'rgba(255,255,255,.96)'; g.fillText(s, x, y); g.shadowBlur = 5 * this.u; g.fillText(s, x, y); g.shadowBlur = g.shadowOffsetY = 0; const w = g.measureText(s).width; if ('letterSpacing' in g) g.letterSpacing = '0px'; return w; }
  round(x, y, w, h, r) { const g = this.g; g.beginPath(); g.roundRect(x, y, w, h, r); }
  eye(x, y, s, who, a = 1) {
    const g = this.g, u = this.u; g.save(); g.globalAlpha *= a; g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s / 2, y - s * 0.52, x + s, y); g.quadraticCurveTo(x + s / 2, y + s * 0.52, x, y); g.stroke(); g.fillStyle = '#ff9a3c'; g.beginPath(); g.arc(x + s / 2, y, s * 0.16, 0, 7); g.fill();
    this.text('视角', x + s + 20 * u, y - 10 * u, 30, { color: 'rgba(255,255,255,.86)', space: 2 }); this.text(who, x + s + 20 * u, y + 40 * u, 46, { weight: 700 }); g.restore();
  }
  bar(x, y, w, label, val, k, o = {}) {
    const g = this.g, u = this.u; if (label) this.text(label, x, y - 16 * u, 30, { color: 'rgba(255,255,255,.88)', space: 2 }); if (val) this.text(val, x + w, y - 15 * u, 36, { align: 'right', num: true, weight: 700 });
    g.fillStyle = 'rgba(8,12,18,.5)'; this.round(x, y, w, 14 * u, 3 * u); g.fill(); g.fillStyle = o.color || '#fff'; if (k > 0.004) { this.round(o.flip ? x + w * (1 - k) : x, y, w * clamp(k), 14 * u, 3 * u); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2 * u; this.round(x, y, w, 14 * u, 3 * u); g.stroke();
  }
  keys(x, y, rows, on, s = 66) {
    const g = this.g, u = this.u, S = s * u, gap = 9 * u;
    rows.forEach((r, j) => { let cx = x + (r.dx || 0) * (S + gap); const cy = y + j * (S + gap); for (const [id, name, w = 1] of r.k) { const W = S * w + gap * (w - 1), p = clamp(on[id] || 0), dy = p * 4 * u, mix = (x, y) => x + (y - x) * p; g.fillStyle = `rgba(${mix(10, 255)},${mix(14, 255)},${mix(20, 255)},${mix(0.5, 0.96)})`; this.round(cx, cy + dy, W, S, 11 * u); g.fill(); g.lineWidth = 2.5 * u; g.strokeStyle = `rgba(255,255,255,${mix(0.42, 1)})`; g.stroke(); g.font = `700 ${(name.length > 1 && !/[\u4e00-\u9fff←-↓]/.test(name) ? 30 : 32) * u}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = p > 0.45 ? '#10151c' : 'rgba(255,255,255,.82)'; g.fillText(name, cx + W / 2, cy + dy + S / 2 + 1 * u); cx += W + gap; } });
  }
  static glow(last, on, dt) { for (const k in last) last[k] = Math.max(0, last[k] - dt * 6); for (const k in on) if (on[k]) last[k] = 1.4; return last; }
  title(s, sub, a, o = {}) { if (a < 0.004) return; const g = this.g, u = this.u; g.save(); g.globalAlpha = a; const y = this.h * (o.y || 0.4); this.text(s, this.w / 2, y, o.size || 132, { align: 'center', weight: 700, space: 14, color: o.color }); if (sub) this.text(sub, this.w / 2, y + 84 * u, 38, { align: 'center', color: 'rgba(255,255,255,.8)', space: 3 }); g.restore(); }
}
