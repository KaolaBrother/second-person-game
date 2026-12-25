import { v, q } from './math.js';
import { Geo } from './geo.js';
import { MATS } from './mats.js';
export class Node {
  constructor(parent = null, p = [0, 0, 0], r = null, s = 1) { this.kids = []; this.meshes = []; this.p = p; this.q = r ? (r.length === 4 ? r : q.euler(...r)) : [0, 0, 0, 1]; this.s = s; this.vis = true; if (parent) parent.kids.push(this); this.parent = parent; }
  node(p, r, s) { return new Node(this, p, r, s); }
  rot(x, y, z) { this.q = q.euler(x, y, z); return this; }
  mesh(mat, geo, o = {}) { const m = { mat, geo, o, idx: -1, last: '', shown: true }; if (o.count) { m.count = o.count; m.M = Array.from({ length: o.count }, () => mat4([0, -99, 0], [0, 0, 0, 1], 1)); m.C = Array.from({ length: o.count }, () => [1, 1, 1, 1]); m.rev = 0; } this.meshes.push(m); return m; }
  toWorld(p) { return v.add(this.wp, q.rot(this.wq, v.mul(p, this.ws))); }
}
export function mat4(p, r, s) {
  const [x, y, z, w] = r, S = typeof s === 'number' ? [s, s, s] : s;
  return [(1 - 2 * (y * y + z * z)) * S[0], 2 * (x * y + z * w) * S[0], 2 * (x * z - y * w) * S[0], 0,
    2 * (x * y - z * w) * S[1], (1 - 2 * (x * x + z * z)) * S[1], 2 * (y * z + x * w) * S[1], 0,
    2 * (x * z + y * w) * S[2], 2 * (y * z - x * w) * S[2], (1 - 2 * (x * x + y * y)) * S[2], 0, p[0], p[1], p[2], 1];
}
export const setInst = (m, i, p, r = [0, 0, 0, 1], s = 1, c = null) => { m.M[i] = mat4(p, r, s); if (c) m.C[i] = [c[0], c[1], c[2], c[3] ?? 1]; m.rev++; };
export function bake(node, into = new Map(), skip = null) {
  const walk = (n, p, r, s) => {
    const wq = q.mul(r, n.q), wp = v.add(p, q.rot(r, v.mul(n.p, s))), ws = s * (typeof n.s === 'number' ? n.s : 1), leaf = typeof n.s === 'number' ? ws : v.mul(n.s, ws);
    if (skip && skip(n)) return;
    for (const m of n.meshes) { if (!into.has(m.mat)) into.set(m.mat, new Geo()); const g = into.get(m.mat); if (m.count) for (const a of m.M) g.addMat(m.geo, compose(mat4(wp, wq, leaf), a)); else g.add(m.geo, '#ffffff', wp, wq, leaf); }
    for (const k of n.kids) walk(k, wp, wq, ws);
  };
  walk(node, [0, 0, 0], [0, 0, 0, 1], 1); return into;
}
export const compose = (N, a) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = N[r] * a[c * 4] + N[4 + r] * a[c * 4 + 1] + N[8 + r] * a[c * 4 + 2] + N[12 + r] * a[c * 4 + 3]; return o; };
export class Stage {
  constructor() { this.root = new Node(); this.list = []; }
  collect() { this.list = []; const walk = (n) => { for (const m of n.meshes) { m.node = n; this.list.push(m); } n.kids.forEach(walk); }; walk(this.root); return this.list; }
  entities() {
    return this.collect().map((m, i) => {
      const base = MATS[m.mat]; if (!base) throw new Error('no material ' + m.mat);
      const mat = { albedo: [1, 1, 1, 1], emissive: [0, 0, 0], emissive_intensity: 1, material_type: 'standard', vertex_colors: true, ...base, ...(m.o.mat || {}) }; m.base = mat;
      const prim = m.geo instanceof Geo ? (m.geo.cache ||= m.geo.prim()) : m.geo;
      const e = { name: `e${i}`, type: 'mesh', primitive: m.count ? { shape: 'instanced', geometry: prim, count: m.count } : prim, material: mat, transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, cast_shadow: m.o.cast ?? !mat.transparent, receive_shadow: m.o.receive ?? true, children: [] };
      if (m.count) { e.instances = { matrices: m.M, colors: m.C }; e.frustum_culled = false; }
      return e;
    });
  }
  bind(wasm) { const at = new Map(wasm.get_scene_entity_names().map((n, i) => [n, i])); this.list.forEach((m, i) => { m.idx = at.get(`e${i}`); if (m.idx === undefined) throw new Error(`entity e${i} missing`); }); }
  world() {
    const walk = (n, wp, wq, ws, vis) => {
      n.wq = q.mul(wq, n.q); n.wp = v.add(wp, q.rot(wq, v.mul(n.p, ws))); n.ws = ws * (typeof n.s === 'number' ? n.s : 1); n.leaf = typeof n.s === 'number' ? null : n.s; n.wv = vis && n.vis;
      for (const k of n.kids) walk(k, n.wp, n.wq, n.ws, n.wv);
    };
    walk(this.root, [0, 0, 0], [0, 0, 0, 1], 1, true);
  }
  push(wasm) {
    this.world(); let shown = 0;
    for (const m of this.list) {
      const n = m.node, on = n.wv && (m.vis ?? true);
      if (on !== m.shown) { on ? wasm.show_entity(m.idx) : wasm.hide_entity(m.idx); m.shown = on; if (m.count && !on) { wasm.set_entity_instances(m.idx, JSON.stringify({ matrices: m.M.map(() => [0.0001, 0, 0, 0, 0, 0.0001, 0, 0, 0, 0, 0.0001, 0, 0, -200, 0, 1]), colors: m.C })); m.last = ''; } }
      if (!on) continue; shown++;
      const L = n.leaf || [1, 1, 1], S = [L[0] * n.ws, L[1] * n.ws, L[2] * n.ws], key = [...n.wp, ...n.wq, ...S].map((x) => x.toFixed(6)).join();
      if (m.count) { const k = key + '#' + m.rev; if (k !== m.last) { const N = mat4(n.wp, n.wq, S), r = wasm.set_entity_instances(m.idx, JSON.stringify({ matrices: m.M.map((a) => compose(N, a).map((x) => Math.round(x * 1e6) / 1e6)), colors: m.C })); if (r) throw new Error('instances ' + r); m.last = k; } }
      else if (key !== m.last) { wasm.set_entity_transform_quat(m.idx, ...n.wp, ...n.wq, ...S); m.last = key; }
      if (m.em !== undefined) { const k = m.em.map((x) => x.toFixed(4)).join(); if (k !== m.lastEm) { wasm.set_entity_emissive(m.idx, m.em[0], m.em[1], m.em[2]); m.lastEm = k; } }
      if (m.rgb) { const k = m.rgb.map((x) => x.toFixed(4)).join(); if (k !== m.lastRgb) { wasm.set_entity_material(m.idx, ...m.rgb, m.base.roughness, m.base.metallic); m.lastRgb = k; } }
      if (m.op !== undefined && m.op !== m.lastOp) { wasm.set_entity_opacity(m.idx, m.op); m.lastOp = m.op; }
    }
    return shown;
  }
}
