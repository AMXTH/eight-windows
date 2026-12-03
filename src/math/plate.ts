/* The cymatics board, ported from the web app (39_w8.js).
   Chart and stretched plate: Rayleigh-Ritz modes (w8data.json). The bolt moves the centre by a fixed amount, so the
   response is w(x) = G(x,0)/G(0,0), G = sum phi_k(0) phi_k(x) / (lam_k^2 (1 + i eta) - lam^2) + static remainder.
   Ideal drum: simply supported square, centre pushed, modes sin(m pi u) sin(n pi v), lam = pi^2 (m^2 + n^2). */

export type PlateId = 'sq' | 'st' | 'dr';
type RawPlate = { beta: number; lam: number[]; phi0: number[]; sc: number[]; q: string; res: number; n: number; pins: number[] };
export type W8Raw = { C: number; N: number; nu: number; sq: RawPlate; st: RawPlate };

export const G = 129, ETA = 0.006, FMAX = 24000;

export type DrumPin = { N: number; f: number; pairs: [number, number][] };
/** Centre-driven drum patterns: m, n odd. Frequency = C pi^2 N. */
export function drumLadder(C: number, fmax = 24500): DrumPin[] {
  const seen = new Map<number, [number, number][]>();
  for (let m = 1; m <= 61; m += 2) for (let n = 1; n <= 61; n += 2) {
    const N = m * m + n * n, f = C * Math.PI * Math.PI * N;
    if (f <= fmax) { if (!seen.has(N)) seen.set(N, []); if (m <= n) seen.get(N)!.push([m, n]); }
  }
  return [...seen.keys()].sort((a, b) => a - b).map((N) => ({ N, f: C * Math.PI * Math.PI * N, pairs: seen.get(N)! }));
}

export class Plate {
  C: number; NE: number; X = new Float64Array(G); LP: Float64Array[] = [];
  modes: Record<'sq' | 'st', Float32Array[]> = { sq: [], st: [] };
  raw: W8Raw | null;
  drum: DrumPin[];
  RE = new Float32Array(G * G); IM = new Float32Array(G * G); AM = new Float32Array(G * G);
  max = 1; gain = 1; str = 0.5;
  private MD: number[] = []; private SN: Float64Array[] = [];
  private T1: Float64Array; private T2: Float64Array;

  constructor(raw: W8Raw | null, C = 3.19, N = 56) {
    this.raw = raw; this.C = raw?.C ?? C; const NN = raw?.N ?? N; this.NE = NN / 2 + 1;
    for (let i = 0; i < G; i++) this.X[i] = -1 + (2 * i) / (G - 1);
    const X = this.X;
    let Pm1 = new Float64Array(G).fill(1), P = new Float64Array(X);
    this.LP.push(Pm1.map((v) => v * Math.sqrt(0.5)));
    for (let m = 1; m < NN; m++) {
      const Pn = new Float64Array(G);
      for (let i = 0; i < G; i++) Pn[i] = ((2 * m + 1) * X[i] * P[i] - m * Pm1[i]) / (m + 1);
      Pm1 = P; P = Pn;
      if ((m + 1) % 2 === 0) { const s = Math.sqrt((2 * (m + 1) + 1) / 2); this.LP.push(Pn.map((v) => v * s)); }
    }
    this.T1 = new Float64Array(this.NE * G); this.T2 = new Float64Array(this.NE * G);
    if (raw) for (const id of ['sq', 'st'] as const) this.modes[id] = decode(raw[id], this.NE);
    for (let m = 1; m <= 61; m += 2) this.MD.push(m);
    this.SN = this.MD.map((m) => { const a = new Float64Array(G); for (let i = 0; i < G; i++) a[i] = Math.sin((m * Math.PI * (X[i] + 1)) / 2); return a; });
    this.drum = drumLadder(this.C);
  }

  pins(id: PlateId): number[] {
    if (id === 'dr') return this.drum.map((d) => Math.round(d.f * 10) / 10);
    return this.raw ? this.raw[id].pins : [];
  }

