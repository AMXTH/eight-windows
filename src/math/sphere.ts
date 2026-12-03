import type { V } from './cam';
/** Ball of diameter 1 on the floor at 0; line from the top N=(0,0,1) through P on the floor meets the ball at Q. */
export function toQ(x: number, y: number): V { const s = 1 / (1 + x * x + y * y); return [s * x, s * y, 1 - s]; }
export const height = (r: number) => (r * r) / (1 + r * r);
/** 1/z swaps inside and outside the unit circle. */
export function invert(x: number, y: number): [number, number] { const d = x * x + y * y || 1e-12; return [x / d, -y / d]; }
