/** Circle of diameter 1: inscribed and circumscribed n-gon perimeters. */
export function polygon(n: number) {
  const inside = n * Math.sin(Math.PI / n);
  const outside = n * Math.tan(Math.PI / n);
  const a = inside.toFixed(12), b = outside.toFixed(12);
  let c = 0;
  while (c < a.length && a[c] === b[c]) c++;
  return { n, inside, outside, agree: Math.max(0, c - 2), shared: a.slice(0, c) };
}
/** Side counts from a start, doubling `steps` times. */
export const doublings = (start: number, steps: number) => Array.from({ length: steps + 1 }, (_, k) => start * 2 ** k);
export const ARCHIMEDES = { low: 223 / 71, high: 22 / 7 };
