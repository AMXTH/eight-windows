# Eight devices — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (owner asked for all eight in one go; native execution). Steps use `- [ ]`.

**Goal:** A phone-first PWA of eight rubbery maths devices, with splash, picture help cards, a personal notebook on each device's back, and dev notes (GitHub issues with uploaded, marked-up images in colour).

**Architecture:** Vite + React + TS + Zustand, like Ear Candy. Each device = a pure maths module in `src/math/` (unit-tested against `handoff/source/claims`) + an engine that draws on a canvas + a React face built from the `src/hw/` kit. One shared rAF ticker; a device animates only while visible.

**Tech Stack:** Vite 6, React 18, TypeScript 5, Zustand 5, vite-plugin-pwa, Vitest + jsdom, Playwright (smoke).

**Spec:** `docs/brief/index.html` (approved 3 Dec 2026) + owner's follow-ups in chat:
- W8: a wave-under-sand toggle on the face.
- W2: no shove/hold back; pluck + add-circle + rate knob; moiré via ▦ pixel pad.
- Dev notes: upload images, capture device, marker icon, 4+ colour choices, undo.
- Lenses and interpretations out. Words minimal; symbols first.

## Global Constraints
- Colours: cream `#ece8e0`, navy `#16203a`, blue `#1960AE`, hum `#c2541f`, still `#5a5d66`; dark theme = inverse (navy table `#0f1522`, cream ink, bodies swapped).
- Fonts: Bricolage Grotesque, Atkinson Hyperlegible, IBM Plex Mono.
- Sound off by default; tones `196 × 2^(v/9)`. Haptics via `navigator.vibrate` (Android).
- Targets ≥ 48 px; fits 360 px both orientations; no sideways scroll.
- Labels: Collatz stays unproven (an "open" lamp). No interpretation text on devices.
- `base: '/eight-windows/'`; Pages deploys `dist/` (baseline + brief copied from `public/`).
- Commits end with the Co-Authored-By / Claude-Session lines.

## Review Focus
1. Phone rotated to landscape mid-device → canvases refit, no overflow (smoke at 640×360).
2. Huge / negative / zero Collatz starts → exact BigInt, negative loops detected, no hang (test).
3. W2 circle count at the cap (2000) → stops adding, no freeze.
4. Notes with images and no token → saved locally, Copy-all fallback, nothing lost (test).
5. W8 data fetch fails or is slow → drum plate still works, a lamp shows loading (test pin: plate math handles missing data).

## Files
- `src/math/{dr,pi,collatz,lissajous,mandel,sphere,hopf,plate,cam}.ts` + `tests/*.test.ts`
- `src/hw/*` kit; `src/core/{ticker,sound,haptics,settings}.ts`
- `src/devices/D1..D8.tsx`, `src/devices/registry.ts` (help cards + quiz per device)
- `src/shell/{App,Splash,Shelf,DeviceFrame,Help,Quiz,Notebook,Settings}.tsx`
- `src/devnotes/*` ported from Ear Candy + colour markup + capture
- `scripts/w8json.mjs` → `public/w8data.json`

## Tasks
### Task 1: Scaffold + hw kit + shell
- [ ] Vite/TS/PWA config, Pages workflow builds `dist` (tests must pass first).
- [ ] hw kit (Pad, Knob [angle drag, detents or continuous], Lever, Gear, NineClock, Screen/useCanvas), table + themes.
- [ ] Splash, Shelf (scroll-snap, swipe, ‹ › pads, keyboard), DeviceFrame (flip ↻, ? help, ✎ dev).
- [ ] Commit.

### Task 2: Maths modules (TDD)
- [ ] `pi.ts`: `polygon(n) → {inside, outside, agree}`; test: n=96 → 3.141031950891 / 3.142714599645 / agree 2; n=6144 agree 6.
- [ ] `collatz.ts`: `trajectory(n: bigint)` with cycle stop; test: 27 → 111 steps, peak 9232; -5 → cycle length 5; -17 → 18; 3n+1 dr ∈ {1,4,7}.
- [ ] `lissajous.ts`: `strobe(a,b,phase)` distinct points; test table row b=3 quarter phase = `9 9 3 9 9 3 9 9 2`; `crossings(a,b)=2ab-a-b`.
- [ ] `mandel.ts`: `period(x,y)`; test ninths centres → 9; 3/9 → 3.
- [ ] `hopf.ts`: `fibre(p,s)`, `pairs(n)`; test 72 → 2556, 106 → 5565, linking number ±1 for two fibres.
- [ ] `plate.ts`: drum ladder + `dr`; test N list first 10 and roots; free-plate response from data (fixture of 2 modes) normalised so centre = 1.
- [ ] Commit.

### Task 3–10: Devices 1–8 (one commit each)
Each: face per brief, help cards (Try/Notice/Look/Test icons), Test = quiz from CONTENT.md played on pads (green/red glow), probe context for notes.
- D1 π squeezer: knob doubles, 6/7 start pads, shared-digit LCD, nine-clock.
- D2 circle stacker: +◯ (hold), rate knob, pluck, ▦ pixels, view lever (front circles / side cone to ∞ point), sine/cosine shadows.
- D3 Lissajous jukebox: 6×6 pad grid of mini-screens, strobe 9 lever, mirror a→9−a, +9, focus screen.
- D4 4·2·1 machine: keypad entry (BigInt), drop ▶, path screen, nine-clock, open-question lamp.
- D5 loop scope: pinch/drag zoom, tap orbit, ninth buttons (3/9, 6/9 orange), period colours.
- D6 snow globe: drag P, walk-to-∞, 1/z lever, shape pads (circle, line, grid, nine with jump 1/2/4), ∞ LED.
- D7 ring chain: drag rotate, 4-D flow knob, rings gear (1/3/5), per-ring knob, poles lever, pair counter.
- D8 sand plate: big dial with gearbox (· ·· ⁖), magnet ⇤ ⇥ to resonances, wave lever (owner), plate cartridges (□ ▭ drum), pour, sound, chart drawer (35 photos).

### Task 11: Notes
- [ ] Notebook (back of device): sketch on frozen frame, text, ⏺ snapshot restores device state; stack view; export JSON. Stored in IndexedDB.
- [ ] Dev notes: port Ear Candy (`REPO='AMXTH/eight-windows'`), Markup with marker icon, colours (red, amber, blue, green, white), stroke size, undo; image from gallery or capture-device.
- [ ] Tests: github client with fake fetch (labels, image upload path, failure keeps queue).

### Task 12: Ship
- [ ] Smoke test: every device opens, main control pressed, no errors, no overflow at 360×640 and 640×360.
- [ ] Phone screenshots, decisions file, reviews.json empty, push, check Pages.
