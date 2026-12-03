import { useEffect, useMemo, useRef, useState } from 'react';
import { Screen, Pad, Lever, Gear, Knob, NineClock, Icon } from '../hw';
import { Plate, CHART, FMAX, G, type PlateId, type W8Raw } from '../math/plate';
import { dr } from '../math/dr';
import { useHandle } from '../shell/device';
import { buzz } from '../core/haptics';
import { Drone } from '../core/sound';
import { useSettings } from '../core/settings';
import { REDUCED } from '../core/ticker';

type Gearing = 'fine' | 'med' | 'fast';
const NG = 9000, R = 420;
const angOf = (f: number) => -150 + 300 * Math.sqrt(Math.max(0, Math.min(FMAX, f)) / FMAX);
const fOf = (a: number) => { const u = (Math.max(-150, Math.min(150, a)) + 150) / 300; return FMAX * u * u; };
const fmt = (f: number) => Math.round(f).toLocaleString('en');
let RAW: Promise<W8Raw | null> | null = null;
const loadRaw = () => (RAW ??= fetch(`${import.meta.env.BASE_URL}w8data.json`).then((r) => (r.ok ? (r.json() as Promise<W8Raw>) : null)).catch(() => null));

/** ⑧ Sand plate. Turn the big dial: at a resonance the plate sings and the sand runs to the lines that keep still. ≋ shows the wave under the sand. */
export default function D8() {
  const [f, setFState] = useState(2041);
  const [id, setId] = useState<PlateId>('sq');
  const [gear, setGear] = useState<Gearing>('fine');
  const [wave, setWave] = useState(false);
  const [play, setPlay] = useState(!REDUCED);
  const [sweep, setSweep] = useState(false);
  const [snd, setSnd] = useState(false);
  const [chart, setChart] = useState(false);
  const [load, setLoad] = useState<'wait' | 'ok' | 'fail'>('wait');
  const plate = useRef<Plate>(null as unknown as Plate);
  if (!plate.current) plate.current = new Plate(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  const S = useRef({ f: 2041, dirty: true, phase: 0, rot: 0, gx: new Float32Array(NG), gy: new Float32Array(NG), cnt: new Uint8Array(R * R), off: null as HTMLCanvasElement | null, wv: null as HTMLCanvasElement | null, lastTap: 0 });
  const drone = useRef(new Drone());
  const setF = (v: number) => { const n = Math.max(0, Math.min(FMAX, Math.round(v * 10) / 10)); S.current.f = n; S.current.dirty = true; setFState(n); };
  const pour = () => { const s = S.current; for (let i = 0; i < NG; i++) { s.gx[i] = Math.random() * 2 - 1; s.gy[i] = Math.random() * 2 - 1; } };
  useEffect(() => { pour(); let live = true; loadRaw().then((raw) => { if (!live) return; if (raw) { plate.current = new Plate(raw); S.current.dirty = true; setLoad('ok'); } else { setLoad('fail'); setId('dr'); } }); return () => { live = false; drone.current.stop(); }; }, []);
  useEffect(() => { S.current.dirty = true; }, [id]);
  useHandle(() => ({ f, id, gear, wave }), (s) => { const o = s as { f: number; id: PlateId; gear: Gearing; wave: boolean }; setF(o.f); setId(o.id); setGear(o.gear); setWave(o.wave); pour(); }, cv);

  const ready = id === 'dr' || load === 'ok';
  const pins = useMemo(() => (ready ? plate.current.pins(id).filter((p) => p <= FMAX) : []), [id, ready]);
  const near = useMemo(() => { if (!pins.length) return null; let b = 0; for (let i = 1; i < pins.length; i++) if (Math.abs(pins[i] - f) < Math.abs(pins[b] - f)) b = i; return { i: b, f: pins[b] }; }, [pins, f]);
  const jump = (d: 1 | -1) => { setSweep(false); const t = d > 0 ? pins.find((p) => p > f + 0.5) : [...pins].reverse().find((p) => p < f - 0.5); if (t != null) { setF(t); buzz(12); } };

  const draw = (c: CanvasRenderingContext2D, W: number, H: number, d: number, dt: number) => {
    const s = S.current, P = plate.current;
    if (play && sweep) { const nf = s.f < 20 ? s.f + 20 * dt : s.f * Math.exp((Math.LN2 / 10) * dt); if (nf >= FMAX) { setSweep(false); setF(FMAX); } else setF(nf); }
    if (ready && s.dirty) { P.compute(s.f, id); s.dirty = false; }
    if (play && !REDUCED) s.phase += dt * 2 * Math.PI * 0.7;
    // sand hops where the plate swings and drifts down the slope of the swing, toward the lines that keep still
    if (play && ready) {
      const k = P.str * dt * 60, h = 0.012;
      for (let i = 0; i < NG; i++) {
        let x = s.gx[i], y = s.gy[i]; const a = P.amp(x, y); if (a < 0.004) continue;
        const hop = 0.07 * a * k, gx = (P.amp(x + h, y) - P.amp(x - h, y)) / (2 * h), gy = (P.amp(x, y + h) - P.amp(x, y - h)) / (2 * h);
        x += hop * (Math.random() + Math.random() - 1) - 0.0016 * k * gx; y += hop * (Math.random() + Math.random() - 1) - 0.0016 * k * gy;
        if (x > 1) x = 2 - x; if (x < -1) x = -2 - x; if (y > 1) y = 2 - y; if (y < -1) y = -2 - y; s.gx[i] = x; s.gy[i] = y;
      }
    }
    if (snd) { let g = 0; if (play && s.f >= 25) { g = 0.03 * Math.min(1, (1200 / s.f) ** 0.9) * (0.3 + 0.7 * P.str); if (s.f > 12000) g *= Math.max(0, (18000 - s.f) / 6000); } drone.current.set(s.f, g); }
    const pad = Math.round(W * 0.04), sz = W - 2 * pad;
    c.clearRect(0, 0, W, H); c.fillStyle = '#05070b'; c.fillRect(pad, pad, sz, sz);
    if (wave && ready) {
      if (!s.wv) { s.wv = document.createElement('canvas'); s.wv.width = s.wv.height = G; }
      const wc = s.wv.getContext('2d')!, img = wc.createImageData(G, G), D = img.data, cs = Math.cos(s.phase), sn = Math.sin(s.phase);
      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const v = (P.RE[i * G + j] * cs - P.IM[i * G + j] * sn) / P.max, t = Math.min(1, Math.abs(v)), p = ((G - 1 - j) * G + i) * 4;
        if (v > 0) { D[p] = 118; D[p + 1] = 174; D[p + 2] = 240; } else { D[p] = 240; D[p + 1] = 138; D[p + 2] = 82; }
        D[p + 3] = Math.round(210 * Math.sqrt(t));
      }
      wc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(s.wv, pad, pad, sz, sz);
    }
    if (!s.off) { s.off = document.createElement('canvas'); s.off.width = s.off.height = R; }
    const oc = s.off.getContext('2d')!, img = oc.createImageData(R, R), D = img.data; s.cnt.fill(0);
    for (let i = 0; i < NG; i++) { const k = Math.floor((1 - (s.gy[i] + 1) / 2) * (R - 1)) * R + Math.floor(((s.gx[i] + 1) / 2) * (R - 1)); if (s.cnt[k] < 250) s.cnt[k]++; }
    for (let k = 0; k < R * R; k++) { const n = s.cnt[k]; if (n) { const p = k * 4; D[p] = 236; D[p + 1] = 232; D[p + 2] = 224; D[p + 3] = Math.min(255, 120 + n * 60); } }
    oc.putImageData(img, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(s.off, pad, pad, sz, sz); c.imageSmoothingEnabled = true;
    if (id === 'dr') { c.strokeStyle = '#f08a52'; c.lineWidth = 3 * d; c.strokeRect(pad + 1.5 * d, pad + 1.5 * d, sz - 3 * d, sz - 3 * d); }
    c.fillStyle = '#8a8f99'; c.beginPath(); c.arc(W / 2, H / 2, Math.max(3 * d, sz * 0.012), 0, 7); c.fill();
    if (!ready) { c.fillStyle = 'rgba(236,232,224,.6)'; c.font = `500 ${14 * d}px 'IBM Plex Mono', monospace`; c.textAlign = 'center'; c.fillText('…', W / 2, H / 2 - 16 * d); }
  };

  // a radio-style strip: the resonances near the needle
  const strip = (c: CanvasRenderingContext2D, W: number, H: number, d: number) => {
    c.clearRect(0, 0, W, H); const lo = Math.log(Math.max(20, f) / 1.3), hi = Math.log(Math.max(20, f) * 1.3), X = (v: number) => ((Math.log(Math.max(1, v)) - lo) / (hi - lo)) * W;
    for (const p of pins) { if (p < Math.exp(lo) || p > Math.exp(hi)) continue; const x = X(p), on = near && p === near.f; c.strokeStyle = on ? '#f2ce00' : 'rgba(236,232,224,.55)'; c.lineWidth = (on ? 2.4 : 1.4) * d; c.beginPath(); c.moveTo(x, H * (on ? 0.15 : 0.35)); c.lineTo(x, H * 0.85); c.stroke(); }
    if (id !== 'dr') for (const [hz] of CHART) { if (hz < Math.exp(lo) || hz > Math.exp(hi)) continue; c.fillStyle = '#f08a52'; c.beginPath(); c.arc(X(hz), H * 0.18, 2.6 * d, 0, 7); c.fill(); }
    c.strokeStyle = '#ff3b30'; c.lineWidth = 2 * d; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke();
  };

  const turn = (dg: number) => {
    setSweep(false); S.current.rot += dg;
    if (gear === 'fast') setF(fOf(angOf(S.current.f) + dg));
    else setF(S.current.f + dg * Math.max(0.1, S.current.f * (gear === 'fine' ? 0.0006 : 0.003)));
  };
  const goChart = (i: number) => { const [hz, v, pl = 'sq'] = CHART[i]; const P = plate.current.pins(pl); let b = P[0] ?? hz; for (const p of P) if (Math.abs(p - hz) < Math.abs(b - hz)) b = p; setId(pl); setF(v === 'none' ? hz : b); pour(); setPlay(true); buzz(12); };
  const strength = Math.min(4, Math.floor(plate.current.str * 5));
  const dN = id === 'dr' && near ? plate.current.drum[near.i]?.N : 0;
  const onPointer = { onPointerDown: () => { const s = S.current, t = performance.now(); if (t - s.lastTap < 320) { setWave((w) => !w); buzz(10); s.lastTap = 0; } else s.lastTap = t; } };

  return (
    <div className="split">
      <div>
        <Screen label={`Sand plate at ${fmt(f)} hertz${wave ? ', wave shown' : ''}`} draw={draw} canvasRef={cv} maxDpr={2} onPointer={onPointer as never} />
        <div className="row" style={{ marginTop: 10, gap: 10, alignItems: 'center' }}>
          <Lever label="Wave under the sand" on={wave} onToggle={setWave} horizontal caption="≋" />
          <div className="scr lcd" style={{ flex: 1 }} aria-live="off">
            <span className="on" style={{ fontSize: 20 }}>{f % 1 ? f.toFixed(1) : fmt(f)}<span className="dim" style={{ fontSize: 12 }}> Hz</span></span>
            {near && <span className="dim">{f - near.f >= 0 ? '+' : '−'}{Math.abs(f - near.f).toFixed(1)}</span>}
            <span aria-label={`Strength ${strength + 1} of 5`}>{'▮'.repeat(strength + 1)}<span className="dim">{'▯'.repeat(4 - strength)}</span></span>
            {load === 'wait' && <span className="lamp on pulse" title="Loading the plate" />}
          </div>
        </div>
      </div>
      <div>
        <Screen label="Resonances near the needle" draw={strip} animate={false} deps={[f, pins, id]} aspect={7} className="strip" style={{ marginTop: 12 }} />
        <div className="row" style={{ marginTop: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'grid', gap: 10 }}>
            <Pad label="Previous resonance" onPress={() => jump(-1)} disabled={!pins.length}>|◂</Pad>
            <Pad label="Next resonance" onPress={() => jump(1)} disabled={!pins.length}>▸|</Pad>
          </div>
          <Knob label="Frequency" angle={gear === 'fast' ? angOf(f) : S.current.rot} arc={Math.sqrt(f / FMAX)} onTurn={turn} keyStep={gear === 'fast' ? 3 : 20} size={148} valueText={`${fmt(f)} hertz`} />
          <div style={{ display: 'grid', gap: 10, justifyItems: 'center' }}>
            <NineClock lit={dN ? dr(dN) : 0} ghost={id !== 'dr' ? dr(Math.round(f)) : undefined} size={64} label={id === 'dr' ? 'Digital root of the drum number' : 'Digital root of the hertz reading'} />
            <Gear<Gearing> label="Gearing" value={gear} onChange={setGear} options={[{ v: 'fine', label: 'Fine', face: '·' }, { v: 'med', label: 'Medium', face: '··' }, { v: 'fast', label: 'Fast', face: '⁖' }]} />
          </div>
        </div>
        <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <Gear<PlateId> label="Plate" value={id} onChange={(v) => { setId(v); pour(); }} options={[{ v: 'sq', label: 'Square plate, free edges', face: '□' }, { v: 'st', label: 'Plate 1% longer one way', face: '▭' }, { v: 'dr', label: 'Ideal drum', face: '⊡' }]} />
          <Pad label={play ? 'Pause' : 'Play'} tone="unit" onPress={() => setPlay((p) => !p)}><Icon name={play ? 'pause' : 'play'} /></Pad>
          <Pad label="Sweep up" on={sweep} onPress={() => { if (!sweep && f >= FMAX - 1) setF(20); setSweep((v) => !v); setPlay(true); }}>↗</Pad>
          <Pad label="Pour fresh sand" onPress={() => { pour(); buzz(20); }}>∴</Pad>
        </div>
        <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <Pad label={snd ? 'Sound on' : 'Sound off'} on={snd} onPress={() => { const on = !snd; if (on) useSettings.getState().set({ sound: true }); else drone.current.stop(); setSnd(on); }}><Icon name={snd ? 'sound' : 'mute'} /></Pad>
          <Pad label="Chart photos" on={chart} disabled={load !== 'ok'} onPress={() => setChart((v) => !v)}>▤ 35</Pad>
        </div>
        {chart && (
          <div className="chips" role="list" aria-label="Chart photos">
            {CHART.map(([hz, v, pl], i) => (
              <button key={i} type="button" role="listitem" className={`chip ${v}`} onClick={() => goChart(i)} aria-label={`${hz} hertz, match ${v}${pl === 'st' ? ', stretched plate' : ''}`}>
                {fmt(hz)}<i>{v === 'strong' ? '✓' : v === 'partial' ? '~' : '·'}{pl === 'st' ? '▭' : ''}</i>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
