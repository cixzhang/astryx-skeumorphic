/**
 * Holds the line between the app and the look.
 *
 *   app/           plain Astryx: Core components and charts, and their props, no more
 *   looks/<slug>/  how a theme is drawn: shaders and data, no components
 *   scene/         the only place that sizes a canvas or measures the window
 *
 * So a theme can only ever change how the app looks, and every theme's canvas
 * and page are laid out by the same code.
 * check-swap.mjs then proves it on the running page.
 */
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import ts from 'typescript';
import {LOOKS} from '../harness/themes.ts';

const ROOT = join(import.meta.dirname, '..');
const CORE = '@astryxdesign/core/';
const CHARTS = '@astryxdesign/charts';
const problems = [];
const walk = dir =>
  readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const parse = path => ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const report = (file, node, message) => {
  const {line} = file.getLineAndCharacterOfPosition(node.getStart());
  problems.push(`${relative(ROOT, file.fileName)}:${line + 1}  ${message}`);
};

// ---- app/ -------------------------------------------------------------------
// Props that would let the app style itself, so a look could lean on them.
const STYLING = new Set(['className', 'style', 'xstyle', 'dangerouslySetInnerHTML']);
const GLOBALS = new Set(['document', 'window', 'globalThis', 'getComputedStyle']);

function checkApp(path) {
  if (!/\.tsx?$/.test(path)) {
    problems.push(`${relative(ROOT, path)}  only .ts and .tsx files belong in app/`);
    return;
  }
  const file = parse(path);
  const checkImport = (node, specifier) => {
    const from = specifier.text;
    if (from === 'react' || from === CHARTS) return;
    if (from.startsWith('.') && join(path, '..', from).startsWith(join(ROOT, 'app') + '/')) return;
    if (from.startsWith(CORE) && !/\.css$|\/theme$/.test(from)) return;
    report(file, node, `imports "${from}"; the app may import only react, Astryx components and its own files`);
  };
  const visit = node => {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) {
      checkImport(node, node.moduleSpecifier);
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteralLike(node.arguments[0])) checkImport(node, node.arguments[0]);
      if (/(^|\.)createElement$/.test(node.expression.getText())) report(file, node, 'use JSX, so its elements can be checked');
    } else if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText();
      if (/^[a-z]/.test(tag) && !tag.includes('.')) report(file, node, `<${tag}> is a raw element; use an Astryx component`);
    } else if (ts.isJsxAttribute(node)) {
      const name = node.name.getText();
      if (STYLING.has(name)) report(file, node, `${name} styles a part from the app; that is the theme's job`);
      // `as="…"` would let a component render as a bare element of the app's choosing.
      if (name === 'as') report(file, node, 'as swaps the element; leave it to Astryx');
    } else if (ts.isJsxSpreadAttribute(node)) {
      report(file, node, 'spread props cannot be checked; write them out');
    } else if (ts.isIdentifier(node) && GLOBALS.has(node.text) && !ts.isPropertyAccessExpression(node.parent) && !ts.isPropertyAssignment(node.parent)) {
      report(file, node, `${node.text} reaches past Astryx to the page`);
    } else if (ts.isPropertyAccessExpression(node) && GLOBALS.has(node.expression.getText())) {
      report(file, node, `${node.expression.getText()} reaches past Astryx to the page`);
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  // The look must stay unknown to the app.
  const text = readFileSync(path, 'utf8');
  for (const word of ['astryx-skeuomorphic', '--skeu-', 'data-astryx-theme', 'useTheme']) {
    if (text.includes(word)) problems.push(`${relative(ROOT, path)}  mentions "${word}"; the app must not know its theme`);
  }
}
const appFiles = walk(join(ROOT, 'app'));
appFiles.forEach(checkApp);

