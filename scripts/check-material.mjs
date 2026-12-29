/**
 * Proves that an app which is not built like the demo is drawn too, in every
 * look: one with no `AppShell`, that paints its own pages and labels its own
 * parts with `data-skeu-shape` and `data-skeu-material`. Builds a page of its own, harness/material.tsx.
 *
 *   npm run check:material                       every look
 *   node scripts/check-material.mjs bubble       only these
 *   node scripts/check-material.mjs --keep=DIR   also save a picture of each there
 */
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {build} from 'vite';
import {LOOKS} from '../harness/themes.ts';
import {pooled, serveDemo} from './serve.mjs';

/** The looks with `givesLight`. */
const GIVE_LIGHT = new Set(['neon', 'pottery', 'clouds']);
const ROOT = join(import.meta.dirname, '..');
const args = process.argv.slice(2);
const keep = args.find(a => a.startsWith('--keep='))?.slice(7);
const asked = args.filter(a => !a.startsWith('--'));
const slugs = LOOKS.map(l => l.slug).filter(s => !asked.length || asked.includes(s));

const out = mkdtempSync(join(tmpdir(), 'material-'));
await build({
  configFile: join(ROOT, 'vite.config.ts'),
  logLevel: 'error',
  plugins: [{name: 'material', enforce: 'pre', resolveId: id => (id === '../app/App' ? join(ROOT, 'harness/material.tsx') : null)}],
  build: {outDir: out, rolldownOptions: {input: [join(ROOT, 'harness/demo/index.html')]}},
});
const site = await serveDemo(0, out);
const browser = await chromium.launch();

