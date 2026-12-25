export const RAY = `
fn vhash(p: vec3f) -> f32 { var q = fract(p * vec3f(0.1031, 0.1030, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.x + q.y) * q.z); }
fn vnoise(p: vec3f) -> f32 { let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(vhash(i), vhash(i + vec3f(1,0,0)), u.x), mix(vhash(i + vec3f(0,1,0)), vhash(i + vec3f(1,1,0)), u.x), u.y), mix(mix(vhash(i + vec3f(0,0,1)), vhash(i + vec3f(1,0,1)), u.x), mix(vhash(i + vec3f(0,1,1)), vhash(i + vec3f(1,1,1)), u.x), u.y), u.z); }
fn eyeRay(uv: vec2f) -> vec3f { let n = vec4f(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.5, 1.0); let p = frame.projectionMatrixInverse * n; return normalize((frame.cameraWorldMatrix * vec4f(p.xyz / p.w, 0.0)).xyz); }
fn hitDist(pix: vec2f, rd: vec3f) -> f32 { let z = -viewZFromDepth(textureLoad(tDepth, vec2i(pix), 0)); let fw = -frame.cameraWorldMatrix[2].xyz; return z / max(1e-4, dot(rd, normalize(fw))); }
`;
export const BEAM = `
fn beam(ro: vec3f, rd: vec3f, tmax: f32, L: vec3f, D: vec3f, ca: f32, cb: f32, jit: f32, time: f32) -> f32 {
  var s = 0.0; let N = 28; let T = min(tmax, 16.0);
  for (var i = 0; i < N; i++) { let u = (f32(i) + jit) / f32(N); let t = T * u * u; let dt = T * 2.0 * u / f32(N); let p = ro + rd * t; let q = p - L; let d2 = dot(q, q) + 0.06; let c = dot(q, D) / sqrt(d2); let k = smoothstep(cb, ca, c); if (k > 0.0) { let n = 0.55 + 0.9 * vnoise(p * 1.7 + vec3f(time * 0.12, -time * 0.05, time * 0.09)); s += k * n * dt / (d2 + 0.6); } }
  return s;
}
`;
