const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent), record = new URLSearchParams(location.search).has('record');
const known = new WeakMap(), ready = new Map(), KINDS = { createRenderPipeline: 'createRenderPipelineAsync', createComputePipeline: 'createComputePipelineAsync' };
export const list = [];
const bare = (c) => c.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (m) => /copyright|licen[cs]e/i.test(m) ? m : '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n');
const plain = (d) => JSON.parse(JSON.stringify(d, function (k, v) { return k === 'label' ? undefined : v && typeof v === 'object' && known.has(v) ? known.get(v) : v; }));
const sorted = (v) => Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v;
const key = (kind, d) => kind + JSON.stringify(sorted(d));
async function warm(device, url, tell) {
  const { code, pipes } = await (await fetch(url)).json(), made = new Map(); let next = 0, done = 0;
  const once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };
  const module = (m) => once('m' + m, () => device.createShaderModule({ code: code[m] }));
  const group = (g) => once(JSON.stringify(g), () => device.createBindGroupLayout(g));
  const layout = (l) => l === 'auto' ? l : once(JSON.stringify(l), () => device.createPipelineLayout({ ...l, bindGroupLayouts: l.bindGroupLayouts.map((g) => g && group(g)) }));
  const text = (d) => ({ ...d, module: { code: code[d.module] } });
  const work = async () => {
    while (next < pipes.length) {
      const [kind, d] = pipes[next++], real = { ...d, layout: layout(d.layout) }, full = { ...d };
      for (const s of ['vertex', 'fragment', 'compute']) if (d[s]) { real[s] = { ...d[s], module: module(d[s].module) }; full[s] = text(d[s]); }
      try { ready.set(key(kind, full), await device[KINDS[kind]](real)); } catch (e) { console.warn(String(e)); }
      tell(++done, pipes.length);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
}
export function prepare(url, tell) {
  if (!globalThis.GPUDevice || !(webkit || record)) return;
  const D = GPUDevice.prototype, wrap = (name, note) => { const f = D[name]; D[name] = function (d) { const r = f.call(this, d); note(r, d); return r; }; };
  wrap('createShaderModule', (r, d) => known.set(r, { code: bare(d.code) })); wrap('createBindGroupLayout', (r, d) => known.set(r, plain(d))); wrap('createPipelineLayout', (r, d) => known.set(r, plain(d)));
  for (const kind in KINDS) { const f = D[kind]; D[kind] = function (d) { const p = plain(d), hit = ready.get(key(kind, p)); if (record) list.push([kind, p]); return hit || f.call(this, d); }; }
  if (record) return;
  const ask = GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice = async function (d) { const device = await ask.call(this, d); await warm(device, url, tell); return device; };
}
export function recipe() { const code = [], seen = new Set(), pipes = []; for (const [kind, d] of list) { const k = key(kind, d); if (seen.has(k)) continue; seen.add(k); const p = { ...d }; for (const s of ['vertex', 'fragment', 'compute']) if (p[s]) { let i = code.indexOf(p[s].module.code); if (i < 0) i = code.push(p[s].module.code) - 1; p[s] = { ...p[s], module: i }; } pipes.push([kind, p]); } return { code, pipes }; }
