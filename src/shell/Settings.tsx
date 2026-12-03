import { Pad, Icon, Lever, Gear } from '../hw';
import { useSettings, applyTheme, type Theme } from '../core/settings';

export function Settings({ onClose }: { onClose: () => void }) {
  const s = useSettings();
  return (
    <div className="sheet" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="dev b" role="dialog" aria-label="Settings">
        <div className="dhead"><span className="num" style={{ fontSize: 34 }}>⚙</span><Pad label="Close" onPress={onClose}><Icon name="x" /></Pad></div>
        <div className="set-grid">
          <span><Icon name="sun" /> / <Icon name="moon" /></span>
          <Gear<Theme> label="Theme" value={s.theme} onChange={(t) => { s.set({ theme: t }); applyTheme(t); }} options={[
            { v: 'system', label: 'Follow phone', face: '◐' }, { v: 'light', label: 'Cream', face: <Icon name="sun" /> }, { v: 'dark', label: 'Navy', face: <Icon name="moon" /> }]} />
          <span><Icon name="sound" /></span>
          <Lever label="Sound" on={s.sound} onToggle={(v) => s.set({ sound: v })} horizontal />
          <span>≋</span>
          <Lever label="Vibration (Android)" on={s.haptics} onToggle={(v) => s.set({ haptics: v })} horizontal />
        </div>
        <details className="tok">
          <summary><Icon name="lock" /> GitHub</summary>
          <p>For dev notes. A fine-grained token for <b>AMXTH/eight-windows</b> with <b>Issues</b> and <b>Contents</b> read and write: github.com → profile picture → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token. Stays on this phone.</p>
          <input className="field" type="password" autoComplete="off" aria-label="GitHub token" value={s.ghToken} onChange={(e) => s.set({ ghToken: e.target.value.trim() })} placeholder="github_pat_…" />
        </details>
        <p className="cap-s" style={{ marginTop: 14 }}><a href="./baseline/" style={{ color: 'inherit' }}>web version</a> · <a href="./brief/" style={{ color: 'inherit' }}>brief</a></p>
      </div>
    </div>
  );
}
