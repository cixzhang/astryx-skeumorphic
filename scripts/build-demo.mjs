/** Builds the site into dist/, and into dist/demo/ the demo with every look in it. */
import {cp} from 'node:fs/promises';
import {build} from 'vite';

await build({configFile: 'vite.config.ts', logLevel: 'warn'});
await cp('harness/pictures', 'dist/pictures', {recursive: true});
