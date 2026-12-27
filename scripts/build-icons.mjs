/**
 * Redraws Astryx's own icons for the themes that have their own, and writes
 * them to themes/<slug>/icons.js. Two marks that Astryx draws outside its icons
 * go to themes/<slug>/marks.js: the tick of a checkbox and a step.
 *
 *   node scripts/build-icons.mjs [slug...]
 *
 * Our own morphs bend its lines first, then TopoIcon, in Astryx Lab, finds what
 * is inside them and fills it. Lab is a canary and wants a core
 * to match, so neither it nor Skia's paths are dependencies: they are fetched
 * from npm for the length of the run, and what is written needs neither.
 */
import {execFileSync} from 'node:child_process';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join as pathTo} from 'node:path';
import {fileURLToPath} from 'node:url';
import {MORPHS, brush, isDot, join, read, tuck, write} from './icon-morphs.mjs';

const LAB = '@astryxdesign/lab@0.7.37-canary.g4b448df';
const PATHS = 'pathkit-wasm@1.0.0';
const root = fileURLToPath(new URL('..', import.meta.url));

/** The status icons as lines. Core has them as solids, which cannot be bent or filled another way. */
const RING = 'M3 12a9 9 0 1018 0 9 9 0 10-18 0z';
const LINES = {
  success: [RING, 'M8 12.4l2.8 2.8L16 9.6'],
  error: [RING, 'M9 9l6 6M15 9l-6 6'],
  info: [RING, 'M12 11.4v4.8', 'M12 7.7v.01'],
  warning: ['M10.3 4.2L2.6 18a2 2 0 001.7 3h15.4a2 2 0 001.7-3L13.7 4.2a2 2 0 00-3.4 0z', 'M12 9.4v4.4', 'M12 17.2v.01'],
};
/** Solid in every theme, as in core: a mark has to be read at a glance. */
const SOLID = Object.keys(LINES);
/** The holes to fill, largest first, where filling every one would lose the picture. */
const FILLS = {search: [], eyeSlash: [], calendar: [0], copy: [0], viewColumns: [1]};

/** A shaft would show through the tip of an arrow that has been rounded. */
const ARROWS = ['arrowUp', 'arrowDown', 'arrowsUpDown', 'upload', 'externalLink'];

const STYLES = {
  // Cut from plate: every curve is a row of flats.
  neon: {
    stroke: 1.6, sharp: true, morph: {facet: 45},
    // Free curves make uneven flats, and an arrow wants its point in one piece.
    lines: {
      eyeSlash: ['M2 12L7.5 5.5H16.5L22 12L16.5 18.5H7.5Z', 'M9.9 9.9L11 8.8H13.6L15.2 10.4V13L14.1 14.1', 'M3.5 3.5L20.5 20.5'],
      arrowUp: ['M12 19V5', 'M5 12L12 5L19 12'],
      arrowDown: ['M12 5V19', 'M5 12L12 19L19 12'],
      upload: ['M12 16V4', 'M7 9L12 4L17 9', 'M4 15V19L6 21H18L20 19V15'],
      funnel: ['M3.5 4H20.5V7L14.5 13V18L9.5 20.5V13L3.5 7Z'],
      wrench: ['M6.8 20.2L12.6 14.3L17 14.3L19.9 11.4L19.9 8.9L18.8 7.8L15.8 10.7L13.3 8.2L16.2 5.2L15.1 4.1L12.6 4.1L9.7 7L9.7 11.4L3.8 17.2Z'],
    },
  },
  // Solid pats with full corners.
  butter: {stroke: 2, filled: true, morph: {fuller: 1.26}, plain: ['search', 'eyeSlash']},
  // Thick and thin, like its headings, round a leaf of foil.
  holiday: {stroke: 1.6, nib: [1.18, 0.86], wash: '#cf9f3c'},
  // Blown round, with a breath of its own colour inside.
  bubble: {stroke: 1.5, morph: {rounder: 3.6}, plain: ARROWS, wash: 'currentColor', washes: 0.18},
  // Drawn in vapour, with thin mist held inside.
  clouds: {stroke: 1.75, morph: {rounder: 2.6}, plain: ARROWS, wash: 'currentColor', washes: 0.2},
  // Cut from paper: solid, with the ends snipped straight.
  cardstock: {stroke: 1.7, sharp: true, soft: true, filled: true},
  // Painted: a brush lands full and lifts off thin.
  pottery: {
    stroke: 1.6, brush: [2.1, 1.3],
    // Each of these lines is one stroke of the brush.
    lines: {
      upload: ['M12 16V4', 'M7 9L12 4L17 9', 'M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4'],
      eyeSlash: ['M3 3L21 21', 'M3.98 8.223A10.477 10.477 0 001.934 12c1.292 4.338 5.31 7.5 10.066 7.5.993 0 1.953-.138 2.863-.395', 'M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774', 'M9.879 9.879a3 3 0 114.243 4.243'],
    },
  },
  // A thick crust round the crumb.
  bakery: {stroke: 2.2, morph: {rounder: 1.6}, plain: ARROWS, wash: 'currentColor', washes: 0.36},
};

