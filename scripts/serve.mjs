// Local preview of dist/ on http://localhost:4175
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('../dist/', import.meta.url));
const type = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (/[\\/]$/.test(p)) p += 'index.html';
  try { const b = await readFile(join(dir, p)); res.writeHead(200, { 'content-type': type[extname(p)] ?? 'application/octet-stream', ...(p.endsWith('.woff2') && { 'cache-control': 'max-age=3600' }) }).end(b); }
  catch { res.writeHead(404, { 'content-type': type['.html'] }).end(await readFile(join(dir, '404.html')).catch(() => 'not found')); }
}).listen(4175, '127.0.0.1', () => console.log('http://localhost:4175'));
