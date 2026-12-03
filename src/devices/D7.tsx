import { useMemo, useRef, useState } from 'react';
import { Screen, Pad, Lever, Gear, Knob, useDetents } from '../hw';
import { orbitCam, type V } from '../math/cam';
import { fibre, to3, bases, pairs, type Base } from '../math/hopf';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { REDUCED } from '../core/ticker';

type Rings = 1 | 3 | 5;
const SEG = 96;
const hue = (b: Base) => `hsl(${((b.lo / (2 * Math.PI)) * 360 + 360) % 360},70%,${b.la === 90 ? 95 : b.la === -90 ? 60 : 62 + b.la / 6}%)`;

/** ⑦ Ring chain. Every point of a ball's surface becomes a circle in space, and every two circles link exactly once. */
export default function D7() {
  const [rings, setRings] = useState<Rings>(1);
  const [per, setPer] = useState(8);
  const [poles, setPoles] = useState(false);
  const [flow, setFlow] = useState(!REDUCED);
  const [pick, setPick] = useState<number | null>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const st = useRef({ phi: 0.6, yaw: 0.6, pitch: 0.35, drag: null as null | { x: number; y: number; moved: number } });
  const B = useMemo(() => bases(rings, per, poles), [rings, per, poles]);
  const F = useMemo(() => B.map((b) => Array.from({ length: SEG }, (_, i) => fibre(b, (2 * Math.PI * i) / SEG))), [B]);
  const proj = useRef<[number, number][][]>([]);
  useHandle(() => ({ rings, per, poles, pick, phi: st.current.phi }), (s) => { const o = s as { rings: Rings; per: number; poles: boolean; pick: number | null; phi: number }; setRings(o.rings); setPer(o.per); setPoles(o.poles); setPick(o.pick); st.current.phi = o.phi; }, cv);
  const turnPer = useDetents(() => 30, (d) => setPer((v) => { const n = Math.max(2, Math.min(16, v + d)); if (n !== v) buzz(5); return n; }));

  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    const s = st.current;
    if (flow) s.phi += dt * 0.25;
    const C = orbitCam([0, 0, 0], 7, s.yaw, s.pitch, W, H, 1.1);
    c.clearRect(0, 0, W, H);
    const P: [number, number][][] = [];
    // draw far rings first
    const order = F.map((f, i) => { const pts = f.map((q) => { const v = to3(q, s.phi); return v && Math.hypot(...v) < 12 ? C.p([v[0], v[2], v[1]] as V) : null; }); const z = pts.reduce((a, p) => a + (p ? p[2] : 0), 0) / SEG; return { i, pts, z }; }).sort((a, b) => b.z - a.z);
    for (const { i, pts } of order) {
      const on = pick == null || pick === i;
      c.strokeStyle = hue(B[i]); c.globalAlpha = on ? 1 : 0.18; c.lineWidth = (pick === i ? 3.4 : 2) * d; c.lineJoin = 'round';
      c.beginPath(); let pen = false;
      for (let j = 0; j <= SEG; j++) { const p = pts[j % SEG]; if (!p) { pen = false; continue; } pen ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); pen = true; }
      c.stroke(); P[i] = pts.filter(Boolean).map((p) => [p![0], p![1]]);
    }
    c.globalAlpha = 1; proj.current = P;
    // inset: the ball the circles come from, with one dot per circle
    const r = W * 0.13, cx = W - r - 10 * d, cy = r + 10 * d;
    c.fillStyle = 'rgba(236,232,224,.06)'; c.strokeStyle = 'rgba(236,232,224,.3)'; c.lineWidth = 1 * d; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(cx, cy, r, r * Math.sin(0.35), 0, 0, 7); c.stroke();
    const T = 0.35;
    B.forEach((b, i) => { const x = cx + r * b.a, y = cy - r * (b.c * Math.cos(T) - b.b * Math.sin(T)); c.fillStyle = hue(b); c.globalAlpha = pick == null || pick === i ? 1 : 0.25; c.beginPath(); c.arc(x, y, (pick === i ? 4 : 2.4) * d, 0, 7); c.fill(); });
    c.globalAlpha = 1;
  };

  const onPointer = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => { st.current.drag = { x: e.clientX, y: e.clientY, moved: 0 }; e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => { const g = st.current.drag; if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.moved += Math.abs(dx) + Math.abs(dy); st.current.yaw -= dx * 0.01; st.current.pitch = Math.max(-1.4, Math.min(1.4, st.current.pitch + dy * 0.008)); g.x = e.clientX; g.y = e.clientY; },
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = st.current.drag; st.current.drag = null; if (!g || g.moved > 8) return;
      const r = e.currentTarget.getBoundingClientRect(), dpr = e.currentTarget.width / r.width, sx = (e.clientX - r.left) * dpr, sy = (e.clientY - r.top) * dpr;
      let best = -1, bd = 22 * dpr; proj.current.forEach((pts, i) => pts?.forEach(([x, y]) => { const dd = Math.hypot(x - sx, y - sy); if (dd < bd) { bd = dd; best = i; } }));
      setPick((p) => (best < 0 || p === best ? null : best)); buzz(8);
    },
    onPointerCancel: () => { st.current.drag = null; },
  };

  const n = B.length;
  return (
    <div className="split">
      <div>
        <Screen label={`${n} circles, every pair linked once: ${pairs(n)} links`} draw={draw} canvasRef={cv} onPointer={onPointer as never} style={{ touchAction: 'none' }} />
        <div className="scr lcd" style={{ marginTop: 12 }}>
          <span>◯ <span className="on">{n}</span></span>
          <span>⛓ {pairs(n)}</span>
          <span className="dim">{pick == null ? '·' : `${B[pick].la}°`}</span>
        </div>
      </div>
      <div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Knob label="Turn through the fourth dimension" angle={((st.current.phi * 180) / Math.PI) % 360} onTurn={(dg) => { st.current.phi += (dg * Math.PI) / 180; }} keyStep={15} size={112} finish="navy"><span className="kl">4D</span></Knob>
          <Knob label="Circles per ring" angle={-135 + ((per - 2) / 14) * 270} arc={(per - 2) / 14} onTurn={turnPer} keyStep={30} size={96} valueText={`${per} per ring`}><span className="kl">{per}</span></Knob>
          <Lever label="Flow" on={flow} onToggle={setFlow} caption="∿" />
        </div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Gear<Rings> label="Rings of base points" value={rings} onChange={(v) => { setRings(v); setPick(null); }} options={[{ v: 1, label: 'One ring', face: '1' }, { v: 3, label: 'Three rings', face: '3' }, { v: 5, label: 'Five rings', face: '5' }]} />
          <Pad label="Add the two poles" on={poles} onPress={() => { setPoles((v) => !v); setPick(null); }}>⊕</Pad>
          <Pad label="Clear the pick" disabled={pick == null} onPress={() => setPick(null)}>◌</Pad>
        </div>
      </div>
    </div>
  );
}
