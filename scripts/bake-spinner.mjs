/**
 * Draws Bakery's spinner with the shader its buttons are drawn with, and writes
 * it as a film strip to themes/bakery/dough.js. Run it when the bun changes.
 *
 *   node scripts/bake-spinner.mjs
 */
import {mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {build} from 'vite';

const FRAMES = 44;
const SECONDS = 4.4;
/** Pixels for each frame. The bun in it is drawn as one 28 wide, so that little detail is left. */
const SIZE = 96;

const root = fileURLToPath(new URL('..', import.meta.url));
const folder = `${root}node_modules/.bake/`;
mkdirSync(folder, {recursive: true});
writeFileSync(`${folder}main.ts`, `
import {createKit} from '../../scene/kit';
import {BUN, TILT} from '../../looks/bakery/shaders';
import {proofAt} from '../../looks/bakery/proof';
const [FRAMES, SIZE, FINE] = [${FRAMES}, ${SIZE}, 3];
const hex = (text: string) => [1, 3, 5].map(i => parseInt(text.slice(i, i + 2), 16) / 255);
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const canvas = Object.assign(document.createElement('canvas'), {width: SIZE * FINE, height: SIZE * FINE});
const gl = canvas.getContext('webgl2', {preserveDrawingBuffer: true})!;
const kit = createKit(gl);
const bun = kit.program(BUN);
const strip = Object.assign(document.createElement('canvas'), {width: SIZE * FRAMES, height: SIZE});
const paper = strip.getContext('2d')!;
paper.imageSmoothingQuality = 'high';
gl.enable(gl.BLEND);
gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
for (let i = 0; i < FRAMES; i++) {
  const at = i / FRAMES;
  // The baked one leaves, and the next is there as small dough.
  const isNext = at >= 0.95;
  const {risen, baked} = proofAt(isNext ? 0 : Math.min(at, 0.92));
  const opacity = isNext ? (at - 0.95) / 0.05 : at > 0.9 ? 1 - (at - 0.9) / 0.05 : 1;
  const half = 7.6 + 3.4 * risen + 0.4 * Math.sin(baked * Math.PI);
  const top = 4 + 5 * risen + 0.8 * Math.sin(baked * Math.PI);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  bun.set({
    u_top: top, u_base: (top * TILT) / 2, u_round: Math.min(top, 4 + 5 * risen), u_swell: 0, u_shade: 0.5, u_wash: baked, u_flour: 0, u_slash: baked,
    u_dent: [0, 0, 0], u_crease: 0, u_dull: 1 - baked, u_scene: [28, 28],
    u_view: [0, 0, 28, 28], u_quad: [0, 0, 28, 28], u_center: [14, 14], u_half: [half * 1.1, half * 0.92], u_radii: [half, half, half, half],
    u_color: [...mix(hex('#f6e6c6'), hex('#d6954a'), baked), 1], u_parentColor: [1, 1, 1, 1], u_press: 0, u_hover: 0, u_focus: 0, u_on: 0,
    u_opacity: opacity, u_disabled: 0, u_id: 5, u_time: 0, u_dpr: (SIZE * FINE) / 28, u_dark: 0,
  });
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  paper.drawImage(canvas, i * SIZE, 0, SIZE, SIZE);
}
// Its shade ends softly inside its own frame.
paper.globalCompositeOperation = 'destination-in';
const fade = Object.assign(document.createElement('canvas'), {width: SIZE, height: SIZE});
const soft = fade.getContext('2d')!;
const round = soft.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.43, SIZE / 2, SIZE / 2, SIZE / 2);
round.addColorStop(0, '#000');
round.addColorStop(1, '#0000');
soft.fillStyle = round;
soft.fillRect(0, 0, SIZE, SIZE);
paper.fillStyle = paper.createPattern(fade, 'repeat')!;
paper.fillRect(0, 0, strip.width, SIZE);
(window as any).film = strip.toDataURL('image/webp', 0.8);
`);
await build({
  root: folder, configFile: false, logLevel: 'error', resolve: {alias: {'astryx-skeuomorphic/scene': `${root}scene/index.ts`}},
  build: {outDir: 'out', lib: {entry: 'main.ts', formats: ['iife'], name: 'bake', fileName: () => 'bake.js'}},
});
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', error => console.error(error.message));
await page.addScriptTag({content: readFileSync(`${folder}out/bake.js`, 'utf8')});
const film = await page.evaluate(() => window.film);
await browser.close();
rmSync(folder, {recursive: true});
writeFileSync(`${root}themes/bakery/dough.js`, `// Written by scripts/bake-spinner.mjs. Do not edit.
export const FRAMES = ${FRAMES};
export const SECONDS = ${SECONDS};
/** The frame to stand still on: risen, and not yet baked. */
export const STILL = ${Math.round(0.42 * FRAMES)};
export const film = '${film}';
`);
console.log(`themes/bakery/dough.js, ${Math.round(film.length / 1024)} KB`);
