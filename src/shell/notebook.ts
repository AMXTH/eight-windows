import { create } from 'zustand';
import { idbGet, idbSet } from '../core/idb';
/** Personal study notes. Each may hold a sketched frame of the device and the device's exact state, to restore it. */
export type Entry = { id: string; device: string; at: number; text: string; image?: string; state?: unknown };
type S = { entries: Entry[]; loaded: boolean; load(): Promise<void>; add(e: Entry): void; remove(id: string): void; edit(id: string, text: string): void };
const save = (e: Entry[]) => void idbSet('entries', e);
export const useNotebook = create<S>((set, get) => ({
  entries: [], loaded: false,
  load: async () => { if (get().loaded) return; const e = (await idbGet<Entry[]>('entries')) ?? []; set({ entries: e, loaded: true }); },
  add: (e) => { const n = [e, ...get().entries]; set({ entries: n }); save(n); },
  remove: (id) => { const n = get().entries.filter((x) => x.id !== id); set({ entries: n }); save(n); },
  edit: (id, text) => { const n = get().entries.map((x) => (x.id === id ? { ...x, text } : x)); set({ entries: n }); save(n); },
}));
export function exportJson(entries: Entry[]) {
  const blob = new Blob([JSON.stringify(entries, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `eight-windows-notebook-${new Date().toLocaleDateString('en-CA')}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
