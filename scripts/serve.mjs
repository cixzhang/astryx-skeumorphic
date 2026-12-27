import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, join, normalize} from 'node:path';

const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml'};

/** Serves dist/, or another folder, on a free port. */
export async function serveDemo(port = 0, root = join(import.meta.dirname, '../dist')) {
  const server = createServer(async (req, res) => {
    const path = normalize(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
    try {
      const body = await readFile(join(root, path));
      res.writeHead(200, {'content-type': TYPES[extname(path)] ?? 'application/octet-stream'}).end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(done => server.listen(port, done));
  return {url: `http://localhost:${server.address().port}/`, close: () => server.close()};
}

/** Runs `job` over `items`, a few at a time: each page here is a WebGL scene. */
export async function pooled(items, job, size = 3) {
  const results = [];
  const queue = [...items.entries()];
  await Promise.all(Array.from({length: size}, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) results[next[0]] = await job(next[1]);
  }));
  return results;
}
