import { useEffect, useMemo, useRef, useState } from 'react';
import { Screen, Pad, NineClock, Gear } from '../hw';
import { trajectory } from '../math/collatz';
import { drBig, family } from '../math/dr';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { digit } from '../core/sound';
import { REDUCED } from '../core/ticker';

const famCol = (d: number) => { const f = family(d); return f === 'hum' ? '#f08a52' : f === 'still' ? '#ece8e0' : f === 'unit' ? '#76aef0' : '#a3a6ad'; };
const log = (n: bigint) => { const a = n < 0n ? -n : n; const s = a.toString(); return a === 0n ? 0 : s.length > 15 ? s.length - 1 + Math.log10(Number(s.slice(0, 15)) / 1e14) : Math.log10(Number(a)); };
const RANGES = [3, 4, 5, 6] as const;
type Range = (typeof RANGES)[number];

/** ④ The 4·2·1 machine. Key in a start, drop it, watch it fall. The lamp never goes out: nobody has proved every start lands on 1. */
export default function D4() {
  const [entry, setEntry] = useState('27');
  const [start, setStart] = useState<bigint>(27n);
  const [range, setRange] = useState<Range>(4);
  const [check, setCheck] = useState<{ upto: number; done: number; longest: [number, number] } | null>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const tr = useMemo(() => trajectory(start, 20000), [start]);
  const top = useMemo(() => Math.max(1, ...tr.path.map(log)) * 1.04, [tr]);
  const head = useRef({ k: 0, last: -1 });
  useEffect(() => { head.current = { k: REDUCED ? tr.path.length : 0, last: -1 }; }, [tr]);
  useHandle(() => ({ entry, start: start.toString() }), (s) => { const v = s as { entry: string; start: string }; setEntry(v.entry); setStart(BigInt(v.start)); }, cv);
  const [at, setAt] = useState(0);

  const key = (k: string) => {
    buzz(5);
    setEntry((e) => {
      if (k === '⌫') return e.slice(0, -1);
      if (k === '±') return e.startsWith('-') ? e.slice(1) : '-' + e;
      if (e.replace('-', '').length >= 30) return e;
      return (e === '0' ? '' : e === '-0' ? '-' : e) + k;
    });
  };
  const drop = () => { const t = entry.replace(/^-?$/, ''); if (!t) return; buzz(15); setStart(BigInt(entry)); };

  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    const P = tr.path, n = P.length, h = head.current;
    if (h.k < n) h.k = Math.min(n, h.k + dt * Math.max(12, n / 5));
    const shown = Math.max(1, Math.floor(h.k));
    if (shown - 1 !== h.last) { h.last = shown - 1; setAt(shown - 1); if (n < 200 || shown === n) digit(drBig(P[shown - 1])); }
    c.clearRect(0, 0, W, H);
    const padL = 10 * d, padB = 14 * d, w = W - padL * 2, hh = H - padB - 12 * d;
    const X = (i: number) => padL + (n > 1 ? (i / (n - 1)) * w : w / 2), Y = (v: bigint) => 12 * d + hh * (1 - log(v) / top);
    c.strokeStyle = 'rgba(236,232,224,.08)'; c.lineWidth = 1 * d;
    for (let e = 1; e <= top; e++) { const y = 12 * d + hh * (1 - e / top); c.beginPath(); c.moveTo(padL, y); c.lineTo(W - padL, y); c.stroke(); }
    c.strokeStyle = 'rgba(236,232,224,.35)'; c.lineWidth = 1.2 * d; c.beginPath();
    for (let i = 0; i < shown; i++) { const x = X(i), y = Y(P[i]); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    const r = Math.max(1.3, Math.min(4, 300 / n)) * d;
    for (let i = 0; i < shown; i++) { c.fillStyle = famCol(drBig(P[i])); c.beginPath(); c.arc(X(i), Y(P[i]), r, 0, 7); c.fill(); }
    const i = shown - 1; c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 10 * d; c.beginPath(); c.arc(X(i), Y(P[i]), r + 2 * d, 0, 7); c.fill(); c.shadowBlur = 0;
    if (shown === n && tr.cycle) {
      c.strokeStyle = '#f2ce00'; c.lineWidth = 2 * d; c.setLineDash([4 * d, 3 * d]);
      const y = Y(tr.cycle[0]); c.beginPath(); c.moveTo(padL, y); c.lineTo(W - padL, y); c.stroke(); c.setLineDash([]);
    }
  };

  const runCheck = () => {
    const upto = 10 ** range; let k = 1, best: [number, number] = [1, 0];
    setCheck({ upto, done: 0, longest: best });
    const step = () => {
      const t0 = performance.now();
      while (k <= upto && performance.now() - t0 < 14) {
        let n = k, s = 0; while (n !== 1) { n = n % 2 ? 3 * n + 1 : n / 2; s++; } // safe: peaks below 10^6 stay far under 2^53
        if (s > best[1]) best = [k, s];
        k++;
      }
      setCheck({ upto, done: k - 1, longest: best });
      if (k <= upto) requestAnimationFrame(step); else buzz(30);
    };
    requestAnimationFrame(step);
  };

  const cur = tr.path[Math.min(at, tr.path.length - 1)], d = drBig(cur);
  const KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '±', '0', '⌫'];
  return (
    <div className="split">
      <div>
        <Screen label={`Path from ${start}: ${tr.steps} steps, peak ${tr.peak}`} draw={draw} canvasRef={cv} aspect={1.25} />
        <div className="scr lcd" style={{ marginTop: 12 }}>
          <span className="on" style={{ maxWidth: '45%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cur.toString()}</span>
          <span>⇣ {tr.steps}</span>
          <span>▲ {tr.peak.toString().length > 9 ? `${tr.peak.toString().slice(0, 3)}…e${tr.peak.toString().length - 1}` : tr.peak.toString()}</span>
          {tr.cycle && <span style={{ color: '#f2ce00' }}>↻ {tr.cycle.length}</span>}
          {tr.capped && <span className="dim">✂</span>}
        </div>
      </div>
      <div>
        <div className="row" style={{ marginTop: 14, gap: 12, alignItems: 'stretch' }}>
          <div style={{ flex: 1, display: 'grid', gap: 8 }}>
            <div className="scr lcd" style={{ justifyContent: 'flex-end', fontSize: 22, minHeight: 44 }} aria-label="Start number"><span className="on">{entry || '·'}</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {KEYS.map((k) => <Pad key={k} label={k === '⌫' ? 'Delete' : k === '±' ? 'Change sign' : k} tone={k === '⌫' || k === '±' ? 'b' : undefined} onPress={() => key(k)} style={{ width: '100%' }}>{k}</Pad>)}
            </div>
          </div>
          <div style={{ display: 'grid', gap: 10, justifyItems: 'center', alignContent: 'start' }}>
            <Pad label="Drop it" tone="unit" round size={72} style={{ fontSize: 26 }} onPress={drop}>▶</Pad>
            <NineClock lit={d} size={78} label="Digital root of the current number" />
            <span title="Open question: nobody has proved that every start reaches 1" aria-label="Open question, unproven" className="lamp on pulse" style={{ width: 22, height: 22 }} />
            <span className="cap-s">?</span>
          </div>
        </div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Gear<Range> label="Check range" value={range} onChange={setRange} options={RANGES.map((r) => ({ v: r, label: `1 to 10 to the ${r}`, face: <span>10<sup>{r}</sup></span> }))} />
          <Pad label="Check every start in the range" onPress={runCheck} disabled={!!check && check.done < check.upto}>✓…</Pad>
        </div>
        {check && (
          <div className="scr lcd" style={{ marginTop: 10 }} aria-live="polite">
            <span>{check.done.toLocaleString('en')}/{check.upto.toLocaleString('en')} → 1</span>
            <span className="dim">⇣max {check.longest[0].toLocaleString('en')}·{check.longest[1]}</span>
          </div>
        )}
      </div>
    </div>
  );
}
