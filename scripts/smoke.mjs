// Browser smoke test: every device opens, its main pad is pressed, no page errors, no sideways scroll at 360×640 and 640×360.
// Usage: node scripts/smoke.mjs [shotDir]   (needs `npm run build` first)
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const IDS = ['pi', 'circle', 'dance', 'collatz', 'mandel', 'globe', 'hopf', 'plate'];
const shots = process.argv[2];
const srv = spawn('npx', ['vite', 'preview', '--port', '4317', '--strictPort'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const b = await chromium.launch(process.env.CI ? {} : { executablePath: '/opt/pw-browsers/chromium' });
let fail = 0;
try {
  for (const [w, h] of [[360, 640], [640, 360]]) {
    const page = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto('http://localhost:4317/eight-windows/#pi');
    await page.waitForSelector('.splash'); await page.mouse.click(w / 2, h / 2); await page.waitForTimeout(900);
    for (const id of IDS) {
      await page.evaluate((i) => { location.hash = i; }, id); await page.waitForTimeout(1300);
      const slide = page.locator('section.slide[aria-hidden="false"]');
      const pad = slide.locator('.face.front .split button.pad:not([disabled])').first();
      await pad.dispatchEvent('pointerdown'); await pad.dispatchEvent('pointerup'); await page.waitForTimeout(700);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (shots) await page.screenshot({ path: `${shots}/${w}x${h}-${id}.png` });
      const ok = over <= 0 && errs.length === 0;
      if (!ok) fail++;
      console.log(`${ok ? '✓' : '✗'} ${w}x${h} ${id}${over > 0 ? ` overflow ${over}px` : ''}${errs.length ? ' ' + errs.join(' | ') : ''}`);
      errs.length = 0;
    }
    await page.close();
  }
} finally { await b.close(); srv.kill(); }
process.exit(fail ? 1 : 0);
