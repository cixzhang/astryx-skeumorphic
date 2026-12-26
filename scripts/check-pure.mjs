/**
 * Holds the line between the app and the look.
 *
 *   app/              plain Astryx: Core components and their props, no more
 *   swizzles/<slug>/  one file per Core component it replaces, same exports
 *                     and same props, plus lower-case helper files
 *
 * So a theme can only ever change what a theme or a swizzle can reach.
 * check-swap.mjs then proves it on the running page.
 */
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import ts from 'typescript';
import {LOOKS} from '../harness/themes.ts';

const ROOT = join(import.meta.dirname, '..');
const CORE = '@astryxdesign/core/';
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
    if (from === 'react') return;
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

// ---- harness/themes.ts --------------------------------------------------------
for (const {slug, theme, swizzles} of LOOKS) {
  if (!existsSync(join(ROOT, 'themes', theme))) problems.push(`harness/themes.ts  ${slug}: no themes/${theme}`);
  if (swizzles && !existsSync(join(ROOT, 'swizzles', swizzles))) problems.push(`harness/themes.ts  ${slug}: no swizzles/${swizzles}`);
}

// ---- swizzles/ ----------------------------------------------------------------
const coreExports = JSON.parse(readFileSync(join(ROOT, 'node_modules/@astryxdesign/core/package.json'), 'utf8')).exports;
const contracts = [];
for (const slug of readdirSync(join(ROOT, 'swizzles'))) {
  const folder = join(ROOT, 'swizzles', slug);
  if (!statSync(folder).isDirectory()) continue;
  if (!LOOKS.some(l => l.swizzles === slug)) problems.push(`swizzles/${slug}  no look in harness/themes.ts uses it`);
  for (const path of walk(folder)) {
    const inside = relative(folder, path);
    const name = inside.match(/^([A-Z]\w*)\.tsx$/)?.[1];
    if (!name) {
      if (/(^|\/)[A-Z][^/]*\.tsx?$/.test(inside)) problems.push(`${relative(ROOT, path)}  a capital marks a swizzle, and those are <Component>.tsx at the top of the folder`);
      continue;
    }
    if (!coreExports[`./${name}`]) {
      problems.push(`swizzles/${slug}/${name}.tsx  Astryx has no "${name}", so there is nothing to swap`);
      continue;
    }
    contracts.push({slug, name});
  }
}

// Swapping is safe only if every use of Core's component still type-checks.
const probe = join(ROOT, 'swizzles', '__contracts.ts');
const probeText = contracts
  .map(({slug, name}, i) =>
    `import type {${name} as Core${i}} from '${CORE}${name}';\nimport type {${name} as Swap${i}} from './${slug}/${name}';\nexport const check${i} = (swap: typeof Swap${i}): typeof Core${i} => swap;\n`)
  .join('');
const {config} = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile);
const {options} = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
const host = ts.createCompilerHost(options);
const {fileExists, getSourceFile} = host;
host.fileExists = path => path === probe || fileExists(path);
host.getSourceFile = (path, ...rest) =>
  path === probe ? ts.createSourceFile(path, probeText, ts.ScriptTarget.Latest, true) : getSourceFile(path, ...rest);
const program = ts.createProgram([probe], options, host);
for (const {file, start, messageText} of ts.getPreEmitDiagnostics(program, program.getSourceFile(probe))) {
  const line = file ? file.getLineAndCharacterOfPosition(start).line : 0;
  const {slug, name} = contracts[Math.floor(line / 3)] ?? {};
  problems.push(`swizzles/${slug}/${name}.tsx  does not fit where Core's ${name} goes: ${ts.flattenDiagnosticMessageText(messageText, ' ')}`);
}

if (!appFiles.length) problems.push('app/  has no files, so nothing was checked');
problems.forEach(p => console.log(`FAIL ${p}`));
if (!problems.length) console.log(`ok   app/ is plain Astryx (${appFiles.length} files), and ${contracts.length} swizzles fit Core's types`);
process.exitCode = problems.length ? 1 : 0;
