# KeyNest 🎹

A browser-based audio analysis dashboard powered by **Essentia.js** and the **Web Audio API**.

Upload any audio file and KeyNest will detect key, BPM, chroma, spectral features, and more — all entirely inside your browser. No server, no upload, no account required.

## What it does

| Feature | Source |
|---|---|
| Duration, sample rate, channels | Web Audio API |
| RMS energy (linear + dBFS) | Essentia.js `RMS` |
| Loudness | Essentia.js `Loudness` |
| Zero crossing rate | Essentia.js `ZeroCrossingRate` |
| Spectral centroid over time | Decimated DFT (browser JS) |
| Spectral complexity | Essentia.js `SpectralComplexity` |
| BPM + beat positions | Essentia.js `RhythmExtractor2013` |
| Key + scale + strength | Essentia.js `KeyExtractor` |
| HPCP / chroma vector | Essentia.js `HPCP` pipeline |

**Visualisations:** waveform with beat markers, chroma wheel, spectral centroid chart.

## Requirements

- Node.js 18 or newer
- A modern browser (Chrome, Edge, Firefox — see Limitations below)

## Install

```bash
npm install
```

## Run locally

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

## Build

```bash
npm run build
```

The compiled static site is written to `dist/`.

## Preview the build

```bash
npm run preview
```

## Deploy to GitHub Pages

### Automatic (recommended)

1. Push this repository to GitHub.
2. Go to **Settings → Pages** and set the source to **GitHub Actions**.
3. Every push to `main` triggers the workflow at `.github/workflows/deploy.yml`, which builds and deploys the site automatically.

### Manual

```bash
npm run build
# then upload / copy the dist/ folder to any static hosting
```

## Vite base path

`vite.config.js` sets `base: './'`.  This makes all asset URLs relative, so the app works both at the root (`/`) and under a sub-path (`/keynest/`) without any configuration change.

## Limitations

- **Safari**: `AudioContext.decodeAudioData` has known issues with some formats (notably FLAC and Opus). Chrome and Firefox are recommended.
- **Large files**: BPM analysis is capped at the first 90 seconds of audio to avoid blocking the main thread for minutes. For full accuracy on long tracks use a dedicated tool.
- **Accuracy**: Browser WASM analysis is a reasonable approximation, not a professional DAW. BPM detection is particularly sensitive to complex rhythms.
- **Spectral centroid**: Computed via a decimated DFT (not a full FFT) for speed. Results are directionally correct but not sample-accurate.
- **FLAC / OGG / Opus** support depends on the browser's built-in decoder.

## License note

**Essentia.js** is released under the [GNU Affero General Public License v3.0 (AGPL-3.0)](https://www.gnu.org/licenses/agpl-3.0.html).

The AGPL requires that if you distribute or host a modified version of software that uses Essentia.js — including as a web service — you must make the complete corresponding source code available to users under the same license.

If you intend to commercialise this application, contact [MTG](https://www.upf.edu/web/mtg/) for a commercial license to Essentia.

The rest of this project (UI code) is MIT-licensed.
