/**
 * Finds nested corners that do not share a centre. Where a part hugs the
 * corner of the part around it, its radius should be the outer one less the
 * gap. Covers both demo pages and an open menu. Exits 1 on any miss.
 *
 *   npm run build:demo && npm run check:radii
 *   node scripts/check-radii.mjs bubble      only these looks
 */
import {chromium} from 'playwright';
import {LOOKS} from '../harness/themes.ts';
import {pooled, serveDemo} from './serve.mjs';

const asked = process.argv.slice(2);
const slugs = LOOKS.filter(l => (asked.length ? asked.includes(l.slug) : !l.isHidden)).map(l => l.slug);
const demo = await serveDemo();
const browser = await chromium.launch();

/** Runs in the page. */
function scan() {
  const HUG = 10; // A wider gap reads as layout, not as a nested corner.
  const SLACK = 1.5;
  const isRow = el => /-(option-row|menu-item|option)$/.test([...el.classList].find(c => c.startsWith('astryx-')) ?? '');
  const isPainted = el => {
    const style = getComputedStyle(el);
    // A picture cuts it to a shape of its own, and none of its corners show.
    if (style.maskImage.includes('url(')) return false;
    return (
      isRow(el) || // Painted once it is highlighted.
      el.hasAttribute('data-_skeu-lit') ||
      style.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
      style.boxShadow !== 'none' ||
      style.borderTopWidth !== '0px'
    );
  };
  const radius = (el, corner) => {
    const {width, height} = el.getBoundingClientRect();
    const value = getComputedStyle(el)[corner];
    const px = value.includes('%') ? (parseFloat(value) / 100) * width : parseFloat(value) || 0;
    return Math.min(px, width / 2, height / 2);
  };
  const name = el => [...el.classList].filter(c => c.startsWith('astryx-')).at(-1) ?? el.tagName.toLowerCase();
  const pairs = new Set();
  const misses = new Set();
  for (const el of document.querySelectorAll('body *')) {
    const box = el.getBoundingClientRect();
    if (box.width < 12 || box.height < 8 || !el.checkVisibility() || !isPainted(el)) continue;
    let outer = el.parentElement;
    while (outer && !(isPainted(outer) && radius(outer, 'borderTopLeftRadius') > 0)) outer = outer.parentElement;
    if (!outer) continue;
    // A rounded clip in between shapes a plain fill, whatever the element says.
    // An edge or inner shadow still follows the element's own corners.
    const {boxShadow, borderTopWidth} = getComputedStyle(el);
    const hasEdge = boxShadow.includes('inset') || borderTopWidth !== '0px';
    let clip = el.parentElement;
    while (clip !== outer && !(getComputedStyle(clip).overflow !== 'visible' && radius(clip, 'borderTopLeftRadius') > 0)) clip = clip.parentElement;
    if (clip !== outer && !hasEdge) continue;
    const around = outer.getBoundingClientRect();
    for (const [corner, dx, dy] of [
      ['borderTopLeftRadius', box.left - around.left, box.top - around.top],
      ['borderBottomRightRadius', around.right - box.right, around.bottom - box.bottom],
    ]) {
      const gap = Math.max(dx, dy);
      if (Math.min(dx, dy) < 0 || gap < 1 || gap > HUG) continue;
      pairs.add(`${name(outer)} > ${name(el)}`);
      const has = radius(el, corner);
      const wants = Math.max(0, radius(outer, corner) - gap);
      if (Math.abs(has - wants) > SLACK) {
        misses.add(`${name(outer)} > ${name(el)}: ${has.toFixed(1)}px, wants ${wants.toFixed(1)}px`);
      }
    }
  }
  return {pairs: [...pairs], misses: [...misses]};
}

async function measure(slug) {
  const page = await browser.newPage({viewport: {width: 900, height: 1000}});
  await page.goto(`${demo.url}demo/#${slug}/light`);
  const found = [];
  const look = async () => {
    await page.waitForTimeout(600);
    found.push(await page.evaluate(scan));
  };
  await look();
  await page.getByRole('button', {name: 'Studio desk'}).click();
  await look();
  await page.getByRole('combobox', {name: 'Room'}).first().click();
  await page.getByRole('option').first().waitFor();
  await look();
  await page.keyboard.press('Escape');
  await page.getByRole('button', {name: 'Weekend'}).click();
  await look();
  await page.close();
  const merge = key => [...new Set(found.flatMap(f => f[key]))];
  return {slug, pairs: merge('pairs'), misses: merge('misses')};
}

const runs = await pooled(slugs, measure);
await browser.close();
demo.close();
for (const {slug, pairs, misses} of runs) {
  console.log(`${misses.length || !pairs.length ? 'FAIL' : 'ok  '} ${slug}: ${pairs.length} nested corners, ${misses.length} off centre`);
  misses.forEach(line => console.log(`       ${line}`));
}
process.exitCode = !runs.length || runs.some(run => run.misses.length || !run.pairs.length) ? 1 : 0;
