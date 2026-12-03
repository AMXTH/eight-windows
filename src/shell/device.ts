import { createContext, useContext, useEffect, useRef } from 'react';
/** What a device exposes so notes can capture and restore it. */
export type Handle = { get(): unknown; set(s: unknown): void; canvas(): HTMLCanvasElement | null };
export const HandleCtx = createContext<(h: Handle | null) => void>(() => {});
export function useHandle(get: () => unknown, set: (s: unknown) => void, canvas: React.MutableRefObject<HTMLCanvasElement | null>) {
  const reg = useContext(HandleCtx);
  const g = useRef(get); g.current = get; const s = useRef(set); s.current = set;
  useEffect(() => { reg({ get: () => g.current(), set: (v) => s.current(v), canvas: () => canvas.current }); return () => reg(null); }, [reg, canvas]);
}
