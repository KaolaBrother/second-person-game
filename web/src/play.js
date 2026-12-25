import { Engine, asset } from './core/engine.js';
import { prepare, recipe } from './core/gpu.js';
import { Hud } from './core/hud.js';
import { Sound } from './core/sound.js';
import { Pad, touchFirst } from './touch.js';
const LEVELS = {
  stealth: async (E) => { const [{ Stealth, KEYS }, { StealthView }, { hud }, { sound }] = await Promise.all([import('./stealth/sim.js'), import('./stealth/view.js'), import('./stealth/hud.js'), import('./stealth/sound.js')]); const tr = await (await fetch(asset('people/stealth.json'))).json(); return { sim: new Stealth(tr, { scene: Q.get('scene') === 'intro' ? 'intro' : 'play' }), view: new StealthView(E, tr), KEYS, hud, sound, who: '保安' }; },
  chase: async (E) => { const [{ Chase, KEYS }, { ChaseView }, { hud }, { sound }] = await Promise.all([import('./chase/sim.js'), import('./chase/view.js'), import('./chase/hud.js'), import('./chase/sound.js')]); const sim = new Chase(), view = new ChaseView(E, sim.T); await view.prep(); return { sim, view, KEYS, hud, sound }; },
  duel: async (E) => { const [{ Duel, KEYS }, { DuelView }, { hud }, { sound }] = await Promise.all([import('./duel/sim.js'), import('./duel/view.js'), import('./duel/hud.js'), import('./duel/sound.js')]); const tr = await (await fetch(asset('people/duel.json'))).json(); return { sim: new Duel(tr), view: new DuelView(E, tr), KEYS, hud, sound }; },
};
const DT = 1 / 30, el = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), name = Q.get('g') || 'stealth';
const scene = el('scene'), over = el('hud'), note = el('note');
async function main() {
  if (!navigator.gpu) throw new Error('这个浏览器没有打开 WebGPU，请用新版 Chrome 或 Edge；iPhone 需要 iOS 26 或更新。');
  const size = () => { const r = Math.min(devicePixelRatio || 1, 1.5); return [Math.round(innerWidth * r), Math.round(innerHeight * r)]; }; [scene.width, scene.height] = size();
  const E = new Engine(scene), G = await LEVELS[name](E), H = new Hud(over), S = new Sound(), down = new Set(), tap = new Set(), log = []; 
  const input = () => { const o = {}; for (const k in G.KEYS) if (G.KEYS[k].some((x) => down.has(x) || tap.has(x))) o[k] = 1; tap.clear(); return o; }, pack = (I) => Object.keys(G.KEYS).reduce((m, k, i) => m | (I[k] ? 1 << i : 0), 0);
  let ready = false, run = false, acc = 0, last = 0, ev = [], I = {}, lit = {}; const restart = () => { G.sim.reset(); log.length = 0; acc = 0; S.on && S.hush(); };
  const begin = () => { S.start(); if (!run) { run = true; note.style.display = 'none'; last = performance.now(); } };
  let pad = null, padTop = 0; const press = (k) => { down.add(k); tap.add(k); }, touch = () => { if (pad) return; pad = new Pad(name, { press, release: (k) => down.delete(k), begin: () => { if (ready) begin(); return ready; }, wake: () => S.wake(), restart, back: () => { location.href = './index.html'; } }); padTop = pad.top(); if (ready) note.textContent = '点一下画面开始'; };
  if (touchFirst()) touch(); else addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { touch(); if (ready) begin(); } }, true);
  document.addEventListener('visibilitychange', () => { down.clear(); pad?.clear(); S.sleep(document.hidden); });
  addEventListener('keydown', (e) => { e.stopImmediatePropagation(); if (e.code === 'Escape') { location.href = './index.html'; return; } if (!ready || e.repeat) return; down.add(e.code); tap.add(e.code); begin(); if (e.code === 'KeyR') restart(); if (/^Digit[123]$/.test(e.code) && G.view.mode) G.view.mode = +e.code[5]; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); }, true);
  addEventListener('keyup', (e) => { e.stopImmediatePropagation(); down.delete(e.code); }, true); addEventListener('blur', () => down.clear()); addEventListener('mousedown', (e) => { if (!ready || pad) return; down.add('Mouse' + e.button); tap.add('Mouse' + e.button); begin(); }); addEventListener('mouseup', (e) => down.delete('Mouse' + e.button)); addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('resize', () => { const [w, h] = size(); E.resize(w, h); if (pad) padTop = pad.top(); });
  prepare(asset(`warm/${name}.json`), (n, all) => { note.innerHTML = `正在准备画面 ${Math.round(n / all * 100)}%<br>第一次打开要等一会儿，以后就快了`; }); await E.start(G.view.config()); await G.view.load(); note.textContent = pad ? '点一下画面开始' : '点一下画面，或按任意键开始'; ready = true;
  window.game = { sim: G.sim, view: G.view, log, name, restart, recipe, ready: true };
  for (;;) {
    await new Promise((r) => requestAnimationFrame(r)); const now = performance.now();
    if (run) { acc = Math.min(acc + (now - last) / 1000, 0.25); last = now; while (acc >= DT) { I = input(); Hud.glow(lit, I, DT); log.push(pack(I)); ev.push(...G.sim.step(I)); acc -= DT; } }
    const s = G.sim.mix(run ? acc / DT : 1), a = scene.width / scene.height; await G.view.draw(G.sim, s, now / 1000, { aspect: a }); const r = pad ? Math.min(devicePixelRatio || 1, 3) : 0; pad ? H.begin(Math.round(innerWidth * r), Math.round(innerHeight * r)) : H.begin(scene.width, scene.height); if (pad) { const [l, q] = pad.sides; H.u *= 1.12; H.w -= (l + q) * r; H.g.translate(l * r, 0); pad.state(G.sim); } G.hud(H, G.sim, s, lit, pad ? { mode: G.view.mode, tips: true, keys: false, again: '点「重来」再玩一次', take: '点「拿文件」', top: (padTop + 34) * r / H.u } : { mode: G.view.mode, tips: true, top: 110 }); G.sound(S, G.sim, s, ev); ev = [];
  }
}
main().catch((e) => { note.style.display = ''; note.textContent = String(e?.message || e); console.error(e); });
