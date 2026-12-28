/**
 * Proves that every field Astryx has is drawn, in every look. It reads the
 * fields from Astryx's own types, so one that Astryx adds fails here until it
 * is in harness/fields.tsx and the scene draws it. Builds a page of its own.
 *
 *   npm run check:fields                       every look
 *   node scripts/check-fields.mjs bubble       only these
 *   node scripts/check-fields.mjs --keep=DIR   also save a picture of each there
 */
import {mkdtempSync, readdirSync, readFileSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {build} from 'vite';
import {LOOKS} from '../harness/themes.ts';
import {pooled, serveDemo} from './serve.mjs';

const ROOT = join(import.meta.dirname, '..');
const CORE = join(ROOT, 'node_modules/@astryxdesign/core/dist');
const args = process.argv.slice(2);
const keep = args.find(a => a.startsWith('--keep='))?.slice(7);
const asked = args.filter(a => !a.startsWith('--'));
const slugs = LOOKS.map(l => l.slug).filter(s => !asked.length || asked.includes(s));

// A field takes a status, and can be required or place its message. `Field` is
// the label and message round any of them, with no box of its own.
const known = readdirSync(CORE).filter(name => {
  const types = join(CORE, name, `${name}.d.ts`);
  if (name === 'Field' || !existsSync(types)) return false;
  const text = readFileSync(types, 'utf8');
  return /\bstatus\?:/.test(text) && /\b(isRequired|statusVariant)\?:/.test(text);
});

const out = mkdtempSync(join(tmpdir(), 'fields-'));
await build({
  configFile: join(ROOT, 'vite.config.ts'),
  logLevel: 'error',
  plugins: [{name: 'fields', enforce: 'pre', resolveId: id => (id === '../app/App' ? join(ROOT, 'harness/fields.tsx') : null)}],
  build: {outDir: out, rolldownOptions: {input: [join(ROOT, 'harness/demo/index.html')]}},
});
const site = await serveDemo(0, out);
const browser = await chromium.launch();

const runs = await pooled(slugs.flatMap(slug => (slug === 'neon' ? ['dark'] : ['light', 'dark']).map(mode => `${slug}/${mode}`)), async look => {
  const page = await browser.newPage({viewport: {width: 1100, height: 1000}});
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  await page.goto(`${site.url}demo/#${look}`);
  await page.locator('[data-_skeu-lit]').first().waitFor({state: 'attached'}).catch(() => problems.push('nothing is drawn'));
  await page.waitForTimeout(800);
  if (keep) await page.screenshot({path: join(keep, `fields-${look.replace('/', '-')}.png`)});
  problems.push(...(await page.evaluate(known => {
    const found = [];
    const shown = [...document.querySelectorAll('[data-field]')];
    for (const name of known) {
      const field = shown.find(el => el.dataset.field === name);
      if (!field) {
        found.push(`${name} is not in harness/fields.tsx`);
        continue;
      }
      if (!field.querySelector('[data-_skeu-lit=well]')) found.push(`${name} is not drawn`);
      // Two boxes in one field, as a date beside a time, each need drawing. Astryx
      // also keeps hidden inputs, to measure with.
      const entries = field.querySelectorAll('textarea, [contenteditable], [role=combobox], input:not([type=checkbox], [type=radio], [type=range], [type=file], [role=switch])');
      for (const entry of entries) {
        if (entry.getClientRects().length && !entry.closest('[aria-hidden=true]') && !entry.closest('[data-_skeu-lit=well]')) found.push(`${name} has a box that is not drawn`);
      }
    }
    return found;
  }, known)));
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
console.log(`${known.length} kinds of field`);
process.exit(runs.some(run => run.problems.length) ? 1 : 0);
