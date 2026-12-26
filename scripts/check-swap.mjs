/**
 * Proves on the running page that only the look changes. Every look must give
 * the same accessible structure, before and after the same few actions, as the
 * plain page: Cardstock's CSS with no swizzles. Also fails on page errors.
 *
 *   npm run build:demo && npm run check:swap            every look
 *   node scripts/check-swap.mjs bubble                  only these
 */
import {existsSync} from 'node:fs';
import {chromium} from 'playwright';
import {LOOKS} from '../harness/themes.ts';
import {pooled, serveDemo} from './serve.mjs';

// Pottery and the rest differ only in CSS, so any look without swizzles would do.
const BASE = LOOKS.find(l => l.slug === 'cardstock').swizzles ? 'css-only/cardstock' : 'cardstock';
const asked = process.argv.slice(2);
const slugs = LOOKS.map(l => l.slug).filter(s => !asked.length || asked.includes(s));
for (const slug of [BASE, ...slugs]) {
  if (!existsSync(new URL(`../dist/${slug}/index.html`, import.meta.url))) {
    throw new Error(`dist/${slug} is missing. Run: node scripts/build-demo.mjs ${slug.replace('css-only/', '')}${slug.startsWith('css') ? ' --css-only' : ''}`);
  }
}
const TOAST = 'Everyone has the plan now.';
const demo = await serveDemo();
const browser = await chromium.launch();

/** A look with no light mode has no switch for it. */
const isDarkOnly = slug => LOOKS.find(l => l.slug === slug)?.isDarkOnly;
const withoutSwitch = text => text.replace(/^ *- (text: Dark mode|switch "Dark mode".*)\n/gm, '');

async function read(slug) {
  const page = await browser.newPage({viewport: {width: 1360, height: 1000}});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await page.goto(`${demo.url}${slug}/`);
  await page.getByRole('heading', {level: 1}).waitFor();
  const steps = {};
  const note = async (name, tidy = text => text) => {
    steps[name] = tidy(await page.locator('body').ariaSnapshot());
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
  await page.getByRole('navigation', {name: 'Packing list'}).getByRole('button', {name: '2'}).click();
  // Core clears a toast's announcement after two seconds, which a slow page can
  // miss. So it is caught as it happens, and left out of the snapshot.
  await page.evaluate(text => {
    window.wasAnnounced = new Promise(resolve => {
      new MutationObserver((_, observer) => {
        if (![...document.querySelectorAll('[role="status"]')].some(el => el.textContent.includes(text))) return;
        observer.disconnect();
        resolve(true);
      }).observe(document.body, {subtree: true, childList: true, characterData: true});
    });
  }, TOAST);
  await page.getByRole('button', {name: 'Share the plan'}).click();
  // A toast stays for as long as the mouse is on it.
  // It slides in, so the mouse goes on again once it has come to rest.
  const toast = page.locator('.astryx-toast').first();
  await toast.hover();
  await toast.evaluate(el => Promise.allSettled(document.getAnimations().filter(a => a.effect?.target?.contains(el)).map(a => a.finished)));
  await toast.hover({position: {x: 24, y: 24}});
  await page.evaluate(() => window.wasAnnounced);
  await note('after a fold, a page of the table and a toast', text => text.replaceAll(`- status: ${TOAST}`, '- status'));
  await page.mouse.move(0, 0);
  await page.waitForFunction(text => !document.body.textContent.includes(text), TOAST);
  // The region outlives the words by a moment.
  await page.getByRole('region', {name: 'Notifications'}).waitFor({state: 'detached'});
  if (!isDarkOnly(slug)) await page.getByRole('switch', {name: 'Dark mode'}).click({force: true});
  await note('after switching to dark mode');
  const scene = await page.evaluate(() => ({
    canvases: [...document.querySelectorAll('[data-skeu-scene] > canvas')].filter(c => c.style.display === 'block').length,
    lit: document.querySelectorAll('[data-skeu-lit]').length,
  }));
  await page.close();
  return {steps, errors, scene};
}

const [base, ...reads] = await pooled([BASE, ...slugs], slug =>
  read(slug).catch(error => ({steps: {}, errors: [error.message.split('\n')[0]], scene: {}})));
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
    const expected = isDarkOnly(slugs[i]) ? withoutSwitch(plain) : plain;
    if (steps[step] === expected) continue;
    const [want, got] = [expected.split('\n'), (steps[step] ?? '').split('\n')];
    const at = want.findIndex((line, j) => line !== got[j]);
    lines.push(`structure differs ${step}: expected "${(want[at] ?? '(end)').trim()}", got "${(got[at] ?? '(end)').trim()}"`);
  }
  const drawn = scene.canvases ? `, WebGL drawing ${scene.lit} parts` : '';
  if (LOOKS.find(l => l.slug === slugs[i]).swizzles && !scene.canvases) lines.push('it has swizzles but no scene is drawing');
  if (lines.length) fail(`FAIL ${slugs[i]}\n${lines.map(l => `       ${l}`).join('\n')}`);
  else console.log(`ok   ${slugs[i]}: same structure in ${Object.keys(base.steps).length} states${drawn}`);
});
process.exitCode = isFailing ? 1 : 0;
