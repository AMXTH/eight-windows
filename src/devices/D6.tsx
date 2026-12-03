import { useRef, useState } from 'react';
import { Screen, Pad, Lever, Gear } from '../hw';
import { orbitCam, norm, sub, cross, dot, type V } from '../math/cam';
import { toQ, height, invert } from '../math/sphere';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { REDUCED } from '../core/ticker';

type Shapes = { circ: boolean; line: boolean; grid: boolean; nine: boolean };
type Jump = 1 | 2 | 4;
const N: V = [0, 0, 1];

/** ⑥ Snow globe. A ball sits on the floor; a line from its top through any floor point P meets the ball at Q. Walk P away and Q climbs to the top: all of infinity lands on one point. */
export default function D6() {
  const [P, setP] = useState<[number, number]>([1.6, 0.9]);
  const [sh, setSh] = useState<Shapes>({ circ: true, line: false, grid: false, nine: false });
  const [k, setK] = useState<Jump>(1);
  const [spin, setSpin] = useState(!REDUCED);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const cam = useRef({ yaw: -1.05, pitch: 0.42, dist: 5.2 });
  const walk = useRef<{ f: (e: number) => void; k: number; dur: number } | null>(null);
  const pr = useRef(P); pr.current = P;
  useHandle(() => ({ P, sh, k, cam: { ...cam.current } }), (s) => { const o = s as { P: [number, number]; sh: Shapes; k: Jump; cam: typeof cam.current }; setP(o.P); setSh(o.sh); setK(o.k); cam.current = o.cam; }, cv);

  const walkTo = (t: [number, number], dur: number) => {
    const a = pr.current, ra = Math.hypot(...a) || 1e-3, rb = Math.hypot(...t) || 1e-3; const aa = Math.atan2(a[1], a[0]); let ab = Math.atan2(t[1], t[0]);
    if (ab - aa > Math.PI) ab -= 2 * Math.PI; if (aa - ab > Math.PI) ab += 2 * Math.PI;
    walk.current = { k: REDUCED ? 0.999 : 0, dur, f: (e) => { const r = Math.exp(Math.log(ra) + (Math.log(rb) - Math.log(ra)) * e), an = aa + (ab - aa) * e; const v: [number, number] = [r * Math.cos(an), r * Math.sin(an)]; pr.current = v; setP(v); } };
    buzz(10);
  };
  const camera = (W: number, H: number) => orbitCam([0, 0, 0.35], cam.current.dist, cam.current.yaw, cam.current.pitch, W, H, 1.1);

  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    if (walk.current) { const w = walk.current; w.k = Math.min(1, w.k + dt / w.dur); const e = w.k < 0.5 ? 2 * w.k * w.k : 1 - (-2 * w.k + 2) ** 2 / 2; w.f(e); if (w.k >= 1) walk.current = null; }
    if (spin && !drag.current) cam.current.yaw += dt * 0.12;
    const C = camera(W, H), Pp = pr.current;
    c.clearRect(0, 0, W, H);
    const line = (pts: V[], col: string, lw: number) => { c.strokeStyle = col; c.lineWidth = lw * d; c.beginPath(); let on = false; for (const q of pts) { const p = C.p(q); if (!p) { on = false; continue; } on ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); on = true; } c.stroke(); };
    // floor grid
    for (let g = -4; g <= 4; g++) { line([[g, -4, 0], [g, 4, 0]], 'rgba(236,232,224,.07)', 1); line([[-4, g, 0], [4, g, 0]], 'rgba(236,232,224,.07)', 1); }
    // shapes on the floor and on the ball
    const shapes: { pts: [number, number][]; col: string; lw: number }[] = [];
    if (sh.circ) shapes.push({ pts: Array.from({ length: 121 }, (_, i) => [Math.cos((i / 120) * 2 * Math.PI), Math.sin((i / 120) * 2 * Math.PI)]), col: '#76aef0', lw: 1.6 });
    if (sh.line) shapes.push({ pts: Array.from({ length: 801 }, (_, j) => [Math.sinh((j - 400) / 60), 0.6]), col: '#f08a52', lw: 1.6 });
    if (sh.grid) for (let g = -3; g <= 3; g++) { shapes.push({ pts: Array.from({ length: 401 }, (_, j) => [g * 0.5, Math.sinh((j - 200) / 40)]), col: 'rgba(236,232,224,.5)', lw: 1 }); shapes.push({ pts: Array.from({ length: 401 }, (_, j) => [Math.sinh((j - 200) / 40), g * 0.5]), col: 'rgba(236,232,224,.5)', lw: 1 }); }
    if (sh.nine) { const st: [number, number][] = []; for (let m = 0; m < 9; m++) { const A = (2 * Math.PI * ((m * k) % 9)) / 9, B = (2 * Math.PI * (((m + 1) * k) % 9)) / 9; for (let u = 0; u <= 20; u++) { const f = u / 20; st.push([Math.cos(A) * (1 - f) + Math.cos(B) * f, Math.sin(A) * (1 - f) + Math.sin(B) * f]); } } shapes.push({ pts: st, col: '#f2ce00', lw: 1.6 }); }
    for (const s of shapes) line(s.pts.filter(([x, y]) => Math.abs(x) < 4.2 && Math.abs(y) < 4.2).map(([x, y]) => [x, y, 0]), s.col, s.lw);
    // the ball: a glassy disc around its projected centre
    const bc = C.p([0, 0, 0.5]);
    if (bc) {
      const R = (C.F * 0.5) / bc[2], gr = c.createRadialGradient(bc[0] - R * 0.35, bc[1] - R * 0.4, R * 0.1, bc[0], bc[1], R);
      gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.7, 'rgba(118,174,240,.08)'); gr.addColorStop(1, 'rgba(118,174,240,.25)');
      c.fillStyle = gr; c.beginPath(); c.arc(bc[0], bc[1], R, 0, 7); c.fill(); c.strokeStyle = 'rgba(236,232,224,.35)'; c.lineWidth = 1 * d; c.stroke();
    }
    for (const s of shapes) line(s.pts.map(([x, y]) => toQ(x, y)), s.col, s.lw + 0.6);
    if (sh.nine) for (let i = 0; i < 9; i++) { const A = (2 * Math.PI * i) / 9; for (const q of [toQ(Math.cos(A), Math.sin(A)), [Math.cos(A), Math.sin(A), 0] as V]) { const p = C.p(q); if (p) { c.fillStyle = '#f2ce00'; c.beginPath(); c.arc(p[0], p[1], 3 * d, 0, 7); c.fill(); } } }
    // N, P, Q and the line through them
    const Q = toQ(Pp[0], Pp[1]), far = Math.hypot(...Pp) > 4.5, Pv: V = far ? [(Pp[0] / Math.hypot(...Pp)) * 4.5, (Pp[1] / Math.hypot(...Pp)) * 4.5, 0] : [Pp[0], Pp[1], 0];
    c.setLineDash([4 * d, 4 * d]); line([N, Pv], 'rgba(242,206,0,.7)', 1.2); c.setLineDash([]);
    const dotAt = (q: V, col: string, r: number, glow = false) => { const p = C.p(q); if (!p) return; c.fillStyle = col; if (glow) { c.shadowColor = col; c.shadowBlur = 12 * d; } c.beginPath(); c.arc(p[0], p[1], r * d, 0, 7); c.fill(); c.shadowBlur = 0; };
    dotAt(N, Math.hypot(...Pp) > 1e3 ? '#f2ce00' : '#ece8e0', Math.hypot(...Pp) > 1e3 ? 7 : 4, Math.hypot(...Pp) > 1e3);
    if (!far) dotAt(Pv, '#f08a52', 8, true);
    dotAt(Q, '#ffffff', 6, true);
  };

  // drag P (if you grab it) or the view
  const drag = useRef<{ mode: 'P' | 'view'; x: number; y: number } | null>(null);
  const floorAt = (sx: number, sy: number, W: number, H: number): [number, number] | null => {
    const C = camera(W, H), f = norm(sub([0, 0, 0.35], C.pos)), r = norm(cross(f, [0, 0, 1])), u = cross(r, f);
    const dir: V = [f[0] + ((sx - W / 2) / C.F) * r[0] - ((sy - H / 2) / C.F) * u[0], f[1] + ((sx - W / 2) / C.F) * r[1] - ((sy - H / 2) / C.F) * u[1], f[2] + ((sx - W / 2) / C.F) * r[2] - ((sy - H / 2) / C.F) * u[2]];
    if (dir[2] > -1e-3) return null; const t = -C.pos[2] / dir[2]; void dot; return [C.pos[0] + t * dir[0], C.pos[1] + t * dir[1]];
  };
  const onPointer = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const r = e.currentTarget.getBoundingClientRect(), C = camera(r.width, r.height), sx = e.clientX - r.left, sy = e.clientY - r.top;
      const near = (q: V) => { const p = C.p(q); return p && Math.hypot(p[0] - sx, p[1] - sy) < 30; };
      drag.current = { mode: near([pr.current[0], pr.current[1], 0]) || near(toQ(...pr.current)) ? 'P' : 'view', x: e.clientX, y: e.clientY };
      walk.current = null; e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const g = drag.current; if (!g) return; const r = e.currentTarget.getBoundingClientRect();
      if (g.mode === 'P') { const f = floorAt(e.clientX - r.left, e.clientY - r.top, r.width, r.height); if (f && Math.hypot(...f) < 60) { pr.current = f; setP(f); } }
      else { cam.current.yaw -= (e.clientX - g.x) * 0.01; cam.current.pitch = Math.max(0.05, Math.min(1.45, cam.current.pitch + (e.clientY - g.y) * 0.008)); g.x = e.clientX; g.y = e.clientY; }
    },
    onPointerUp: () => { drag.current = null; }, onPointerCancel: () => { drag.current = null; },
  };

  const r = Math.hypot(...P), inf = r > 1e3;
  const toggle = (key: keyof Shapes) => setSh((s) => ({ ...s, [key]: !s[key] }));
  return (
    <div className="split">
      <div>
        <Screen label={`P at distance ${r.toFixed(2)}; Q at height ${height(r).toFixed(4)}`} draw={draw} canvasRef={cv} onPointer={onPointer as never} style={{ touchAction: 'none' }} />
        <div className="scr lcd" style={{ marginTop: 12 }}>
          <span><span className="h">P</span> {r < 1e4 ? r.toFixed(2) : r.toExponential(1)}</span>
          <span><span className="on">Q</span>↑ {height(r).toFixed(r > 100 ? 6 : 3)}</span>
          <span className={`lamp ${inf ? 'on' : ''}`} aria-label={inf ? 'At infinity' : 'Not at infinity'} title="∞" />
          <span>∞</span>
        </div>
      </div>
      <div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Pad label="Walk P away to infinity" tone="unit" round size={64} onPress={() => { const u = r || 1; walkTo([(P[0] / u) * 1e6, (P[1] / u) * 1e6], 6); }}>→∞</Pad>
          <Pad label="Swap inside and outside, 1 over z" tone="hum" round size={64} onPress={() => walkTo(invert(P[0], P[1]), 2)}>1/z</Pad>
          <Pad label="Bring P home" onPress={() => walkTo([1.6, 0.9], 2)}>⌂</Pad>
          <Lever label="Spin" on={spin} onToggle={setSpin} horizontal caption="⟳" />
        </div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Pad label="Circle" on={sh.circ} onPress={() => toggle('circ')}>◯</Pad>
          <Pad label="Straight line" on={sh.line} onPress={() => toggle('line')}>╱</Pad>
          <Pad label="Grid" on={sh.grid} onPress={() => toggle('grid')}>▦</Pad>
          <Pad label="Nine points joined" on={sh.nine} onPress={() => toggle('nine')}>✶</Pad>
          {sh.nine && <Gear<Jump> label="Jump" value={k} onChange={setK} options={[{ v: 1, label: 'Jump 1', face: '1' }, { v: 2, label: 'Jump 2', face: '2' }, { v: 4, label: 'Jump 4', face: '4' }]} />}
        </div>
      </div>
    </div>
  );
}
