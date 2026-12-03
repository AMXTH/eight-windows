import { create } from 'zustand';
import type { Handle } from './device';
/** The device in view, its handle (for notes), and a setting waiting to be restored. */
export const useCurrent = create<{ device: string; handles: Record<string, Handle | null>; pending: { device: string; state: unknown } | null; set(p: Partial<{ device: string; pending: { device: string; state: unknown } | null }>): void; reg(id: string, h: Handle | null): void }>((set, get) => ({
  device: 'pi', handles: {}, pending: null,
  set: (p) => set(p),
  reg: (id, h) => {
    set({ handles: { ...get().handles, [id]: h } });
    const p = get().pending;
    if (h && p && p.device === id) { setTimeout(() => h.set(p.state), 60); set({ pending: null }); }
  },
}));
