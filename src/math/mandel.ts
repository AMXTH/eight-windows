/** 0 if it escapes, -1 if undecided, else the loop length. */
export function period(x: number, y: number, N = 4000): number {
  let zx = 0, zy = 0, t;
  for (let i = 0; i < N; i++) { t = zx * zx - zy * zy + x; zy = 2 * zx * zy + y; zx = t; if (zx * zx + zy * zy > 4) return 0; }
  const ax = zx, ay = zy;
  for (let k = 1; k <= 30; k++) { t = zx * zx - zy * zy + x; zy = 2 * zx * zy + y; zx = t; if (Math.abs(zx - ax) + Math.abs(zy - ay) < 1e-7) return k; }
  return -1;
}
/** Smooth escape count, or -1 inside. */
export function escape(x: number, y: number, N: number): number {
  const q = (x - 0.25) ** 2 + y * y;
  if (q * (q + (x - 0.25)) <= 0.25 * y * y) return -1;
  if ((x + 1) ** 2 + y * y <= 0.0625) return -1;
  let zx = 0, zy = 0, t, m;
  for (let i = 0; i < N; i++) { t = zx * zx - zy * zy + x; zy = 2 * zx * zy + y; zx = t; m = zx * zx + zy * zy; if (m > 256) return i + 1 - Math.log(Math.log(m) / 2 / Math.LN2) / Math.LN2; }
  return -1;
}
export function orbit(x: number, y: number, n = 200): [number, number][] {
  const o: [number, number][] = []; let zx = 0, zy = 0, t;
  for (let i = 0; i < n; i++) { t = zx * zx - zy * zy + x; zy = 2 * zx * zy + y; zx = t; if (zx * zx + zy * zy > 16) break; o.push([zx, zy]); }
  return o;
}
/** Bulb centres on the main cardioid at p/q (from c05_mandel.py). */
export const NINTHS: Record<number, [number, number]> = {
  1: [0.3429, 0.07329], 2: [0.32793, 0.41047], 4: [-0.67083, 0.33718], 5: [-0.67083, -0.33718], 7: [0.32793, -0.41047], 8: [0.3429, -0.07329],
  3: [-0.125, 0.73612], 6: [-0.125, -0.73612],
};
/** Where the cardioid is touched at internal angle p/q: c = e^{iθ}/2 − e^{2iθ}/4. */
export const cardioidPoint = (t: number): [number, number] => { const a = 2 * Math.PI * t; return [Math.cos(a) / 2 - Math.cos(2 * a) / 4, Math.sin(a) / 2 - Math.sin(2 * a) / 4]; };