const temp = mkdtempSync(pathTo(tmpdir(), 'icons-'));
const fetched = (spec, name) => {
  const dir = pathTo(temp, name);
  mkdirSync(dir);
  const file = execFileSync('npm', ['pack', spec, '--silent'], {cwd: dir, encoding: 'utf8'}).trim().split('\n').pop();
  execFileSync('tar', ['xzf', file], {cwd: dir});
  return pathTo(dir, 'package');
};

try {
  const lab = fetched(LAB, 'lab');
  symlinkSync(pathTo(root, 'node_modules'), pathTo(temp, 'node_modules'));
  const topo = name => import(pathTo(lab, 'dist/topoicon/generate', `${name}.js`));
  const [{fill, holes}, {parse}] = await Promise.all([topo('fillMorph'), topo('modulate')]);
  const kitDir = pathTo(fetched(PATHS, 'pathkit'), 'bin');
  const kit = await createRequire(import.meta.url)(pathTo(kitDir, 'pathkit.js'))({wasmBinary: readFileSync(pathTo(kitDir, 'pathkit.wasm'))});
  const {defaultIcons} = await import(pathTo(root, 'node_modules/@astryxdesign/core/dist/Icon/defaultIcons.js'));

  /** What an icon is made of: path data, and whether it is a line or a solid. */
  const shapesOf = (name, icon, lines = LINES[name]) => {
    if (lines) return lines.map(d => ({d, isLine: true}));
    return [icon.props.children].flat(9).filter(Boolean).map(({type, props: p}) => ({
      isLine: icon.props.fill === 'none',
      d: type === 'path' ? p.d
        : type === 'circle' ? `M${p.cx - p.r} ${p.cy}a${p.r} ${p.r} 0 10${2 * p.r} 0a${p.r} ${p.r} 0 10${-2 * p.r} 0z`
        : `M${+p.x + +p.rx} ${p.y}h${p.width - 2 * p.rx}a${p.rx} ${p.rx} 0 01${p.rx} ${p.rx}v${p.height - 2 * p.rx}a${p.rx} ${p.rx} 0 01${-p.rx} ${p.rx}h${2 * p.rx - p.width}a${p.rx} ${p.rx} 0 01${-p.rx} ${-p.rx}v${2 * p.rx - p.height}a${p.rx} ${p.rx} 0 01${p.rx} ${-p.rx}z`,
    }));
  };

  /** All of its ink as one outline. Skia's tolerances are absolute, so it works large. */
  const LARGE = 64;
  const outlineOf = (shapes, {stroke, sharp, soft, brush: hairs, nib = [1, 1], morph = {}}) => {
    const ink = kit.NewPath();
    const add = path => {
      path.setFillType(kit.FillType.WINDING);
      if (!ink.op(path, kit.PathOp.UNION)) throw new Error('Skia could not join the shapes');
      path.delete();
    };
    const drawn = shapes.flatMap(({d, isLine}) => join(read(d)).map(line => ({isLine,
      line: Object.entries(morph).reduce((bent, [name, amount]) => MORPHS[name](bent, amount), line)})));
    // A square end or a full brush would stick out of the tip or side it meets.
    const tucked = sharp || hairs ? tuck(drawn.map(({line}) => line), (hairs?.[0] ?? stroke) / 2) : drawn.map(({line}) => line);
    for (const [i, {isLine}] of drawn.entries()) {
      if (hairs && isLine && !isDot(tucked[i])) {
        for (const d of brush(tucked[i], ...hairs)) {
          const path = kit.FromSVGString(d);
          path.transform(LARGE, 0, 0, 0, LARGE, 0, 0, 0, 1);
          add(path);
        }
        continue;
      }
      const path = kit.FromSVGString(write([tucked[i]]));
      // A nib is a round one on a squeezed page.
      const [across, down] = isLine && !isDot(tucked[i]) ? nib : [1, 1];
      path.transform(LARGE / across, 0, 0, 0, LARGE / down, 0, 0, 0, 1);
      if (isLine) {
        path.stroke({width: stroke * LARGE, miter_limit: 4,
          cap: sharp ? kit.StrokeCap.SQUARE : kit.StrokeCap.ROUND, join: sharp && !soft ? kit.StrokeJoin.MITER : kit.StrokeJoin.ROUND});
      }
      path.transform(across, 0, 0, 0, down, 0, 0, 0, 1);
      add(path);
    }
    ink.simplify();
    ink.transform(1 / LARGE, 0, 0, 0, 1 / LARGE, 0, 0, 0, 1);
    const d = ink.toSVGString();
    ink.delete();
    return [{d, rule: 'evenodd'}];
  };

  const contoursOf = d => d.match(/M[^M]*/g) ?? [];
  /** The same path in steps from point to point, which takes half the room. */
  const compact = d => {
    let at = [0, 0];
    const by = points => {
      const steps = points.flatMap(p => p.map((v, i) => Math.round(v * 100 - at[i] * 100) / 100));
      at = steps.slice(-2).map((v, i) => Math.round((at[i] + v) * 100) / 100);
      return steps.map((v, i) => (i && v >= 0 ? ' ' : '') + String(v).replace(/^(-?)0\./, '$1.')).join('');
    };
    let start = at;
    return parse(d).map(s => {
      if (s.kind === 'Z') { at = start; return 'z'; }
      if (s.kind === 'M') { const text = `m${by([s.end])}`; start = at; return text; }
      return s.kind === 'C' ? `c${by([s.c1, s.c2, s.end])}` : s.kind === 'Q' ? `q${by([s.c1, s.end])}` : `l${by([s.end])}`;
    }).join('');
  };

  const wanted = process.argv.slice(2);
  for (const [slug, style] of Object.entries(STYLES)) {
    if (wanted.length && !wanted.includes(slug)) continue;
    const icons = Object.entries(defaultIcons).map(([name, icon]) => {
      let paths = outlineOf(shapesOf(name, icon, style.lines?.[name]), style.plain?.includes(name) ? {...style, morph: {}} : style);
      const wide = holes(paths).filter(hole => hole.width >= 1.6).sort((a, b) => Math.round(b.area - a.area));
      const chosen = FILLS[name] ? FILLS[name].map(i => wide[i]).filter(Boolean) : wide;
      const wash = style.wash && !SOLID.includes(name) ? chosen.map(hole => contoursOf(paths[0].d)[hole.id]).join('') : '';
      if (style.filled || SOLID.includes(name)) paths = fill(paths, {mask: chosen.reduce((mask, hole) => mask + 2 ** hole.id, 0)});
      return [name, [paths[0].d, wash].filter(Boolean).map(compact)];
    });
    const body = icons.map(([name, art]) => `  ${/^\w+$/.test(name) ? name : `'${name}'`}: icon(${art.map(d => `'${d}'`).join(', ')}),`).join('\n');
    writeFileSync(pathTo(root, `themes/${slug}/icons.js`), `// Written by scripts/build-icons.mjs from Astryx's own icons
// (MIT, Copyright (c) Meta Platforms, Inc. and affiliates). Do not edit by hand.
import {createElement as h} from 'react';

const icon = (${style.wash ? 'ink, wash' : 'ink'}) => h('svg', {xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: '1em', height: '1em', fill: 'currentColor', 'aria-hidden': true},
${style.wash ? `  // It reaches a little under the line, so nothing shows between them.\n  wash && h('path', {d: wash, fill: '${style.wash}', stroke: '${style.wash}', strokeWidth: 0.6, opacity: ${style.washes ?? 0.55}}),\n` : ''}  h('path', {d: ink, fillRule: 'evenodd'}));

export const ${slug}Icons = {
${body}
};
`);
    writeFileSync(pathTo(root, `themes/${slug}/icons.d.ts`), `import type {IconRegistry} from '@astryxdesign/core/Icon';

export declare const ${slug}Icons: IconRegistry;
`);
    // They show at 14 and 16 pixels, so their lines are heavy.
    const heavy = {...style, stroke: 3.2, filled: false, ...(style.brush && {brush: style.brush.map(width => width * 1.9)})};
    const url = (d, box = '0 0 24 24') => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='${box}'%3E%3Cpath fill-rule='evenodd' d='${compact(d)}'/%3E%3C/svg%3E")`;
    const drawn = (lines, look) => outlineOf(lines.map(d => ({d, isLine: true})), look);
    const step = drawn([RING, 'M7.6 12.4l3.1 3.1L16.4 9'], {...heavy, stroke: 2.6, ...(style.brush && {brush: style.brush.map(width => width * 1.45)})});
    const widest = holes(step).sort((a, b) => b.area - a.area)[0];
    const ring = drawn([RING], {...heavy, stroke: 2.8, ...(style.brush && {brush: [3.4, 2]})})[0].d + 'M12 7.8L13.6 8.1L14.97 9.03L15.9 10.4L16.2 12L15.9 13.6L14.97 14.97L13.6 15.9L12 16.2L10.4 15.9L9.03 14.97L8.1 13.6L7.8 12L8.1 10.4L9.03 9.03L10.4 8.1Z';
    writeFileSync(pathTo(root, `themes/${slug}/marks.js`), `// Written by scripts/build-icons.mjs. Do not edit by hand.
const mask = image => ({backgroundColor: 'currentColor', maskImage: image, maskSize: '100% 100%', maskRepeat: 'no-repeat', boxShadow: 'none', borderRadius: '0'});

/**
 * Astryx draws these itself, and not from its icons. The shape is laid over
 * its drawing as a mask, and the rest of the drawing takes the same colour.
 */
export const marks = {
  'checkbox-indicator-check': {base: mask(${JSON.stringify(url(drawn(['M4 12.6L9.6 18.2L20 6.2'], heavy)[0].d))})},
};
/** For the base of step-indicator. */
export const steps = {
  ':is(:has(circle[r="8"] + path))': {'--color-background-surface': 'currentColor', ...mask(${JSON.stringify(url(fill(step, {mask: 2 ** widest.id})[0].d, '1.6 1.6 20.8 20.8'))})},
  ':is(:has(circle[r="7"] + circle))': mask(${JSON.stringify(url(ring, '1.6 1.6 20.8 20.8'))}),
};
`);
    writeFileSync(pathTo(root, `themes/${slug}/marks.d.ts`), `type Style = Record<string, string>;

export declare const marks: Record<string, {base: Style}>;
export declare const steps: Record<string, Style>;
`);
    console.log(`${slug}: ${icons.length} icons`);
  }
} finally {
  rmSync(temp, {recursive: true, force: true});
}
