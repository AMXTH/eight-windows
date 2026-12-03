export const point = (a: number, b: number, phase: number, t: number): [number, number] => [Math.sin(a * t), Math.sin(b * t + phase)];

/** Nine snapshots per loop, t = 360° × j / 9. */
export const strobe = (a: number, b: number, phase: number) => Array.from({ length: 9 }, (_, j) => point(a, b, phase, (2 * Math.PI * j) / 9));

export function distinct(pts: [number, number][]): number {
  const k = new Set(pts.map(([x, y]) => `${x.toFixed(7)},${y.toFixed(7)}`.replace(/-0\.0000000/g, '0.0000000')));
  return k.size;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** Self-crossings for coprime a, b at a generic phase. */
export const crossings = (a: number, b: number) => (gcd(a, b) === 1 ? 2 * a * b - a - b : null);
export const QUARTER = Math.PI / 2;
