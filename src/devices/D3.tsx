import { useRef, useState } from 'react';
import { Screen, Knob, useDetents, Pad, Gear, Lever } from '../hw';
import { point, strobe, distinct, crossings, QUARTER } from '../math/lissajous';
import { dr, family } from '../math/dr';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { tone } from '../core/sound';
import { REDUCED } from '../core/ticker';

type Show = 'smooth' | 'snap' | 'both';
const famCol = (k: number) => { const f = family(dr(k)); return f === 'hum' ? '#f08a52' : f === 'still' ? '#ece8e0' : '#76aef0'; };

/** ③ Lissajous jukebox: a grid of a:b dances; tap one to study it. 9 snapshots per loop see only the digital roots. */
export default function D3() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [grid, setGrid] = useState<6 | 9>(6);
  const [focus, setFocus] = useState(true);
  const [show, setShow] = useState<Show>('both');
  const [drift, setDrift] = useState(false);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const ph = useRef({ v: QUARTER, run: 0 });
  useHandle(() => ({ a, b, grid, focus, show, drift }), (s) => { const v = s as { a: number; b: number; grid: 6 | 9; focus: boolean; show: Show; drift: boolean }; setA(v.a); setB(v.b); setGrid(v.grid); setFocus(v.focus); setShow(v.show); setDrift(v.drift); }, cv);
  const ta = useDetents(() => 28, (d) => setA((v) => { const n = Math.max(1, Math.min(18, v + d)); if (n !== v) buzz(5); return n; }));
  const tb = useDetents(() => 28, (d) => setB((v) => { const n = Math.max(1, Math.min(18, v + d)); if (n !== v) buzz(5); return n; }));

  const curve = (c: CanvasRenderingContext2D, A: number, B: number, phase: number, x0: number, y0: number, s: number, lw: number, col: string, samples: number) => {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
    for (let i = 0; i <= samples; i++) { const [x, y] = point(A, B, phase, (i / samples) * 2 * Math.PI); const X = x0 + x * s, Y = y0 - y * s; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    c.stroke();
  };
  const snaps = (c: CanvasRenderingContext2D, A: number, B: number, phase: number, x0: number, y0: number, s: number, d: number, big: boolean) => {
    const P = strobe(A, B, phase).map(([x, y]) => [x0 + x * s, y0 - y * s]);
    c.strokeStyle = '#f2ce00'; c.lineWidth = (big ? 2 : 1.2) * d; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke();
    c.fillStyle = '#f2ce00'; for (const [x, y] of P) { c.beginPath(); c.arc(x, y, (big ? 4.5 : 2) * d, 0, 7); c.fill(); }
  };
  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    if (drift && !REDUCED) ph.current.v += dt * 0.15;
    const phase = drift ? ph.current.v : QUARTER;
    c.clearRect(0, 0, W, H);
    if (focus) {
      const s = W * 0.42;
      if (show !== 'snap') curve(c, a, b, phase, W / 2, H / 2, s, 2 * d, famCol(a), 600);
      if (show !== 'smooth') snaps(c, a, b, phase, W / 2, H / 2, s, d, true);
      return;
    }
    const n = grid, cell = W / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const A = i + 1, B = n - j, x0 = cell * (i + 0.5), y0 = cell * (j + 0.5), s = cell * 0.36;
      if (A === a && B === b) { c.fillStyle = 'rgba(242,206,0,.14)'; c.fillRect(cell * i + 1, cell * j + 1, cell - 2, cell - 2); }
      if (show !== 'snap') curve(c, A, B, phase, x0, y0, s, 1.1 * d, show === 'both' ? 'rgba(118,174,240,.55)' : famCol(A), 120);
      if (show !== 'smooth') snaps(c, A, B, phase, x0, y0, s, d, false);
    }
  };
  const tapGrid = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (focus) return;
    const r = e.currentTarget.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left) / r.width) * grid), j = Math.floor(((e.clientY - r.top) / r.height) * grid);
    setA(i + 1); setB(grid - j); setFocus(true); buzz(8); hear(i + 1, grid - j);
  };
  const hear = (A: number, B: number) => { const m = Math.max(A, B), base = 196 * Math.max(1, 4 / m); tone(base * A, 0.9, 0.035); tone(base * B, 0.9, 0.035); };
  const cr = crossings(a, b), pts = distinct(strobe(a, b, drift ? ph.current.v : QUARTER));
  return (
    <div className="split">
      <div>
        <Screen label={focus ? `Dance ${a} to ${b}` : `Grid of ${grid} by ${grid} dances`} draw={draw} canvasRef={cv} maxDpr={2} onPointer={{ onPointerDown: tapGrid as never }} />
        <div className="scr lcd" style={{ marginTop: 12 }}>
          <span><span style={{ color: famCol(a) }}>{a}</span>:<span style={{ color: famCol(b) }}>{b}</span></span>
          <span className="dim">dr {dr(a)}:{dr(b)}</span>
          <span>✕ {cr ?? '·'}</span>
          <span className="on">⁘ {pts}</span>
        </div>
      </div>
      <div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Knob label="Across: a" angle={-135 + ((a - 1) / 17) * 270} arc={(a - 1) / 17} onTurn={ta} keyStep={28} size={96} valueText={`a ${a}`}><span className="kl">a</span></Knob>
          <Pad label="Hear a:b" round size={56} onPress={() => hear(a, b)}>♪</Pad>
          <Knob label="Up: b" angle={-135 + ((b - 1) / 17) * 270} arc={(b - 1) / 17} onTurn={tb} keyStep={28} size={96} valueText={`b ${b}`}><span className="kl">b</span></Knob>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Pad label="Mirror: a becomes 9 − a" disabled={a >= 9} onPress={() => setA((v) => 9 - v)}>9−a</Pad>
          <Pad label="Add 9 to a" disabled={a > 9} onPress={() => setA((v) => v + 9)}>+9</Pad>
          <Pad label="Double both" disabled={a > 9 || b > 9} onPress={() => { setA((v) => v * 2); setB((v) => v * 2); }}>×2</Pad>
          <Pad label={focus ? 'Show the grid' : 'Show one dance'} on={!focus} onPress={() => setFocus((v) => !v)}>{focus ? '▦' : '◻'}</Pad>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Gear<Show> label="Show" value={show} onChange={setShow} options={[{ v: 'smooth', label: 'Smooth', face: '∿' }, { v: 'snap', label: '9 snapshots', face: '⁘' }, { v: 'both', label: 'Both', face: '∿⁘' }]} />
          {!focus && <Gear<6 | 9> label="Grid size" value={grid} onChange={setGrid} options={[{ v: 6, label: '6 by 6', face: '6' }, { v: 9, label: '9 by 9', face: '9' }]} />}
          <Lever label="Detuned by a hair" on={drift} onToggle={setDrift} horizontal caption="≈" />
        </div>
      </div>
    </div>
  );
}
