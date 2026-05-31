/**
 * analyzer.js
 *
 * Wraps Essentia.js (browser/WASM build) with a simple analyzeBuffer()
 * function.  The Emscripten WASM module is expected on window.EssentiaWASM,
 * loaded via the <script> tag in index.html.  The Essentia JS class is
 * imported from the ES-module build of the npm package.
 */

import Essentia from './essentia-core.js'

let essentiaInstance = null

async function getEssentia() {
  if (essentiaInstance) return essentiaInstance

  if (typeof window.EssentiaWASM === 'undefined') {
    throw new Error(
      'EssentiaWASM not found. Check that essentia-wasm.web.js loaded correctly.',
    )
  }

  // EssentiaWASM is a factory function (Emscripten MODULARIZE pattern).
  // Calling it starts WASM compilation and returns a Promise that resolves to
  // the initialized module instance.
  const wasmModule = await window.EssentiaWASM()
  essentiaInstance = new Essentia(wasmModule)
  return essentiaInstance
}

// ── Audio decoding ────────────────────────────────────────────────────────────

/**
 * Decodes an audio File into an AudioBuffer using the Web Audio API.
 */
export async function decodeAudioFile(file) {
  const arrayBuffer = await file.arrayBuffer()
  const audioCtx = new AudioContext()
  try {
    return await audioCtx.decodeAudioData(arrayBuffer)
  } finally {
    await audioCtx.close()
  }
}

/**
 * Converts a multi-channel AudioBuffer to a Float32Array mono signal
 * (simple average of first two channels).
 */
function toMono(buffer) {
  if (buffer.numberOfChannels === 1) return buffer.getChannelData(0).slice()
  const left = buffer.getChannelData(0)
  const right = buffer.getChannelData(1)
  const mono = new Float32Array(left.length)
  for (let i = 0; i < left.length; i++) mono[i] = (left[i] + right[i]) * 0.5
  return mono
}

// ── Pure-JS fallbacks ─────────────────────────────────────────────────────────

function fallbackRMS(signal) {
  let sum = 0
  for (let i = 0; i < signal.length; i++) sum += signal[i] * signal[i]
  return Math.sqrt(sum / signal.length)
}

function fallbackZCR(signal) {
  let crossings = 0
  for (let i = 1; i < signal.length; i++) {
    if ((signal[i] >= 0) !== (signal[i - 1] >= 0)) crossings++
  }
  return crossings / (signal.length - 1)
}

// ── Spectral centroid (fast, via decimated DFT) ───────────────────────────────

/**
 * Returns { mean, frames } where `frames` is an array of per-frame spectral
 * centroid values in Hz.  Uses a decimated DFT (sample every 8th time-domain
 * point, only 64 frequency bins) for acceptable speed in the main thread.
 */
function computeSpectralCentroid(signal, sampleRate) {
  const FRAME = 2048
  const HOP   = 4096                    // large hop → fewer frames
  const MAX_FRAMES = 150
  const NUM_BINS = 64
  const DECIMATE = 8
  const binWidth = sampleRate / FRAME

  const numFrames = Math.min(MAX_FRAMES, Math.floor((signal.length - FRAME) / HOP))
  if (numFrames <= 0) return { mean: 0, frames: [] }

  const centroids = []

  for (let f = 0; f < numFrames; f++) {
    const start = f * HOP
    let weightedSum = 0, magSum = 0

    for (let b = 0; b < NUM_BINS; b++) {
      const k = Math.round((b / NUM_BINS) * (FRAME / 2))
      let re = 0, im = 0
      for (let n = 0; n < FRAME; n += DECIMATE) {
        const s = signal[start + n] ?? 0
        const angle = (2 * Math.PI * k * n) / FRAME
        re += s * Math.cos(angle)
        im += s * Math.sin(angle)
      }
      const mag = Math.sqrt(re * re + im * im)
      weightedSum += k * binWidth * mag
      magSum += mag
    }
    centroids.push(magSum > 0 ? weightedSum / magSum : 0)
  }

  const mean = centroids.reduce((a, b) => a + b, 0) / centroids.length
  return { mean, frames: centroids }
}

// ── HPCP / Chroma ─────────────────────────────────────────────────────────────

/**
 * Computes a mean 12-element HPCP vector over the signal using Essentia's
 * FrameGenerator → Windowing → Spectrum → SpectralPeaks → HPCP pipeline.
 */
function computeHPCP(essentia, signalVector, sampleRate) {
  const FRAME = 4096
  const HOP   = 2048
  const frames = essentia.FrameGenerator(signalVector, FRAME, HOP)
  const count  = frames.size()

  const accum = new Array(12).fill(0)
  let valid = 0

  for (let i = 0; i < count; i++) {
    try {
      const frame    = frames.get(i)
      const windowed = essentia.Windowing(frame, true, FRAME, 'blackmanharris62')
      const spec     = essentia.Spectrum(windowed.frame, FRAME)
      const peaks    = essentia.SpectralPeaks(
        spec.spectrum, 1e-5, 5000, 60, 40, 'magnitude', sampleRate,
      )
      if (peaks.frequencies.size() === 0) continue

      const hpcp = essentia.HPCP(
        peaks.frequencies, peaks.magnitudes,
        false, 500, 0, 5000, false, 40, false,
        'unitMax', 440, sampleRate, 12, 'squaredCosine', 1,
      )
      const arr = essentia.vectorToArray(hpcp.hpcp)
      for (let j = 0; j < 12; j++) accum[j] += arr[j]
      valid++
    } catch (_) { /* skip silent / invalid frames */ }
  }

  if (valid === 0) return new Array(12).fill(0)
  return accum.map(v => v / valid)
}

// ── Main entry point ──────────────────────────────────────────────────────────

