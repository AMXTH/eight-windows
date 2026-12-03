import { useRef, useState } from 'react';
import { Screen, Knob, useDetents, Pad, Gear, Icon } from '../hw';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { tone } from '../core/sound';
import { REDUCED } from '../core/ticker';

const RATES = [0, 1, 2, 5, 10, 20, 40, 80, 160, 320];
const CAP = 2000;
const PERIOD = 4; // seconds per turn
type View = 'stack' | 'wave' | 'cone';

/**
 * ② Circle stacker. +◯ drops one more circle inside the circle; hold it or turn the rate knob to pour them in.
 * Near one ring per screen pixel the pixel grid draws a bow-tie / ∞ moiré. ▦ off blends pixels and the pattern goes grey:
 * it belongs to the screen, not to the circles.
 */
export default function D2() {
  const [N, setN] = useState(1);
  const [ri, setRi] = useState(0);
  const [px, setPx] = useState(true);
  const [view, setView] = useState<View>('stack');
  const cv = useRef<HTMLCanvasElement | null>(null);
  const st = useRef({ t: 0, acc: 0, hold: false, pluck: -99, off: null as HTMLCanvasElement | null, key: '', trail: [] as [number, number][] });
  useHandle(() => ({ N, ri, px, view }), (s) => { const v = s as { N: number; ri: number; px: boolean; view: View }; setN(v.N); setRi(v.ri); setPx(v.px); setView(v.view); }, cv);
  const turn = useDetents(() => 30, (d) => setRi((v) => { const n = Math.max(0, Math.min(RATES.length - 1, v + d)); if (n !== v) buzz(6); return n; }));
  const add = (k = 1) => setN((v) => Math.min(CAP, v + k));
  const ht = useRef<number>(0);

  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    const s = st.current;
    if (!REDUCED) s.t += dt;
    const rate = s.hold ? Math.max(RATES[ri], 8) : RATES[ri];
    if (rate > 0 && N < CAP) { s.acc += rate * dt; const k = Math.floor(s.acc); if (k) { s.acc -= k; add(k); } }
    const th = ((s.t % PERIOD) / PERIOD) * 2 * Math.PI;
    const age = s.t - s.pluck, rip = age >= 0 && age < 3 ? 0.08 * Math.exp(-age * 1.6) * Math.sin(age * 22) : 0;
    c.clearRect(0, 0, W, H);
    if (view === 'stack') {
      const key = `${W}x${H}:${N}:${px}`;
      if (s.key !== key) { s.off = stackImage(W, H, N, px); s.key = key; }
      const k = 1 + rip;
      if (k === 1) c.drawImage(s.off!, 0, 0);
      else { c.save(); c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-W / 2, -H / 2); c.drawImage(s.off!, 0, 0); c.restore(); }
      const R = W * 0.46 * k;
      dot(c, W / 2 + R * Math.cos(th), H / 2 - R * Math.sin(th), d, rip !== 0);
    } else if (view === 'wave') {
      const R = W * 0.2 * (1 + rip), cx = W * 0.27, cy = H * 0.3, x = cx + R * Math.cos(th), y = cy - R * Math.sin(th);
      c.strokeStyle = 'rgba(236,232,224,.5)'; c.lineWidth = 1.2 * d; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      c.strokeStyle = 'rgba(236,232,224,.15)'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(W, cy); c.moveTo(cx, cy); c.lineTo(cx, H); c.stroke();
      // sine to the right (height over time), cosine downward (sideways over time). Each sample remembers its own size.
      s.trail.unshift([th, 1 + rip]); if (s.trail.length > 260) s.trail.length = 260;
      const sx = W * 0.5, sy = H * 0.56, step = (W - sx) / 200, stepY = (H - sy) / 200;
      c.lineWidth = 2 * d;
      c.strokeStyle = '#76aef0'; c.beginPath(); s.trail.forEach(([a, k], i) => { if (i > 200) return; const X = sx + i * step, Y = cy - W * 0.2 * k * Math.sin(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
      c.strokeStyle = '#f08a52'; c.beginPath(); s.trail.forEach(([a, k], i) => { if (i > 200) return; const Y = sy + i * stepY, X = cx + W * 0.2 * k * Math.cos(a); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke();
      c.setLineDash([3 * d, 4 * d]); c.strokeStyle = 'rgba(118,174,240,.6)'; c.lineWidth = 1 * d; c.beginPath(); c.moveTo(x, y); c.lineTo(sx, y); c.stroke();
      c.strokeStyle = 'rgba(240,138,82,.6)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, sy); c.stroke(); c.setLineDash([]);
      dot(c, x, y, d, rip !== 0);
      c.fillStyle = '#a3a6ad'; c.font = `500 ${12 * d}px 'IBM Plex Mono', monospace`; c.textAlign = 'left';
      c.fillText(`sin ${Math.sin(th).toFixed(2)}`, sx + 4 * d, 16 * d); c.fillText(`cos ${Math.cos(th).toFixed(2)}`, 8 * d, H - 10 * d);
    } else {
      // The stack as helix turns seen from the side in perspective: every turn shrinks toward one point.
      const vx = W * 0.92, cy = H / 2, cx0 = W * 0.34, R = W * 0.3 * (1 + rip), D = 1, p = 0.035;
      const n = Math.min(N, 1500);
      c.lineWidth = Math.max(0.6, 1.1 * d);
      for (let k = n - 1; k >= 0; k--) {
        const sc = D / (D + k * p), r = R * sc, x = vx + (cx0 - vx) * sc;
        const hue = 210 - Math.min(1, k / 60) * 200;
        c.strokeStyle = `hsla(${hue},70%,${70 - Math.min(1, k / 80) * 20}%,${0.35 + 0.65 * sc})`;
        c.beginPath(); c.arc(x, cy, r, 0, 7); c.stroke();
      }
      const r0 = R, x0 = cx0; dot(c, x0 + r0 * Math.cos(th), cy - r0 * Math.sin(th), d, rip !== 0);
      c.fillStyle = '#f2ce00'; c.beginPath(); c.arc(vx, cy, 4 * d, 0, 7); c.fill();
      c.font = `500 ${14 * d}px 'IBM Plex Mono', monospace`; c.textAlign = 'center'; c.fillText('∞', vx, cy - 12 * d);
    }
  };

  return (
    <div className="split">
      <div>
        <Screen label={`${N} circles, ${view} view`} draw={draw} canvasRef={cv} maxDpr={3} />
        <div className="scr lcd" style={{ marginTop: 12 }} aria-live="off">
          <span>◯ <span className="on">{N}</span></span><span>{RATES[ri]}/s</span><span>{px ? '▦' : '▢'}</span>
        </div>
      </div>
      <div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Pad label="Add a circle (hold to keep adding)" tone="unit" round size={80} style={{ fontSize: 28 }}
            onPress={() => { add(1); tone(196 * 2 ** ((N % 9) / 9), 0.08, 0.03); clearTimeout(ht.current); ht.current = window.setTimeout(() => { st.current.hold = true; }, 350); }}
            onRelease={() => { clearTimeout(ht.current); st.current.hold = false; }}>+◯</Pad>
          <Knob label="Circles per second" finish="navy" angle={-135 + (ri / (RATES.length - 1)) * 270} arc={ri / (RATES.length - 1)} onTurn={turn} keyStep={30} size={104} valueText={`${RATES[ri]} per second`} />
          <div style={{ display: 'grid', gap: 10 }}>
            <Pad label={px ? 'Pixels on (sharp)' : 'Pixels blended'} on={px} onPress={() => setPx((v) => !v)}><Icon name="pixels" /></Pad>
            <Pad label="Clear" onPress={() => { setN(1); setRi(0); }}><Icon name="replay" /></Pad>
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <Pad label="Pluck" tone="hum" onPress={() => { st.current.pluck = st.current.t; tone(130, 0.5, 0.05); buzz(25); }}>〰</Pad>
          <Gear<View> label="View" value={view} onChange={setView} options={[
            { v: 'stack', label: 'Front: the stack', face: '◎' }, { v: 'wave', label: 'Shadows: sine and cosine', face: '∿' }, { v: 'cone', label: 'Side: turns shrink to one point', face: '◁' }]} />
        </div>
      </div>
    </div>
  );
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, d: number, plucked: boolean) {
  c.fillStyle = plucked ? '#b48ee6' : '#ffffff'; c.shadowColor = plucked ? '#b48ee6' : '#ffffff'; c.shadowBlur = 10 * d;
  c.beginPath(); c.arc(x, y, 5 * d, 0, 7); c.fill(); c.shadowBlur = 0;
}

/**
 * N evenly spaced rings inside radius R, sampled once per device pixel. Sharp: a pixel is ink if a ring passes through it
 * (ring width one pixel, or half the gap when rings are closer than that). Blended: each pixel gets the average ink.
 */
export function stackImage(W: number, H: number, N: number, sharp: boolean): HTMLCanvasElement {
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const g = off.getContext('2d')!, img = g.createImageData(W, H), D = img.data;
  const cx = W / 2, cy = H / 2, R = W * 0.46, sp = R / N;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); let v = 0;
    if (r <= R + 0.5 && r >= sp * 0.5) {
      const t = r / sp, f = t - Math.floor(t), duty = Math.min(0.5, 1 / sp);
      const aa = Math.max(0, Math.min(1, 1 - Math.abs(t - Math.round(t)) * sp));
      v = sp >= 3 ? aa : sharp ? (f < duty ? 1 : 0) : sp < 2 ? duty : aa; // wide gaps: smooth rings either way; the pixels only matter near one ring per pixel
    }
    const i = (y * W + x) * 4; D[i] = 7 + v * 111; D[i + 1] = 11 + v * 163; D[i + 2] = 22 + v * 218; D[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return off;
}
