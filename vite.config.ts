import {fileURLToPath} from 'node:url';
import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root: `${root}harness`,
  // Relative paths, so the build opens from any folder or host.
  base: './',
  plugins: [react()],
  resolve: {
    // Work on the scene from source, not from the last build.
    alias: {'astryx-skeuomorphic/scene': `${root}scene/index.ts`},
  },
  build: {
    outDir: `${root}dist`,
    emptyOutDir: true,
    target: 'es2022',
    chunkSizeWarningLimit: 4000,
    // The site, and the demo it shows in a frame.
    rolldownOptions: {input: [`${root}harness/index.html`, `${root}harness/demo/index.html`]},
  },
});
