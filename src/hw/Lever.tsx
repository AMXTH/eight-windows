import { buzz } from '../core/haptics';
export function Lever({ label, on, onToggle, horizontal, mark, caption }: { label: string; on: boolean; onToggle: (v: boolean) => void; horizontal?: boolean; mark?: string; caption?: string }) {
  return (
    <span className="lever-w">
      <button type="button" role="switch" aria-checked={on} aria-label={label} title={label} className={`lever ${horizontal ? 'h' : ''} ${on ? 'on' : ''}`} onClick={() => { buzz(8); onToggle(!on); }}><i>{mark}</i></button>
      {caption && <span aria-hidden="true">{caption}</span>}
    </span>
  );
}
