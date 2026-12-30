// Server statico minimo per provare il sito in locale: `npm run dev` → http://localhost:4321
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
export function servi(radice, porta) {
  const s = createServer((req, res) => {
    let p = join(radice, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!p.startsWith(radice)) { res.writeHead(403).end(); return; }
    if (existsSync(p) && statSync(p).isDirectory()) { if (!req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { location: req.url.split('?')[0] + '/' }).end(); return; } p = join(p, 'index.html'); }
    if (!existsSync(p)) { const no = join(radice, '404.html'); res.writeHead(404, { 'content-type': TIPI['.html'] }); existsSync(no) ? createReadStream(no).pipe(res) : res.end('404'); return; }
    res.writeHead(200, { 'content-type': TIPI[extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); createReadStream(p).pipe(res);
  });
  return new Promise((ok) => s.listen(porta, '127.0.0.1', () => ok(s)));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { await servi(fileURLToPath(new URL('../dist', import.meta.url)), 4321); console.log('Gettone è su http://localhost:4321'); }
