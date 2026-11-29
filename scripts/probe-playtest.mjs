// Playtest: loads the real game in headless Chromium and plays it with the
// same inputs a player uses (click to begin, keys 1-3 + arrows, one pointer
// drag), through the whole loop: title -> play -> all three rings settle ->
// breathing cue -> goodnight -> restart. Asserts zero console errors and zero
// requests outside localhost. Usage: node scripts/probe-playtest.mjs
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire('/home/hatch/workspace/makefun/budget-site/scripts/x.js');
const { chromium } = require('playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const root = process.env.REPO_ROOT || join(here, '..');
const port = 8094;
const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome`;

const server = spawn('node', ['serve.ts', '--port', String(port)], { cwd: root, stdio: 'pipe' });
await new Promise((r) => { server.stdout.on('data', () => r()); setTimeout(r, 3000); });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-gpu'] });
const errors = [];
const external = [];
const failures = [];
function check(name, ok, detail) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail !== undefined ? ` (${detail})` : ''}`);
  if (!ok) failures.push(name);
}

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 480 } });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('request', (req) => { if (!req.url().startsWith(`http://127.0.0.1:${port}`)) external.push(req.url()); });

  await page.goto(`http://127.0.0.1:${port}/index.html?seed=1`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  const state = () => page.evaluate(() => window.LULLOCK.state);

  let s = await state();
  check('title screen at load', s.phase === 'title', s.phase);

  // Click to begin.
  await page.mouse.click(640, 240);
  await page.waitForTimeout(300);
  s = await state();
  check('click begins play', s.phase === 'play', s.phase);

  // One real pointer drag on the outer ring: grab its east point and drag
  // along an arc; the ring must turn.
  const before = (await state()).rings[2].angle;
  await page.mouse.move(640 + 160, 269);
  await page.mouse.down();
  for (let step = 1; step <= 10; step += 1) {
    const a = (step * 2 * Math.PI) / 180;
    await page.mouse.move(640 + 160 * Math.cos(a), 269 + 160 * Math.sin(a), { steps: 2 });
    await page.waitForTimeout(30);
  }
  await page.mouse.up();
  const after = (await state()).rings[2].angle;
  check('pointer drag turns a ring', Math.abs(after - before) > 2, `angle ${before.toFixed(1)} -> ${after.toFixed(1)}`);

  // Keyboard autopilot: pick each ring and hold the arrow that shrinks its
  // error, until it settles. Same keys a player would use.
  const deadline = Date.now() + 240000;
  let settledAtStart = (await state()).settled;
  for (let ring = 0; ring < 3 && Date.now() < deadline; ring += 1) {
    await page.keyboard.press(`Digit${ring + 1}`);
    for (;;) {
      s = await state();
      if (s.rings[ring].settled || Date.now() > deadline) break;
      const err = ((s.rings[ring].target - s.rings[ring].angle + 540) % 360) - 180;
      const key = err > 0 ? 'ArrowRight' : 'ArrowLeft';
      await page.keyboard.down(key);
      await page.waitForTimeout(150);
      await page.keyboard.up(key);
    }
    s = await state();
    check(`ring ${ring + 1} settles by keyboard`, s.rings[ring].settled, `settled=${s.settled}`);
  }
  s = await state();
  check('all three rings settled', s.settled === 3, `settled=${s.settled}`);
  check('room dimmed after settling', s.dim > 0.4, `dim=${s.dim.toFixed(2)}`);

  // The breathing cue follows on its own.
  let breatheSeen = false;
  for (let i = 0; i < 40; i += 1) {
    s = await state();
    if (s.phase === 'breathe') { breatheSeen = true; break; }
    await page.waitForTimeout(500);
  }
  check('breathing cue begins', breatheSeen, s.phase);
  const breaths0 = (await state()).breathsDone;
  await page.waitForTimeout(11000);
  const breaths1 = (await state()).breathsDone;
  check('breaths advance slowly', breaths1 > breaths0, `${breaths0} -> ${breaths1}`);

  // Wait out the three slow breaths into goodnight.
  let goodnight = false;
  for (let i = 0; i < 60; i += 1) {
    s = await state();
    if (s.phase === 'goodnight') { goodnight = true; break; }
    await page.waitForTimeout(1000);
  }
  check('session ends on goodnight', goodnight, s.phase);

  // R starts a fresh session.
  await page.keyboard.press('KeyR');
  await page.waitForTimeout(300);
  s = await state();
  check('R restarts to title', s.phase === 'title' && s.settled === 0, s.phase);

  check('zero console/page errors', errors.length === 0, errors.join('; ') || 'none');
  check('zero external requests', external.length === 0, external.join(', ') || 'none');
} finally {
  await browser.close();
  server.kill();
}

if (failures.length) {
  console.error(`\n${failures.length} FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
console.log('\nplaytest OK');
