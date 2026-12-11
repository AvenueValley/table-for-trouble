// Finds a Chromium for the offline renderer. No new dependency: the repo
// already installs Playwright for its browser tests, and Playwright ships a
// Chromium build. Order: $CHROME, Playwright's cache, then a system binary.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

export function findChromium() {
  if (process.env.CHROME) return process.env.CHROME;
  const tried = [];
  const caches = [process.env.PLAYWRIGHT_BROWSERS_PATH, path.join(homedir(), '.cache', 'ms-playwright')].filter(Boolean);
  for (const dir of caches) {
    if (!existsSync(dir)) continue;
    // Newest major version first, so an updated cache wins.
    const subs = readdirSync(dir).filter((s) => /^chromium-\d+$/.test(s)).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const sub of subs) {
      const p = path.join(dir, sub, 'chrome-linux', 'chrome');
      if (existsSync(p)) return p;
      tried.push(p);
    }
  }
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium-browser']) {
    try { return execFileSync('which', [bin], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* try the next */ }
  }
  throw new Error('No Chromium found. Set CHROME=/path/to/chrome (tried: ' + (tried.join(', ') || 'no Playwright cache') + ')');
}
