export type V = [number, number, number];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V): V => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
export type Cam = { pos: V; F: number; p(q: V): [number, number, number] | null; w: number; h: number };
/** Orbit camera, z up. */
export function orbitCam(target: V, dist: number, yaw: number, pitch: number, w: number, h: number, fov = 1.2): Cam {
  const pos: V = [target[0] + dist * Math.cos(pitch) * Math.cos(yaw), target[1] + dist * Math.cos(pitch) * Math.sin(yaw), target[2] + dist * Math.sin(pitch)];
  const f = norm(sub(target, pos)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f), F = Math.min(w, h) * fov;
  return { pos, F, w, h, p(q) { const v = sub(q, pos), z = dot(v, f); if (z < 0.05) return null; return [w / 2 + (F * dot(v, r)) / z, h / 2 - (F * dot(v, u)) / z, z]; } };
}
