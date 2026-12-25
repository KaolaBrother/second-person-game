import { RAY } from '../core/wgsl.js';
export const NL = 8;
export const code = RAY + `
fn hash2(p: vec2f) -> vec2f { let q = vec3f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)), dot(p, vec2f(419.2, 371.9))); let s = fract(sin(q) * 43758.5453); return s.xy; }
fn scat(ro: vec3f, rd: vec3f, tmax: f32, L: vec3f) -> f32 { let q = L - ro; let b = dot(q, rd); let h = sqrt(max(0.0, dot(q, q) - b * b) + 0.05); return (atan((tmax - b) / h) + atan(b / h)) / h; }
fn blob(ro: vec3f, rd: vec3f, tmax: f32, C: vec3f, r: f32) -> f32 { let q = C - ro; let b = clamp(dot(q, rd), 0.0, tmax); let d = length(q - rd * b); return exp(-d * d / (r * r)); }
fn drops(p: vec2f, t: f32, grow: f32) -> vec3f {
  var o = vec2f(0.0); var m = 0.0;
  for (var k = 0; k < 3; k++) { let f = array<f32, 3>(170.0, 110.0, 66.0)[k]; let g = p * f; let c = floor(g); let ep = floor(t * 0.7 + hash2(c + 5.0).x * 4.0); let h = hash2(c + f32(k) * 17.0 + ep * 3.1); let q = g - c - 0.5 - (h - 0.5) * 0.55; let r = (0.14 + 0.26 * h.x) * mix(0.35, 1.0, grow); let d = length(q * vec2f(1.0, 0.8)); let e = smoothstep(r, r * 0.5, d) * step(array<f32, 3>(0.45, 0.6, 0.72)[k] + 0.35 * (1.0 - grow), h.y); o += q / r * e; m = max(m, e); }
  return vec3f(o, m);
}
@fragment fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let ro = frame.cameraPosition; let rd = eyeRay(in.uv); let t = uniforms.T.x; let speed = uniforms.T.y; let d0 = hitDist(in.pos.xy, rd); let out = smoothstep(1.15, 1.35, d0);
  let RL = vec3f(dot(rd, uniforms.X), dot(rd, uniforms.Y), dot(rd, uniforms.Z)); let q = ro - uniforms.O; let OL = vec3f(dot(q, uniforms.X), dot(q, uniforms.Y), dot(q, uniforms.Z)); let n = vec3f(0.0, 0.8727, 0.4882); let gt = dot(vec3f(0.0, 0.945, 0.985) - OL, n) / dot(RL, n); let gp = OL + RL * gt; let g = vec2f(gp.x, (gp.y - 0.945) / 0.4882);
  var uv = in.uv; var wet = vec3f(0.0); var film = 0.0;
  if (out > 0.0) {
    var since = 9.0; let ph = uniforms.T.z; let om = uniforms.T.w; for (var k = 0; k < 2; k++) { let pv = vec2f(select(-0.13, 0.56, k == 0), 0.0); let r = length(g - pv); let len = select(0.55, 0.63, k == 0); let phi = atan2(-(g.x - pv.x), g.y); let u = (1.42 - phi) / 1.60; if (r < len && r > 0.10 && u > 0.0 && u < 1.0) { let a = acos(1.0 - 2.0 * u); let s = min((ph - a + 12.56637) % 6.28318, (ph + a + 12.56637) % 6.28318) / om; since = min(since, s); } }
    let grow = clamp(since * 1.1, 0.0, 1.0); wet = drops(g, t, grow) * smoothstep(0.02, 0.35, since); film = 1.0 - smoothstep(0.0, 0.16, since); uv += vec2f(-wet.x, wet.y) * 0.016 * wet.z * out + vec2f(sin(g.y * 160.0), 0.0) * 0.0009 * film;
  }
  let c0 = textureSampleLevel(tDiffuse, texSampler, uv, 0.0).rgb; let d1 = hitDist(uv * frame.resolution.xy, rd); var c = c0; let d = select(d0, d1, d1 > 1.3); let hp = ro + rd * d;
  let L = array<vec4f, ${NL}>(${Array.from({ length: NL }, (_, i) => 'uniforms.S' + i).join(', ')});
  var lit = 0.0; var glow = 0.0; for (var i = 0; i < ${NL}; i++) { let q2 = hp - L[i].xyz; let r2 = dot(q2, q2); lit += L[i].w * 34.0 / (r2 + 16.0) * smoothstep(-0.2, 1.4, L[i].y - hp.y); glow += L[i].w * scat(ro, rd, d, L[i].xyz); }
  c += (c * lit * 0.55 + vec3f(0.0016, 0.0013, 0.0010) * lit) * vec3f(1.0, 0.78, 0.52) * out;
  let haze = 1.0 - exp(-max(0.0, d - 6.0) * 0.0062); c = mix(c, vec3f(0.0055, 0.0072, 0.0125) + vec3f(0.016, 0.0095, 0.0045) * smoothstep(0.22, -0.03, rd.y), haze * out);
  c += glow * vec3f(1.0, 0.74, 0.46) * 0.009 * out;
  let tl = scat(ro, rd, d, uniforms.H.xyz) + scat(ro, rd, d, uniforms.G.xyz); c += vec3f(1.0, 0.05, 0.03) * tl * uniforms.H.w * out;
  let sp = blob(ro, rd, d, uniforms.J.xyz, 0.75 + 0.35 * uniforms.J.w) * (0.55 + 0.9 * vnoise(hp * 0.0 + (ro + rd * dot(uniforms.J.xyz - ro, rd)) * vec3f(1.6, 2.2, 1.6) + vec3f(0.0, -t * 1.5, t * 3.0))); c += (vec3f(0.036, 0.037, 0.042) + vec3f(0.020, 0.002, 0.0015)) * sp * uniforms.J.w * out;
  c += (vec3f(1.0, 0.06, 0.04) * uniforms.F.x + vec3f(0.06, 0.18, 1.0) * uniforms.F.y) * 0.0015 * smoothstep(0.6, -0.1, rd.y) * out * (1.0 - exp(-d * 0.03));
  let fo = vec2f(RL.x, RL.y) / max(0.05, RL.z); let rr = length(fo) + 1e-4; let an = atan2(fo.y, fo.x); var rain = 0.0; for (var k = 0; k < 3; k++) { let na = 46.0 + 31.0 * f32(k); let ai = floor(an / 6.28318 * na); let h = hash2(vec2f(ai, f32(k) * 7.0)); let v = log(rr) * (1.5 + 0.4 * f32(k)) - t * (1.2 + speed * 0.10) * (0.8 + 0.5 * h.x) + h.y * 9.0; let vi = floor(v); let h3 = hash2(vec2f(ai, vi + 3.0)); let fa = abs(fract(an / 6.28318 * na) - 0.5 - (h3.x - 0.5) * 0.5) * rr / na * 6.28318; let fv = fract(v); rain += step(0.72, h3.y) * smoothstep(0.0030 + 0.0020 * rr, 0.0, fa) * smoothstep(0.0, 0.25, fv) * smoothstep(0.62, 0.3, fv); }
  let fall = floor(vec2f(in.uv.x * 90.0 + in.uv.y * 3.0, 0.0)); let hf = hash2(fall); let fy = in.uv.y * 1.3 - t * (1.6 + hf.x) + hf.y * 7.0; let slow = step(0.8, hash2(vec2f(fall.x, floor(fy))).x) * smoothstep(0.5, 0.2, abs(fract(in.uv.x * 90.0 + in.uv.y * 3.0) - 0.5)) * smoothstep(0.0, 0.1, fract(fy)) * smoothstep(0.24, 0.12, fract(fy));
  c += vec3f(0.50, 0.56, 0.66) * (rain * smoothstep(0.03, 0.12, rr) * clamp(speed / 18.0, 0.0, 1.0) * 0.050 + slow * 0.022 * (1.0 - 0.6 * clamp(speed / 18.0, 0.0, 1.0))) * out * (0.5 + min(1.5, lit));
  c *= 1.0 - 0.16 * wet.z * out; c += vec3f(0.018, 0.021, 0.027) * wet.z * max(0.0, wet.y) * out; let q3 = in.uv - 0.5; c *= 1.0 - dot(q3, q3) * 0.6;
  return vec4f(c, 1.0);
}`;
