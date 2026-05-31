#!/usr/bin/env node
/**
 * Copies Essentia WASM files from node_modules into public/ so that the
 * browser can load them via a plain <script> tag (bypassing Vite bundling,
 * which would break the Emscripten WASM loader's scriptDir detection).
 */
import { copyFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const src = join(root, 'node_modules', 'essentia.js', 'dist')
const dest = join(root, 'public')

mkdirSync(dest, { recursive: true })

const files = [
  'essentia-wasm.web.js',
  'essentia-wasm.web.wasm',
  'essentia.js-core.es.js',
]

for (const file of files) {
  const srcPath = join(src, file)
  const destPath = join(dest, file)
  if (!existsSync(srcPath)) {
    console.error(`ERROR: ${srcPath} not found. Did you run npm install?`)
    process.exit(1)
  }
  copyFileSync(srcPath, destPath)
  console.log(`Copied ${file} → public/`)
}

console.log('Essentia WASM files ready in public/')
