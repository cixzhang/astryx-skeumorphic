/**
 * Measures text contrast on the built playground, in every theme and mode.
 * It screenshots each label with its text hidden, so textures, gradients and
 * translucent layers count, then compares the text colour with the pixels
 * behind it. Exits 1 if any label averages under 4.5:1 (3:1 for large text).
 *
 *   npm run build:playground && npm run check:contrast
 */
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, join} from 'node:path';
import {chromium} from 'playwright';

const THEMES = ['cardstock', 'hifi', 'toybox', 'neon', 'bubble', 'holiday', 'pottery', 'impasto'];
const ROOT = new URL('../playground/dist/', import.meta.url).pathname;
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2'};
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  try {
    const body = await readFile(join(ROOT, path === '/' ? 'index.html' : path));
    res.writeHead(200, {'content-type': TYPES[extname(path) || '.html'] ?? 'application/octet-stream'}).end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(0);
const url = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch();

async function measure(theme, mode) {
  const page = await browser.newPage({viewport: {width: 1360, height: 900}, colorScheme: mode});
  await page.goto(`${url}#${theme}`);
  await page.evaluate(() => document.fonts.ready);
  const labels = await page.evaluate(() => {
    const canvas = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
    const rgba = color => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = color;
      canvas.fillRect(0, 0, 1, 1);
      return [...canvas.getImageData(0, 0, 1, 1).data];
    };
    const found = [];
    for (const el of document.querySelectorAll('.bench *, .compare *')) {
      const own = [...el.childNodes].filter(n => n.nodeType === 3 && n.data.trim());
      const value = el.matches('input:not([type=checkbox],[type=radio]),textarea') && (el.value || el.placeholder);
      if (!own.length && !value) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || el.closest('[aria-disabled="true"],:disabled')) continue;
      // Labels hidden for screen readers only sit in a 1px box.
      let isClipped = false;
      for (let up = el; up; up = up.parentElement) {
        const {width, height} = up.getBoundingClientRect();
        // Zero is a `display: contents` wrapper, not a clip.
        isClipped ||= (width > 0 && width <= 1) || (height > 0 && height <= 1);
      }
      if (isClipped) continue;
      let box;
      if (value) {
        box = el.getBoundingClientRect();
      } else {
        const range = document.createRange();
        range.selectNodeContents(own[0]);
        box = range.getBoundingClientRect();
      }
      if (box.width < 4 || box.height < 4) continue;
      const isPlaceholder = value && !el.value;
      const size = parseFloat(style.fontSize);
      found.push({
        text: value || own[0].data.trim(),
        color: rgba(isPlaceholder ? getComputedStyle(el, '::placeholder').color : style.color),
        isLarge: size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700),
        box: {x: box.x + scrollX, y: box.y + scrollY, width: Math.min(box.width, 200), height: box.height},
      });
    }
    return found;
  });
  await page.addStyleTag({
    content: '*,*::placeholder{color:transparent!important;text-shadow:none!important;transition:none!important}',
  });
  const shot = (await page.screenshot({fullPage: true})).toString('base64');
  const failures = await page.evaluate(
    async ({shot, labels}) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d', {willReadFrequently: true});
      canvas.drawImage(image, 0, 0);
      const luminance = rgb => {
        const [r, g, b] = rgb.map(v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return labels.flatMap(({text, color, isLarge, box}) => {
        const {data} = canvas.getImageData(box.x, box.y, box.width, box.height);
        const sum = [0, 0, 0];
        for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
        const behind = sum.map(v => v / (data.length / 4));
        const alpha = color[3] / 255;
        const ink = behind.map((v, c) => color[c] * alpha + v * (1 - alpha));
        const [hi, lo] = [luminance(ink), luminance(behind)].sort((a, b) => b - a);
        const ratio = (hi + 0.05) / (lo + 0.05);
        return ratio < (isLarge ? 3 : 4.5) ? [`${ratio.toFixed(2)}  ${text.slice(0, 50)}`] : [];
      });
    },
    {shot, labels},
  );
  await page.close();
  return {name: `${theme} ${mode}`, count: labels.length, failures};
}

const runs = await Promise.all(
  THEMES.flatMap(theme => ['light', 'dark'].map(mode => measure(theme, mode))),
);
await browser.close();
server.close();
for (const {name, count, failures} of runs) {
  console.log(`${failures.length || !count ? 'FAIL' : 'ok  '} ${name}: ${count} labels, ${failures.length} under`);
  failures.forEach(line => console.log(`       ${line}`));
}
process.exitCode = runs.some(run => run.failures.length || !run.count) ? 1 : 0;
