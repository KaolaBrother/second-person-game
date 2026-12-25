import init, * as wasm from '../../engine/vrpai_web.js';
import { Stage } from './stage.js';
import { mats } from './mats.js';
import { v } from './math.js';
const base = new URL('../../', import.meta.url);
export const asset = (p) => new URL('assets/' + p, base).href;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let woke = 0; document.addEventListener('visibilitychange', () => { woke = performance.now(); });
const late = (from) => !document.hidden && performance.now() > Math.max(from, woke) + 20000;
export class Engine {
  constructor(canvas) { this.canvas = canvas; this.stage = new Stage(); this.people = []; this.wasm = wasm; }
  async start(o) {
    this.o = o; mats(o.mats || {});
    const at = { position: [0, 8, 6], rotation: [0, 0, 0], scale: [1, 1, 1] }, sun = o.sun || { dir: [0.3, -1, 0.2], color: [1, 1, 1], i: 0 };
    const scene = { version: '1.0', name: 'play', environment: { water: (o.water || []).map((w) => ({ ...w, water_normals: w.normals ? asset(w.normals) : undefined, normals: undefined })), skybox: { type: 'solid', color: o.bg }, ground: { visible: false, color: [0.9, 0.9, 0.9], grid: false }, ambient_light: { color: [1, 1, 1], intensity: 0 } }, camera: { type: 'perspective', fov: 60, near: o.near || 0.05, far: o.far || 400, position: [0, 2, 9], look_at: [0, 1, 0] },
      entities: [{ name: 'sun', type: 'light', light: { kind: 'directional', color: sun.color, intensity: sun.i, direction: v.norm(sun.dir), cast_shadow: !!sun.shadow }, transform: at, children: [] }, ...this.stage.entities()],
      render: { exposure: o.exposure || 1, tone_mapping: o.tone || 'AgXToneMapping', fog_enabled: false, fog_density: 0, fog_color: [0, 0, 0], antialias: 'msaa4', smaa: { enabled: true }, bloom: { enabled: true, threshold: 1, strength: 0.35, radius: 0.6, ...(o.bloom || {}) }, shadow: { map_size: 4096, bias: -0.0004, near: 1, far: 70, camera_left: -10, camera_right: 10, camera_top: 10, camera_bottom: -10, ...(o.shadow || {}) } } };
    await init(); await wasm.start_renderer(this.canvas.id, JSON.stringify(scene));
    const hdr = o.hdr || (o.sky && new Uint8Array(await (await fetch(asset(o.sky))).arrayBuffer())); if (hdr) wasm.set_skybox_hdri_bytes(hdr, true, o.env ?? 1);
    await wait(300); this.stage.bind(wasm); this.sun = wasm.get_scene_entity_names().indexOf('sun');
    for (const m of this.stage.list) if (m.tex) for (const k of m.onlyMap ? ['map'] : ['map', 'emissiveMap']) wasm.set_entity_texture_rgba(m.idx, k, m.tex.w, m.tex.h, m.tex.rgba);
    const n = o.lights || { p: 4, s: 4 }; this.pool = { p: [], s: [] };
    for (let i = 0; i < n.p; i++) this.pool.p.push(wasm.add_point_light_ex(0, -40, 0, 1, 1, 1, 0, 12, 2, false));
    for (let i = 0; i < n.s; i++) this.pool.s.push(wasm.add_spot_light_ex(0, -40, 0, 0, -1, 0, 1, 1, 1, 0, 30, 0.6, 0.6, 2, i < (o.shadowSpots ?? 1)));
    if (o.gtao !== false) { wasm.set_gtao_json?.(JSON.stringify({ radius: 0.35, ...(o.gtao || {}) })); wasm.set_gtao_enabled(true); }
    if (o.fx) this.setFx(o.fx);
  }
  async person(url, name) {
    const buf = new Uint8Array(await (await fetch(url)).arrayBuffer()), first = wasm.get_loaded_glb_count(), r = JSON.parse(wasm.import_glb_bytes(buf, name, true));
    const from = performance.now(); while (wasm.get_loaded_glb_count() < first + r.count) { if (late(from)) throw new Error('person ' + name); wasm.pump_render_frame?.(); await wait(20); }
    const p = { name, root: r.root.id, ids: r.entities.map((e) => e.id), names: r.entities.map((e) => e.name), clips: Object.fromEntries(r.animations.map((a, i) => [a.name, { i, d: a.duration }])), first, count: r.count, last: '' };
    this.people.push(p); return p;
  }
  pose(p, pos, quat, A, ta, B = A, tb = ta, w = 0, s = 1) {
    const a = p.clips[A], b = p.clips[B], cl = (c, t) => Math.min(Math.max(t, 0), c.d - 1e-3), S = typeof s === 'number' ? [s, s, s] : s;
    wasm.set_entity_local_transform_quat(p.root, ...pos, ...quat, ...S); wasm.set_clip_mix(p.first, p.count, a.i, cl(a, ta), 1, b.i, cl(b, tb), 1, w);
  }
  show(p, on) { if (p.on === on) return; p.on = on; for (const i of p.ids) on ? wasm.show_entity(i) : wasm.hide_entity(i); }
  lights(list) {
    const at = { p: 0, s: 0 };
    for (const l of list) { const k = l.dir ? 's' : 'p', id = this.pool[k][at[k]++]; if (id === undefined) throw new Error('too many lights ' + k); wasm.set_dynamic_light_position(id, ...l.p); wasm.set_dynamic_light_color(id, ...l.c); wasm.set_dynamic_light_intensity(id, l.i); wasm.set_dynamic_light_range(id, l.r || 20); if (l.dir) { wasm.set_dynamic_light_direction(id, ...v.norm(l.dir)); wasm.set_dynamic_light_cone_ex(id, l.a || 0.6, l.pen ?? 0.6); } }
    for (const k of ['p', 's']) for (let i = at[k]; i < this.pool[k].length; i++) wasm.set_dynamic_light_intensity(this.pool[k][i], 0);
  }
  setFx(passes) { const r = JSON.parse(wasm.set_composer_chain(JSON.stringify({ passes }))); if (!r.ok || r.results?.some((x) => x.ok === false || x.error)) throw new Error('fx ' + JSON.stringify(r).slice(0, 900)); return r; }
  resize(w, h) { this.canvas.width = w; this.canvas.height = h; wasm.resize_renderer?.(w, h); }
  camera(eye, at, up, fov) { wasm.set_camera_look_at(...eye, ...at, ...up, fov); }
  async frame(t) {
    this.stage.push(wasm); const k = wasm.seek_scene_time(t), from = performance.now();
    wasm.pump_render_frame(); while (wasm.get_applied_scene_time_ticket() < k) { if (late(from)) throw new Error('late'); await wait(0); wasm.pump_render_frame(); }
    const end = performance.now() + 20000; while (wasm.frame_draws_left() > 0) { if (performance.now() > end) throw new Error('unfinished'); wasm.pump_render_frame(); }
  }
}
