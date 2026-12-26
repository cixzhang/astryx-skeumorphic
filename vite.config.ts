import {existsSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {type Plugin, type UserConfig} from 'vite';
import {LOOKS} from './harness/themes.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const CORE = '@astryxdesign/core/';

/**
 * Builds the demo in one look. It answers `virtual:look` with the theme, and
 * where the look swizzles a component, it answers the app's import of
 * `@astryxdesign/core/<Name>` with Core's module, that component replaced.
 * The app is never touched.
 */
function look(slug: string, isCssOnly: boolean): Plugin {
  const found = LOOKS.find(l => l.slug === slug);
  if (!found) throw new Error(`No look called "${slug}". Add it to harness/themes.ts.`);
  const {theme, swizzles, isDarkOnly = false} = found;
  const folder = `${root}swizzles/${swizzles}`;
  const swapped = swizzles && !isCssOnly && existsSync(folder)
    ? readdirSync(folder).filter(f => /^[A-Z]\w*\.tsx$/.test(f)).map(f => f.slice(0, -4))
    : [];
  return {
    name: 'skeu-look',
    enforce: 'pre',
    resolveId(id, importer = '') {
      if (id === 'virtual:look' || id === 'virtual:look.css') return `\0${id}`;
      const name = id.startsWith(CORE) ? id.slice(CORE.length) : '';
      if (swapped.includes(name) && importer.startsWith(`${root}app/`)) return `\0swizzled:${name}.js`;
    },
    load(id) {
      if (id === '\0virtual:look') {
        return `export {${theme}Theme as theme} from 'astryx-skeuomorphic/themes/${theme}';\nexport const isDarkOnly = ${isDarkOnly};`;
      }
      if (id === '\0virtual:look.css') {
        return ['css', 'fonts.css'].map(e => `@import 'astryx-skeuomorphic/themes/${theme}.${e}';`).join('\n');
      }
      const name = id.match(/^\0swizzled:(\w+)\.js$/)?.[1];
      // A named export wins over the same name from `export *`.
      if (name) return `export * from '${CORE}${name}';\nexport {${name}} from '${folder}/${name}.tsx';`;
    },
  };
}

/** `isCssOnly` leaves the swizzles out, to compare the two. */
export const configFor = (slug: string, isCssOnly = false): UserConfig => ({
  root: `${root}harness`,
  // Relative paths, so the build opens from any folder or host.
  base: './',
  plugins: [look(slug, isCssOnly), react()],
  resolve: {
    // Work on the scene and swizzles from source, not from the last build.
    alias: {'astryx-skeuomorphic/scene': `${root}scene/index.ts`},
  },
  build: {outDir: `${root}dist/${isCssOnly ? 'css-only/' : ''}${slug}`, emptyOutDir: true, chunkSizeWarningLimit: 4000,
    // Three files a look, so the site is easy to publish.
    assetsInlineLimit: 1_000_000, rolldownOptions: {output: {codeSplitting: false}}},
});

// `SKEU_LOOK=bubble npm run dev`
export default configFor(process.env.SKEU_LOOK ?? 'cardstock');
