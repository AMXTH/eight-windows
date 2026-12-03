export type Trajectory = { path: bigint[]; steps: number; peak: bigint; cycle: bigint[] | null; capped: boolean };

export const next = (n: bigint) => (n % 2n === 0n ? n / 2n : 3n * n + 1n);

/** Runs until 1, or until a value repeats (negative loops, 0), or the cap. */
export function trajectory(start: bigint, cap = 20000): Trajectory {
  const path = [start];
  const seen = new Map<bigint, number>([[start, 0]]);
  let n = start, peak = start;
  while (n !== 1n && path.length <= cap) {
    n = next(n);
    if (n > peak) peak = n;
    const at = seen.get(n);
    if (at !== undefined) return { path, steps: path.length - 1, peak, cycle: path.slice(at), capped: false };
    seen.set(n, path.length);
    path.push(n);
  }
  return { path, steps: path.length - 1, peak, cycle: n === 1n ? [4n, 2n, 1n] : null, capped: n !== 1n };
}
