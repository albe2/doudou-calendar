// Serveur local de test : http://localhost:4173 (simuler une date : ?date=2026-12-10)
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../docs');
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml',
};

createServer((req, res) => {
  let path = normalize(decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (path.endsWith('/')) path += 'index.html';
  let file = join(ROOT, path);
  // /games sert games.html, comme GitHub Pages.
  if (!extname(file) && !statSync(file, { throwIfNoEntry: false })) file += '.html';
  try {
    if (!file.startsWith(ROOT) || !statSync(file).isFile()) throw new Error('absent');
  } catch {
    res.writeHead(404).end('404');
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
