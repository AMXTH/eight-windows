import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export type Theme = 'system' | 'light' | 'dark';
type S = { theme: Theme; sound: boolean; haptics: boolean; ghToken: string; set(p: Partial<Omit<S, 'set'>>): void };
export const useSettings = create<S>()(persist((set) => ({ theme: 'system', sound: false, haptics: true, ghToken: '', set: (p) => set(p) }), { name: 'ew.settings.v1' }));
export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('inv', dark);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0f1522' : '#ece8e0');
}
