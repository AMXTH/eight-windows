import { useEffect, useRef, useState } from 'react';
import { DEVICES } from '../devices/registry';
import { DeviceFrame } from './DeviceFrame';
import { Splash } from './Splash';
import { Settings } from './Settings';
import { NotebookStack } from './Notebook';
import { NotesTab } from '../devnotes/NotesTab';
import { useCurrent } from './current';
import { Pad, Icon } from '../hw';
import { useNotebook } from './notebook';

const idx = (h: string) => Math.max(0, DEVICES.findIndex((d) => d.id === h.replace(/^#\/?/, '')));

export function App() {
  const [splash, setSplash] = useState(true);
  const [cur, setCur] = useState(() => idx(location.hash));
  const [sheet, setSheet] = useState<'set' | 'book' | null>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const setDev = useCurrent((s) => s.set);
  const count = useNotebook((s) => s.entries.length);
  useEffect(() => { void useNotebook.getState().load(); }, []);
  const go = (i: number, smooth = true) => {
    const el = shelf.current?.children[Math.max(0, Math.min(DEVICES.length - 1, i))] as HTMLElement | undefined;
    el?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', inline: 'start', block: 'nearest' });
  };
  useEffect(() => { go(cur, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const s = shelf.current; if (!s) return;
    const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && e.intersectionRatio > 0.6) setCur(+(e.target as HTMLElement).dataset.i!); }, { root: s, threshold: [0.6] });
    [...s.children].forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);
  useEffect(() => { const d = DEVICES[cur]; setDev({ device: d.id }); if (location.hash !== `#${d.id}`) history.replaceState(null, '', `#${d.id}`); }, [cur, setDev]);
  useEffect(() => { const f = () => go(idx(location.hash)); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest('input,textarea,[role=slider],canvas')) return; if (e.key === 'PageDown' || (e.key === ']')) go(cur + 1); if (e.key === 'PageUp' || e.key === '[') go(cur - 1); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  });
  return (
    <div className="app">
      <header className="top">
        <Pad label="Previous device" disabled={cur === 0} onPress={() => go(cur - 1)}><Icon name="back" /></Pad>
        <div className="dots" aria-label={`Device ${cur + 1} of 8`}>{DEVICES.map((d, i) => <i key={d.id} className={i === cur ? 'on' : ''} />)}</div>
        <Pad label="Next device" disabled={cur === DEVICES.length - 1} onPress={() => go(cur + 1)}><Icon name="next" /></Pad>
        <span className="sp" />
        <Pad label={`Notebook (${count})`} onPress={() => setSheet('book')}><Icon name="book" /></Pad>
        <Pad label="Settings" onPress={() => setSheet('set')}><Icon name="gear" /></Pad>
      </header>
      <main className="shelf" ref={shelf}>
        {DEVICES.map((d, i) => (
          <section key={d.id} className="slide" data-i={i} aria-label={`Device ${d.n}`} aria-hidden={i !== cur}>
            <DeviceFrame d={d} live={Math.abs(i - cur) <= 1} />
          </section>
        ))}
      </main>
      <NotesTab />
      {sheet === 'set' && <Settings onClose={() => setSheet(null)} />}
      {sheet === 'book' && <NotebookStack onClose={() => setSheet(null)} onOpen={(dev, state) => { setSheet(null); if (state !== undefined) setDev({ pending: { device: dev, state } }); const h = useCurrent.getState().handles[dev]; if (h && state !== undefined) { h.set(state); setDev({ pending: null }); } go(DEVICES.findIndex((d) => d.id === dev)); }} />}
      {splash && <Splash onDone={() => setSplash(false)} />}
    </div>
  );
}