// ---- looks/ -------------------------------------------------------------------
// A look is data: no components, so nothing it brings can change the tree.
const slugs = new Set(LOOKS.map(l => l.slug));
for (const {slug, theme = slug} of LOOKS) {
  if (!existsSync(join(ROOT, 'themes', theme, `${theme}.js`))) problems.push(`harness/themes.ts  ${slug}: no themes/${theme}`);
  if (!existsSync(join(ROOT, 'looks', slug, 'index.ts'))) problems.push(`harness/themes.ts  ${slug}: no looks/${slug}/index.ts`);
}
for (const path of walk(join(ROOT, 'looks'))) {
  const name = relative(ROOT, path);
  if (name === 'looks/README.md') continue;
  if (!slugs.has(name.split('/')[1])) problems.push(`${name}  no look in harness/themes.ts uses it`);
  if (!path.endsWith('.ts')) problems.push(`${name}  only .ts files belong in a look`);
  else if (/from '(react|@astryxdesign\/)/.test(readFileSync(path, 'utf8'))) problems.push(`${name}  a look draws what is there; it may not import React or Astryx`);
}

// ---- one layout for all -----------------------------------------------------
// What the scene already tells a material, on each frame.
const MEASURING = new Map([
  [/\bgl\.canvas\b/, 'the canvas belongs to the scene; use frame.isPage, frame.place, frame.view or frame.roots'],
  [/\b(innerWidth|innerHeight|visualViewport)\b/, 'use frame.windowWidth and frame.windowHeight'],
  [/\bscroll(Left|Top)\b/, 'the scene follows the scrolling; use frame.place or shape.place'],
  [/\bdevicePixelRatio\b/, 'use frame.dpr'],
]);
// A page that a theme sizes itself can end up longer than what is on it.
const FRAME = /(\.astryx-(app-shell|layout)[\w-]*|\[data-_skeu-scene[^\]]*\]|(^|[\s,(])(html|body|:root))$/;
const SIZING = /(^|;)\s*((min-|max-)?(height|width|block-size|inline-size)|display|position|inset|top|bottom|left|right|float|overflow[\w-]*|contain|flex[\w-]*|grid[\w-]*|place-[\w-]+|align-[\w-]+|justify-[\w-]+|margin[\w-]*|padding[\w-]*)\s*:/;

function checkLayout(name, text, isCss) {
  // Comments go, but their line breaks stay, so the line numbers hold.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, all => all.replace(/[^\n]/g, ''));
  const lineOf = index => code.slice(0, index).split('\n').length;
  if (!isCss) {
    code.split('\n').forEach((line, i) => {
      for (const [pattern, advice] of MEASURING) if (pattern.test(line.replace(/\/\/.*/, ''))) problems.push(`${name}:${i + 1}  ${advice}`);
    });
  }
  // `${HERE}` in a selector would read as a block.
  const css = code.replace(/\$\{[^{}]*\}/g, all => '_'.repeat(all.length));
  for (const {0: rule, 1: selector, 2: body, index} of css.matchAll(/([^{}`;]+)\{([^{}]*)\}/g)) {
    const line = lineOf(index + rule.indexOf(selector.trim()));
    if (/\d[sdl]?vh\b/.test(body)) problems.push(`${name}:${line}  sizes a part by the window; the scene fills the page by itself`);
    const isFrame = selector.split(',').some(each => FRAME.test(each.trim().replace(/::?[\w-]+(\([^)]*\))?$/, match => (match === ':root' ? match : ''))));
    if (isFrame && SIZING.test(body)) problems.push(`${name}:${line}  lays out the page; a theme may only paint it`);
  }
}
for (const path of walk(join(ROOT, 'looks')).filter(path => path.endsWith('.ts'))) checkLayout(relative(ROOT, path), readFileSync(path, 'utf8'), false);
for (const slug of new Set(LOOKS.map(({slug, theme = slug}) => theme))) {
  const path = join(ROOT, 'themes', slug, `${slug}.css`);
  if (existsSync(path)) checkLayout(relative(ROOT, path), readFileSync(path, 'utf8'), true);
}

if (!appFiles.length) problems.push('app/  has no files, so nothing was checked');
problems.forEach(p => console.log(`FAIL ${p}`));
if (!problems.length) console.log(`ok   app/ is plain Astryx (${appFiles.length} files), and ${slugs.size} looks only draw, on pages the scene lays out`);
process.exitCode = problems.length ? 1 : 0;
