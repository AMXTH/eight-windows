import type { ReactNode } from 'react';
import { Pad } from './Pad';
export function Gear<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { v: T; label: string; face: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="gear" role="group" aria-label={label}>
      {options.map((o) => <Pad key={String(o.v)} tone="b" label={o.label} pressed={o.v === value} onPress={() => onChange(o.v)}>{o.face}</Pad>)}
    </div>
  );
}
