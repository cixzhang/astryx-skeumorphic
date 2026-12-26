/**
 * Photographs every look for the site and the README, from dist/.
 * Run `npm run build:demo` first. The pictures are committed.
 */
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, join} from 'node:path';
import {chromium} from 'playwright';
import {LOOKS} from '../harness/themes.ts';

const OUT = 'harness/pictures';
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css'};
const server = createServer(async (req, res) => {
  const path = join('dist', new URL(req.url, 'http://x').pathname);
  try {
    const body = await readFile(path.endsWith('/') ? `${path}index.html` : path);
    res.setHeader('content-type', TYPES[extname(path) || '.html'] ?? 'application/octet-stream').end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
await once(server, 'listening');

const looks = LOOKS.filter(l => !l.isHidden && !l.isOffSite);
const browser = await chromium.launch();
for (const mode of ['light', 'dark']) {
  const shoot = async ({slug}) => {
    const page = await browser.newPage({viewport: {width: 1120, height: 730}, deviceScaleFactor: 2});
    await page.goto(`http://localhost:${server.address().port}/demo/#${slug}/${mode}`);
    // The scene fades in, and the lights warm up.
    await page.waitForTimeout(2500);
    if (slug === 'bakery' && mode === 'light') {
      // A bun, the thumb of its slider, is the site's icon.
      const box = await page.locator('[role=slider]').first().boundingBox();
      const clip = {x: box.x + box.width / 2 - 16, y: box.y + box.height / 2 - 16, width: 32, height: 32};
      await page.screenshot({path: `${OUT}/icon.jpg`, quality: 90, clip});
    }
    const picture = await page.screenshot({type: 'jpeg', quality: 90});
    await page.close();
    return picture.toString('base64');
  };
  // Four at a time: each one draws with WebGL.
  const pages = [];
  for (let i = 0; i < looks.length; i += 4) pages.push(...(await Promise.all(looks.slice(i, i + 4).map(shoot))));
  // Two rows. An odd one goes on top.
  const top = Math.ceil(pages.length / 2);
  const sheet = await browser.newPage({viewport: {width: 1600, height: 1120}});
  await sheet.setContent(`<style>body{margin:0;display:flex;flex-wrap:wrap}img{height:560px;object-fit:cover;object-position:0 0;display:block}</style>${
    pages.map((p, i) => `<img style="width:${100 / (i < top ? top : pages.length - top)}%" src="data:image/jpeg;base64,${p}">`).join('')}`);
  await sheet.screenshot({path: `${OUT}/all-${mode}.jpg`, quality: 85});
  await sheet.close();
}
await browser.close();
server.close();
