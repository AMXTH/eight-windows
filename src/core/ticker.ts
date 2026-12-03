import { useEffect, useRef, useState } from 'react';

/** One shared animation loop. Each subscriber runs only while its element is on screen and the app is visible. dt capped at 0.1 s. */
type Sub = { el: Element; fn: (dt: number) => void; vis: boolean };
const subs = new Set<Sub>();
let raf = 0, last = 0;
const loop = (t: number) => {
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016; last = t;
  if (!document.hidden) for (const s of subs) if (s.vis) { try { s.fn(dt); } catch (e) { console.error(e); } }
  raf = requestAnimationFrame(loop);
};
const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => {
  for (const e of es) for (const s of subs) if (s.el === e.target) { s.vis = e.isIntersecting; s.el.dispatchEvent(new CustomEvent('ew-vis', { detail: s.vis })); }
}, { rootMargin: '60px' }) : null;

export function useTicker(ref: React.RefObject<Element | null>, fn: (dt: number) => void): boolean {
  const f = useRef(fn); f.current = fn;
  const [vis, setVis] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const s: Sub = { el, fn: (dt) => f.current(dt), vis: !io };
    subs.add(s); io?.observe(el);
    const onVis = (e: Event) => setVis((e as CustomEvent).detail);
    el.addEventListener('ew-vis', onVis);
    if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
    return () => { subs.delete(s); io?.unobserve(el); el.removeEventListener('ew-vis', onVis); };
  }, [ref]);
  return vis;
}
export const REDUCED = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
