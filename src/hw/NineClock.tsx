import { family } from '../math/dr';
/** Nine LEDs, 9 at the top. Lit digit glows blue (1-2-4-8-7-5), orange (3, 6) or white (9). */
export function NineClock({ lit, ghost, size = 84, label = 'Digital root' }: { lit: number; ghost?: number; size?: number; label?: string }) {
  const leds = [];
  for (let k = 1; k <= 9; k++) {
    const a = (k / 9) * 2 * Math.PI - Math.PI / 2, x = 34 * Math.cos(a), y = 34 * Math.sin(a);
    const f = k === lit ? family(k) : 'none';
    const cls = f === 'unit' ? 'led u' : f === 'hum' ? 'led h' : f === 'still' ? 'led s' : k === ghost ? 'led ghost' : 'led';
    leds.push(<circle key={k} className={cls} cx={x.toFixed(1)} cy={y.toFixed(1)} r={k === lit ? 7 : 5} />);
  }
  return (
    <svg className="clock" width={size} height={size} viewBox="-50 -50 100 100" role="img" aria-label={`${label}: ${lit || '—'}`} style={{ flex: 'none' }}>
      <circle r="48" fill="#070b16" /><circle r="48" fill="none" stroke="rgba(255,255,255,.14)" />
      {leds}
      <text x="0" y="8" textAnchor="middle" fontSize="22" fill="#ece8e0">{lit || '·'}</text>
    </svg>
  );
}
