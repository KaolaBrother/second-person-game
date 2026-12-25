export const MATS = {};
export const mats = (o) => Object.assign(MATS, o);
export const M = (r, g, b, ro, me = 0, x = {}) => ({ albedo: [r, g, b, 1], roughness: ro, metallic: me, ...x });
export const P = (o) => ({ material_type: 'physical', ...o });
export const E = (r, g, b, k, x = {}) => ({ albedo: [0.02, 0.02, 0.02, 1], emissive: [r, g, b], emissive_intensity: k, roughness: 0.4, metallic: 0, ...x });
