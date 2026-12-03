import { lazy, type ReactNode, type LazyExoticComponent, type ComponentType } from 'react';

export type Quiz = { q: string; o: string[]; a: number; why: string; no: Record<number, string> };
export type Card = { k: 'Try' | 'Notice' | 'Look' | 'Test'; cap: string; art: ReactNode };
export type DeviceDef = { id: string; n: number; glyph: string; finish: '' | 'b' | 'blue' | 'hum'; C: LazyExoticComponent<ComponentType>; cards: Card[]; quiz: Quiz };

/* small illustration kit for the help cards (drawn on a dark screen) */
const B = '#76aef0', O = '#f08a52', Y = '#f2ce00', W = '#ece8e0', G = '#3a4050';
const Hand = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}l6 -14a3 3 0 0 1 5 2l-2 8h9a4 4 0 0 1 4 5l-2 9a6 6 0 0 1-6 5h-8a5 5 0 0 1-4-2z`} fill={W} opacity=".9" />;
const Knob = ({ x, y, r = 16, a = 0 }: { x: number; y: number; r?: number; a?: number }) => (<g><circle cx={x} cy={y} r={r} fill={W} /><line x1={x} y1={y} x2={x + r * 0.8 * Math.sin(a)} y2={y - r * 0.8 * Math.cos(a)} stroke={O} strokeWidth="3" strokeLinecap="round" /></g>);
const Turn = ({ x, y, r }: { x: number; y: number; r: number }) => <path d={`M${x + r} ${y - 6}a${r} ${r} 0 0 1 -8 ${r + 4}`} stroke={Y} strokeWidth="3" fill="none" strokeLinecap="round" markerEnd="url(#ah)" />;
const Defs = () => <defs><marker id="ah" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={Y} /></marker></defs>;
const Clock = ({ x, y, lit = [] as number[] }: { x: number; y: number; lit?: number[] }) => (<g>{Array.from({ length: 9 }, (_, i) => { const k = i + 1, a = (k / 9) * 6.283 - 1.571; const on = lit.includes(k); return <circle key={k} cx={x + 18 * Math.cos(a)} cy={y + 18 * Math.sin(a)} r={on ? 4.5 : 3} fill={on ? (k % 3 === 0 && k !== 9 ? O : k === 9 ? W : B) : G} />; })}</g>);
const Pads = ({ good }: { good: number }) => <g>{[0, 1, 2].map((i) => <rect key={i} x={22 + i * 28} y="34" width="20" height="26" rx="6" fill={i === good ? '#74c77a' : G} />)}</g>;
const art = (children: ReactNode) => <svg viewBox="0 0 120 90" aria-hidden="true"><Defs />{children}</svg>;
const poly = (n: number, r: number, cx = 60, cy = 45) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 - 1.571; return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`; }).join(' ');

