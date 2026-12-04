// Minimal static file server that behaves like GitHub Pages: serves index.html for
// directories, redirects directory URLs without a trailing slash, and answers unknown
// paths with 404.html. Usage: node scripts/serve.mjs --dir dist --base /QuickCritic/ --port 4321
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    dir: { type: 'string', default: 'dist' },
    base: { type: 'string', default: '/' },
    port: { type: 'string', default: '4321' },
  },
});

const root = resolve(values.dir);
const base = values.base.endsWith('/') ? values.base : `${values.base}/`;
const port = Number(values.port);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
};

async function fileAt(path) {
  try {
    const info = await stat(path);
    return info;
  } catch {
    return null;
  }
}

function send(res, status, path) {
  res.writeHead(status, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' });
  createReadStream(path).pipe(res);
}

async function notFound(res) {
  const page = join(root, '404.html');
  if (await fileAt(page)) return send(res, 404, page);
  res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const pathname = decodeURIComponent(url.pathname);

  if (`${pathname}/` === base) {
    res.writeHead(301, { Location: base }).end();
    return;
  }
  if (!pathname.startsWith(base)) return notFound(res);

  const target = normalize(join(root, pathname.slice(base.length)));
  if (target !== root && !target.startsWith(root + sep)) return notFound(res);

  const info = await fileAt(target);
  if (info?.isFile()) return send(res, 200, target);
  if (info?.isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { Location: `${pathname}/${url.search}` }).end();
      return;
    }
    const index = join(target, 'index.html');
    if (await fileAt(index)) return send(res, 200, index);
  }
  return notFound(res);
}).listen(port, () => {
  console.log(`Serving ${root} at http://localhost:${port}${base}`);
});
