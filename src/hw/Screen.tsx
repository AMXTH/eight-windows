import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useTicker } from '../core/ticker';

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, dt: number) => void;
/**
 * A recessed glass screen holding a canvas. `draw` runs every frame while the screen is on view (or once per `deps` change if `animate` is false).
 * The canvas is sized to its box × devicePixelRatio (capped).
 */
export function Screen({ draw, animate = true, deps = [], aspect = 1, maxDpr = 2, label, style, className = '', children, canvasRef, onPointer }: {
  draw: Draw; animate?: boolean; deps?: unknown[]; aspect?: number; maxDpr?: number; label: string; style?: CSSProperties; className?: string; children?: ReactNode;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>; onPointer?: Partial<Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onWheel', (e: never) => void>>;
}) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const size = useRef({ w: 0, h: 0, d: 1 });
  const drawRef = useRef(draw); drawRef.current = draw;
  const fit = () => {
    const c = cv.current; if (!c) return false;
    const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, maxDpr);
    const W = Math.max(1, Math.round(r.width * d)), H = Math.max(1, Math.round(r.height * d));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    size.current = { w: W, h: H, d }; return true;
  };
  const paint = (dt: number) => { const c = cv.current; if (!c || !fit()) return; const ctx = c.getContext('2d'); if (ctx) drawRef.current(ctx, size.current.w, size.current.h, size.current.d, dt); };
  const visible = useTicker(cv, (dt) => { if (animate) paint(dt); });
  useEffect(() => { if (!animate) paint(0); }, [...deps, visible, animate]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const c = cv.current; if (!c) return; const ro = new ResizeObserver(() => paint(0)); ro.observe(c); return () => ro.disconnect(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`scr ${className}`} style={{ aspectRatio: String(aspect), ...style }}>
      <canvas ref={(el) => { cv.current = el; if (canvasRef) canvasRef.current = el; }} role="img" aria-label={label} {...(onPointer as object)} />
      {children}
    </div>
  );
}
