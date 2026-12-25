import { RAY } from '../core/wgsl.js';
export const code = RAY + `
fn h22(p: vec2f) -> vec2f { let q = vec3f(dot(p, vec2f(127.1, 311.7)), dot(p, vec2f(269.5, 183.3)), dot(p, vec2f(419.2, 371.9))); return fract(sin(q) * 43758.5453).xy; }
fn n1(x: f32, s: f32) -> f32 { let i = floor(x); let f = fract(x); let u = f * f * (3.0 - 2.0 * f); return mix(h22(vec2f(i, s)).x, h22(vec2f(i + 1.0, s)).x, u); }
fn ridge(a: f32, s: f32) -> f32 { return n1(a * 3.0, s) * 0.55 + n1(a * 7.3, s + 1.0) * 0.27 + n1(a * 17.0, s + 2.0) * 0.12 + n1(a * 41.0, s + 3.0) * 0.05; }
fn sky(rd: vec3f, t: f32) -> vec3f {
  let s = max(0.0, dot(rd, uniforms.SUN)); let y = max(rd.y, 0.0); var c = mix(vec3f(0.62, 0.60, 0.60), vec3f(0.17, 0.235, 0.34), pow(smoothstep(0.0, 0.62, y), 0.62));
  let cl = vnoise(vec3f(rd.xz / (rd.y + 0.22) * 1.3 + vec2f(t * 0.008, 0.0), 1.0)) * 0.55 + vnoise(vec3f(rd.xz / (rd.y + 0.22) * 3.1 + vec2f(t * 0.012, 3.0), 2.0)) * 0.3 + vnoise(vec3f(rd.xz / (rd.y + 0.22) * 7.0, 5.0)) * 0.15; c = mix(c, vec3f(0.38, 0.41, 0.47), smoothstep(0.42, 0.72, cl) * 0.55 * smoothstep(0.02, 0.2, y));
  c += vec3f(1.0, 0.60, 0.33) * (pow(s, 7.0) * 0.30 + pow(s, 60.0) * 0.50); c += vec3f(1.0, 0.78, 0.55) * smoothstep(0.99955, 0.99985, s) * 5.0;
  let a = atan2(rd.x, rd.z); let r1 = 0.052 + 0.115 * ridge(a + 2.0, 11.0); let r2 = 0.012 + 0.085 * ridge(a * 1.4, 23.0); let m1 = vec3f(0.36, 0.40, 0.48) + vec3f(0.42, 0.24, 0.12) * pow(s, 5.0); let m2 = vec3f(0.42, 0.44, 0.49) + vec3f(0.40, 0.23, 0.12) * pow(s, 5.0);
  let k1 = vnoise(vec3f(a * 60.0, rd.y * 160.0, 3.0)); c = mix(c, mix(m1 * (0.86 + 0.28 * k1), m2, smoothstep(r1, 0.0, rd.y) * 0.7), smoothstep(0.004, -0.003, rd.y - r1)); c = mix(c, m2 * 1.12, smoothstep(0.004, -0.003, rd.y - r2) * 0.75); return c;
}
fn puff(ro: vec3f, rd: vec3f, tmax: f32, C: vec3f, r: f32, sd: f32, t: f32) -> f32 { let q = C - ro; let b = clamp(dot(q, rd), 0.0, tmax); let p = ro + rd * b; let d = length(p - C); if (d > r * 2.4) { return 0.0; } let n = vnoise(p * (2.2 / r) * 0.5 + vec3f(sd, sd * 1.7, t * 0.4)) * 0.65 + vnoise(p * (4.6 / r) * 0.5 + vec3f(sd * 3.0)) * 0.35; return exp(-d * d / (r * r)) * smoothstep(0.18, 0.75, n + 0.25); }
fn flakes(ro: vec3f, rd: vec3f, d: f32, t: f32) -> f32 {
  var s = 0.0; let fl = length(rd.xz) + 1e-4; let a = atan2(rd.x, rd.z);
  for (var k = 0; k < 9; k++) { let D = array<f32, 9>(0.55, 0.8, 1.2, 1.8, 2.7, 4.0, 6.0, 9.0, 14.0)[k]; let cell = D * 0.125 + 0.035; let h = ro.y + rd.y / fl * D; let q0 = vec2f(a * D + ro.x + t * (0.34 + 0.05 * f32(k)) , h + t * 0.92); let vis = smoothstep(0.0, 0.12, d * fl - D); if (vis <= 0.0) { continue; }
    let g = q0 / cell; let c = floor(g); let r = h22(c + f32(k) * 31.7); let sw = 0.22 * sin(t * (1.1 + r.x * 1.4) + r.y * 6.28); let p = (fract(g) - 0.5 - (r - 0.5) * 0.42 - vec2f(sw, 0.0) * 0.6) * cell; let sz = 0.0026 + 0.0030 * r.x; let on = step(0.52, fract(r.x * 7.13 + r.y * 3.7)); s += on * smoothstep(sz * 1.9, sz * 0.25, length(p)) * vis * (0.95 - 0.05 * f32(k)); }
  return s;
}
@fragment fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let ro = frame.cameraPosition; let rd = eyeRay(in.uv); let t = uniforms.T.x; let d = hitDist(in.pos.xy, rd); let far = d > 300.0; var c = textureSampleLevel(tDiffuse, texSampler, in.uv, 0.0).rgb; let bg = sky(rd, t);
  if (far) { c = bg; } else {
    let hp = ro + rd * d; let near = abs(hp.x) < 0.42 && hp.y < 0.075;
    if (near) { let st = uniforms.P.y; let z = (hp.z - uniforms.P.x) / st; let i = floor(z); let side = select(-1.0, 1.0, (i % 2.0 + 2.0) % 2.0 < 0.5); let q = vec2f(hp.x - side * uniforms.P.w, (z - i - 0.5) * st); let r = length(vec2f(q.x / 0.066, q.y / 0.155)); let on = step(uniforms.P.z, (i + 0.5) * st + uniforms.P.x); let e = vnoise(vec3f(hp.xz * 30.0, 0.0)) * 0.22; c *= 1.0 - on * (0.52 * smoothstep(1.02 + e, 0.72 + e, r) - 0.20 * smoothstep(1.35 + e, 1.12 + e, r) * smoothstep(0.95, 1.1, r)); }
    if (hp.y < 1.0 && rd.y < 0.0) { let g = h22(floor(hp.xz * 190.0)); let w = smoothstep(9.0, 2.0, d); c += vec3f(1.0, 0.9, 0.78) * step(0.9972, g.x) * w * 0.55 * smoothstep(0.35, 0.75, dot(c, vec3f(0.33))); }
    let fog = 1.0 - exp(-pow(max(0.0, d - 4.0) * 0.0165, 1.15)); let fc = mix(vec3f(0.50, 0.525, 0.575), bg, 0.55); c = mix(c, fc, fog); let low = smoothstep(1.1, 0.0, hp.y) * smoothstep(5.0, 22.0, d) * 0.35 * (0.4 + 0.9 * vnoise(vec3f(hp.x * 0.35 + t * 0.5, hp.y * 1.4, hp.z * 0.35))); c = mix(c, fc * 1.05, low);
  }
  let B = array<vec4f, 6>(uniforms.B0, uniforms.B1, uniforms.B2, uniforms.B3, uniforms.B4, uniforms.B5); let Bk = array<f32, 6>(uniforms.K0.x, uniforms.K0.y, uniforms.K0.z, uniforms.K0.w, uniforms.K1.x, uniforms.K1.y); var m = 0.0;
  for (var i = 0; i < 6; i++) { if (Bk[i] > 0.001) { m += Bk[i] * puff(ro, rd, d, B[i].xyz, B[i].w, f32(i) * 3.7 + uniforms.K1.z, t); } } c = mix(c, vec3f(0.74, 0.77, 0.83) + vec3f(0.22, 0.13, 0.06) * pow(max(0.0, dot(rd, uniforms.SUN)), 4.0), clamp(m, 0.0, 0.75));
  let W = uniforms.C.w; if (W >= 0.0 && W < 0.62) { let q = uniforms.C.xyz - ro; let gl = length(cross(rd, q)); c += vec3f(1.0, 0.75, 0.42) * exp(-gl * gl / 0.004) * 6.0 * exp(-W * 34.0); for (var i = 0; i < 22; i++) { let r = h22(vec2f(f32(i), 3.0)); let r2 = h22(vec2f(f32(i), 9.0)); let an = r.x * 6.283; let up = r.y * 1.6 - 0.5; let sp = 1.3 + 2.8 * r2.x; let vel = normalize(vec3f(cos(an), up, sin(an) * 0.7)) * sp; let life = 0.20 + 0.36 * r2.y; if (W > life) { continue; } let p1 = uniforms.C.xyz + vel * W + vec3f(0.0, -4.9 * W * W, 0.0); let w0 = max(0.0, W - 0.022); let p0 = uniforms.C.xyz + vel * w0 + vec3f(0.0, -4.9 * w0 * w0, 0.0);
    let ab = p1 - p0; let n = cross(rd, ab); let ln = length(n); var dd = 9.0; let ao = p0 - ro; let tt = clamp(dot(ro + rd * dot(p0 - ro, rd) - p0, ab) / max(1e-6, dot(ab, ab)), 0.0, 1.0); let cp = p0 + ab * tt; dd = length(cross(rd, cp - ro)); c += vec3f(1.0, 0.62, 0.25) * exp(-dd * dd / 0.0000045) * 9.0 * (1.0 - W / life); } }
  let S = uniforms.D.w; if (S >= 0.0 && S < 1.4) { var g = 0.0; for (var i = 0; i < 16; i++) { let r = h22(vec2f(f32(i), 21.0)); let r2 = h22(vec2f(f32(i), 27.0)); let vel = vec3f((r.x - 0.5) * 1.5, 0.7 + 1.5 * r.y, uniforms.K1.w * (0.4 + 1.6 * r2.x)); let p = uniforms.D.xyz + vel * S + vec3f(0.0, -3.4 * S * S, 0.0); if (p.y < 0.0) { continue; } let q = p - ro; let b = dot(q, rd); if (b < 0.0 || b > d) { continue; } let w = 0.018 + 0.05 * S; let dd = length(q - rd * b); g += exp(-dd * dd / (w * w)) * (1.0 - S / 1.4); } c = mix(c, vec3f(0.86, 0.88, 0.93), clamp(g * 0.55, 0.0, 0.8)); }
  c = mix(c, vec3f(0.90, 0.92, 0.97) * (0.85 + 0.6 * pow(max(0.0, dot(rd, uniforms.SUN)), 3.0)), clamp(flakes(ro, rd, d, t), 0.0, 1.0) * 0.72);
  let g = uniforms.G; let q3 = in.uv - 0.5; c *= 1.0 - dot(q3, q3) * (0.55 + 0.9 * g.x); let hurt = g.z; let gray = dot(c, vec3f(0.25, 0.6, 0.15)); c = mix(c, vec3f(gray) * vec3f(1.0, 0.93, 0.92), hurt * 0.55); c *= 1.0 - 0.35 * hurt;
  return vec4f(max(c, vec3f(0.0)), 1.0);
}`;

