/** Digital root: remainder on dividing by 9, with 9 for 0. 0 itself gives 0. Negative numbers use their size. */
export function dr(n: number): number {
  n = Math.abs(Math.round(n));
  return n === 0 ? 0 : 1 + ((n - 1) % 9);
}
export function drBig(n: bigint): number {
  if (n < 0n) n = -n;
  return n === 0n ? 0 : 1 + Number((n - 1n) % 9n);
}
/** The doubling loop and the 3-6-9 family. */
export const UNITS = [1, 2, 4, 8, 7, 5];
export const family = (d: number): 'unit' | 'hum' | 'still' | 'none' => (d === 0 ? 'none' : d === 9 ? 'still' : d % 3 === 0 ? 'hum' : 'unit');
