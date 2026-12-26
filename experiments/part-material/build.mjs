/** Builds the demo three ways into dist/part-material/: strict, plus and place. */
import {build} from 'vite';
import {configFor} from '../../vite.config.ts';

const here = new URL('.', import.meta.url).pathname;
for (const mode of ['', 'plus', 'place']) {
  const config = configFor('cardstock');
  await build({
    ...config, configFile: false, logLevel: 'warn',
    define: {__PLUS__: JSON.stringify(mode)},
    plugins: [{
      name: 'part-material', enforce: 'pre',
      resolveId(id, importer = '') {
        const name = id.match(/^@astryxdesign\/core\/(Card|Button)$/)?.[1];
        if (name && importer.includes('/app/')) return `\0part:${name}.js`;
      },
      load(id) {
        const name = id.match(/^\0part:(\w+)\.js$/)?.[1];
        if (name) return `export * from '@astryxdesign/core/${name}';\nexport {${name}} from '${here}${name}.tsx';`;
      },
    }, ...config.plugins],
    resolve: {alias: {'astryx-skeuomorphic/scene': `${here}no-scene.tsx`}},
    build: {...config.build, outDir: `${here}../../dist/part-material/${mode || 'strict'}`},
  });
}
