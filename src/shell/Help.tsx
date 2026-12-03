import { useRef, useState } from 'react';
import { Pad, Icon } from '../hw';
import type { DeviceDef } from '../devices/registry';
import { tone } from '../core/sound';

/** Four swipeable picture cards. Test plays the quick check on pads. */
export function Help({ d, onClose }: { d: DeviceDef; onClose: () => void }) {
  const [i, setI] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const go = (k: number) => { const el = row.current?.children[k] as HTMLElement | undefined; el?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };
  return (
    <div className="sheet" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dev" role="dialog" aria-label="How to use this device" onKeyDown={(e) => { if (e.key === 'ArrowRight') go(Math.min(3, i + 1)); if (e.key === 'ArrowLeft') go(Math.max(0, i - 1)); if (e.key === 'Escape') onClose(); }}>
        <div className="dhead"><span className="num">{d.n}</span><Pad label="Close" onPress={onClose}><Icon name="x" /></Pad></div>
        <div className="cards" ref={row} onScroll={(e) => { const el = e.currentTarget; setI(Math.round((el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)) * 3)); }}>
          {d.cards.map((c, k) => (
            <div className="card" key={c.k} role="group" aria-label={`${k + 1} of 4: ${c.k}`}>
              <div className="scr">{c.art}</div>
              <div className="cap">{c.k}<small>{c.cap}</small></div>
              {c.k === 'Test' && <QuizPads d={d} />}
            </div>
          ))}
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <Pad label="Previous card" onPress={() => go(Math.max(0, i - 1))}><Icon name="back" /></Pad>
          <div className="sdots" aria-hidden="true">{[0, 1, 2, 3].map((k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
          <Pad label="Next card" onPress={() => go(Math.min(3, i + 1))}><Icon name="next" /></Pad>
        </div>
      </div>
    </div>
  );
}

function QuizPads({ d }: { d: DeviceDef }) {
  const [pick, setPick] = useState<number | null>(null);
  const q = d.quiz;
  const right = pick === q.a;
  return (
    <div className="quiz">
      <div className="q">{q.q}</div>
      <div className="opts">
        {q.o.map((o, k) => (
          <Pad key={k} tone="b" label={o} glow={pick === k ? (k === q.a ? 'good' : 'bad') : null} onPress={() => { setPick(k); tone(k === q.a ? 523 : 196, 0.25); }}>{o}</Pad>
        ))}
      </div>
      <div className="why" aria-live="polite">{pick == null ? '' : right ? q.why : q.no[pick] ?? ''}</div>
    </div>
  );
}
