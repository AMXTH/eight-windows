import { useEffect, useRef, useState } from 'react';
import { Screen, Pad, NineClock, Lever } from '../hw';
import { period, escape, orbit, NINTHS } from '../math/mandel';
import { dr } from '../math/dr';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { digit } from '../core/sound';
import { REDUCED } from '../core/ticker';

type View = { cx: number; cy: number; span: number };
const HOME: View = { cx: -0.6, cy: 0, span: 3.1 };
const PER = ['#3a4050', '#ece8e0', '#76aef0', '#f08a52', '#9fd68a', '#b48ee6', '#f2ce00', '#5fc7c0', '#e58fb3', '#ffffff'];
const perCol = (p: number) => (p <= 0 ? '#3a4050' : p === 9 ? '#f2ce00' : PER[((p - 1) % 8) + 1]);
const rgb = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** ⑤ Loop scope. Tap the set: a dot hops and settles into a loop. Bulbs touching the heart at p/9 loop in 9, except 3/9 and 6/9. */
export default function D5() {
  const [v, setV] = useState<View>(HOME);
  const [per, setPer] = useState(false);
  const [pick, setPick] = useState<{ x: number; y: number; p: number } | null>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const job = useRef({ key: '', img: null as ImageData | null, y: 0, stage: 0, W: 0, H: 0 });
  const fly = useRef<{ from: View; to: View; k: number } | null>(null);
  const vr = useRef(v); vr.current = v;
  useHandle(() => ({ v, per, pick }), (s) => { const o = s as { v: View; per: boolean; pick: typeof pick }; setV(o.v); setPer(o.per); setPick(o.pick); }, cv);

  const N = Math.round(Math.min(3000, 160 + 90 * Math.max(0, Math.log2(3 / v.span))));
  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    const f = fly.current;
    if (f) { f.k = Math.min(1, f.k + dt / 1.4); const e = f.k < 0.5 ? 2 * f.k * f.k : 1 - (-2 * f.k + 2) ** 2 / 2, ls = Math.log(f.from.span) + (Math.log(f.to.span) - Math.log(f.from.span)) * e;
      const nv = { cx: f.from.cx + (f.to.cx - f.from.cx) * e, cy: f.from.cy + (f.to.cy - f.from.cy) * e, span: Math.exp(ls) }; vr.current = nv; if (f.k >= 1) { fly.current = null; setV(f.to); } }
    const V = vr.current, j = job.current, key = `${W}x${H}:${V.cx}:${V.cy}:${V.span}:${per}:${f ? 1 : 0}`;
    if (j.key !== key) { j.key = key; j.y = 0; j.stage = 0; j.W = W; j.H = H; if (!j.img || j.img.width !== W || j.img.height !== H) j.img = c.createImageData(W, H); }
    const img = j.img!, D = img.data, sc = V.span / W, t0 = performance.now(), budget = 12;
    const it = f ? Math.min(N, 250) : N;
    // in flight: one whole coarse pass per frame; at rest: coarse, then fine rows as time allows
    while (j.stage < 2 && (f || performance.now() - t0 < budget)) {
      const st = j.stage === 0 ? (f ? 6 : 4) : 1;
      for (let x = 0; x < W; x += st) {
        if (j.stage === 1 && j.y % 4 === 0 && x % 4 === 0) continue;
        const re = V.cx + (x - W / 2) * sc, im = V.cy - (j.y - H / 2) * sc, e = escape(re, im, it);
        let r: number, g: number, b: number;
        if (e < 0) { if (per && j.stage === 1) { [r, g, b] = rgb(perCol(period(re, im, Math.min(it, 1200)))); } else { r = 8; g = 11; b = 20; } }
        else { const t = Math.sqrt(e / it), u = 0.5 + 0.5 * Math.cos(3 + e * 0.12); r = 20 + 60 * t + 40 * u * t; g = 40 + 110 * t; b = 80 + 160 * t; }
        for (let yy = 0; yy < st && j.y + yy < H; yy++) for (let xx = 0; xx < st && x + xx < W; xx++) { const k = ((j.y + yy) * W + x + xx) * 4; D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 255; }
      }
      j.y += j.stage === 0 ? st : 1;
      if (j.y >= H) { j.y = 0; j.stage = f ? 2 : j.stage + 1; }
    }
    c.putImageData(img, 0, 0);
    if (pick) {
      const o = orbit(pick.x, pick.y, 400), P = (a: number, b: number) => [W / 2 + (a - V.cx) / sc, H / 2 - (b - V.cy) / sc];
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1 * d; c.beginPath(); o.forEach(([a, b], i) => { const [x, y] = P(a, b); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      c.fillStyle = perCol(pick.p); o.slice(-Math.max(1, pick.p > 0 ? pick.p : 1)).forEach(([a, b]) => { const [x, y] = P(a, b); c.beginPath(); c.arc(x, y, 4 * d, 0, 7); c.fill(); });
      const [px, py] = P(pick.x, pick.y); c.strokeStyle = '#f2ce00'; c.lineWidth = 2 * d; c.beginPath(); c.arc(px, py, 7 * d, 0, 7); c.stroke();
    }
  };

  const at = (W: number, H: number, sx: number, sy: number, V = vr.current) => { const sc = V.span / W; return [V.cx + (sx - W / 2) * sc, V.cy - (sy - H / 2) * sc]; };
  const choose = (x: number, y: number) => { const p = period(x, y, 4000); setPick({ x, y, p }); buzz(p > 0 ? 12 : 4); if (p > 0) digit(dr(p)); };
  const goNinth = (k: number) => { const [x, y] = NINTHS[k]; fly.current = { from: vr.current, to: { cx: x, cy: y, span: k % 3 === 0 ? 0.6 : 0.09 }, k: REDUCED ? 1 : 0 }; choose(x, y); };

  // gestures: drag pans, pinch / wheel zooms, double tap zooms in, tap picks
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const g = useRef({ moved: 0, lastTap: 0, dist: 0 });
  useEffect(() => { const el = cv.current; if (!el) return; const stop = (e: TouchEvent) => e.preventDefault(); el.addEventListener('touchmove', stop, { passive: false }); return () => el.removeEventListener('touchmove', stop); }, []);
  const rect = () => cv.current!.getBoundingClientRect();
  const zoomAt = (sx: number, sy: number, k: number) => { const r = rect(), V = vr.current, [x, y] = at(r.width, r.height, sx, sy); setV({ cx: x + (V.cx - x) * k, cy: y + (V.cy - y) * k, span: Math.max(1e-12, Math.min(4, V.span * k)) }); };
  const onPointer = {
    onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); g.current.moved = 0; if (pts.current.size === 2) { const [a, b] = [...pts.current.values()]; g.current.dist = Math.hypot(a.x - b.x, a.y - b.y); } },
    onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const p = pts.current.get(e.pointerId); if (!p) return; const r = rect();
      if (pts.current.size === 1) { const dx = e.clientX - p.x, dy = e.clientY - p.y; g.current.moved += Math.abs(dx) + Math.abs(dy); if (g.current.moved > 6) { const V = vr.current, sc = V.span / r.width; setV({ ...V, cx: V.cx - dx * sc, cy: V.cy + dy * sc }); } }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.current.size === 2) { const [a, b] = [...pts.current.values()], dd = Math.hypot(a.x - b.x, a.y - b.y); if (g.current.dist) zoomAt((a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top, g.current.dist / dd); g.current.dist = dd; g.current.moved = 99; }
    },
    onPointerUp: (e: React.PointerEvent<HTMLCanvasElement>) => {
      const had = pts.current.size; pts.current.delete(e.pointerId); if (had > 1 || g.current.moved > 6) return;
      const r = rect(), sx = e.clientX - r.left, sy = e.clientY - r.top, now = performance.now();
      if (now - g.current.lastTap < 300) { zoomAt(sx, sy, 0.4); g.current.lastTap = 0; return; }
      g.current.lastTap = now; const [x, y] = at(r.width, r.height, sx, sy); choose(x, y);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLCanvasElement>) => { pts.current.delete(e.pointerId); },
    onWheel: (e: React.WheelEvent<HTMLCanvasElement>) => { const r = rect(); zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY > 0 ? 1.25 : 0.8); },
  };

  const pp = pick?.p ?? 0;
  return (
    <div className="split">
      <div>
        <Screen label={pick ? (pp > 0 ? `Loop of length ${pp}` : pp === 0 ? 'Escapes' : 'Undecided') : 'Mandelbrot set'} draw={draw} canvasRef={cv} maxDpr={1.5} onPointer={onPointer as never} style={{ touchAction: 'none' }} />
        <div className="scr lcd" style={{ marginTop: 12 }}>
          <span>{pick ? (pp > 0 ? <span className="on">↻ {pp}</span> : pp === 0 ? '→ ∞' : '…') : '·'}</span>
          <span className="dim">× {(3.1 / v.span) < 1e4 ? Math.round(3.1 / v.span) : (3.1 / v.span).toExponential(1)}</span>
          <span className="dim">{N}</span>
        </div>
      </div>
      <div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, auto)', gap: 8 }} role="group" aria-label="Bulbs at ninths">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => <Pad key={k} label={`Bulb at ${k}/9`} tone={k % 3 === 0 ? 'hum' : 'unit'} onPress={() => goNinth(k)}><span style={{ fontSize: 17 }}>{k}<small style={{ fontSize: 11, opacity: 0.75 }}>/9</small></span></Pad>)}
          </div>
          <NineClock lit={pp > 0 ? dr(pp) : 0} size={80} label="Digital root of the loop length" />
        </div>
        <div className="row" style={{ marginTop: 14, justifyContent: 'space-between' }}>
          <Pad label="Home view" onPress={() => { fly.current = { from: vr.current, to: HOME, k: REDUCED ? 1 : 0 }; setPick(null); }}>⌂</Pad>
          <Pad label="Zoom in" onPress={() => setV((o) => ({ ...o, span: o.span * 0.5 }))}>＋</Pad>
          <Pad label="Zoom out" onPress={() => setV((o) => ({ ...o, span: Math.min(4, o.span * 2) }))}>－</Pad>
          <Lever label="Colour the inside by loop length" on={per} onToggle={setPer} horizontal caption="↻" />
        </div>
      </div>
    </div>
  );
}
