import { useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * A rotary knob you turn by dragging round its centre. It reports turned degrees; the device decides
 * what a degree means (detents, Hz, rate). Arrow keys send ±step degrees.
 */
type Props = { label: string; angle: number; onTurn: (deg: number) => void; size?: number; finish?: 'cream' | 'navy'; keyStep?: number; valueText?: string; arc?: number | null; style?: CSSProperties; children?: ReactNode; onRelease?: () => void };
export function Knob({ label, angle, onTurn, size = 110, finish = 'cream', keyStep = 30, valueText, arc, style, children, onRelease }: Props) {
  const last = useRef<number | null>(null);
  const ang = (e: React.PointerEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI; };
  return (
    <div role="slider" tabIndex={0} aria-label={label} aria-valuetext={valueText} className={`knob ${finish === 'navy' ? 'k-navy' : ''}`} style={{ width: size, height: size, ...style }}
      onPointerDown={(e) => { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); last.current = ang(e); e.preventDefault(); }}
      onPointerMove={(e) => { if (last.current == null) return; const a = ang(e); let d = a - last.current; if (d > 180) d -= 360; if (d < -180) d += 360; last.current = a; if (Math.abs(d) < 60) onTurn(d); }}
      onPointerUp={() => { last.current = null; onRelease?.(); }} onPointerCancel={() => { last.current = null; }}
      onWheel={(e) => { onTurn(e.deltaY > 0 ? -keyStep / 3 : keyStep / 3); }}
      onKeyDown={(e) => { if (/Right|Up/.test(e.key)) { e.preventDefault(); onTurn(keyStep); } else if (/Left|Down/.test(e.key)) { e.preventDefault(); onTurn(-keyStep); } }}>
      {arc != null && (
        <svg className="arc" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(0,0,0,.18)" strokeWidth="2.5" strokeDasharray="221 295" transform="rotate(135 50 50)" strokeLinecap="round" />
          <circle cx="50" cy="50" r="47" fill="none" stroke="#f2ce00" strokeWidth="2.5" strokeDasharray={`${Math.max(0.01, Math.min(1, arc)) * 221} 295`} transform="rotate(135 50 50)" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 3px #f2ce00)' }} />
        </svg>
      )}
      <div className="ring" />
      <div className="cap" style={{ transform: `rotate(${angle}deg)` }} />
      {children}
    </div>
  );
}

/** Turns degrees into whole detent steps. */
export function useDetents(stepDeg: () => number, onStep: (dir: 1 | -1) => void) {
  const acc = useRef(0);
  return (d: number) => {
    acc.current += d; const st = stepDeg();
    while (acc.current >= st) { acc.current -= st; onStep(1); }
    while (acc.current <= -st) { acc.current += st; onStep(-1); }
  };
}
