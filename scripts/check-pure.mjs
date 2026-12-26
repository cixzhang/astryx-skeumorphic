/**
 * Holds the line between the app and the look.
 *
 *   app/           plain Astryx: Core components and their props, no more
 *   looks/<slug>/  how a theme is drawn: shaders and data, no components
 *
 * So a theme can only ever change how the app looks.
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

if (!appFiles.length) problems.push('app/  has no files, so nothing was checked');
problems.forEach(p => console.log(`FAIL ${p}`));
if (!problems.length) console.log(`ok   app/ is plain Astryx (${appFiles.length} files), and ${slugs.size} looks only draw`);
process.exitCode = problems.length ? 1 : 0;
