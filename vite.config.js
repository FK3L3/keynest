import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Use './' as base so the app works both locally and under any GitHub Pages
// sub-path (e.g. /keynest/) without needing to hardcode the repo name.
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  // Prevent Vite from trying to bundle the WASM loader or Node-only CJS exports
  // from essentia.js. We load the WASM module via a <script> tag instead.
  optimizeDeps: {
    exclude: ['essentia.js'],
  },
})
