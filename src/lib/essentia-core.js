// Re-export Essentia class from the ES-module build in the npm package.
// We use a deep import so Vite never tries to load the package's CJS root
// (index.js) which has Node.js-specific require() calls.
export { default } from 'essentia.js/dist/essentia.js-core.es.js'
