import { Suspense, useCallback, useState } from 'react';
import { Pad, Icon } from '../hw';
import type { DeviceDef } from '../devices/registry';
import { HandleCtx, type Handle } from './device';
import { Help } from './Help';
import { Notebook } from './Notebook';
import { useCurrent } from './current';

export function DeviceFrame({ d, live }: { d: DeviceDef; live: boolean }) {
  const [over, setOver] = useState(false);
  const [help, setHelp] = useState(false);
  const [frame, setFrame] = useState<string | null>(null);
  const reg = useCurrent((s) => s.reg);
  const handle = useCurrent((s) => s.handles[d.id] ?? null);
  const onReg = useCallback((h: Handle | null) => reg(d.id, h), [reg, d.id]);
  const flip = () => {
    if (!over) { try { setFrame(handle?.canvas()?.toDataURL('image/png') ?? null); } catch { setFrame(null); } }
    setOver((v) => !v);
  };
  const Dev = d.C;
  return (
    <div className="stage">
      <div className={`flip ${over ? 'over' : ''}`}>
        <div className={`face front dev ${d.finish}`} aria-hidden={over}>
          <div className="dhead">
            <span className="num" aria-label={`Device ${d.n}`}>{d.n}</span>
            <Pad label="How to use" onPress={() => setHelp(true)}><Icon name="help" /></Pad>
            <Pad label="Flip to notebook" onPress={flip}><Icon name="book" /></Pad>
          </div>
          <HandleCtx.Provider value={onReg}>
            {live ? <Suspense fallback={<div className="ph">{d.glyph}</div>}><Dev /></Suspense> : <div className="ph">{d.glyph}</div>}
          </HandleCtx.Provider>
        </div>
        <div className={`face back dev ${d.finish}`} aria-hidden={!over}>
          <div className="dhead"><span className="num">✎{d.n}</span></div>
          {over && <Notebook device={d.id} frame={frame} handle={handle} onFlip={flip} />}
        </div>
      </div>
      {help && <Help d={d} onClose={() => setHelp(false)} />}
    </div>
  );
}
