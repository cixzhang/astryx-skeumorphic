/**
 * Builds the demo once per look into dist/<slug>/, plus the site's page.
 *
 *   node scripts/build-demo.mjs              every look
 *   node scripts/build-demo.mjs bubble neon  only these
 *   --css-only                               without swizzles, into dist/css-only/
 *   --site                                   only the looks the site shows
 */
import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import {build} from 'vite';
import {LOOKS} from '../harness/themes.ts';
import {configFor} from '../vite.config.ts';

const isShown = l => !l.isHidden && !l.isOffSite;
const args = process.argv.slice(2);
const isCssOnly = args.includes('--css-only');
const isSite = args.includes('--site');
const slugs = args.filter(a => !a.startsWith('--'));
const unknown = slugs.filter(s => !LOOKS.some(l => l.slug === s));
if (unknown.length) throw new Error(`No look called ${unknown.join(', ')}`);
const queue = (slugs.length ? slugs : LOOKS.filter(l => !isSite || isShown(l)).map(l => l.slug)).map(slug => ({slug, isCssOnly}));
// check-swap.mjs compares every look with this one.
if (!slugs.length && !isSite && LOOKS.find(l => l.slug === 'cardstock').swizzles) queue.push({slug: 'cardstock', isCssOnly: true});

for (const {slug, isCssOnly} of queue) {
  await build({...configFor(slug, isCssOnly), configFile: false, logLevel: 'warn'});
  console.log(`built ${slug}${isCssOnly ? ' (CSS only)' : ''}`);
}

await mkdir('dist', {recursive: true});
await cp('harness/pictures', 'dist/pictures', {recursive: true});
const page = await readFile('harness/site.html', 'utf8');
const looks = LOOKS.filter(isShown).map(({slug, name, line}) => ({slug, name, line}));
await writeFile('dist/index.html', page.replace('/*LOOKS*/[]', () => JSON.stringify(looks)));
