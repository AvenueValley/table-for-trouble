// Browser smoke test via Chrome DevTools Protocol. Launches the headless
// chromium shell with a remote debugging port, serves the site, navigates,
// waits for #status[data-state="ready"], and reports what rendered.
// No external deps: Node 24 has global fetch + WebSocket.
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { homedir } from 'node:os';

const CHROME = `${homedir()}/.cache/ms-playwright/chromium_headless_shell-1169/chrome-linux/headless_shell`;
const PORT = 8099;
const DEBUG_PORT = 9333;
const URL = `http://localhost:${PORT}/`;

const server = spawn(process.execPath, ['scripts/serve.js'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
await delay(400);

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--no-sandbox',
  '--disable-gpu',
  '--disable-dev-shm-usage',
  '--headless',
  'about:blank',
], { stdio: 'ignore' });

let browserWs;
try {
  // Poll the DevTools endpoint until chrome is up.
  let targets;
  for (let i = 0; i < 40; i++) {
    try {
      targets = await (await fetch(`http://localhost:${DEBUG_PORT}/json`)).json();
      if (targets?.length) break;
    } catch { /* not up yet */ }
    await delay(150);
  }
  const page = targets.find((t) => t.type === 'page');
  browserWs = page.webSocketDebuggerUrl;

  const ws = new WebSocket(browserWs);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  };
  const send = (method, params = {}) => new Promise((res) => {
    const id = ++seq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  // Collect console + exception messages.
  const logs = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.consoleAPICalled') logs.push('console: ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION: ' + (m.params.exceptionDetails?.text ?? '') + ' ' + (m.params.exceptionDetails?.exception?.description ?? ''));
    if (m.method === 'Log.entryAdded') logs.push('log: ' + m.params.entry?.text);
  });
  await send('Page.navigate', { url: URL });

  // Wait (real wall clock) for the engine to become ready, polling the DOM.
  let result = null;
  for (let i = 0; i < 50; i++) {
    await delay(400);
    const r = await send('Runtime.evaluate', {
      expression: `JSON.stringify({
        status: document.getElementById('status')?.textContent,
        state: document.getElementById('status')?.getAttribute('data-state'),
        score: document.getElementById('score')?.textContent,
        board: document.getElementById('board')?.innerHTML?.slice(0, 80),
        queryCount: document.querySelectorAll('#queries details').length
      })`,
      returnByValue: true,
    });
    const val = r.result?.result?.value;
    if (val) {
      result = JSON.parse(val);
      if (result.state === 'ready' || result.state === 'error') break;
    }
  }
  console.log('=== RESULT ===');
  console.log(JSON.stringify(result, null, 2));
  console.log('=== BROWSER LOGS ===');
  console.log(logs.slice(0, 30).join('\n') || '(none)');
  ws.close();
} catch (e) {
  console.error('smoke test error:', e);
} finally {
  chrome.kill();
  server.kill();
}
