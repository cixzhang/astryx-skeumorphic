/**
 * Proves on the running page that only the look changes. Every look must give
 * the same accessible structure, before and after the same few actions, as the
 * plain page: Cardstock's CSS with nothing drawn. Then one page wears every look in
 * turn, and must keep its elements, what was typed and where it was, and another
 * does so with `mountSkeu` in place of `Skeu`. The site's
 * strip and side panel must not grow when they bounce past their ends, as they
 * do on iOS. Also fails on page errors.
 *
 *   npm run build:demo && npm run check:swap            every look
 *   node scripts/check-swap.mjs bubble                  only these
 */
import {chromium} from 'playwright';
import {LOOKS} from '../harness/themes.ts';
import {pooled, serveDemo} from './serve.mjs';

const BASE = 'cardstock/light/css';
const asked = process.argv.slice(2);
const slugs = LOOKS.map(l => l.slug).filter(s => !asked.length || asked.includes(s));
const TOAST = 'Everyone has the plan now.';
/** Core says what a Spinner waits for, and clears it a little later. */
const WAITING = 'Waiting for Theo';
const demo = await serveDemo();
const browser = await chromium.launch();

/** The theme tells the page whether to offer a mode switch. Only Neon has one mode. */
const oneMode = new Set(['neon']);
const withoutSwitch = text => text.replace(/^ *- (text: Dark mode|switch "Dark mode".*)\n/gm, '');

