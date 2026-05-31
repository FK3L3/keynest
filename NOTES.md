# Implementation Notes

## Why Essentia.js instead of the native C++/Python Essentia?

The native [Essentia](https://github.com/MTG/essentia) library is a C++ library with Python bindings.  It cannot run in a browser and requires a server-side process or local installation.  This project's goal is a **zero-backend, GitHub Pages deployable** tool, so the server is simply not an option.

[Essentia.js](https://github.com/MTG/essentia.js) is the official Emscripten-compiled WebAssembly port of the same C++ algorithms.  It exposes nearly the full algorithm set through a high-level JavaScript API and runs entirely in the browser.  The WASM binary (~2 MB) is downloaded once and cached.

## Feature reliability

| Feature | Reliability | Notes |
|---|---|---|
| Duration / sample rate / channels | Excellent | Direct from Web Audio API `AudioBuffer` |
| RMS energy | Excellent | Straightforward numerical computation |
| Zero crossing rate | Excellent | Simple signal-level property |
| Loudness | Good | Essentia's frame-based Vickers loudness |
| BPM | Good on clear rhythms | `RhythmExtractor2013` with `multifeature` method; struggles with complex/odd-time signatures |
| Key/Scale | Moderate | `KeyExtractor` + `temperley` profile; works well for tonal music, unreliable for atonal/noise |
| Spectral centroid | Approximate | Uses a decimated DFT instead of a full FFT for speed; directionally accurate |
| Spectral complexity | Single-frame estimate | Computed on one frame at the signal midpoint; gives a snapshot, not a time-averaged value |
| HPCP / chroma | Good | Full frame-by-frame pipeline with averaged output; reliable for pitched music |

## What can be improved

1. **Web Worker**: Move all Essentia computation off the main thread.  The current v1 blocks the UI during BPM extraction on long files.

2. **Full spectral centroid FFT**: Replace the decimated DFT approximation with a proper FFT (e.g. using Essentia's `Spectrum` + `Centroid` algorithms, or the [fft.js](https://github.com/indutny/fft.js) library) for accurate per-frame spectral centroid.

3. **EBUR128 loudness**: For files with stereo channels, `LoudnessEBUR128` provides industry-standard integrated loudness in LUFS.  Currently only `Loudness` (Vickers) is used.

4. **Onset detection**: Add `OnsetDetection` → onset markers overlaid on the waveform.

5. **MFCC display**: Extract and display Mel-frequency cepstral coefficients as a heatmap.

6. **Pitch tracking**: Use `PitchYinFFT` to display a pitch contour over time.

7. **Streaming/chunked analysis**: For very large files, process audio in chunks rather than loading the entire file into memory at once.

8. **Safari support**: Safari has partial Web Audio API support.  The `OfflineAudioContext` approach for FLAC decoding has known issues.  A WASM-based decoder (e.g. [libflac.js](https://github.com/mmig/libflac.js)) could be added as a fallback.
