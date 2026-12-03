import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dr, drBig } from '../src/math/dr';
import { polygon, doublings, ARCHIMEDES } from '../src/math/pi';
import { trajectory, next } from '../src/math/collatz';
import { strobe, distinct, crossings, QUARTER } from '../src/math/lissajous';
import { period, NINTHS } from '../src/math/mandel';
import { toQ, height } from '../src/math/sphere';
import { fibre, to3, pairs, linking } from '../src/math/hopf';
import { Plate, drumLadder, CHART, FMAX, type W8Raw } from '../src/math/plate';

describe('digital roots', () => {
  it('matches mod 9 with 9 for 0', () => {
    expect([1, 9, 10, 18, 27, 96, 6144].map(dr)).toEqual([1, 9, 1, 9, 9, 6, 6]);
    expect(drBig(9232n)).toBe(7);
  });
});

describe('window 1 (c01_pi_polygons.py)', () => {
  it('96 sides', () => {
    const p = polygon(96);
    expect(p.inside.toFixed(12)).toBe('3.141031950891');
    expect(p.outside.toFixed(12)).toBe('3.142714599645');
    expect(p.agree).toBe(2);
  });
  it('agreed digits along the walk from 6', () => {
    expect(doublings(6, 10).map((n) => polygon(n).agree)).toEqual([0, 0, 1, 1, 2, 3, 3, 3, 5, 5, 6]);
    expect(doublings(6, 4).map(dr)).toEqual([6, 3, 6, 3, 6]);
    expect(doublings(7, 6).map(dr)).toEqual([7, 5, 1, 2, 4, 8, 7]);
  });
  it('Archimedes is looser than the 96-gon', () => {
    const p = polygon(96);
    expect(ARCHIMEDES.low).toBeLessThan(p.inside);
    expect(ARCHIMEDES.high).toBeGreaterThan(p.outside);
  });
});

describe('window 4 (c04_collatz.py)', () => {
  it('27: 111 steps, peak 9232', () => {
    const t = trajectory(27n);
    expect(t.steps).toBe(111);
    expect(t.peak).toBe(9232n);
  });
  it('837799 takes 524 steps', () => expect(trajectory(837799n).steps).toBe(524));
  it('negative loops', () => {
    expect(trajectory(-5n).cycle?.length).toBe(5);
    expect(trajectory(-17n).cycle?.length).toBe(18);
    expect(trajectory(-1n).cycle?.length).toBe(2);
    expect(trajectory(0n).cycle).toEqual([0n]);
  });
  it('3n+1 lands on 1, 4 or 7; never back to 3-6-9', () => {
    for (let n = 1n; n < 3000n; n += 2n) expect([1, 4, 7]).toContain(drBig(3n * n + 1n));
    for (let s = 1n; s < 3000n; s++) {
      const p = trajectory(s).path; const k = p.findIndex((v, i) => i > 0 && p[i - 1] % 2n === 1n);
      if (k > 0) expect(p.slice(k).some((v) => v % 3n === 0n)).toBe(false);
    }
  });
  it('huge start works', () => expect(trajectory(2n ** 100n + 1n).path.at(-1)).toBe(1n));
  it('next', () => expect(next(6n)).toBe(3n));
});

describe('window 3 (c03_lissajous.py, c03b_strobe_table.py)', () => {
  it('crossings', () => {
    expect(crossings(2, 3)).toBe(7); expect(crossings(5, 6)).toBe(49); expect(crossings(2, 4)).toBeNull();
  });
  it('strobe table, quarter-turn phase', () => {
    const rows: Record<number, string> = { 1: '998998995', 3: '993993992', 9: '993993991' };
    for (const [b, row] of Object.entries(rows)) expect(Array.from({ length: 9 }, (_, i) => distinct(strobe(i + 1, +b, QUARTER))).join('')).toBe(row);
  });
  it('depends only on a mod 9; a and 9-a mirror', () => {
    const s1 = strobe(2, 5, 0.3), s2 = strobe(11, 5, 0.3), m = strobe(7, 5, 0.3);
    s1.forEach((p, j) => { expect(p[0]).toBeCloseTo(s2[j][0], 9); expect(m[j][0]).toBeCloseTo(-p[0], 9); });
  });
});

describe('window 5 (c05_mandel.py)', () => {
  it('six period-9 bulbs; 3/9 and 6/9 are period 3', () => {
    for (const p of [1, 2, 4, 5, 7, 8]) expect(period(...NINTHS[p])).toBe(9);
    expect(period(...NINTHS[3])).toBe(3);
    expect(period(0, 0)).toBe(1);
    expect(period(-1, 0)).toBe(2);
  });
});

describe('window 6', () => {
  it('unit circle lands on the equator', () => {
    expect(height(1)).toBe(0.5);
    expect(toQ(0.6, 0.8)[2]).toBeCloseTo(0.5, 12);
    expect(toQ(0, 0)).toEqual([0, 0, 0]);
  });
});

describe('window 7 (c07_hopf.py)', () => {
  it('pairs', () => { expect(pairs(72)).toBe(2556); expect(pairs(106)).toBe(5565); });
  it('two fibres link once', () => {
    const loop = (p: { a: number; b: number; c: number }) => Array.from({ length: 400 }, (_, i) => to3(fibre(p, (2 * Math.PI * i) / 400), 0.3)!);
    const L = linking(loop({ a: 1, b: 0, c: 0 }), loop({ a: 0, b: 0.6, c: 0.8 }));
    expect(Math.abs(L)).toBeCloseTo(1, 2);
  });
});

describe('window 8 (c08b_drum_digital_roots.py, data)', () => {
  it('drum ladder and roots', () => {
    const N = drumLadder(3.19).map((d) => d.N);
    expect(N.slice(0, 10)).toEqual([2, 10, 18, 26, 34, 50, 58, 74, 82, 90]);
    expect(N.every((n) => ![3, 6].includes(dr(n)))).toBe(true);
    expect(N.every((n) => n % 8 === 2)).toBe(true);
  });
  const raw = JSON.parse(readFileSync('public/w8data.json', 'utf8')) as W8Raw;
  it('89 and 170 resonances below 24 kHz', () => {
    expect(raw.sq.pins.filter((f) => f <= FMAX).length).toBe(89);
    expect(raw.st.pins.filter((f) => f <= FMAX).length).toBe(170);
  });
  it('14 of 15 strong square matches within 2%', () => {
    const strong = CHART.filter((r) => r[1] === 'strong' && !r[2]).map((r) => r[0]);
    expect(strong.length).toBe(15);
    const near = (f: number) => raw.sq.pins.reduce((b, p) => (Math.abs(p - f) < Math.abs(b - f) ? p : b));
    expect(strong.filter((f) => Math.abs(near(f) - f) / f <= 0.02).length).toBe(14);
  });
  it('plate response: centre moves with the bolt, field symmetric', () => {
    const P = new Plate(raw);
    P.compute(2041, 'sq');
    expect(P.amp(0, 0)).toBeGreaterThan(0);
    expect(P.amp(0.4, 0.2)).toBeCloseTo(P.amp(0.2, 0.4), 4);
    expect(P.amp(0.4, 0.2)).toBeCloseTo(P.amp(-0.4, 0.2), 4);
  });
  it('works without data (drum only)', () => {
    const P = new Plate(null);
    P.compute(drumLadder(3.19)[2].f, 'dr');
    expect(P.max).toBeGreaterThan(0);
    expect(P.pins('sq')).toEqual([]);
  });
});