const runs = await pooled(slugs.flatMap(slug => (slug === 'neon' ? ['dark'] : ['light', 'dark']).map(mode => `${slug}/${mode}`)), async look => {
  const page = await browser.newPage({viewport: {width: 1000, height: 800}});
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  const expect = async (what, wanted, read, arg) => {
    const got = await page.evaluate(read, arg);
    if (got !== wanted) problems.push(`${what}: expected ${wanted}, got ${got}`);
  };
  const lit = selector => document.querySelector(selector)?.getAttribute('data-_skeu-lit') ?? null;
  const paint = selector => getComputedStyle(document.querySelector(selector)).backgroundColor;
  const CLEAR = 'rgba(0, 0, 0, 0)';
  await page.goto(`${site.url}demo/#${look}`);
  await page.locator('[data-_skeu-lit]').first().waitFor({state: 'attached'}).catch(() => problems.push('nothing is drawn'));
  await page.waitForTimeout(800);
  if (keep) await page.screenshot({path: join(keep, `material-${look.replace('/', '-')}.png`)});

  await expect('the page', CLEAR, paint, '#app');
  await expect('a bar in a page colour', CLEAR, paint, '#bar');
  await expect('a button on that bar', 'key', lit, '#bar .astryx-button');
  await expect('data-skeu-shape="page"', CLEAR, paint, '#marked');
  await expect('a button on a marked page', 'key', lit, '#marked .astryx-button');
  await expect('a colour with no mark', 'rgb(143, 184, 160)', paint, '#solid');
  await expect('a button on that colour', null, lit, '#solid .astryx-button');
  await expect('data-skeu-shape="card"', 'sheet', lit, '#card');
  await expect('data-skeu-shape="inset"', 'well', lit, '#inset');
  await expect('data-skeu-shape="button"', 'key', lit, '#plain');
  await expect('data-skeu-shape="button" with a colour', 'key', lit, '#colored');

  await expect('a rounded box in the card colour', 'sheet', lit, '#found');
  // Cardstock by day and Butter by night have one colour for both, and then it is a card.
  const hasOneColor = await page.evaluate(() => {
    const paints = ['card', 'muted'].map(name => {
      const el = document.querySelector('#solid').appendChild(document.createElement('i'));
      el.style.backgroundColor = `var(--color-background-${name})`;
      const paint = getComputedStyle(el).backgroundColor;
      el.remove();
      return paint;
    });
    return paints[0] === paints[1];
  });
  await expect('a rounded box in the muted colour', hasOneColor ? 'sheet' : 'well', lit, '#found-inset');
  await expect('data-skeu-shape="none"', null, lit, '#none');
  await expect('a square box', null, lit, '#square');
  await expect('a card over something else', null, lit, '#over');
  await expect('a button with no mark', null, lit, '#raw');

  // Its own colour comes through the material: it is redder than the plain one,
  // if only by a little where the material is clear.
  const colorOf = async selector => {
    const {x, y, width, height} = await page.locator(selector).boundingBox();
    const shot = await page.screenshot({clip: {x: x + width * 0.3, y: y + height * 0.3, width: width * 0.1, height: height * 0.4}});
    return page.evaluate(async data => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const context = new OffscreenCanvas(1, 1).getContext('2d');
      context.drawImage(image, 0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
    }, shot.toString('base64'));
  };
  const redness = ([r, g, b]) => r - (g + b) / 2;
  const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const plain = await colorOf('#plain');
  const own = redness(await colorOf('#colored'));
  if (own < redness(plain) + 10) problems.push(`a button's own colour does not show: red by ${own.toFixed()}, plain by ${redness(plain).toFixed()}`);

  // Every one of these is painted red. Naming a plain or accent material swaps
  // that for the theme's colour. Light comes through in the part's own.
  for (const end of ['', '-card']) {
    const [neutral, accent, light] = [await colorOf(`#neutral${end}`), await colorOf(`#accent${end}`), await colorOf(`#light${end}`)];
    const what = end ? 'card' : 'button';
    if (redness(neutral) > (redness(plain) + own) / 2) problems.push(`a neutral ${what} keeps its own colour: ${neutral}`);
    // Neon's cards are lit glass, close to black whatever they say.
    if (apart(neutral, accent) < (look.startsWith('neon') && end ? 4 : 30)) problems.push(`an accent ${what} looks like a neutral one: ${accent}, ${neutral}`);
    if (redness(light) < redness(neutral) + 10) problems.push(`light through a ${what} is not its own colour: ${light}`);
  }

  // What is on lights up by itself where that is what the look does, and not if its material is named.
  if (GIVE_LIGHT.has(look.split('/')[0]) && apart(await colorOf('#on'), await colorOf('#named')) < 20) problems.push('a part that is on does not light up');

  // Drawings and bars, a shape at a time. The reference look has nothing to draw them with.
  const hasPictures = !look.startsWith('reference');
  const marks = id => [...document.querySelectorAll(`#${id} [data-_skeu-mark]`)].map(el => el.getAttribute('class')).join();
  await page.locator('#chart').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  if (keep) await page.screenshot({path: join(keep, `material-${look.replace('/', '-')}-pictures.png`)});
  await expect('a chart', hasPictures ? 'rule,bar,line' : '', marks, 'chart');
  await expect('a chart in data-skeu-shape="none"', '', marks, 'chart-none');
  await expect('a chart on a colour', hasPictures ? 'rule,bar,line' : '', marks, 'chart-backed');
  await expect('the colour under a chart', hasPictures ? CLEAR : 'rgb(243, 230, 207)', paint, '#backing');
  await expect('a chart on a gradient', '', marks, 'chart-stuck');
  await expect('a bar', hasPictures ? CLEAR : 'rgb(198, 40, 40)', paint, '#fill');
  await expect('a coloured tile', hasPictures ? CLEAR : 'rgb(198, 40, 40)', paint, '#tile');
  await expect('the track of a bar', hasPictures ? CLEAR : 'rgb(221, 221, 221)', paint, '#track');
  const bar = await colorOf('#fill');
  if (redness(bar) < 40) problems.push(`a bar is not its own colour: ${bar}`);
  // It still says that a pointer is on it.
  if (redness(await colorOf('#tile')) < 40) problems.push('a tile is not its own colour');
  await page.locator('#tile').hover();
  await page.waitForTimeout(600);
  if (redness(await colorOf('#tile')) > 0) problems.push('a tile does not change under the pointer');
  await page.mouse.move(0, 0);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300);

  // A label may come and go.
  await expect('a part with no label', null, lit, '#turned');
  // The change shows a moment later, and later still on a busy machine.
  const turned = wanted => page.waitForFunction(want => document.querySelector('#turned').getAttribute('data-_skeu-lit') === want, wanted, {timeout: 5000}).catch(() => {});
  await page.locator('#turn').click();
  await turned('sheet');
  await expect('the same part, labelled', 'sheet', lit, '#turned');
  await page.locator('#turn').click();
  await turned(null);
  await expect('the same part, its label gone', null, lit, '#turned');

  // With nothing drawn, the app has all of its own paint back.
  await page.evaluate(() => { location.hash += '/css'; });
  // A busy machine takes longer to switch. What is still marked after that is a fault.
  const MARKS = '[data-_skeu-lit], [data-_skeu-clear], [data-_skeu-scene], [data-_skeu-box], [data-_skeu-mark]';
  await page.waitForFunction(marks => !document.querySelector(marks), MARKS, {timeout: 10_000}).catch(() => {});
  await page.waitForTimeout(300);
  await expect('marks left behind', 0, marks => document.querySelectorAll(marks).length, MARKS);
  await expect('a marked page, undrawn', 'rgb(143, 184, 160)', paint, '#marked');
  await page.close();
  return {look, problems: [...new Set(problems)]};
});
await browser.close();
site.close();
rmSync(out, {recursive: true});

for (const {look, problems} of runs) {
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${look}`);
  for (const problem of problems) console.log(`       ${problem}`);
}
process.exit(runs.some(run => run.problems.length) ? 1 : 0);
