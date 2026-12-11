// Tiny static file server for local dev. Serves public/ with the correct
// application/wasm MIME type (otherwise the glue falls back to a slower load
// and logs a warning). No dependencies, no bundler.
//
// BASE=/repo-name/ serves the site from under that prefix, the way GitHub Pages
// does (https://<user>.github.io/<repo>/). Use it to check that the game works
// from a sub-path: BASE=/table-for-trouble/ PORT=8099 node scripts/serve.js
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, normalize, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const port = Number(process.env.PORT || 8000);
// The path prefix the site is served under: '' locally, '/<repo-name>/' on Pages.
const base = (process.env.BASE ?? '').replace(/\/+/g, '/').replace(/\/$/, '');   // '' or '/repo-name'
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.rl': 'application/octet-stream',
};

createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (process.env.SERVE_LOG) console.error(`${req.method} ${urlPath}`);
    // Under a base prefix, only that prefix is served: the bare root 404s, as it
    // would on Pages, so a root-absolute path cannot slip through unnoticed.
    if (base) {
      if (urlPath === base) { res.writeHead(301, { Location: base + '/' }).end(); return; }
      if (!urlPath.startsWith(base + '/')) { res.writeHead(404).end('not found'); return; }
      urlPath = urlPath.slice(base.length);
    }
    let rel = normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
    if (rel === '/' || rel === '\\') rel = '/index.html';
    const file = join(root, rel);
    if (!file.startsWith(root)) { res.writeHead(403).end('forbidden'); return; }
    const s = await stat(file);
    if (s.isDirectory()) { res.writeHead(404).end('not found'); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(port, () => console.log(`Table for Trouble: http://localhost:${port}${base}/`));