export const lids = `
fn lh(p: vec2f) -> f32 { return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453); }
fn ln(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f); return mix(mix(lh(i), lh(i + vec2f(1.0, 0.0)), u.x), mix(lh(i + vec2f(0.0, 1.0)), lh(i + vec2f(1.0, 1.0)), u.x), u.y); }
@fragment fn fs_main(in: VertexOut) -> @location(0) vec4f {
  let c = textureSampleLevel(tDiffuse, texSampler, in.uv, 0.0); let L = uniforms.G.y; let t = uniforms.G.w; if (L < 0.001) { return c; }
  let x = (in.uv.x - 0.5) * 2.0; let arc = 0.17 * x * x; let top = -0.22 + 0.80 * L - arc * (1.0 - 0.6 * L); let bot = 1.20 - 0.68 * L + arc * 0.7 * (1.0 - 0.6 * L); let soft = 0.11 + 0.05 * L;
  let open = smoothstep(top - soft * 0.2, top + soft, in.uv.y) * smoothstep(bot + soft * 0.2, bot - soft, in.uv.y); let e = vec2f(x * 0.58, (in.uv.y - 0.50) * 1.75); let w = ln(in.uv * vec2f(3.0, 6.0) + vec2f(t * 0.22, t * 0.13)) * 0.6 + ln(in.uv * vec2f(8.0, 15.0) - vec2f(t * 0.3, 0.0)) * 0.4;
  let fade = 1.0 - 0.45 * smoothstep(0.75, 1.0, L); let red = vec3f(0.052, 0.016, 0.017) + vec3f(0.40, 0.070, 0.045) * exp(-dot(e, e) * 1.7) * (0.60 + 0.75 * w) * fade; let g = (lh(floor(in.pos.xy) + floor(t * 30.0)) - 0.5) * 0.012;
  return vec4f(mix(red + g, c.rgb * (0.65 + 0.35 * open), open), c.a);
}`;
