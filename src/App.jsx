import { useState, useCallback } from 'react'
import DropZone from './components/DropZone.jsx'
import ProgressBar from './components/ProgressBar.jsx'
import ResultsDashboard from './components/ResultsDashboard.jsx'
import FAQ from './components/FAQ.jsx'
import { decodeAudioFile, analyzeBuffer } from './lib/analyzer.js'
import styles from './App.module.css'

const STATE = { IDLE: 'idle', DECODING: 'decoding', ANALYZING: 'analyzing', DONE: 'done', ERROR: 'error' }

export default function App() {
  const [appState, setAppState]       = useState(STATE.IDLE)
  const [progress, setProgress]       = useState({ step: '', fraction: 0 })
  const [results, setResults]         = useState(null)
  const [audioBuffer, setAudioBuffer] = useState(null)
  const [fileName, setFileName]       = useState(null)
  const [error, setError]             = useState(null)

  const handleFile = useCallback(async (file) => {
    setError(null)
    setResults(null)
    setAudioBuffer(null)
    setFileName(file.name)

    try {
      setAppState(STATE.DECODING)
      setProgress({ step: 'Decoding audio…', fraction: 0.02 })
      const buffer = await decodeAudioFile(file)
      setAudioBuffer(buffer)

      setAppState(STATE.ANALYZING)
      const analysis = await analyzeBuffer(buffer, (step, fraction) => {
        setProgress({ step, fraction })
      })
      setResults(analysis)
      setAppState(STATE.DONE)
    } catch (err) {
      console.error(err)
      setError(err.message ?? String(err))
      setAppState(STATE.ERROR)
    }
  }, [])

  const isBusy = appState === STATE.DECODING || appState === STATE.ANALYZING

  function reset() {
    setAppState(STATE.IDLE)
    setResults(null)
    setAudioBuffer(null)
    setFileName(null)
    setError(null)
    setProgress({ step: '', fraction: 0 })
  }

  return (
    <div className={styles.layout}>
      {/* ── Header ─────────────────────────────────────── */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>🎹</span>
            <span className={styles.logoText}>KeyNest</span>
          </div>
          <p className={styles.tagline}>Browser-based audio analysis · powered by Essentia.js</p>
          {appState === STATE.DONE && (
            <button className={styles.resetBtn} onClick={reset}>
              Analyze another file
            </button>
          )}
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────── */}
      <main className={styles.main}>
        <div className={styles.container}>

          {/* Upload zone — always visible when not showing results */}
          {appState !== STATE.DONE && (
            <DropZone onFile={handleFile} disabled={isBusy} />
          )}

          {/* Progress */}
          {isBusy && (
            <ProgressBar step={progress.step} fraction={progress.fraction} />
          )}

          {/* Error */}
          {appState === STATE.ERROR && (
            <div className={styles.errorBox}>
              <strong>Analysis failed</strong>
              <p>{error}</p>
              <button className={styles.retryBtn} onClick={reset}>Try again</button>
            </div>
          )}

          {/* Results */}
          {appState === STATE.DONE && results && (
            <>
              <div className={styles.analyzeAnother}>
                <DropZone onFile={handleFile} disabled={isBusy} />
              </div>
              <ResultsDashboard
                results={results}
                audioBuffer={audioBuffer}
                fileName={fileName}
              />
            </>
          )}

          {/* Landing hint */}
          {appState === STATE.IDLE && (
            <div className={styles.hint}>
              <p>All analysis happens <strong>locally in your browser</strong>.</p>
              <p>No audio is ever uploaded to a server.</p>
            </div>
          )}
        </div>
      </main>

      {/* ── FAQ ────────────────────────────────────────── */}
      <div className={styles.faqWrap}>
        <div className={styles.container}>
          <FAQ />
        </div>
      </div>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer className={styles.footer}>
        <p>
          Powered by{' '}
          <a href="https://mtg.github.io/essentia.js/" target="_blank" rel="noreferrer">
            Essentia.js
          </a>{' '}
          (AGPL-3.0) · Web Audio API ·{' '}
          <a href="https://github.com/MTG/essentia.js" target="_blank" rel="noreferrer">
            Source
          </a>
        </p>
      </footer>
    </div>
  )
}