async function read(slug) {
  const page = await browser.newPage({viewport: {width: 1360, height: 1000}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${demo.url}demo/#${slug === BASE ? BASE : `${slug}/light`}`);
  await page.getByRole('heading', {level: 1}).waitFor();
  const steps = {};
  const note = async (name, tidy = text => text) => {
    steps[name] = tidy(await page.locator('body').ariaSnapshot()).replaceAll(`- status: ${WAITING}`, '- status')
      // Core says an error aloud here, then empties it again after a moment.
      .replace(/^(\s*- alert): .*$/gm, '$1');
  };
  await note('on the journal');
  await page.getByRole('radio', {name: 'Sleepy'}).click({force: true});
  await page.getByRole('checkbox', {name: 'Played outside'}).click({force: true});
  await note('on the journal, after a radio and a checkbox');
  await page.getByRole('button', {name: 'Studio desk'}).click();
  await note('on the desk');
  await page.getByRole('button', {name: 'Click', exact: true}).click();
  await page.getByRole('radio', {name: 'Morning'}).click({force: true});
  await page.getByRole('slider', {name: 'Vocals'}).press('ArrowRight');
  await page.getByRole('switch', {name: 'Record'}).click({force: true});
  await note('after a toggle, a radio, a slider and a switch');
  await page.getByRole('button', {name: 'Book room'}).click();
  await page.getByRole('dialog').waitFor();
  await note('with the dialog open');
  await page.getByRole('button', {name: 'Not yet'}).click();
  await page.getByRole('dialog').waitFor({state: 'hidden'});
  await page.getByRole('textbox', {name: 'Name'}).fill('Ada');
  await note('after the dialog and typing');
  await page.getByRole('button', {name: 'Weekend'}).click();
  await note('on the weekend page');
  await page.getByRole('button', {name: 'Food'}).click();
  // The note above it takes a moment to close.
  await page.getByText('Down at seven').waitFor({state: 'hidden'});
  await page.getByRole('navigation', {name: 'Packing list'}).getByRole('button', {name: '2'}).click();
  // Core clears a toast's announcement after two seconds, which a slow page can
  // miss. So it is caught as it happens, and left out of the snapshot.
  // A toast stays while the window is not in use. The page itself says so once the
  // toast is there, so a slow machine cannot come too late.
  await page.evaluate(text => {
    window.isHeld = new Promise(resolve => {
      new MutationObserver((_, observer) => {
        if (!document.querySelector('.astryx-toast')) return;
        observer.disconnect();
        setTimeout(() => resolve(dispatchEvent(new Event('blur'))), 100);
      }).observe(document.body, {subtree: true, childList: true});
    });
    window.wasAnnounced = new Promise(resolve => {
      new MutationObserver((_, observer) => {
        if (![...document.querySelectorAll('[role="status"]')].some(el => el.textContent.includes(text))) return;
        observer.disconnect();
        resolve(true);
      }).observe(document.body, {subtree: true, childList: true, characterData: true});
    });
  }, TOAST);
  await page.getByRole('button', {name: 'Share the plan'}).click();
  await page.evaluate(() => window.isHeld);
  await page.evaluate(() => window.wasAnnounced);
  await note('after a fold, a page of the table and a toast', text => text.replaceAll(`- status: ${TOAST}`, '- status'));
  await page.evaluate(() => dispatchEvent(new Event('focus')));
  await page.waitForFunction(text => !document.body.textContent.includes(text), TOAST);
  // The region outlives the words by a moment.
  await page.getByRole('region', {name: 'Notifications'}).waitFor({state: 'detached'});
  if (!oneMode.has(slug)) await page.getByRole('switch', {name: 'Dark mode'}).click({force: true});
  await note('after switching to dark mode');
  const scene = await page.evaluate(() => ({
    canvases: [...document.querySelectorAll('[data-_skeu-scene] > canvas')].filter(c => c.style.display === 'block').length,
    lit: document.querySelectorAll('[data-_skeu-lit]').length,
  }));
  await page.close();
  return {steps, errors, scene};
}

/** One page, these looks in turn: nothing may be made again, or left behind. `how` is '/call' to draw with `mountSkeu`. */
async function wearAll(names, how = '') {
  const page = await browser.newPage({viewport: {width: 1360, height: 1000}});
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  // Warnings too: a browser gives one when WebGL contexts pile up.
  page.on('console', m => /error|warning/.test(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text()) && problems.push(m.text()));
  await page.goto(`${demo.url}demo/#${BASE}${how}`);
  await page.getByRole('button', {name: 'Studio desk'}).click();
  await page.getByRole('textbox', {name: 'Name'}).fill('Ada');
  await page.getByRole('slider', {name: 'Vocals'}).press('ArrowRight');
  await page.evaluate(() => {
    scrollTo(0, 60);
    // The mode switch comes and goes, as a look may have only one mode.
    const modeSwitch = [...document.querySelectorAll('.astryx-switch-field')].find(el => el.textContent.includes('Dark mode')).parentElement;
    // What is inside a Spinner or an Icon is the theme's to draw: `indicators` and `icons` in defineTheme.
    window.kept = [...document.querySelectorAll('#root *')].filter(el => !modeSwitch.contains(el) && !el.matches('.astryx-spinner *, .astryx-icon *'));
    window.marks = () => document.querySelectorAll('canvas, [data-_skeu-lit], [data-_skeu-scene], [data-_skeu-cut], [data-_skeu-bent], [style*="translate"], [style*="--skeu"]').length;
    window.marksBefore = window.marks();
  });
  for (const slug of [...names, ...names.slice(0, 1)]) {
    await page.evaluate(hash => { location.hash = hash; }, `${slug}/light${how}`);
    const folder = LOOKS.find(l => l.slug === slug).theme ?? slug;
    // Its own name may differ from its folder's, as Butter's does.
    const theme = (await import(`../themes/${folder}/index.js`))[`${folder}Theme`].name;
    await page.waitForFunction(theme => document.documentElement.dataset.astryxTheme === theme, theme);
    await page.waitForFunction(() => document.querySelector('[data-_skeu-scene] > canvas')?.style.display === 'block', null, {timeout: 15_000})
      .catch(() => problems.push(`${slug} did not draw`));
    await page.waitForTimeout(300);
    const {gone, canvases, top} = await page.evaluate(() => ({
      gone: window.kept.filter(el => !el.isConnected).length,
      canvases: document.querySelectorAll('[data-_skeu-scene=""] > canvas').length,
      top: scrollY,
    }));
    if (gone) problems.push(`${gone} elements were made again for ${slug}`);
    if (canvases !== 1) problems.push(`${canvases} canvases with ${slug}`);
    if (Math.abs(top - 60) > 40) problems.push(`the page moved to ${top} for ${slug}`);
    if ((await page.getByRole('textbox', {name: 'Name'}).inputValue()) !== 'Ada') problems.push(`what was typed was lost for ${slug}`);
  }
  await page.evaluate(base => { location.hash = base; }, BASE + how);
  await page.waitForFunction(() => !document.querySelector('[data-_skeu-scene]'));
  await page.waitForTimeout(300);
  const left = await page.evaluate(() => window.marks() - window.marksBefore);
  if (left) problems.push(`${left} marks were left behind`);
  await page.close();
  return problems;
}

/** A canvas that follows a bouncing scroller past its end would give it more to scroll, for good. */
async function bounce(viewport) {
  const page = await browser.newPage({viewport});
  await page.goto(`${demo.url}#pottery`);
  await page.waitForFunction(() => document.querySelector('[data-_skeu-region] > canvas')?.width > 300, null, {timeout: 15_000});
  const problems = await page.evaluate(async () => {
    const settle = () => { dispatchEvent(new Event('scroll')); return new Promise(done => setTimeout(done, 700)); };
    const found = [];
    for (const el of document.querySelectorAll('[data-_skeu-region]')) {
      for (const [at, size, shows] of [['scrollLeft', 'scrollWidth', 'clientWidth'], ['scrollTop', 'scrollHeight', 'clientHeight']]) {
        const before = el[size];
        const most = before - el[shows];
        if (most < 2) continue;
        el[at] = most;
        Object.defineProperty(el, at, {configurable: true, get: () => most + 120});
        await settle();
        delete el[at];
        // It springs back only as far as it has room, so ask for the end before the next picture.
        el[at] = 1e6;
        await settle();
        if (el[size] !== before) found.push(`${size} went from ${before} to ${el[size]}`);
        const [own, canvas] = [el.getBoundingClientRect(), [...el.children].find(child => child.tagName === 'CANVAS').getBoundingClientRect()];
        if (canvas.right < own.right - 1 || canvas.bottom < own.bottom - 1) found.push(`its end is not drawn (${canvas.right}, ${canvas.bottom} of ${own.right}, ${own.bottom})`);
        found.tested = true;
      }
    }
    return found.tested ? found : ['nothing scrolls'];
  });
  await page.close();
  return problems.map(problem => `${viewport.width}px wide: ${problem}`);
}

const [base, ...reads] = await pooled([BASE, ...slugs], slug =>
  read(slug).catch(error => ({steps: {}, errors: [error.message.split('\n')[0]], scene: {}})));
const all = LOOKS.map(l => l.slug);
const [switching, calling] = await pooled([[all], [all.slice(0, 2), '/call']], turn => wearAll(...turn).catch(error => [error.message.split('\n')[0]]));
const bounced = (await Promise.all([{width: 420, height: 880}, {width: 1440, height: 900}].map(size => bounce(size).catch(error => [error.message.split('\n')[0]])))).flat();
await browser.close();
demo.close();

let isFailing = false;
const fail = line => {
  isFailing = true;
  console.log(line);
};
if (base.errors.length || !Object.keys(base.steps).length) fail(`FAIL ${BASE} (the plain page): ${base.errors.join('; ')}`);
reads.forEach(({steps, errors, scene}, i) => {
  const lines = errors.map(e => `error: ${e}`);
  for (const [step, plain] of Object.entries(base.steps)) {
    const expected = oneMode.has(slugs[i]) ? withoutSwitch(plain) : plain;
    if (steps[step] === expected) continue;
    const [want, got] = [expected.split('\n'), (steps[step] ?? '').split('\n')];
    const at = want.findIndex((line, j) => line !== got[j]);
    lines.push(`structure differs ${step}: expected "${(want[at] ?? '(end)').trim()}", got "${(got[at] ?? '(end)').trim()}"`);
  }
  const drawn = scene.canvases ? `, WebGL drawing ${scene.lit} parts` : '';
  if (!scene.canvases) lines.push('no scene is drawing');
  if (lines.length) fail(`FAIL ${slugs[i]}\n${lines.map(l => `       ${l}`).join('\n')}`);
  else console.log(`ok   ${slugs[i]}: same structure in ${Object.keys(base.steps).length} states${drawn}`);
});
if (switching.length) fail(`FAIL changing looks on one page\n${switching.map(l => `       ${l}`).join('\n')}`);
else console.log(`ok   one page wore ${LOOKS.length} looks and kept its elements`);
if (calling.length) fail(`FAIL drawing with mountSkeu\n${calling.map(l => `       ${l}`).join('\n')}`);
else console.log('ok   mountSkeu draws a page and takes it back, and the page kept its elements');
if (bounced.length) fail(`FAIL bouncing past the end\n${bounced.map(l => `       ${l}`).join('\n')}`);
else console.log('ok   the strip and the side panel keep their length when they bounce');
process.exitCode = isFailing ? 1 : 0;
