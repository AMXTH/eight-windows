export type Base = { a: number; b: number; c: number; lo: number; la: number };
/** A point of the circle over base point p (on the 2-sphere), in four dimensions. */
export function fibre(p: { a: number; b: number; c: number }, s: number): [number, number, number, number] {
  if (p.c < -0.9999) return [0, Math.cos(s), Math.sin(s), 0];
  const k = 1 / Math.sqrt(2 * (1 + p.c));
  return [k * (1 + p.c) * Math.cos(s), k * (p.a * Math.sin(s) - p.b * Math.cos(s)), k * (p.a * Math.cos(s) + p.b * Math.sin(s)), k * (1 + p.c) * Math.sin(s)];
}
/** Rotate in the x1-x4 plane by phi, then project stereographically from (0,0,0,1). */
export function to3(q: [number, number, number, number], phi: number): [number, number, number] | null {
  const c = Math.cos(phi), s = Math.sin(phi), x0 = q[0] * c - q[3] * s, x3 = q[0] * s + q[3] * c, d = 1 - x3;
  if (d < 1e-3) return null;
  return [x0 / d, q[1] / d, q[2] / d];
}
export const pairs = (n: number) => (n * (n - 1)) / 2;
export function bases(rings: 1 | 3 | 5, per: number, poles: boolean): Base[] {
  const lats = rings === 1 ? [0] : rings === 3 ? [-50, 0, 50] : [-60, -30, 0, 30, 60];
  const B: Base[] = [];
  for (const la of lats) for (let i = 0; i < per; i++) { const lo = (2 * Math.PI * i) / per + (la / 90) * 0.4, L = (la * Math.PI) / 180; B.push({ a: Math.cos(L) * Math.cos(lo), b: Math.cos(L) * Math.sin(lo), c: Math.sin(L), lo, la }); }
  if (poles) { B.push({ a: 0, b: 0, c: 1, lo: 0, la: 90 }); B.push({ a: 0, b: 0, c: -1, lo: 0, la: -90 }); }
  return B;
}
/** Gauss linking integral of two closed polylines (numeric). */
export function linking(A: number[][], B: number[][]): number {
  let s = 0;
  for (let i = 0; i < A.length; i++) {
    const a0 = A[i], a1 = A[(i + 1) % A.length], da = [a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]], am = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2, (a0[2] + a1[2]) / 2];
    for (let j = 0; j < B.length; j++) {
      const b0 = B[j], b1 = B[(j + 1) % B.length], db = [b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]], bm = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2];
      const r = [am[0] - bm[0], am[1] - bm[1], am[2] - bm[2]], d = Math.hypot(r[0], r[1], r[2]) ** 3;
      const cx = da[1] * db[2] - da[2] * db[1], cy = da[2] * db[0] - da[0] * db[2], cz = da[0] * db[1] - da[1] * db[0];
      s += (r[0] * cx + r[1] * cy + r[2] * cz) / d;
    }
  }
  return s / (4 * Math.PI);
}
