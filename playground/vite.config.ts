import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

// Relative paths, so the build opens from any folder or host.
export default defineConfig({base: './', plugins: [react()]});