  compute(f: number, id: PlateId): void {
    const { RE, IM } = this, l2 = (f / this.C) ** 2;
    if (id === 'dr' || !this.raw) {
      const MD = this.MD, nm = MD.length, Cr = new Float64Array(nm * nm), Ci = new Float64Array(nm * nm);
      for (let a = 0; a < nm; a++) for (let b = 0; b < nm; b++) {
        const m = MD[a], n = MD[b], lk = Math.PI * Math.PI * (m * m + n * n), p0 = Math.sin((m * Math.PI) / 2) * Math.sin((n * Math.PI) / 2);
        const dr = lk * lk - l2, di = ETA * lk * lk, iv = 1 / (dr * dr + di * di);
        Cr[a * nm + b] = p0 * dr * iv; Ci[a * nm + b] = -p0 * di * iv;
      }
      const t1 = new Float64Array(nm * G), t2 = new Float64Array(nm * G), SN = this.SN;
      for (let a = 0; a < nm; a++) for (let j = 0; j < G; j++) { let sr = 0, si = 0; for (let b = 0; b < nm; b++) { const s = SN[b][j]; sr += Cr[a * nm + b] * s; si += Ci[a * nm + b] * s; } t1[a * G + j] = sr; t2[a * G + j] = si; }
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { let sr = 0, si = 0; for (let a = 0; a < nm; a++) { const s = SN[a][i]; sr += s * t1[a * G + j]; si += s * t2[a * G + j]; } RE[i * G + j] = sr; IM[i * G + j] = si; }
      this.finish(1 / Math.max(l2, 400));
      return;
    }
    const P = this.raw[id], M = this.modes[id], K = P.lam.length, NE = this.NE, n2 = NE * NE;
    if (f < 0.5) { RE.fill(1); IM.fill(0); this.finish(1); return; }
    const Cr = new Float64Array(n2), Ci = new Float64Array(n2);
    let g0r = P.res, g0i = 0;
    for (let k = 0; k < K; k++) {
      const lk = P.lam[k], dr = lk * lk - l2, di = ETA * lk * lk, iv = 1 / (dr * dr + di * di), p0 = P.phi0[k], gr = p0 * dr * iv, gi = -p0 * di * iv;
      g0r += p0 * gr; g0i += p0 * gi;
      const Mk = M[k];
      for (let j = 0; j < n2; j++) { Cr[j] += gr * Mk[j]; Ci[j] += gi * Mk[j]; }
    }
    this.evalLeg(Cr, Ci);
    const dd = g0r * g0r + g0i * g0i;
    for (let j = 0; j < G * G; j++) { const r = RE[j], m = IM[j]; RE[j] = (r * g0r + m * g0i) / dd; IM[j] = (m * g0r - r * g0i) / dd; }
    this.finish(1);
  }

  private evalLeg(Cr: Float64Array, Ci: Float64Array) {
    const { NE, LP, T1, T2, RE, IM } = this;
    for (let a = 0; a < NE; a++) for (let j = 0; j < G; j++) { let sr = 0, si = 0; for (let b = 0; b < NE; b++) { const l = LP[b][j]; sr += Cr[a * NE + b] * l; si += Ci[a * NE + b] * l; } T1[a * G + j] = sr; T2[a * G + j] = si; }
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) { let sr = 0, si = 0; for (let a = 0; a < NE; a++) { const l = LP[a][i]; sr += l * T1[a * G + j]; si += l * T2[a * G + j]; } RE[i * G + j] = sr; IM[i * G + j] = si; }
  }

  private finish(ref: number) {
    const { RE, IM, AM } = this; let mx = 0;
    for (let j = 0; j < G * G; j++) { const a = Math.sqrt(RE[j] * RE[j] + IM[j] * IM[j]); AM[j] = a; if (a > mx) mx = a; }
    this.gain = mx / ref; this.max = mx || 1;
    for (let j = 0; j < G * G; j++) AM[j] /= this.max;
    this.str = Math.min(1, Math.max(0.04, (Math.log10(this.gain) - 0.35) / 1.6));
  }

  /** Size of the swing at (x, y) in [-1, 1]², interpolating the complex field so zero lines stay sharp. */
  amp(x: number, y: number): number {
    const { RE, IM } = this;
    const u = ((x + 1) / 2) * (G - 1), v = ((y + 1) / 2) * (G - 1);
    let i = Math.floor(u), j = Math.floor(v);
    i = Math.min(G - 2, Math.max(0, i)); j = Math.min(G - 2, Math.max(0, j));
    const a = u - i, b = v - j, k = i * G + j;
    const r = (1 - a) * ((1 - b) * RE[k] + b * RE[k + 1]) + a * ((1 - b) * RE[k + G] + b * RE[k + G + 1]);
    const m = (1 - a) * ((1 - b) * IM[k] + b * IM[k + 1]) + a * ((1 - b) * IM[k + G] + b * IM[k + G + 1]);
    return Math.sqrt(r * r + m * m) / this.max;
  }
}

function decode(p: RawPlate, NE: number): Float32Array[] {
  const b = atob(p.q), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const q = new Int16Array(u.buffer), K = p.lam.length, n2 = NE * NE, out: Float32Array[] = [];
  for (let k = 0; k < K; k++) { const m = new Float32Array(n2), s = p.sc[k]; for (let j = 0; j < n2; j++) m[j] = q[k * n2 + j] * s; out.push(m); }
  return out;
}

/** The 35 chart photos and our verdicts (claims/c08*.py, report section 4). [Hz, verdict, plate?] */
export const CHART: [number, 'strong' | 'partial' | 'none', PlateId?][] = [[345, 'none'], [368, 'none'], [404, 'none'], [452, 'strong'], [776, 'strong'], [921, 'strong', 'st'], [1033, 'strong'], [1332, 'strong'], [1660, 'strong'], [1820, 'strong'], [2041, 'strong'], [2194, 'strong'], [2578, 'strong'], [2807, 'partial'], [2843, 'strong', 'st'], [2960, 'partial', 'st'], [3240, 'strong'], [3338, 'none'], [3644, 'strong'], [3835, 'strong'], [3975, 'none'], [4049, 'strong'], [4129, 'none'], [4173, 'none'], [4221, 'none'], [4280, 'none'], [4444, 'none'], [4671, 'none'], [4840, 'strong'], [5201, 'partial'], [5280, 'none'], [5763, 'partial'], [5907, 'partial'], [6501, 'none'], [6707, 'strong']];
