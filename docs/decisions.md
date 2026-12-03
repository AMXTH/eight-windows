# Decisions made on the owner's behalf

Each line is a call I made without asking. Tell me in a dev note if one is wrong.

## Platform
- PWA (Vite + React + TypeScript + Zustand), deployed to GitHub Pages by Actions. It opens straight from the browser, like Ear Candy, with no store install.
- The old web app is kept at `/baseline/` and the design brief at `/brief/` for side-by-side checks. The service worker does not cache them.
- The sand-plate data (`w8data.json`, ~0.9 MB) loads only when ⑧ opens, then stays cached. The drum works before it arrives, and the □ ▭ cartridges wait with a pulsing lamp.

## Devices
- ① The knob clicks once per doubling (6 → 6144, or 7 → 7168). The "A" pad walks Archimedes' 6 → 96. The magnifier uses cancellation-free formulas so the gap is still visible at 6144 sides.
- ② "Add circle" works per press, by holding (8/s), or with the rate dial (up to 320/s), capped at 2000. Above three pixels per gap the rings are drawn smooth. Near one ring per pixel each pixel is sampled once (▦ on), so the screen's own grid makes the ∞ moiré. ▦ off averages each pixel and the moiré goes grey. Views: ◎ stack, ∿ sine/cosine shadows, ◁ side view, where the turns shrink to a point.
- ③ Tapping a cell in the ▦ grid opens it alone. The 9 snapshots sit at t = 360°·j/9 with a quarter-turn phase. "≈" detunes slowly so the snapshots drift.
- ④ Numbers are BigInt, so very long and negative starts work. The path is capped at 20,000 steps (✂ shows when it hits the cap). The "?" lamp always pulses because the conjecture is unproven. The ✓… range check (up to 10⁶) only shows that those starts reach 1. It proves nothing.
- ⑤ Rendering is progressive: coarse first, then fine. The loop length comes from `period()` with 4000 iterations. Bulb pads 3/9 and 6/9 are orange and land on period-3 bulbs.
- ⑥ Drag P on the floor, or drag the empty space to turn the view. →∞ walks P a million units out on a log scale. 1/z walks P to its inverse.
- ⑦ Tap a ring to pick it out (its base point shows on the little ball). The LCD shows the circles and n(n−1)/2 links. The 4D knob turns the projection, and the ∿ lever lets it flow on its own.
- ⑧ The wave-under-sand lever (≋) sits right under the screen. A double tap on the plate also toggles it. Gearbox: · fine (0.06% of f per degree), ·· medium (0.3%), ⁖ fast (the needle follows your finger on a 0–24 kHz square-root scale). The strip above the dial shows resonances near the needle (ticks) and chart photos (orange dots). ▤ 35 opens the chart: tap a photo to jump to our nearest resonance and pour fresh sand. Sound stays off until the speaker pad turns it on.

## Shell
- Splash: about 3.4 s, tap to skip.
- Notebook entries live on the phone (IndexedDB). Dev notes go to GitHub issues once a token is set in Settings.
- Dark theme is the inverse of the default (navy table, cream ink).