const PITCH_CLASSES = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#']

/**
 * Analyzes an AudioBuffer and returns an object with all extracted features.
 *
 * @param {AudioBuffer} buffer
 * @param {(step: string, fraction: number) => void} onProgress
 * @returns {Promise<object>}
 */
export async function analyzeBuffer(buffer, onProgress = () => {}) {
  onProgress('Loading Essentia WASM…', 0.05)
  const essentia = await getEssentia()

  onProgress('Preparing audio signal…', 0.1)
  const mono   = toMono(buffer)
  const sigVec = essentia.arrayToVector(mono)

  const out = {
    duration:   buffer.duration,
    sampleRate: buffer.sampleRate,
    channels:   buffer.numberOfChannels,
    numSamples: buffer.length,
  }

  // ── RMS ───────────────────────────────────────────────────────────────────
  onProgress('Computing RMS energy…', 0.15)
  try {
    out.rms = essentia.RMS(sigVec).rms
  } catch (err) {
    console.warn('RMS (Essentia) failed, using JS fallback:', err)
    out.rms = fallbackRMS(mono)
  }
  out.rmsDb = out.rms > 0 ? 20 * Math.log10(out.rms) : -Infinity

  // ── Loudness ──────────────────────────────────────────────────────────────
  onProgress('Computing loudness…', 0.2)
  try {
    out.loudness = essentia.Loudness(sigVec).loudness
  } catch (err) {
    console.warn('Loudness failed:', err)
    out.loudness = null
  }

  // ── Zero Crossing Rate ────────────────────────────────────────────────────
  onProgress('Zero crossing rate…', 0.25)
  try {
    out.zeroCrossingRate = essentia.ZeroCrossingRate(sigVec).zeroCrossingRate
  } catch (err) {
    console.warn('ZeroCrossingRate (Essentia) failed, using JS fallback:', err)
    out.zeroCrossingRate = fallbackZCR(mono)
  }

  // ── Spectral Centroid ─────────────────────────────────────────────────────
  onProgress('Spectral centroid…', 0.35)
  try {
    const { mean, frames } = computeSpectralCentroid(mono, buffer.sampleRate)
    out.spectralCentroid       = mean
    out.spectralCentroidFrames = frames
  } catch (_) {
    out.spectralCentroid       = null
    out.spectralCentroidFrames = []
  }

  // ── BPM ───────────────────────────────────────────────────────────────────
  onProgress('BPM detection (may take a moment)…', 0.45)
  // Cap BPM analysis at 90 s to avoid blocking the main thread for minutes.
  const MAX_BPM_SAMPLES = buffer.sampleRate * 90
  const bpmMono = mono.length > MAX_BPM_SAMPLES ? mono.slice(0, MAX_BPM_SAMPLES) : mono
  const bpmVec  = mono.length > MAX_BPM_SAMPLES
    ? essentia.arrayToVector(bpmMono)
    : sigVec

  // PercivalBpmEstimator: fast, robust, single-pass — use it for the BPM number.
  out.bpm           = null
  out.bpmConfidence = null
  out.beatPositions = []
  try {
    const r  = essentia.PercivalBpmEstimator(
      bpmVec,
      1024, 2048, 128, 128, 210, 30, buffer.sampleRate,
    )
    out.bpm = r.bpm
  } catch (err) {
    console.warn('PercivalBpmEstimator failed:', err)
  }

  // RhythmExtractor2013: slower but gives beat positions too.
  // Run it only when PercivalBpmEstimator succeeded (so we have a BPM sanity check).
  try {
    const r = essentia.RhythmExtractor2013(bpmVec, 208, 'multifeature', 40)
    // Prefer RhythmExtractor2013's BPM if we got one; it is generally more accurate.
    if (r.bpm > 0) {
      out.bpm           = r.bpm
      out.bpmConfidence = r.confidence
      out.beatPositions = Array.from(essentia.vectorToArray(r.beats_position))
    }
  } catch (err) {
    console.warn('RhythmExtractor2013 failed (beat positions unavailable):', err)
  }

  // ── Key / Scale ───────────────────────────────────────────────────────────
  onProgress('Key detection…', 0.65)
  try {
    const r = essentia.KeyExtractor(
      sigVec,
      true, 4096, 2048, 36, 5000, 60, 40,
      0.2, 'temperley', buffer.sampleRate,
      0.0001, 440, 'squaredCosine', 'blackmanharris62',
    )
    out.key       = r.key
    out.scale     = r.scale
    out.keyStrength = r.strength
  } catch (err) {
    console.warn('KeyExtractor failed:', err)
    out.key       = null
    out.scale     = null
    out.keyStrength = null
  }

  // ── HPCP / Chroma ─────────────────────────────────────────────────────────
  onProgress('Chroma analysis…', 0.8)
  try {
    out.hpcp = computeHPCP(essentia, sigVec, buffer.sampleRate)
  } catch (_) {
    out.hpcp = new Array(12).fill(0)
  }
  out.pitchClasses = PITCH_CLASSES

  // ── Spectral Complexity ───────────────────────────────────────────────────
  onProgress('Spectral complexity…', 0.92)
  try {
    const FRAME = 2048
    const mid   = Math.max(0, Math.floor(mono.length / 2) - FRAME)
    const midVec  = essentia.arrayToVector(mono.slice(mid, mid + FRAME))
    const win     = essentia.Windowing(midVec, true, FRAME, 'blackmanharris62')
    const spec    = essentia.Spectrum(win.frame, FRAME)
    out.spectralComplexity = essentia.SpectralComplexity(
      spec.spectrum, 0.005, buffer.sampleRate,
    ).spectralComplexity
  } catch (_) {
    out.spectralComplexity = null
  }

  onProgress('Complete', 1.0)
  return out
}
