// Throwaway: capture the states the smoke test does not screenshot, so the
// redesign can be judged by eye (showpiece, a beat, confetti, dark, narrow).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { homedir } from 'node:os';
const PORT = 8098;
const server = spawn(process.execPath, ['scripts/serve.js'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
await delay(400);
const browser = await chromium.launch({ executablePath: `${homedir()}/.cache/ms-playwright/chromium-1169/chrome-linux/chrome`, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
const errors = [];
async function open(opts) {
  const page = await browser.newPage(opts);
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  await page.click('#help-close');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 8, { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
try {
  let page = await open({ viewport: { width: 1280, height: 900 } });
  await page.selectOption('#level-select', 'showpiece');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 40, { timeout: 20000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'spike/shot-showpiece.png', fullPage: true });
  await page.close();

  page = await open({ viewport: { width: 1280, height: 900 } });
  await page.click('#mode-toggle');
  await page.click('#start-reception');
  await page.waitForSelector('#beat .beat-card', { timeout: 15000 });
  await page.click('#step-btn');
  await page.waitForTimeout(200);
  await page.screenshot({ path: 'spike/shot-beat.png', fullPage: true });
  await page.click('#skip-btn');
  await page.waitForSelector('#results:not([hidden])', { timeout: 10000 });
  await page.waitForTimeout(650);
  await page.screenshot({ path: 'spike/shot-results.png', fullPage: true });
  await page.close();

  page = await open({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' });
  await page.selectOption('#level-select', 'mid');
  await page.waitForFunction(() => document.querySelectorAll('g.seat[data-seat-id]').length === 16, { timeout: 20000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'spike/shot-dark.png', fullPage: true });
  await page.close();

  page = await open({ viewport: { width: 420, height: 900 } });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'spike/shot-narrow.png', fullPage: true });
  await page.close();
  console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
} finally {
  await browser.close();
  server.kill();
}
