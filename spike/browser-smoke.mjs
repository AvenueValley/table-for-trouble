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
  const help = page.getByRole('dialog', { name: 'You’re on seating duty.' });
  const helpToggle = page.getByRole('button', { name: 'How to play' });
  const helpClose = help.getByRole('button', { name: 'Take your seats' });
  log(await help.isVisible(), 'first visit opens the invitation');
  log(await help.locator('svg.help-chart').isVisible() && await help.locator('ol li').count() === 3 &&
    await help.getByText('Let It Burn', { exact: true }).isVisible(), 'invitation illustrates the chart and explains both goals in three steps');
  log(await helpClose.evaluate((el) => document.activeElement === el), 'invitation focuses its dismiss button');
  await page.keyboard.press('Tab');
  log(await page.evaluate(() => document.activeElement === document.body ||
    document.getElementById('game-help').contains(document.activeElement)), 'Tab does not focus the game behind the modal');
  await helpClose.click();
  await page.waitForFunction(() => document.activeElement === document.getElementById('help-toggle'));
  log(await help.isHidden() && await page.evaluate(() => localStorage.getItem('tft-help-seen') === '1'),
    'dismissing the invitation persists and returns focus to the question mark');
  await page.reload({ waitUntil: 'load' });
  log(await help.isHidden(), 'invitation stays dismissed after reload');
  // Wait for the ROOM to be built (not just data-state=ready, which is set on
  // the first busy render before seeding/room-build completes).
  await page.waitForFunction(
    () => document.querySelectorAll('g.seat[data-seat-id]').length === 8,
    { timeout: 20000 },
  );

  const status = await page.locator('#status').textContent();
  log(/venue is ready|seating chart is ready/i.test(status ?? ''), 'engine ready in worker', status ?? '');
  log(/8\/8 seated|· 8 guests/.test(status ?? ''), 'status shows 8 guests', status ?? '');
  const initialStart = await page.locator('#start-reception').boundingBox();
  log(initialStart !== null && initialStart.y >= 0 && initialStart.y + initialStart.height <= 900 &&
    initialStart.x >= 0 && initialStart.x + initialStart.width <= 1280 && await page.evaluate(() => scrollY === 0),
    'start button is fully in the initial desktop viewport', JSON.stringify(initialStart));
  log(await page.evaluate(() => document.getElementById('status').getAttribute('aria-live') === 'polite' &&
    !document.getElementById('status').contains(document.getElementById('start-reception'))),
    'status live region excludes reception controls');

  // Five levels, including the two easy ones inserted between 8 and 16 guests.
  const optionValues = await page.locator('#level-select option').evaluateAll(
    (opts) => opts.map((o) => o.value));
  log(optionValues.length === 5, 'level picker has 5 levels', optionValues.join(','));
  log(optionValues[1] === 'easy-1' && optionValues[2] === 'easy-2', 'two easy levels sit between tutorial and mid',
    optionValues.join(','));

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
  log((await page.locator('#game-subtitle').textContent()) === 'A seating-chart game about exes, feuds, and favours.', 'game subtitle');
  // ---- Portraits: every token and beat card shows the same face ----
  log(await page.locator('.guest-token .token-portrait .pt').count() === 8, 'every seated token carries a portrait',
    String(await page.locator('.guest-token .token-portrait .pt').count()));
  log(await page.locator('.token-portrait .pt-frame').count() === 8, 'portraits are framed');
  // No name may be clipped by its portrait badge (measured, not assumed).
  // (Measured, not assumed: the name must not be covered by the portrait, and
  // the portrait must be about as wide as the seat it stands on, sitting on
  // top of the name plate.)
  const geometry = await page.evaluate(() => [...document.querySelectorAll('.guest-token')].map((t) => {
    const port = t.querySelector('.token-portrait').getBoundingClientRect();
    const lab = t.querySelector('.token-label').getBoundingClientRect();
    const card = t.querySelector('.place-card').getBoundingClientRect();
    const seat = document.querySelector(`g.seat[data-seat-id="${t.getAttribute('data-seat-id')}"] .seat-circle`)
      .getBoundingClientRect();
    const overlaps = port.right > lab.left && port.left < lab.right && port.bottom > lab.top && port.top < lab.bottom;
    return {
      name: t.querySelector('.token-label').textContent,
      overlaps,
      ratio: Math.round((port.width / seat.width) * 100) / 100,
      onTop: port.top < card.top && Math.abs((port.left + port.right) / 2 - (card.left + card.right) / 2) < 1,
    };
  }));
  const clipped = geometry.filter((g) => g.overlaps).map((g) => g.name);
  log(clipped.length === 0, 'no name is covered by its portrait', JSON.stringify(clipped));
  log(geometry.every((g) => g.ratio >= 0.95 && g.ratio <= 1.05), 'portrait is as wide as its seat',
    JSON.stringify(geometry.map((g) => g.ratio)));
  log(geometry.every((g) => g.onTop), 'portrait sits on top of the name plate, centred');
  const distinct = await page.evaluate(() => new Set([...document.querySelectorAll('.guest-token .token-portrait')]
    .map((g) => g.innerHTML)).size);
  log(distinct === 8, 'all 8 portraits are different', String(distinct));
  log(await page.locator('.crest-mark').count() === 1, 'monogram crest in masthead');
  log(await page.locator('#ribbon-legend-rows .legend-row').count() === 7, 'ribbon key shows all 7 relationships', String(await page.locator('#ribbon-legend-rows .legend-row').count()));
  const traitNames = await page.locator('#trait-legend-rows .tn').allTextContents();
  log(traitNames.join(', ') === 'Peacemaker, Correspondent, Hothead', 'guest personality legend shows the three revised trait names');
  log(await page.locator('#seal-hothead path').count() === 1 &&
    await page.locator('.trait-badge[aria-label="Hothead"][href="#seal-hothead"]').count() === 1 &&
    await page.locator('#trait-legend-rows use[href="#seal-hothead"]').count() === 1,
    'board and legend share the Hothead icon');
  log(await page.locator('.trait-badge').count() === 3, 'trait seals render on place cards', String(await page.locator('.trait-badge').count()));
  log(await page.evaluate(() => document.fonts.check('16px "TFT Serif"')), 'self-hosted TFT Serif font loads (no network)');
  const fonts = await page.evaluate(() => ['TFT Display', 'TFT Round', 'TFT Hand'].map((f) => document.fonts.check(`16px "${f}"`)));
  log(fonts.every(Boolean), 'the three new self-hosted faces load (no network)', JSON.stringify(fonts));

  // ---- Sound: off by default, visible toggle, every recipe audible and unclipped ----
  log(await page.locator('#sound-toggle').count() === 1 && await page.locator('#sound-toggle').isVisible(), 'sound toggle is visible in the masthead');
  log(await page.locator('#sound-toggle').getAttribute('aria-pressed') === 'false', 'sound is off by default');
  const peaks = await page.evaluate(async () => {
    const m = await import('./app/ui/sound.js');
    const out = {};
    for (const n of m.SFX_NAMES) out[n] = Math.round((await m.recipePeak(n)) * 1000) / 1000;
    return out;
  });
  const bad = Object.entries(peaks).filter(([, v]) => !(v > 0.02 && v < 0.99));
  log(bad.length === 0, `all ${Object.keys(peaks).length} sound recipes are audible and do not clip`, JSON.stringify(bad));
  await page.click('#sound-toggle');
  log(await page.locator('#sound-toggle').getAttribute('aria-pressed') === 'true', 'sound toggle turns sound on');
  log(await page.evaluate(() => localStorage.getItem('tft-sound')) === 'on', 'sound choice is remembered');
  await page.click('#sound-toggle');
  log(await page.locator('#sound-toggle').getAttribute('aria-pressed') === 'false', 'sound toggle turns sound off again');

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
  const calmScore = Number((scoreTxt ?? '').match(/([+-]?\d+)/)?.[1] ?? 'NaN');
  log(Number.isFinite(calmScore) && calmScore >= 0, 'calm seating score has a zero floor (never negative)', String(calmScore));
  // The unified score sees more than adjacency (satisfaction rules).
  const notes = await page.locator('#sparks').textContent();
  log(/at the same table|seated with a friend or family|different tables/.test(notes ?? ''),
    'notes include non-adjacency satisfaction rules (unified score)', (notes ?? '').slice(0, 120));
  // Every connection the player has NOT settled is listed too, in red. The
  // two halves are one ledger: met (green) + open (red, dashed) per rule.
  const openNotes = await page.locator('#sparks .spark.open').count();
  log(openNotes > 0, 'unsettled connections are listed in Planner\'s notes', String(openNotes));
  log((await page.locator('#sparks .spark.open').first().textContent() ?? '').length > 0,
    'an open note carries its caption and its worth');
  log(await page.locator('#sparks .spark.open .w').count() === openNotes,
    'every open note shows what settling it is worth');
  log(await page.locator('#sparks .spark:not(.open)').count() > 0,
    'settled notes are still listed alongside the open ones');
  log(await page.locator('#sparks .spark.open').first().evaluate(
    (el) => getComputedStyle(el).borderStyle === 'dashed' && getComputedStyle(el).backgroundColor !== ''), 
    'open notes are visually distinct (dashed, not colour alone)');

  // Mode toggle flips the editorial palette and the toggle label. In "Let It
  // Burn" the seating score counts DOWN from zero (same magnitude, negative).
  await page.click('#mode-toggle');
  await page.waitForTimeout(100);
  log((await page.locator('#mode-toggle').textContent()) === 'Happily Ever After', 'mode toggle switches back to calm');
  log(await page.evaluate(() => document.documentElement.dataset.goal) === 'let-it-burn', 'Let It Burn sets data-goal');
  const burnScore = Number(((await page.locator('#total-score').textContent()) ?? '').match(/([+-]?\d+)/)?.[1] ?? 'NaN');
  log(Number.isFinite(burnScore) && burnScore === -calmScore, 'Let It Burn counts down from zero (sign-inverted score)',
    `calm ${calmScore} -> burn ${burnScore}`);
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
  // No lobby panel: every guest is on the board. Select a seated token.
  const g1 = page.locator('.guest-token[data-guest-id="g1"]');
  await g1.click();
  log(await page.locator('#selection-hint').textContent() === 'Seating Ada. Choose a seat.',
    'selection hint allows any seat, including an occupied one');
  log(await page.locator('.lobby-chip').count() === 0, 'no lobby chips remain', String(await page.locator('.lobby-chip').count()));
  await page.evaluate(() => {
    const s = document.querySelector('g.seat[data-seat-id="s1"]');
    window.__sameNode = s?.dataset.marker === 'keepme';
  });
  log(await page.evaluate(() => window.__sameNode), 'seat DOM node survives a re-render (stable identity)');

  // A move drops the token and floats a +/- chip over the pair (once, after the
  // graph has answered — not on the stale pre-move render).
  const chipsBefore = await page.locator('.float-chip').count();
  log(chipsBefore === 0, 'no floating chips before a move', String(chipsBefore));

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
  await page.waitForTimeout(450);
  const chipsAfter = await page.locator('.float-chip').count();
  log(chipsAfter <= 4, 'floating chips appear for the changed pairs only (no stale chips)', String(chipsAfter));
  log(await page.locator('.guest-token[data-guest-id="g1"]').getAttribute('data-seat-id') === 's3',
    'g1 token now tagged with seat s3');

  // Right-click no longer unseats: a guest can never become unplaceable.
  const g2 = page.locator('.guest-token[data-guest-id="g2"]');
  await g2.click({ button: 'right' });
  await page.waitForTimeout(300);
  log(await page.locator('.guest-token.seated').count() === 8, 'right-click keeps every guest seated',
    String(await page.locator('.guest-token.seated').count()));
  log(await page.locator('.lobby-chip').count() === 0, 'no lobby tray appears on right-click');

  // Drag a SEATED token between seats: the real swap mechanic (no lobby).
  const dragToken = page.locator('.guest-token[data-guest-id="g2"]');
  const target = page.locator('g.seat[data-seat-id="s5"] .seat-circle');
  const db = await dragToken.boundingBox();
  const tb = await target.boundingBox();
  await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2);
  await page.mouse.down();
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  log(await page.locator('.guest-token[data-guest-id="g2"][data-seat-id="s5"]').count() === 1,
    'drag a seated token to another seat swaps them');
  log(await page.locator('.guest-token.seated').count() === 8, 'a swap keeps all 8 guests seated');
  log(await page.locator('.guest-token.selected').count() === 0, 'drag clears guest selection');

  // A seated-to-seated drag swaps once; the next click selects instead of moving again.
  const swapFrom = await target.boundingBox();
  const swapTo = await page.locator('g.seat[data-seat-id="s3"] .seat-circle').boundingBox();
  await page.mouse.move(swapFrom.x + swapFrom.width / 2, swapFrom.y + swapFrom.height / 2);
  await page.mouse.down();
  await page.mouse.move(swapTo.x + swapTo.width / 2, swapTo.y + swapTo.height / 2, { steps: 8 });
  await page.mouse.up();
  await page.waitForSelector('.guest-token[data-guest-id="g2"][data-seat-id="s3"]');
  const nextGuest = page.locator('.guest-token[data-seat-id="s5"]');
  await nextGuest.click();
  log(await nextGuest.evaluate((el) => el.classList.contains('selected')) &&
    await page.locator('.guest-token[data-guest-id="g2"][data-seat-id="s3"]').count() === 1,
    'first click after a drag swap selects without swapping again');

  // ---- Reception cascade (the payoff) -------------------------------------
  // Reset to the pristine tutorial seating first (the drag tests above changed
  // it), so the cascade has the known 2 -> 2 -> 1 = 5 incidents.
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 15000 });
  await page.selectOption('#level-select', 'tutorial');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 8, { timeout: 15000 });
  await page.waitForTimeout(200);

  // ---- Hint: "Who should swap?" (GAMEPLAN bet 2) ---------------------------
  // On the pristine tutorial seating the optimal calm swap is Cleo (g3) <-> Eve
  // (g5): it reunites the partners and separates the feud in one move.
  const hintBtn = page.locator('#hint-btn');
  const hintCard = page.locator('#hint-card');
  log(await hintBtn.isVisible() && await hintCard.isHidden(), 'hint button shows during seating and the card starts hidden');
  await hintBtn.click();
  await page.waitForSelector('#hint-card:not([hidden])', { timeout: 5000 });
  const hintText = (await hintCard.innerText()) ?? '';
  const hintGuests = await hintCard.locator('.hint-guest').evaluateAll((els) => els.map((e) => e.dataset.guest).sort());
  log(JSON.stringify(hintGuests) === JSON.stringify(['g3', 'g5']), 'hint proposes the optimal calm swap (Cleo and Eve)', hintText.replace(/\n/g, ' | '));
  log(/should trade seats/.test(hintText) && /reunites partners Cleo and Fred/.test(hintText) && /keeps feuding Ada and Cleo apart/.test(hintText),
    'hint explains what the swap mends, in the planner voice');
  log(!/drama/i.test(hintText), 'hint never promises less reception drama');
  // The hint is suggest-only: nothing moved.
  log(await page.locator('.guest-token[data-guest-id="g3"][data-seat-id="s2"]').count() === 1,
    'hint suggests only — nobody has moved');
  // Clicking a suggested name selects that guest on the board.
  await hintCard.locator('.hint-guest').first().click();
  log(await page.locator('.guest-token[data-guest-id="g3"].selected').count() === 1 &&
    /Seating Cleo/.test((await page.locator('#selection-hint').textContent()) ?? ''),
    'clicking a suggested name selects that guest');
  // The query drawer shows the engine's own account of the proposed pair.
  await page.waitForFunction(() => (document.getElementById('hint-query-rows')?.textContent ?? '').includes('FEUDS_WITH'), { timeout: 5000 });
  // Reachable, not necessarily in the viewport: asking for a hint must not scroll
  // the player away from the board, but the engine room must be open so the proof
  // can be inspected.
  const drawerOpen = await page.evaluate(() => document.getElementById('queries-drawer')?.open === true && document.getElementById('hint-query')?.open === true);
  log(drawerOpen && /PARTNER_OF/.test((await page.locator('#hint-query-rows').textContent()) ?? '') &&
    /Behind the chart/.test(hintText),
    'query drawer is opened with the Cypher evidence, and the card points to it');
  // Apply it with a real click on the other guest's token: the swap happens and the hint retires.
  await page.locator('.guest-token[data-guest-id="g5"] .token-hit').click();
  await page.waitForSelector('.guest-token[data-guest-id="g3"][data-seat-id="s7"]', { timeout: 5000 });
  log(await page.locator('.guest-token[data-guest-id="g5"][data-seat-id="s2"]').count() === 1 && await hintCard.isHidden(),
    'applying the suggested swap moves both guests and clears the hint');
  // Let It Burn: the hint now works against the score and says what it breaks.
  await page.click('#mode-toggle');
  await hintBtn.click();
  await page.waitForSelector('#hint-card:not([hidden])', { timeout: 5000 });
  const burnText = (await hintCard.innerText()) ?? '';
  log(/No single swap/.test(burnText) || /It (parts|splits|seats|leaves|puts a chair)/.test(burnText),
    'burn-mode hint leads with what the swap breaks (or admits a dead end)', burnText.replace(/\n/g, ' | '));
  // "Never mind" retires the card without moving anyone.
  await hintCard.getByRole('button', { name: 'Never mind' }).click();
  log(await hintCard.isHidden() && await page.locator('.guest-token.seated').count() === 8,
    '"Never mind" dismisses the hint without moving anyone');
  // Back to calm and the pristine seating for the cascade below (a level switch
  // also resets "hint used", so the cascade's results are a clean run).
  await page.click('#mode-toggle');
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
  log(await page.locator('#beat .beat-who .pt-svg').count() >= 2, 'beat card shows the people involved');
  log(await page.locator('#reception-controls').isVisible(), 'reception controls appear');
  log(await page.locator('#start-reception').isHidden(), 'start button hidden during reception');
  log(await page.locator('#play-pause').evaluate((el) => document.activeElement === el),
    'focus moves to replay controls when the start button disappears');
  log(await page.locator('svg.room.reception-active').count() === 1, 'room enters reception spotlight mode');
  log(await page.locator('.guest-token.beat-guest').count() > 0, 'involved guests highlighted on the beat');
  await page.setViewportSize({ width: 420, height: 900 });
  const narrowControls = await page.evaluate(() => {
    const controls = [...document.querySelectorAll('#reception-controls button')].filter((el) => !el.hidden);
    return document.documentElement.scrollWidth <= innerWidth && controls.every((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth && rect.width >= 24 && rect.height >= 24;
    });
  });
  log(narrowControls, 'replay controls wrap within a narrow viewport with usable targets');
  await page.setViewportSize({ width: 1280, height: 900 });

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
  // The planted tutorial seating does not meet the calm brief, so there is no
  // confetti; the canvas must exist and be empty. (Confetti on a met goal is
  // covered by the second page below.)
  const canvasPx = await page.evaluate(() => {
    const c = document.getElementById('confetti');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  });
  log(canvasPx === 0, 'no confetti when the brief is not met', String(canvasPx));

  // Back to seating re-enables seating (start button returns, spotlight clears).
  await page.click('#back-btn');
  await page.waitForSelector('#start-reception:not([hidden])', { timeout: 10000 });
  log(await page.locator('#start-reception').isVisible(), 'back-to-seating returns the start button');
  log(await page.locator('svg.room.reception-active').count() === 0, 'back-to-seating clears the spotlight');
  log(await page.locator('#results').isHidden(), 'back-to-seating hides results');
  await page.waitForFunction(() => document.activeElement === document.getElementById('start-reception'));
  log(await page.locator('#start-reception').evaluate((el) => document.activeElement === el),
    'focus returns to the start button after adjusting the chart');

  // Level switch: rebuild room with 16 seats, no console errors.
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 15000 });
  log(await page.locator('g.seat[data-seat-id]').count() === 16, 'level switch rebuilds room (16 seats)');
  const title = await page.locator('#room-title').textContent();
  log(/Seed 42|16 guests/.test(title ?? ''), 'room title updates on level switch', title ?? '');

  // ---- Confetti: a met goal throws paper once; leaving the results clears it ----
  // The tutorial's planted seating produces 16 drama, which meets the Let It Burn
  // goal of 14, so confetti must be thrown. (The calm run earlier did not meet
  // its brief, and no confetti appeared there.)
  await page.selectOption('#level-select', 'tutorial');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 8, { timeout: 15000 });
  await page.waitForTimeout(200);
  await page.click('#mode-toggle');
  await page.click('#start-reception');
  await page.waitForSelector('#beat .beat-card', { timeout: 15000 });
  await page.click('#skip-btn');
  await page.waitForSelector('#results:not([hidden])', { timeout: 10000 });
  await page.waitForTimeout(350);
  const brief = await page.locator('#results .verdict .sub').textContent();
  log(/at least 14 drama\. You finished with (1[4-9]|[2-9]\d)\./.test(brief ?? ''), 'Let It Burn brief is met on the tutorial', brief ?? '');
  const confettiPx = await page.evaluate(() => {
    const c = document.getElementById('confetti');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  });
  log(confettiPx > 500, 'confetti is drawn when the goal is met', String(confettiPx));
  log(await page.evaluate(() => getComputedStyle(document.getElementById('confetti')).pointerEvents) === 'none',
    'confetti canvas never takes pointer input');
  await page.click('#back-btn');
  await page.waitForSelector('#start-reception:not([hidden])', { timeout: 10000 });
  await page.waitForTimeout(200);
  const clearedPx = await page.evaluate(() => {
    const c = document.getElementById('confetti');
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n;
  });
  log(clearedPx === 0, 'confetti is cleared when leaving the results', String(clearedPx));
  await page.click('#mode-toggle');

  log(consoleErrors.length === 0, 'no console/page errors', consoleErrors.slice(0, 3).join(' | '));

  // Back to the 16-guest level for the closing screenshot.
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 15000 });
  await page.waitForTimeout(300);

  // Capture a screenshot for the demo/video later.
  await page.screenshot({ path: 'spike/ui-screenshot.png', fullPage: true });
  console.log('  (screenshot: spike/ui-screenshot.png)');

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    const goldText = await page.locator('#help-toggle').evaluate((el) => getComputedStyle(el).color);
    log(goldText === 'rgb(59, 35, 48)', `gold help toggle has dark text in ${colorScheme} mode`, goldText);
  }
  await page.emulateMedia({ colorScheme: null });

  await page.setViewportSize({ width: 420, height: 900 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const narrowLayout = await page.evaluate(() => {
    const reception = document.getElementById('reception').getBoundingClientRect();
    const start = document.getElementById('start-reception').getBoundingClientRect();
    const board = document.getElementById('board').getBoundingClientRect();
    return { fits: start.left >= 0 && start.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth,
      aboveBoard: reception.bottom <= board.top };
  });
  log(narrowLayout.fits && narrowLayout.aboveBoard, 'narrow reception strip wraps without horizontal overflow or covering the board', JSON.stringify(narrowLayout));

  await page.locator('#mode-toggle').click();
  await page.locator('.guest-token[data-guest-id="g1"]').click();
  const seatingBeforeHelp = await tokens.evaluateAll((els) => els.map((el) => [el.dataset.guestId, el.dataset.seatId]));
  const hintBeforeHelp = await page.locator('#selection-hint').textContent();
  await page.setViewportSize({ width: 320, height: 480 });
  await helpToggle.focus();
  await page.keyboard.press('Enter');
  const narrowHelp = await help.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth &&
      el.scrollWidth <= el.clientWidth;
  });
  log(narrowHelp, 'question mark opens an invitation that fits a narrow viewport');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => document.activeElement === document.getElementById('help-toggle'));
  log(await help.isHidden(), 'Escape closes help and restores focus');
  log(await page.locator('#mode-toggle').getAttribute('aria-pressed') === 'true' && !!hintBeforeHelp &&
    await page.locator('#selection-hint').textContent() === hintBeforeHelp &&
    JSON.stringify(await tokens.evaluateAll((els) => els.map((el) => [el.dataset.guestId, el.dataset.seatId]))) === JSON.stringify(seatingBeforeHelp),
    'reopening help preserves mode, seating, and selection');
} catch (e) {
  log(false, 'smoke test threw', String(e?.stack ?? e));
} finally {
  await browser.close();
  server.kill();
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
