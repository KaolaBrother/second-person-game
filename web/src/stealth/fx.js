import { RAY, BEAM } from '../core/wgsl.js';
import { GX, BAYS } from './map.js';
export const code = RAY + BEAM + `
const GX = ${GX.toFixed(3)};
fn hash2(p: vec2f) -> vec2f { let q = vec3f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)), dot(p, vec2f(419.2, 371.9))); let s = fract(sin(q) * 43758.5453); return s.xy; }
fn bay(y: f32, z: f32, s: f32) -> f32 { let q = (z - ${BAYS[0].z.toFixed(2)}) / 3.0; let i = clamp(round(q), 0.0, ${(BAYS.length - 1).toFixed(1)}); let dz = abs((q - i) * 3.0); return smoothstep(-s, s, 1.24 - dz) * smoothstep(-s, s, dz - 0.025) * smoothstep(-s, s, y - 0.9) * smoothstep(-s, s, 2.38 - y); }
fn drops(p: vec2f, t: f32) -> vec3f {
  var o = vec2f(0.0); var m = 0.0;
  for (var k = 0; k < 2; k++) { let f = select(34.0, 19.0, k == 1); let g = p * f; let c = floor(g); let h = hash2(c + f32(k) * 17.0); let q = g - c - 0.5 - (h - 0.5) * 0.6; let r = 0.10 + 0.24 * h.x * h.y; let life = fract(h.x * 7.3 + t * 0.035 * (0.4 + h.y)); let a = smoothstep(0.0, 0.1, life) * (1.0 - smoothstep(0.8, 1.0, life)); let d = length(q * vec2f(1.0, 0.86)); let e = smoothstep(r, r * 0.55, d) * a * step(0.42, h.y); o += q / r * e; m = max(m, e); }
  let col = vec2f(p.x * 5.5, p.y); let ci = floor(col.x); let h = hash2(vec2f(ci, 3.0)); let wob = 0.16 * sin(p.y * 9.0 + h.x * 40.0) + 0.07 * sin(p.y * 23.0 + h.y * 9.0); let x = fract(col.x) - 0.5 - (h.x - 0.5) * 0.45 - wob * 0.5; let sp = 0.10 + 0.22 * h.y; let yy = p.y * 0.55 + t * sp + h.x * 5.0; let cy = fract(yy); let head = vec2f(x / 5.5, (cy - 0.12) / 0.55); let d = length(head * vec2f(1.0, 0.62)); let e = smoothstep(0.013, 0.005, d) * step(0.35, h.y); let tr = smoothstep(0.0085, 0.002, abs(x) / 5.5) * smoothstep(0.12, 0.16, cy) * (1.0 - smoothstep(0.2, 0.75, cy)) * step(0.35, h.y);
  o += vec2f(head.x, head.y * 0.6) / 0.013 * e + vec2f(x / 5.5 / 0.0085, 0.0) * tr * 0.5; m = max(m, max(e, tr * 0.45)); return vec3f(o, m);
}
fn city(d: vec3f, t: f32) -> vec3f {
  var c = mix(vec3f(0.010, 0.015, 0.026), vec3f(0.004, 0.006, 0.012), smoothstep(-0.05, 0.4, d.y)); let a = atan2(d.z, max(0.02, d.x)); let e = d.y / max(0.05, length(d.xz));
  for (var k = 0; k < 3; k++) { let f = 5.0 + 3.7 * f32(k); let g = vec2f(a, e) * f; for (var j = 0; j < 9; j++) { let i = floor(g) + vec2f(f32(j % 3) - 1.0, f32(j / 3) - 1.0); let h = hash2(i + f32(k) * 31.0); let h2 = hash2(i * 1.7 + 9.0); let el = (i.y + h.y) / f; let on = step(0.55, h2.x) * smoothstep(-0.38, -0.3, el) * (1.0 - smoothstep(0.02 + 0.26 * h2.y, 0.06 + 0.26 * h2.y, el)); let r = 0.12 + 0.18 * h2.y; let q = length(g - i - h) / r; let disc = (1.0 - smoothstep(0.86, 1.0, q)) * (0.72 + 0.28 * smoothstep(0.55, 0.95, q)); let warm = mix(vec3f(1.0, 0.52, 0.18), vec3f(0.55, 0.75, 1.0), step(0.66, h.x)); let red = select(warm, vec3f(1.0, 0.10, 0.06), h.x > 0.93); c += red * disc * on * (0.025 + 0.055 * h.y); } }
  return c;
}
fn outside(p0: vec3f, t: f32) -> f32 { var p = p0; if (p.x > GX) { p.x = 2.0 * GX - p.x; } let s = max(0.0, GX - p.x); let y = p.y + s * 0.62; let z = p.z + s * 0.32; let b = 0.02 + s * 0.028; let rain = 0.80 + 0.32 * vnoise(vec3f(z * 13.0 + 0.6 * sin(y * 5.0), y * 2.2 + t * 0.7, 3.0)) * vnoise(vec3f(z * 37.0, y * 4.0 + t * 1.3, 7.0)) * 2.0; return bay(y, z, b) * rain; }
@fragment fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let ro = frame.cameraPosition; let rd = eyeRay(in.uv); let t = uniforms.T.x; var d = hitDist(in.pos.xy, rd); var uv = in.uv; var glass = 0.0; var gd = 1e6; var dr = vec3f(0.0); var gp = vec3f(0.0);
  if (rd.x > 0.0001 && ro.x < GX) { gd = (GX - ro.x) / rd.x; gp = ro + rd * gd; if (gd < d - 0.012 && gp.y > 0.86 && gp.y < 2.42 && gp.z > 2.0 && gp.z < 24.0) { glass = 1.0; let near = 1.0 - smoothstep(2.0, 9.0, gd); dr = drops(gp.zy, t) * near; uv = in.uv + vec2f(dr.x, dr.y) * vec2f(0.035, 0.02) / max(0.6, gd) * dr.z; } }
  var c = textureSampleLevel(tDiffuse, texSampler, uv, 0.0).rgb; let dd = hitDist(uv * vec2f(frame.resolution.xy), rd); let hp = ro + rd * dd;
  let ow = outside(hp, t) * mix(0.15, 1.0, smoothstep(0.55, 1.1, dd)); c += c * ow * uniforms.K.y * vec3f(0.62, 0.82, 1.15) + vec3f(0.0010, 0.0015, 0.0022) * ow;
  if (glass > 0.5) { let cs = clamp(rd.x, 0.0, 1.0); let F = mix(uniforms.K.z, 0.92, pow(1.0 - cs, 3.0)); let rdr = normalize(rd + vec3f(0.0, -dr.y * 0.22, dr.x * 0.22) * dr.z); let o = city(rdr, t); c = c * F * (1.0 - 0.35 * dr.z) + o * (1.0 - F * 0.6) * (0.75 + 0.5 * dr.z); c += vec3f(0.035, 0.045, 0.06) * dr.z * max(0.0, dr.y) * 0.9; }
  let jit = vhash(vec3f(in.pos.xy, floor(t * 60.0) * 0.37)); let tb = min(d, select(1e6, gd, glass > 0.5));
  c += vec3f(1.0, 0.86, 0.66) * beam(ro, rd, tb, uniforms.L, uniforms.D, 0.985, 0.925, jit, t) * uniforms.K.x;
  if (glass > 0.5) { let rr = vec3f(-rd.x, rd.y, rd.z); c += vec3f(1.0, 0.86, 0.66) * beam(gp, rr, d - gd, uniforms.L, uniforms.D, 0.985, 0.925, jit, t) * uniforms.K.x * uniforms.K.z; }
  c += uniforms.A.rgb * uniforms.A.a * 0.02 * (1.0 - exp(-d * 0.12));
  let q = in.uv - 0.5; c *= 1.0 - dot(q, q) * 0.55;
  return vec4f(c, 1.0);
}`;
