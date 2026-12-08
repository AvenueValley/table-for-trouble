// Browser smoke test for the SEATING UI, driven by Playwright (installed as a
// dev dep, LOG.md D15). Replaces the old raw-CDP startup check: now we assert
// real interactions, seating invariants from the UI's point of view, stable DOM
// node identity across re-renders, and no console errors.
//
// Uses the cached Playwright browser binary explicitly (the snap chromium is
// broken); set PLAYWRIGHT_BROWSERS_PATH or pass executablePath.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { homedir } from 'node:os';

const PORT = 8099;
const URL = `http://localhost:${PORT}/`;
const CHROME = `${homedir()}/.cache/ms-playwright/chromium-1169/chrome-linux/chrome`;

const server = spawn(process.execPath, ['scripts/serve.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
await delay(400);

let passed = 0, failed = 0;
const log = (ok, name, detail = '') => {
  if (ok) { passed++; console.log(`  ok   ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
};

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(String(e)));

try {
  await page.goto(URL, { waitUntil: 'load' });
  // Wait for the ROOM to be built (not just data-state=ready, which is set on
  // the first busy render before seeding/room-build completes).
  await page.waitForFunction(
    () => document.querySelectorAll('g.seat[data-seat-id]').length === 8,
    { timeout: 20000 },
  );

  const status = await page.locator('#status').textContent();
  log(/Relate is running/.test(status ?? ''), 'engine ready in worker', status ?? '');
  log(/8\/8 seated|· 8 guests/.test(status ?? ''), 'status shows 8 guests', status ?? '');

  const seats = page.locator('g.seat[data-seat-id]');
  const seatCount = await seats.count();
  log(seatCount === 8, 'tutorial renders 8 seats', String(seatCount));

  const tokens = page.locator('.guest-token.seated');
  log(await tokens.count() === 8, '8 seated guest tokens rendered', String(await tokens.count()));

  const strings = page.locator('.string-layer .string');
  log(await strings.count() > 0, 'relationship strings drawn for seated guests', String(await strings.count()));

  // Stable DOM identity: mark a seat node, re-render via a score-only action
  // (select a guest), and assert the SAME node object is still in the DOM.
  await page.evaluate(() => {
    const s = document.querySelector('g.seat[data-seat-id="s1"]');
    s.dataset.marker = 'keepme';
  });
  const firstChip = page.locator('.lobby-chip').first();
  // Lobby is empty when all 8 are seated, so select via a seated token instead.
  const g1 = page.locator('.guest-token[data-guest-id="g1"]');
  await g1.click();
  await page.evaluate(() => {
    const s = document.querySelector('g.seat[data-seat-id="s1"]');
    window.__sameNode = s?.dataset.marker === 'keepme';
  });
  log(await page.evaluate(() => window.__sameNode), 'seat DOM node survives a re-render (stable identity)');

  // Tap-to-seat: g1 is selected; click the TOKEN sitting on seat s3 (the
  // realistic target — tokens are tagged with their seat id so this resolves
  // as a seat click and performs a swap).
  const before = await page.evaluate(() => {
    const t = document.querySelector('.guest-token[data-guest-id="g1"]');
    return t?.getAttribute('transform');
  });
  await page.locator('.guest-token[data-seat-id="s3"]').click();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => {
    const t = document.querySelector('.guest-token[data-guest-id="g1"]');
    return t?.getAttribute('transform');
  });
  log(before !== after, 'tap-to-seat (swap) moved the guest (transform changed)', `${before} -> ${after}`);
  log(await page.locator('.guest-token[data-guest-id="g1"]').getAttribute('data-seat-id') === 's3',
    'g1 token now tagged with seat s3');

  // No parallel copy: the graph is the state. Unseat via right-click (contextmenu)
  // -> lobby chip appears, token count drops.
  const g2 = page.locator('.guest-token[data-guest-id="g2"]');
  await g2.click({ button: 'right' });
  await page.waitForTimeout(300);
  log(await page.locator('.lobby-chip').count() === 1, 'unseat puts guest in lobby', String(await page.locator('.lobby-chip').count()));
  log(await page.locator('.guest-token.seated').count() === 7, 'unseat removes the token', String(await page.locator('.guest-token.seated').count()));

  // Drag: drag the lobby chip onto a seat via pointer events (Playwright mouse).
  const chip = page.locator('.lobby-chip').first();
  const target = page.locator('g.seat[data-seat-id="s5"] .seat-circle');
  const cb = await chip.boundingBox();
  const tb = await target.boundingBox();
  await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
  await page.mouse.down();
  await page.mouse.move(cb.x + cb.width / 2 + 20, cb.y + cb.height / 2 + 20, { steps: 3 });
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  // lobby -> occupied seat: the dragged guest lands in s5 and the previous
  // occupant (g6) is bumped to the lobby. So one chip remains (a different
  // guest) and g2 is now seated at s5.
  const draggedSeated = await page.locator('.guest-token[data-guest-id="g2"][data-seat-id="s5"]').count();
  const lobbyGuest = await page.locator('.lobby-chip').first().getAttribute('data-guest-id');
  log(draggedSeated === 1, 'drag landed g2 in seat s5', String(draggedSeated));
  log(lobbyGuest !== null && lobbyGuest !== 'g2', 'previous occupant bumped to lobby', String(lobbyGuest));

  // Level switch: rebuild room with 16 seats, no console errors.
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 15000 });
  log(await page.locator('g.seat[data-seat-id]').count() === 16, 'level switch rebuilds room (16 seats)');
  const title = await page.locator('#room-title').textContent();
  log(/Seed 42|16 guests/.test(title ?? ''), 'room title updates on level switch', title ?? '');

  log(consoleErrors.length === 0, 'no console/page errors', consoleErrors.slice(0, 3).join(' | '));

  // Capture a screenshot for the demo/video later.
  await page.screenshot({ path: 'spike/ui-screenshot.png', fullPage: true });
  console.log('  (screenshot: spike/ui-screenshot.png)');
} catch (e) {
  log(false, 'smoke test threw', String(e?.stack ?? e));
} finally {
  await browser.close();
  server.kill();
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
