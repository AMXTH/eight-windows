import { useEffect, useRef, useState } from 'react';
import { REDUCED } from '../core/ticker';

const R = 36;
const pos = (k: number): [number, number] => { const a = ((k - 1) / 8) * 2 * Math.PI - Math.PI / 2; return [50 + R * Math.cos(a), 50 + R * Math.sin(a)]; };

/** Eight pads tumble in round a still 9; the doubling loop lights in blue, 3 and 6 meet through the centre. Tap to skip. */
export function Splash({ onDone }: { onDone: () => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const [out, setOut] = useState(false);
  const finish = () => { setOut(true); setTimeout(onDone, 450); };
  useEffect(() => {
    const s = svg.current; if (!s) return;
    if (REDUCED) { const t = setTimeout(finish, 900); return () => clearTimeout(t); }
    s.animate([{ transform: 'rotate(-90deg) scale(.6)' }, { transform: 'rotate(0) scale(1)' }], { duration: 1200, easing: 'cubic-bezier(.2,1.3,.4,1)' });
    s.querySelectorAll('.sp-p').forEach((g, i) => (g as SVGElement).animate([{ opacity: 0, transform: 'translateY(-30px) scale(.3)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: i * 90, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'backwards' }));
    s.querySelector('.sp-l')!.animate([{ opacity: 0 }, { opacity: 0.8 }], { duration: 400, delay: 900, fill: 'forwards' });
    s.querySelector('.sp-u')!.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1100, delay: 1200, fill: 'forwards', easing: 'ease-in-out' });
    s.querySelector('.sp-h')!.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 600, delay: 2300, fill: 'forwards' });
    s.querySelector('.sp-w')!.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 500, delay: 2900 });
    const t = setTimeout(finish, 3400); return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const loop = [1, 2, 4, 8, 7, 5, 1].map(pos).map((p) => p.join(',')).join(' ');
  return (
    <div className={`splash ${out ? 'out' : ''}`} onPointerDown={finish} role="button" aria-label="Skip intro">
      <div className="dev b"><div className="scr">
        <svg ref={svg} viewBox="0 0 100 100" style={{ transformOrigin: '50% 50%' }} aria-hidden="true">
          <defs>
            <radialGradient id="pg" cx=".35" cy=".28"><stop offset="0" stopColor="#fbf8f2" /><stop offset="1" stopColor="#cfc8b8" /></radialGradient>
            <radialGradient id="wg" cx=".5" cy=".4"><stop offset="0" stopColor="#1d2640" /><stop offset="1" stopColor="#03060d" /></radialGradient>
          </defs>
          <line className="sp-l" x1="50" y1="6" x2="50" y2="94" stroke="#a3a6ad" strokeDasharray="1.5 2" strokeWidth=".4" opacity={REDUCED ? 0.8 : 0} />
          <polyline className="sp-u" points={loop} fill="none" stroke="#76aef0" strokeWidth="1.1" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={REDUCED ? 0 : 1} />
          <polyline className="sp-h" points={`${pos(3).join(',')} 50,50 ${pos(6).join(',')}`} fill="none" stroke="#f08a52" strokeWidth="1.1" pathLength={1} strokeDasharray="1" strokeDashoffset={REDUCED ? 0 : 1} />
          <g className="sp-w" style={{ transformOrigin: '50px 50px' }}>
            <circle cx="50" cy="50" r="11" fill="url(#wg)" stroke="rgba(255,255,255,.18)" strokeWidth=".6" />
            <text x="50" y="54.5" textAnchor="middle" fontFamily="Bricolage Grotesque" fontWeight="800" fontSize="12" fill="#a3a6ad">9</text>
          </g>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((k) => { const [x, y] = pos(k); return (
            <g key={k} className="sp-p" style={{ transformOrigin: `${x}px ${y}px` }}>
              <rect x={x - 7} y={y - 6} width="14" height="14" rx="4" fill="rgba(0,0,0,.45)" />
              <rect x={x - 7} y={y - 7.5} width="14" height="14" rx="4" fill="url(#pg)" />
              <text x={x} y={y + 2.6} textAnchor="middle" fontFamily="IBM Plex Mono" fontWeight="500" fontSize="7" fill={k % 3 === 0 ? '#c2541f' : '#1960AE'}>{k}</text>
            </g>); })}
        </svg>
      </div></div>
    </div>
  );
}
