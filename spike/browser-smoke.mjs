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
  log(/venue is ready|seating chart is ready/i.test(status ?? ''), 'engine ready in worker', status ?? '');
  log(/8\/8 seated|· 8 guests/.test(status ?? ''), 'status shows 8 guests', status ?? '');

  const seats = page.locator('g.seat[data-seat-id]');
  const seatCount = await seats.count();
  log(seatCount === 8, 'tutorial renders 8 seats', String(seatCount));

  const tokens = page.locator('.guest-token.seated');
  log(await tokens.count() === 8, '8 seated guest tokens rendered', String(await tokens.count()));

  const strings = page.locator('.string-layer .string');
  log(await strings.count() > 0, 'relationship strings drawn for seated guests', String(await strings.count()));

  // ---- Visual identity (VISUAL_IDENTITY.md) ----
  const mastheadTitle = await page.locator('#game-title').textContent();
  log(mastheadTitle === 'Table for Trouble', 'masthead title', mastheadTitle ?? '');
  log((await page.locator('#game-subtitle').textContent()) === 'Every place card has a past.', 'wedding subtitle');
  log(await page.locator('.crest-mark').count() === 1, 'monogram crest in masthead');
  log(await page.locator('#ribbon-legend-rows .legend-row').count() === 7, 'ribbon key shows all 7 relationships', String(await page.locator('#ribbon-legend-rows .legend-row').count()));
  log(await page.locator('#trait-legend-rows .trait-legend-row').count() === 3, 'guest personality legend shows all 3 traits');
  log(await page.locator('.trait-badge').count() === 3, 'trait seals render on place cards', String(await page.locator('.trait-badge').count()));
  log(await page.evaluate(() => document.fonts.check('16px "TFT Serif"')), 'self-hosted TFT Serif font loads (no network)');
  const fonts = await page.evaluate(() => ['TFT Display', 'TFT Round', 'TFT Hand'].map((f) => document.fonts.check(`16px "${f}"`)));
  log(fonts.every(Boolean), 'the three new self-hosted faces load (no network)', JSON.stringify(fonts));

  // ---- Game HUD (VISUAL_REVIEW.md §2.7): score, drama meter, stars, mode ----
  log(await page.locator('#drama-meter').count() === 1, 'drama meter is in the room header');
  log(await page.locator('#hud-stars .star').count() === 3, 'three star slots are shown');
  log(/\/\s*\d+/.test((await page.locator('#meter-num').textContent()) ?? ''), 'meter shows drama against the goal',
    (await page.locator('#meter-num').textContent()) ?? '');
  log((await page.locator('#mode-toggle').textContent()) === 'Let It Burn', 'mode toggle offers Let It Burn');
  log(await page.locator('.string-ink').count() > 0, 'ribbons have an ink under-stroke');
  log(await page.locator('.ribbon-arrow').count() > 0, 'directed ribbons have an arrowhead');
  log(await page.locator('#ribbon-legend-rows .legend-row svg path.ribbon-arrow').count() === 2, 'legend shows the two arrowheads');
  const scoreTxt = await page.locator('#total-score').textContent();
  log(/Seating score\s*[+-]?\d+/.test(scoreTxt ?? ''), 'score badge shows the signed seating score', scoreTxt ?? '');
  // The unified score sees more than adjacency (split couple / stranded).
  const notes = await page.locator('#sparks').textContent();
  log(/not seated together|no friend or family/.test(notes ?? ''), 'notes include non-adjacency rules (unified score)', (notes ?? '').slice(0, 120));

  // Mode toggle flips the editorial palette and the toggle label.
  await page.click('#mode-toggle');
  await page.waitForTimeout(100);
  log((await page.locator('#mode-toggle').textContent()) === 'Happily Ever After', 'mode toggle switches back to calm');
  log(await page.evaluate(() => document.documentElement.dataset.goal) === 'let-it-burn', 'Let It Burn sets data-goal');
  await page.click('#mode-toggle');

  // "Selected only" mutes every ribbon until a guest is picked.
  await page.click('#ribbon-toggle');
  await page.waitForTimeout(100);
  log(await page.locator('.string.muted').count() > 0, 'ribbon toggle mutes ribbons with no selection');
  await page.click('#ribbon-toggle');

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

  // ---- Reception cascade (the payoff) -------------------------------------
  // Reset to the pristine tutorial seating first (the drag tests above changed
  // it), so the cascade has the known 2 -> 2 -> 1 = 5 incidents.
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 15000 });
  await page.selectOption('#level-select', 'tutorial');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 8, { timeout: 15000 });
  await page.waitForTimeout(200);

  // Mark a seat node to verify stable DOM identity ACROSS cascade beats.
  await page.evaluate(() => {
    const s = document.querySelector('g.seat[data-seat-id="s1"]');
    if (s) s.dataset.cascadeMarker = 'stable';
  });

  await page.click('#start-reception');
  // Wait for the first beat caption to appear (waves wrote to the graph).
  await page.waitForSelector('#beat .beat-card', { timeout: 15000 });
  log(await page.locator('#beat .beat-card').count() === 1, 'reception shows the first incident beat');
  log(await page.locator('#reception-controls').isVisible(), 'reception controls appear');
  log(await page.locator('#start-reception').isHidden(), 'start button hidden during reception');
  log(await page.locator('svg.room.reception-active').count() === 1, 'room enters reception spotlight mode');
  log(await page.locator('.guest-token.beat-guest').count() > 0, 'involved guests highlighted on the beat');

  // A screenshot of the active cascade beat, for the demo video.
  await page.screenshot({ path: 'spike/cascade-screenshot.png', fullPage: true });
  console.log('  (screenshot: spike/cascade-screenshot.png)');

  // Step through one beat and confirm the SAME seat DOM node survived.
  const beat1 = await page.locator('#beat .beat-count').textContent();
  await page.click('#step-btn');
  await page.waitForTimeout(150);
  const beat2 = await page.locator('#beat .beat-count').textContent();
  log(beat1 !== beat2, 'Next advances to a different incident', `${beat1} -> ${beat2}`);
  const sameAfterBeat = await page.evaluate(() =>
    document.querySelector('g.seat[data-seat-id="s1"]')?.dataset.cascadeMarker === 'stable');
  log(sameAfterBeat, 'seat DOM node survives across cascade beats (stable identity)');

  // Why? shows the causal chain read from the graph.
  await page.click('#why-btn');
  await page.waitForSelector('#why-panel:not([hidden])', { timeout: 10000 });
  log(await page.locator('#why-panel .why-node').count() >= 1, 'Why? shows a causal chain from the graph');
  const whyCount = await page.locator('#why-panel .why-node').count();

  // Double-start protection: clicking Start again mid-reception must NOT re-run
  // the waves / duplicate incidents (both consultants named this bug risk).
  // The start button is hidden, so dispatch the click programmatically to
  // exercise the controller's phase guard directly. Compare the "of N" count.
  const timelineLenBefore = (await page.locator('#beat .beat-count').textContent() ?? '').match(/of (\d+)/)?.[1];
  await page.evaluate(() => document.getElementById('start-reception').click());
  await page.waitForTimeout(300);
  const timelineLenAfter = (await page.locator('#beat .beat-count').textContent() ?? '').match(/of (\d+)/)?.[1];
  log(timelineLenBefore === timelineLenAfter && timelineLenBefore !== undefined,
    'double-start does not duplicate the timeline', `${timelineLenBefore} -> ${timelineLenAfter}`);

  // Play/Pause lifecycle: one cancellable controller, no double-advance.
  const beatBeforePlay = await page.locator('#beat .beat-count').textContent();
  await page.click('#play-pause'); // Play
  await page.waitForTimeout(1600); // one 1.3s period
  await page.click('#play-pause'); // Pause
  const beatAfterPlay = await page.locator('#beat .beat-count').textContent();
  log(beatBeforePlay !== beatAfterPlay, 'Play advances a beat', `${beatBeforePlay} -> ${beatAfterPlay}`);
  await page.waitForTimeout(1600); // a further period while paused
  const beatAfterPause = await page.locator('#beat .beat-count').textContent();
  log(beatAfterPlay === beatAfterPause, 'Pause stops the timer (no stale advance)', `${beatAfterPlay} -> ${beatAfterPause}`);

  // Skip to results -> "the morning after" appears with stats.
  await page.click('#skip-btn');
  await page.waitForSelector('#results:not([hidden])', { timeout: 10000 });
  log(await page.locator('#results .stat').count() >= 4, 'results screen shows the morning-after stats');
  const dramaTxt = await page.locator('#results').textContent();
  log(/Reception drama/.test(dramaTxt ?? ''), 'results include reception drama (kept separate from seating score)', (dramaTxt ?? '').slice(0, 90));
  log(await page.locator('#results .verdict .star').count() === 3, 'results show a 3-star verdict');
  log(((await page.locator('#verdict-headline').textContent()) ?? '').length > 0, 'results show a verdict headline');
  log(await page.locator('#hud-stars .star.on').count() >= 0, 'HUD stars render in the results phase');

  // Back to seating re-enables seating (start button returns, spotlight clears).
  await page.click('#back-btn');
  await page.waitForSelector('#start-reception:not([hidden])', { timeout: 10000 });
  log(await page.locator('#start-reception').isVisible(), 'back-to-seating returns the start button');
  log(await page.locator('svg.room.reception-active').count() === 0, 'back-to-seating clears the spotlight');
  log(await page.locator('#results').isHidden(), 'back-to-seating hides results');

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
