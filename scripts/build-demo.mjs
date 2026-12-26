/** Builds the demo into dist/demo/, with every look in it, and the site's page around it. */
import {cp, readFile, rm, writeFile} from 'node:fs/promises';
import {build} from 'vite';
import {LOOKS} from '../harness/themes.ts';

await rm('dist', {recursive: true, force: true});
await build({configFile: 'vite.config.ts', logLevel: 'warn'});
await cp('harness/pictures', 'dist/pictures', {recursive: true});
const page = await readFile('harness/site.html', 'utf8');
const looks = LOOKS.filter(l => !l.isHidden && !l.isOffSite).map(({slug, name, line}) => ({slug, name, line}));
await writeFile('dist/index.html', page.replace('/*LOOKS*/[]', () => JSON.stringify(looks)));
