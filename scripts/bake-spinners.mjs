/**
 * Draws each theme's spinner once, as a film strip, and writes it to
 * themes/<slug>/film.js. The page then plays it for nothing.
 *
 *   node scripts/bake-spinners.mjs [slug...]
 */
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {build} from 'vite';
import {FILMS, source} from './spinners/films.mjs';

/** Pixels for each frame. The largest spinner is 36 wide, on a screen with two pixels to one. */
const SIZE = 72;
/** `still` is the frame to stand on when a reader wants no motion. `films` names its strips. */
const SPINNERS = {
  bakery: {frames: 44, seconds: 4.4, still: 18, size: 96, films: {film: 'bakery'}},
  pottery: {frames: 40, seconds: 2.2, still: 0, films: {film: 'pottery', dark: 'potteryDark'}},
  cardstock: {frames: 96, seconds: 5.6, still: 0, films: {film: 'cardstock', dark: 'cardstockDark'}},
  holiday: {frames: 48, seconds: 3.2, still: 0, films: {film: 'holiday', gold: 'holidayGold'}},
  butter: {frames: 40, seconds: 3.6, still: 14, films: {film: 'butter'}},
  clouds: {frames: 60, seconds: 3.6, still: 20, films: {film: 'clouds', dark: 'cloudsDark'}},
  bubble: {frames: 48, seconds: 3, still: 24, films: {film: 'bubble'}},
  neon: {frames: 48, seconds: 2.4, still: 18, films: {film: 'neon'}},
};

const root = fileURLToPath(new URL('..', import.meta.url));
const out = `${root}node_modules/.bake/`;
mkdirSync(out, {recursive: true});
await build({
  root, configFile: false, logLevel: 'error', resolve: {alias: {'astryx-skeuomorphic/scene': `${root}scene/index.ts`}},
  build: {outDir: out, lib: {entry: `${root}scripts/spinners/strip.ts`, formats: ['iife'], name: 'bake', fileName: () => 'bake.js'}},
});
const script = readFileSync(`${out}bake.js`, 'utf8');
rmSync(out, {recursive: true});

const wanted = process.argv.slice(2);
const browser = await chromium.launch();
await Promise.all(Object.entries(SPINNERS).filter(([slug]) => !wanted.length || wanted.includes(slug)).map(async ([slug, {frames, seconds, still, size = SIZE, films}]) => {
  const page = await browser.newPage();
  await page.addScriptTag({content: script});
  const lines = [];
  for (const [key, name] of Object.entries(films)) {
    const film = await page.evaluate(job => window.strip(job), {name, frames, size, source: FILMS[name] && source(FILMS[name])});
    lines.push(`export const ${key} = '${film}';`);
    console.log(`${slug} ${key}: ${Math.round(film.length / 1024)} KB`);
  }
  writeFileSync(`${root}themes/${slug}/film.js`, `// Written by scripts/bake-spinners.mjs. Do not edit.
export const FRAMES = ${frames};
export const SECONDS = ${seconds};
/** The frame to stand still on. */
export const STILL = ${still};
${lines.join('\n')}
`);
  await page.close();
}));
await browser.close();
