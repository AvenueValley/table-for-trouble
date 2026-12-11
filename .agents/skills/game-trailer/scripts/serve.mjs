// A minimal static file server for films and takes. No dependencies.
//
// Films are ES-module pages that load the product's own fonts, and browsers
// refuse both from file:// (CORS). So the renderer serves the film over HTTP.
// Serve the PROJECT ROOT, or the nearest directory that contains both the film
// and the assets it reaches with relative paths.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

/** Serve `root` on 127.0.0.1:<port> (0 = any free port). Returns { origin, close }. */
export async function serveStatic(root, port = 0) {
  const base = path.resolve(root);
  const server = createServer((req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      const file = path.normalize(path.join(base, rel));
      if (!file.startsWith(base)) { res.writeHead(403); res.end(); return; }
      if (!existsSync(file) || !statSync(file).isFile()) { res.writeHead(404); res.end('not found'); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      createReadStream(file).pipe(res);
    } catch {
      res.writeHead(500); res.end();
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  return { origin, url: (relPath) => new URL('/' + String(relPath).split(path.sep).map(encodeURIComponent).join('/'), origin), close: () => new Promise((resolve) => server.close(resolve)) };
}
