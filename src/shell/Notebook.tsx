import { useEffect, useState } from 'react';
import { Pad, Icon, Lever } from '../hw';
import { Markup } from './Markup';
import { useNotebook, exportJson, type Entry } from './notebook';
import type { Handle } from './device';
import { DEVICES } from '../devices/registry';

/** The back of a device: sketch over a frozen frame, write, keep the exact setting. */
export function Notebook({ device, frame, handle, onFlip }: { device: string; frame: string | null; handle: Handle | null; onFlip: () => void }) {
  const { entries, load, add, remove } = useNotebook();
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [keep, setKeep] = useState(true);
  const [marking, setMarking] = useState(false);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { setImage(null); }, [frame]);
  const mine = entries.filter((e) => e.device === device);
  const save = () => {
    if (!text.trim() && !image && !keep) return;
    add({ id: `e${Date.now()}`, device, at: Date.now(), text: text.trim(), image: image ?? undefined, state: keep ? handle?.get() : undefined });
    setText(''); setImage(null);
  };
  return (
    <div className="nb">
      <div className="nb-frame scr">
        {(image ?? frame) ? <img src={image ?? frame!} alt="Frozen frame of the device" /> : <div className="ph" style={{ height: 120 }}>✎</div>}
        <Pad label="Draw on it" tone="unit" round size={52} className="nb-pen" disabled={!frame} onPress={() => setMarking(true)}><Icon name="marker" /></Pad>
      </div>
      <textarea className="field" aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} placeholder="✎" />
      <div className="row">
        <Lever label="Keep this setting" on={keep} onToggle={setKeep} horizontal caption="⏺" />
        <span className="sp" />
        <Pad label="Save note" tone="unit" onPress={save}><Icon name="save" /></Pad>
        <Pad label="Flip back" onPress={onFlip}><Icon name="flip" /></Pad>
      </div>
      <div className="nb-list">
        {mine.map((e) => <Row key={e.id} e={e} onRestore={e.state !== undefined && handle ? () => { handle.set(e.state); onFlip(); } : undefined} onRemove={() => remove(e.id)} />)}
      </div>
      {marking && frame && <Markup src={image ?? frame} onCancel={() => setMarking(false)} onDone={(d) => { setImage(d); setMarking(false); }} />}
    </div>
  );
}

function Row({ e, onRestore, onRemove, showDevice }: { e: Entry; onRestore?: () => void; onRemove: () => void; showDevice?: boolean }) {
  const [sure, setSure] = useState(false);
  const d = DEVICES.find((x) => x.id === e.device);
  return (
    <div className="nb-row">
      {e.image ? <img src={e.image} alt="" /> : <span className="nb-glyph">{d?.glyph}</span>}
      <div className="nb-t">
        <small>{showDevice ? `${d?.n} · ` : ''}{new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}{e.state !== undefined ? ' · ⏺' : ''}</small>
        <div>{e.text}</div>
      </div>
      {onRestore && <Pad label="Restore this setting" tone="b" onPress={onRestore}><Icon name="replay" /></Pad>}
      <Pad label={sure ? 'Tap again to delete' : 'Delete'} tone="b" on={sure} onPress={() => (sure ? onRemove() : setSure(true))}><Icon name="trash" /></Pad>
    </div>
  );
}

/** Every note, newest first, from all devices. */
export function NotebookStack({ onClose, onOpen }: { onClose: () => void; onOpen: (device: string, state?: unknown) => void }) {
  const { entries, load, remove } = useNotebook();
  useEffect(() => { void load(); }, [load]);
  return (
    <div className="sheet" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dev b" role="dialog" aria-label="Notebook">
        <div className="dhead"><span className="num" style={{ fontSize: 34 }}>✎ {entries.length}</span>
          <Pad label="Export notebook" disabled={!entries.length} onPress={() => exportJson(entries)}><Icon name="download" /></Pad>
          <Pad label="Close" onPress={onClose}><Icon name="x" /></Pad></div>
        <div className="nb-list">
          {entries.map((e) => <Row key={e.id} e={e} showDevice onRestore={() => onOpen(e.device, e.state)} onRemove={() => remove(e.id)} />)}
          {!entries.length && <div className="ph" style={{ height: 160, fontSize: 48 }}>✎</div>}
        </div>
      </div>
    </div>
  );
}