export const DEVICES: DeviceDef[] = [
  { id: 'pi', n: 1, glyph: 'π', finish: '', C: lazy(() => import('./D1')),
    cards: [
      { k: 'Try', cap: 'Turn the knob.', art: art(<><Knob x={60} y={45} r={20} a={0.8} /><Turn x={60} y={45} r={26} /></>) },
      { k: 'Notice', cap: 'Shared digits light.', art: art(<><circle cx="60" cy="45" r="28" fill="none" stroke={W} strokeWidth="1.5" /><polygon points={poly(6, 28)} fill="none" stroke={B} strokeWidth="2" /><text x="60" y="51" textAnchor="middle" fontSize="15" fill={Y} fontFamily="IBM Plex Mono">3.14</text></>) },
      { k: 'Look', cap: '6 → 3 → 6 → 3', art: art(<><Clock x={42} y={45} lit={[6]} /><Clock x={82} y={45} lit={[3]} /></>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={1} />) },
    ],
    quiz: { q: 'Archimedes wrote 223/71 < π < 22/7 after 96 sides. Compare with the 96-side row in the table. What do you see?', o: ['His bounds are exactly the table values', 'His bounds are a little looser than the exact ones', 'His bounds are tighter than the exact ones'], a: 1,
      why: 'The exact 96-side values are 3.1410319509 and 3.1427145996. 223/71 = 3.1408450704 sits just below the inside value and 22/7 = 3.1428571429 just above the outside one. He had to round square roots by hand, and he always rounded in the safe direction, so his trap is slightly wider but still true.',
      no: { 0: 'Close, but check the digits. 22/7 is 3.142857…, while the 96-side outside value is 3.142714…', 2: 'Tighter would be wrong, since the exact polygon values are the best you can get from 96 sides. Check the digits.' } } },
  { id: 'circle', n: 2, glyph: '◯', finish: 'b', C: lazy(() => import('./D2')),
    cards: [
      { k: 'Try', cap: 'Hold +◯.', art: art(<>{[8, 14, 20, 26, 32].map((r) => <circle key={r} cx="60" cy="45" r={r} fill="none" stroke={B} strokeWidth="1.5" />)}<Hand x={84} y={78} /></>) },
      { k: 'Notice', cap: '~400: ∞ blooms.', art: art(<><circle cx="60" cy="45" r="32" fill="#2a4a78" /><path d="M60 45c-10-14-28-14-28 0s18 14 28 0 28-14 28 0-18 14-28 0" stroke={Y} strokeWidth="3" fill="none" /></>) },
      { k: 'Look', cap: '▦ off: grey.', art: art(<><circle cx="36" cy="45" r="22" fill="#2a4a78" /><path d="M36 45c-6-8-16-8-16 0s10 8 16 0 16-8 16 0-10 8-16 0" stroke={Y} strokeWidth="2" fill="none" /><text x="60" y="50" textAnchor="middle" fill={W} fontSize="14">→</text><circle cx="86" cy="45" r="22" fill="#4a6a95" /></>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={0} />) },
    ],
    quiz: { q: 'The dot is at the very top of the circle. What are the sine and the cosine right then?', o: ['sine 1, cosine 0', 'sine 0, cosine 1', 'both about 0.71'], a: 0,
      why: 'At the top the height is as big as it gets, 1, and the dot is neither left nor right, so the sideways position is 0. Step through with the transport buttons to θ = 90° and read the caption.',
      no: { 1: 'That is the rightmost point, at θ = 0°. At the top the height is the big one.', 2: 'That is halfway up, at 45°, where sine and cosine are equal.' } } },
  { id: 'dance', n: 3, glyph: '∿', finish: '', C: lazy(() => import('./D3')),
    cards: [
      { k: 'Try', cap: 'Tap a pad.', art: art(<>{[0, 1, 2].map((i) => [0, 1, 2].map((j) => <rect key={`${i}${j}`} x={30 + i * 22} y={12 + j * 22} width="18" height="18" rx="5" fill={i === 1 && j === 1 ? B : G} />))}<Hand x={76} y={66} /></>) },
      { k: 'Notice', cap: '9 snapshots.', art: art(<>{Array.from({ length: 9 }, (_, j) => { const t = (j / 9) * 6.283; return <circle key={j} cx={60 + 30 * Math.sin(2 * t)} cy={45 - 30 * Math.sin(5 * t + 1.57)} r="4" fill={Y} />; })}</>) },
      { k: 'Look', cap: 'a ↔ 9 − a', art: art(<><path d="M20 45c10-30 30 30 40 0" stroke={B} strokeWidth="2.5" fill="none" /><path d="M100 45c-10-30-30 30-40 0" stroke={O} strokeWidth="2.5" fill="none" /><line x1="60" y1="10" x2="60" y2="80" stroke={W} strokeDasharray="3 3" /></>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={1} />) },
    ],
    quiz: { q: 'With 9 snapshots per loop, which speed looks exactly like speed 2?', o: ['Speed 4', 'Speed 11', 'Speed 18'], a: 1,
      why: '11 is 2 plus 9, and 9 snapshots per loop cannot tell a speed from itself plus 9. Its digital root is 2. Try a = 11 in the big view.',
      no: { 0: '4 is 2 doubled. Its snapshots are the same dots visited in a different order, not the same picture.', 2: '18 is a multiple of 9, so with 9 snapshots it looks frozen, like speed 9.' } } },
  { id: 'collatz', n: 4, glyph: '421', finish: 'blue', C: lazy(() => import('./D4')),
    cards: [
      { k: 'Try', cap: 'Type. Drop ▶.', art: art(<><circle cx="60" cy="45" r="20" fill={O} /><path d="M54 35l16 10-16 10z" fill={W} /></>) },
      { k: 'Notice', cap: 'Up, down… 4 2 1.', art: art(<polyline points="10,70 22,40 30,60 42,20 52,55 64,35 76,62 88,72 100,78 110,80" fill="none" stroke={B} strokeWidth="2.5" />) },
      { k: 'Look', cap: '3·6·9 never return.', art: art(<><Clock x={40} y={45} lit={[9]} /><text x="62" y="50" fill={W} fontSize="14">→</text><Clock x={90} y={45} lit={[1, 4, 7]} /></>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={1} />) },
    ],
    quiz: { q: 'Which statement about the 4, 2, 1 loop is accurate?', o: ['It has been proved that every whole number reaches it', 'Every positive start checked so far reaches it, but it is unproven', 'Some positive numbers are known to escape to infinity'], a: 1,
      why: 'Computers have checked every start up to 2^71, about 2.36 × 10^21, and all of them reach 1. No proof covers all numbers, and no counterexample is known.',
      no: { 0: 'Not yet. It is the Collatz conjecture, and it is still open.', 2: 'No such number is known. If one exists, it is bigger than 2.36 × 10^21.' } } },
  { id: 'mandel', n: 5, glyph: '⊛', finish: 'b', C: lazy(() => import('./D5')),
    cards: [
      { k: 'Try', cap: 'Pinch. Tap.', art: art(<><path d="M60 20c20 0 30 14 26 25-4 12-16 20-26 20-14 0-26-8-26-20s10-25 26-25z" fill={G} /><circle cx="28" cy="45" r="9" fill={G} /><Hand x={70} y={70} /></>) },
      { k: 'Notice', cap: 'Loop length.', art: art(<><circle cx="60" cy="45" r="24" fill={G} /><polygon points={poly(3, 14)} fill="none" stroke={Y} strokeWidth="2" /><text x="60" y="84" textAnchor="middle" fill={W} fontSize="11" fontFamily="IBM Plex Mono">3</text></>) },
      { k: 'Look', cap: '1 2 4 5 7 8 /9', art: art(<>{[1, 2, 3, 4, 5, 6, 7, 8].map((p, i) => <rect key={p} x={8 + i * 13.5} y="36" width="11" height="18" rx="4" fill={p % 3 === 0 ? O : B} />)}</>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={2} />) },
    ],
    quiz: { q: 'How many bulbs with loop length 9 touch the big heart shape directly?', o: ['9', '8', '6', '3'], a: 2,
      why: 'Only fractions p/9 in lowest terms give period 9: 1/9, 2/9, 4/9, 5/9, 7/9 and 8/9. 3/9 and 6/9 simplify to thirds. That is 6, the number of units on the nine-clock.',
      no: { 0: 'Nine would include 0/9 and the ones that simplify. Only fractions in lowest terms count.', 1: 'Close. Two of the eight simplify: 3/9 and 6/9.', 3: 'Three is the loop length of the 3/9 and 6/9 spots. The question is about length 9.' } } },
  { id: 'globe', n: 6, glyph: '◐', finish: 'blue', C: lazy(() => import('./D6')),
    cards: [
      { k: 'Try', cap: 'Drag P.', art: art(<><ellipse cx="60" cy="72" rx="50" ry="9" fill="none" stroke={G} strokeWidth="2" /><circle cx="60" cy="44" r="24" fill="none" stroke={B} strokeWidth="2" /><circle cx="96" cy="72" r="4" fill={Y} /><Hand x={98} y={86} /></>) },
      { k: 'Notice', cap: 'Far → top.', art: art(<><circle cx="60" cy="44" r="24" fill="none" stroke={B} strokeWidth="2" /><circle cx="60" cy="20" r="5" fill={Y} /><line x1="60" y1="20" x2="112" y2="72" stroke={Y} strokeDasharray="3 3" /></>) },
      { k: 'Look', cap: '9 on the equator.', art: art(<><ellipse cx="60" cy="45" rx="34" ry="10" fill="none" stroke={B} strokeWidth="2" />{Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return <circle key={i} cx={60 + 34 * Math.cos(a)} cy={45 + 10 * Math.sin(a)} r="3" fill={Y} />; })}</>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={1} />) },
    ],
    quiz: { q: 'P sits on the unit circle, 1 unit from where the ball touches the floor. Where is Q?', o: ['At the top of the ball', 'On the equator, exactly halfway up', 'At the bottom, touching the floor'], a: 1,
      why: 'The height is r² ÷ (1 + r²). At r = 1 that is 1 ÷ 2, so Q is halfway up, on the equator. The whole unit circle lands on the equator.',
      no: { 0: 'Only infinity lands at the top. A point at distance 1 is still close by.', 2: 'Only the point 0 itself lands at the bottom.' } } },
  { id: 'hopf', n: 7, glyph: '⊚', finish: 'b', C: lazy(() => import('./D7')),
    cards: [
      { k: 'Try', cap: 'Turn. Drag.', art: art(<><circle cx="48" cy="45" r="22" fill="none" stroke={B} strokeWidth="2.5" /><circle cx="72" cy="45" r="22" fill="none" stroke={O} strokeWidth="2.5" /><Turn x={60} y={45} r={30} /></>) },
      { k: 'Notice', cap: 'Never touch.', art: art(<><circle cx="48" cy="45" r="20" fill="none" stroke={B} strokeWidth="3" /><ellipse cx="72" cy="45" rx="20" ry="9" fill="none" stroke={O} strokeWidth="3" /></>) },
      { k: 'Look', cap: 'n(n−1)/2', art: art(<text x="60" y="54" textAnchor="middle" fill={Y} fontSize="22" fontFamily="IBM Plex Mono">2,556</text>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={2} />) },
    ],
    quiz: { q: 'There are 72 circles on screen. How many linked pairs is that?', o: ['72', '144', '2,556', '5,184'], a: 2,
      why: 'Every pair is linked once. The number of pairs from 72 is 72 × 71 ÷ 2 = 2,556.',
      no: { 0: 'That counts circles, not pairs.', 1: 'Each circle links with 71 others, not just two.', 3: '72 × 72 counts each pair twice and pairs each circle with itself. Use 72 × 71 ÷ 2.' } } },
  { id: 'plate', n: 8, glyph: '⁘', finish: '', C: lazy(() => import('./D8')),
    cards: [
      { k: 'Try', cap: 'Turn the dial.', art: art(<><Knob x={60} y={45} r={24} a={-0.6} /><Turn x={60} y={45} r={30} /></>) },
      { k: 'Notice', cap: 'Sand finds still lines.', art: art(<><rect x="25" y="10" width="70" height="70" rx="4" fill="#0a0f1c" />{[0, 1, 2, 3].map((i) => <line key={i} x1="25" y1={24 + i * 14} x2="95" y2={24 + i * 14} stroke={W} strokeDasharray="1 2" />)}</>) },
      { k: 'Look', cap: 'Wave: ↑ blue ↓ orange.', art: art(<><rect x="25" y="10" width="35" height="70" fill={B} opacity=".7" /><rect x="60" y="10" width="35" height="70" fill={O} opacity=".7" /><line x1="60" y1="10" x2="60" y2="80" stroke={W} strokeWidth="2" strokeDasharray="1 2" /></>) },
      { k: 'Test', cap: 'Pick one.', art: art(<Pads good={1} />) },
    ],
    quiz: { q: 'You double the frequency on the plate (one octave up). Roughly how much closer do the sand lines get?', o: ['Twice as close', 'About 1.41 times closer', 'Four times closer', 'No change'], a: 1,
      why: 'On a stiff plate the frequency grows with the square of how many wiggles fit across. Double the frequency and the wiggles grow by the square root of 2, about 1.41.',
      no: { 0: 'That is what happens on a string or in air, where frequency and wiggles grow together. A plate bends, and bending is different.', 2: 'That would need four times the frequency, two octaves.', 3: 'Turn the dial from 2,041 Hz to 4,082 Hz and look again.' } } },
];
