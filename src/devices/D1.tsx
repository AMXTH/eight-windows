import { useRef, useState, useEffect } from 'react';
import { Screen, Knob, useDetents, NineClock, Pad, Lever } from '../hw';
import { polygon, ARCHIMEDES } from '../math/pi';
import { dr } from '../math/dr';
import { useHandle } from '../shell/device';
import { digit } from '../core/sound';
import { buzz } from '../core/haptics';

const STEPS = 10; // 6 → 6144, 7 → 7168

/** ① π squeezer: each knob click doubles the sides. Only the digits both perimeters share are lit. */
export default function D1() {
  const [start, setStart] = useState<6 | 7>(6);
  const [k, setK] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [walk, setWalk] = useState(false);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const n = start * 2 ** k;
  const p = polygon(n);
  useHandle(() => ({ start, k, zoom }), (s) => { const v = s as { start: 6 | 7; k: number; zoom: boolean }; setStart(v.start); setK(v.k); setZoom(v.zoom); }, cv);
  const step = (d: 1 | -1) => setK((v) => { const nv = Math.max(0, Math.min(STEPS, v + d)); if (nv !== v) { buzz(8); digit(dr(start * 2 ** nv)); } return nv; });
  const turn = useDetents(() => 34, step);
  useEffect(() => { if (!walk) return; if (start !== 6) setStart(6); const t = setInterval(() => setK((v) => { if (v >= 4) { setWalk(false); return 4; } digit(dr(6 * 2 ** (v + 1))); return v + 1; }), 700); return () => clearInterval(t); }, [walk]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Magnifier zoom: enough that the gap at the top corner is about a fifth of the screen. */
  const Z = Math.max(1, Math.min(1e8, (n * n) / (Math.PI * Math.PI) * 0.8));
  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number) => {
    c.clearRect(0, 0, W, H);
    const R = W * 0.4, cx = W / 2, cy = H / 2;
    c.lineWidth = 1.8 * d; c.lineJoin = 'round';
    if (!zoom) {
      const poly = (r: number, col: string) => { c.strokeStyle = col; c.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * Math.PI - Math.PI / 2; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); };
      poly(R / Math.cos(Math.PI / n), '#f08a52');
      c.strokeStyle = '#ece8e0'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      poly(R, '#76aef0');
      c.fillStyle = '#ece8e0'; c.font = `500 ${W * 0.1}px 'IBM Plex Mono', monospace`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), cx, cy);
      return;
    }
    // Zoomed on the top corner, measured from the circle's top point with cancellation-free formulas.
    const top = H * 0.32, span = Math.min(Math.PI, (1.3 * W) / (Z * R));
    const P = (r: number, t: number, lift: number): [number, number] => [cx + Z * r * Math.sin(t), top + Z * (2 * r * Math.sin(t / 2) ** 2 - lift)];
    const lift = (R * 2 * Math.sin(Math.PI / (2 * n)) ** 2) / Math.cos(Math.PI / n), Ro = R / Math.cos(Math.PI / n);
    c.strokeStyle = '#ece8e0'; c.beginPath();
    for (let i = 0; i <= 240; i++) { const [x, y] = P(R, -span + (2 * span * i) / 240, 0); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke();
    const m = Math.ceil(span / ((2 * Math.PI) / n)) + 1;
    for (const [r, l, col] of [[R, 0, '#76aef0'], [Ro, lift, '#f08a52']] as const) {
      c.strokeStyle = col; c.beginPath();
      for (let i = -m; i <= m; i++) { const [x, y] = P(r, (2 * Math.PI * i) / n, l); i > -m ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
    c.fillStyle = '#a3a6ad'; c.font = `500 ${12 * d}px 'IBM Plex Mono', monospace`; c.textAlign = 'left';
    c.fillText(`× ${Z < 1e4 ? Math.round(Z).toLocaleString('en') : Z.toExponential(1)}`, 12 * d, H - 12 * d);
  };

  const row = (v: number, cls: string, mark: string) => {
    const s = v.toFixed(10), sh = Math.min(p.shared.length, s.length);
    return <div><span className={cls}>{mark}</span> <span className="on">{s.slice(0, sh)}</span><span className="dim">{s.slice(sh)}</span></div>;
  };
  const archi = start === 6 && k === 4;
  return (
    <div className="split">
      <div>
        <Screen label={`Circle squeezed between ${n}-sided polygons`} draw={draw} animate={false} deps={[n, zoom]} canvasRef={cv} />
        <div className="scr lcd" style={{ marginTop: 12, display: 'block' }} aria-live="polite" aria-label={`Inside ${p.inside.toFixed(10)}, outside ${p.outside.toFixed(10)}, ${p.agree} digits certain`}>
          {row(p.inside, 'u', '▢')}{row(p.outside, 'h', '▢')}
          {archi && <div style={{ fontSize: 13, opacity: 0.85 }}><span className="dim">A</span> {ARCHIMEDES.low.toFixed(10)} · {ARCHIMEDES.high.toFixed(10)}</div>}
        </div>
      </div>
      <div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <div style={{ display: 'grid', gap: 10 }}>
            <Pad label="Start at 6 sides" on={start === 6} onPress={() => { setStart(6); setK(0); }}>⬡6</Pad>
            <Pad label="Start at 7 sides" on={start === 7} onPress={() => { setStart(7); setK(0); }}>7</Pad>
          </div>
          <Knob label="Double the sides" angle={-135 + (k / STEPS) * 270} arc={k / STEPS} onTurn={turn} keyStep={34} size={128} valueText={`${n} sides`} />
          <NineClock lit={dr(n)} label="Digital root of the side count" />
        </div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Pad label="Archimedes' walk, 6 to 96" on={walk || archi} onPress={() => { setK(0); setWalk(true); }}>A</Pad>
          <span className="cap-s">{p.agree} ✓</span>
          <Lever label="Magnify one edge" on={zoom} onToggle={setZoom} horizontal caption="⌕" />
        </div>
      </div>
    </div>
  );
}
