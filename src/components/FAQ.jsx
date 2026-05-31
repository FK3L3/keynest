import { useState } from 'react'
import styles from './FAQ.module.css'

const ITEMS = [
  {
    q: 'Are my audio files uploaded to a server?',
    a: 'No. Everything runs entirely in your browser using WebAssembly. Your audio never leaves your device — there is no server, no account, and no data collection.',
  },
  {
    q: 'How accurate is the key detection?',
    a: 'Key detection uses the Essentia KeyExtractor algorithm with the Temperley profile, which performs well on tonal music (pop, rock, classical, EDM). Results are less reliable for atonal, highly chromatic, or noise-heavy material. The "Key Strength" value (0–1) indicates confidence: above 0.5 is generally trustworthy.',
  },
  {
    q: 'How accurate is the BPM detection?',
    a: 'BPM is estimated using Essentia\'s PercivalBpmEstimator and RhythmExtractor2013. It works well on music with a clear, consistent beat. Results can be off on tracks with complex rhythms, heavy rubato, odd time signatures, or very slow tempos. For long files, analysis is capped at the first 90 seconds.',
  },
  {
    q: 'What file types are supported?',
    a: 'WAV, MP3, M4A, FLAC, OGG, AAC, and Opus — any format your browser\'s built-in audio decoder supports. Chrome and Firefox have the broadest support. Safari has known issues with FLAC and Opus.',
  },
  {
    q: 'Is there a file size limit?',
    a: 'The app enforces a 200 MB soft limit. Very large files (over ~30 minutes) will work but may take longer to decode and analyze since everything runs on your device\'s CPU.',
  },
  {
    q: 'What does the chroma wheel show?',
    a: 'The chroma wheel (HPCP — Harmonic Pitch Class Profile) shows the average energy present at each of the 12 pitch classes over the whole track, starting at A and going clockwise. A brighter, larger segment means that pitch class is more prominent in the music. The detected key and scale are shown in the centre.',
  },
  {
    q: 'What is Spectral Centroid?',
    a: 'Spectral centroid is the "centre of mass" of the frequency spectrum — roughly how bright or dark a track sounds. A high spectral centroid (e.g. 4–8 kHz) indicates a treble-heavy sound; a low value (e.g. 500–1500 Hz) indicates a warmer, bassier sound. The chart shows how it changes over time.',
  },
  {
    q: 'Why does analysis take a while?',
    a: 'All processing runs on your CPU via WebAssembly — there is no GPU acceleration. BPM detection and chroma extraction are the most CPU-intensive steps. Analysis of a 3-minute song typically takes 5–20 seconds depending on your device.',
  },
  {
    q: 'What is Essentia.js?',
    a: 'Essentia.js is the official browser port of the Essentia C++ audio analysis library, developed by the Music Technology Group at Universitat Pompeu Fabra (Barcelona). It is compiled to WebAssembly via Emscripten and exposes over 100 audio algorithms. It is released under the AGPL-3.0 license.',
  },
]

function Item({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.item}>
      <button
        className={styles.question}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        <span className={styles.icon}>?</span>
        <span className={styles.qText}>{q}</span>
        <span className={`${styles.chevron} ${open ? styles.up : ''}`}>+</span>
      </button>
      {open && <div className={styles.answer}>{a}</div>}
    </div>
  )
}

export default function FAQ() {
  return (
    <section className={styles.wrap}>
      <h2 className={styles.heading}>Frequently Asked Questions</h2>
      <div className={styles.list}>
        {ITEMS.map(item => <Item key={item.q} {...item} />)}
      </div>
    </section>
  )
}
