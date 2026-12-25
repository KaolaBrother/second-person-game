const PADS = {
  stealth: { left: [{ stick: true, name: '走动' }], right: [{ k: ['KeyE'], name: '拿文件', id: 'act' }, { k: ['ShiftLeft', 'KeyW'], name: '快走', big: true }] },
  chase: { left: [{ k: ['KeyA'], name: '◀', say: '左转' }, { k: ['KeyD'], name: '▶', say: '右转' }], right: [{ k: ['Space', 'KeyW'], name: '手刹', top: true }, { k: ['KeyS'], name: '刹车' }, { k: ['KeyW'], name: '油门', big: true }] },
  duel: { left: [{ k: ['KeyS'], name: '后退' }, { k: ['KeyW'], name: '前进' }], right: [{ k: ['KeyK'], name: '格挡' }, { k: ['KeyJ'], name: '出剑', big: true }] },
};
const CSS = `
#pad{--b:min(19vw,20vh,84px);position:fixed;inset:0;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;font:600 16px/1 "PingFang SC","Noto Sans SC",system-ui,sans-serif;color:#fff}
#pad *{box-sizing:border-box}
#pad .side{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 22px);display:flex;gap:12px;align-items:flex-end}
#pad .l{left:calc(env(safe-area-inset-left) + 26px)}
#pad .r{right:calc(env(safe-area-inset-right) + 18px);flex-wrap:wrap;justify-content:flex-end;width:calc(var(--b)*2 + 12px)}
#pad .b,#pad .t{display:flex;align-items:center;justify-content:center;border:1.5px solid rgba(255,255,255,.5);background:rgba(10,14,20,.46);text-shadow:0 1px 4px #000}
#pad .b{width:var(--b);height:var(--b);border-radius:50%}
#pad .big{border-color:#ff9a3c;background:rgba(120,60,14,.5)}
#pad .top{margin-left:calc(var(--b) + 12px)}
#pad .stick{position:relative;width:calc(var(--b)*1.9);height:calc(var(--b)*1.9);border-radius:50%;border:1.5px solid rgba(255,255,255,.4);background:rgba(10,14,20,.36)}
#pad .stick i{position:absolute;left:50%;top:50%;width:44%;height:44%;margin:-22%;border-radius:50%;background:rgba(255,255,255,.4);border:1.5px solid rgba(255,255,255,.75);pointer-events:none}
#pad .on{background:rgba(255,255,255,.92);color:#10151c;text-shadow:none}
#pad .t{position:absolute;top:calc(env(safe-area-inset-top) + 8px);height:44px;min-width:68px;padding:0 14px;border-radius:22px;font-size:15px}
#pad .back{left:calc(env(safe-area-inset-left) + 20px)}
#pad .again{right:calc(env(safe-area-inset-right) + 18px)}
#pad.over .again{background:#ff9a3c;border-color:#ff9a3c;color:#10151c;text-shadow:none}
#pad.over .side{opacity:.25}
#pad .act{opacity:.4}#pad.take .act{opacity:1;background:#ff9a3c;border-color:#ff9a3c;color:#10151c;text-shadow:none}
`;
export const touchFirst = () => matchMedia('(hover:none) and (pointer:coarse)').matches;
export class Pad {
  constructor(name, { press, release, begin, wake, restart, back }) {
    const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    this.press = press; this.release = release; this.at = new Map(); this.n = new Map(); this.root = document.createElement('div'); this.root.id = 'pad';
    const make = (o, c) => { const d = document.createElement('div'); d.className = c; d.textContent = o.name || ''; d.setAttribute('role', 'button'); d.setAttribute('aria-label', o.say || o.name); d.spec = o; return d; };
    for (const s of ['left', 'right']) { const side = document.createElement('div'); side.className = 'side ' + s[0]; for (const o of PADS[name][s]) { const d = make(o, o.stick ? 'stick' : `b ${o.big ? 'big ' : ''}${o.top ? 'top ' : ''}${o.id || ''}`); if (o.stick) { d.textContent = ''; d.append(document.createElement('i')); } side.append(d); } this.root.append(side); }
    this.root.append(make({ name: '返回', act: back }, 't back'), make({ name: '重来', act: restart }, 't again')); document.body.append(this.root);
    const r = this.root, stop = (e) => e.preventDefault(); for (const t of ['touchstart', 'touchmove']) r.addEventListener(t, stop, { passive: false });
    r.addEventListener('touchend', (e) => { e.preventDefault(); wake(); }, { passive: false });
    r.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!begin()) { const b = this.hit(e); if (b?.spec.act === back) back(); return; } const b = this.hit(e); if (b?.spec.act) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 140); b.spec.act(); return; } this.at.set(e.pointerId, { el: null, keys: [], stick: b?.spec.stick ? b : null }); this.move(e); });
    r.addEventListener('pointermove', (e) => { if (this.at.has(e.pointerId)) this.move(e); });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => this.drop(e.pointerId)); addEventListener('blur', () => this.clear()); addEventListener('contextmenu', stop);
  }
  hit(e) { return document.elementFromPoint(e.clientX, e.clientY)?.closest('#pad .b,#pad .t,#pad .stick') || null; }
  move(e) {
    const p = this.at.get(e.pointerId); let el = null, keys = [];
    if (p.stick) { el = p.stick; const b = el.getBoundingClientRect(), R = b.width / 2, x = (e.clientX - b.left - R) / R, y = (e.clientY - b.top - R) / R, d = Math.hypot(x, y), k = d > 0.62 ? 0.62 / d : 1; el.firstChild.style.transform = `translate(${x * k * R}px,${y * k * R}px)`; if (d > 0.24) { const c = x / d, s = y / d; if (s < -0.38) keys.push('KeyW'); if (s > 0.38) keys.push('KeyS'); if (c < -0.38) keys.push('KeyA'); if (c > 0.38) keys.push('KeyD'); } }
    else { const b = this.hit(e); if (b?.spec.k) { el = b; keys = b.spec.k; } }
    this.set(p, el, keys);
  }
  set(p, el, keys) {
    for (const k of keys) if (!p.keys.includes(k)) { this.n.set(k, (this.n.get(k) || 0) + 1); this.press(k); }
    for (const k of p.keys) if (!keys.includes(k)) { const c = this.n.get(k) - 1; this.n.set(k, c); if (c < 1) this.release(k); }
    p.keys = keys; if (p.el !== el) { const o = p.el; p.el = el; if (o && ![...this.at.values()].some((q) => q.el === o)) o.classList.remove('on'); if (el && !el.spec.stick) el.classList.add('on'); }
  }
  drop(id) { const p = this.at.get(id); if (!p) return; if (p.stick) p.stick.firstChild.style.transform = ''; this.set(p, null, []); this.at.delete(id); }
  clear() { for (const id of [...this.at.keys()]) this.drop(id); }
  state(sim) { this.root.classList.toggle('over', sim.state !== 'play'); this.root.classList.toggle('take', sim.state === 'play' && !!sim.canTake); }
  top() { const w = innerWidth, b = (c) => this.root.querySelector(c).getBoundingClientRect(); this.sides = [Math.max(0, b('.back').left - 20), Math.max(0, w - b('.again').right - 18)]; return parseFloat(getComputedStyle(this.root.querySelector('.back')).top) + 44; }
}
