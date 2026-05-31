import WaveformCanvas from './WaveformCanvas.jsx'
import ChromaWheel from './ChromaWheel.jsx'
import SpectralCentroidChart from './SpectralCentroidChart.jsx'
import styles from './ResultsDashboard.module.css'

function fmt(v, digits = 3) {
  if (v == null || !isFinite(v)) return '—'
  return typeof v === 'number' ? v.toFixed(digits) : v
}

function fmtHz(v) {
  if (v == null || !isFinite(v)) return '—'
  return v >= 1000 ? `${(v / 1000).toFixed(2)} kHz` : `${Math.round(v)} Hz`
}

function fmtTime(secs) {
  if (!isFinite(secs)) return '—'
  const m = Math.floor(secs / 60)
  const s = (secs % 60).toFixed(1).padStart(4, '0')
  return `${m}:${s}`
}

function Card({ label, value, sub, accent }) {
  return (
    <div className={`${styles.card} ${accent ? styles.accent : ''}`}>
      <div className={styles.cardValue}>{value}</div>
      <div className={styles.cardLabel}>{label}</div>
      {sub && <div className={styles.cardSub}>{sub}</div>}
    </div>
  )
}

const TABLE_ROWS = [
  { label: 'Duration',              key: r => fmtTime(r.duration) },
  { label: 'Sample Rate',           key: r => r.sampleRate ? `${r.sampleRate.toLocaleString()} Hz` : '—' },
  { label: 'Channels',              key: r => r.channels ?? '—' },
  { label: 'RMS Energy',            key: r => fmt(r.rms, 5) },
  { label: 'RMS (dBFS)',            key: r => isFinite(r.rmsDb) ? `${r.rmsDb.toFixed(1)} dBFS` : '—' },
  { label: 'Loudness',              key: r => fmt(r.loudness, 3) },
  { label: 'Zero Crossing Rate',    key: r => fmt(r.zeroCrossingRate, 5) },
  { label: 'Spectral Centroid',     key: r => fmtHz(r.spectralCentroid) },
  { label: 'Spectral Complexity',   key: r => fmt(r.spectralComplexity, 1) },
  { label: 'BPM',                   key: r => r.bpm != null ? r.bpm.toFixed(1) : '—' },
  { label: 'BPM Confidence',        key: r => r.bpmConfidence != null ? `${(r.bpmConfidence * 100).toFixed(0)} %` : '—' },
  { label: 'Key',                   key: r => r.key ?? '—' },
  { label: 'Scale',                 key: r => r.scale ?? '—' },
  { label: 'Key Strength',          key: r => fmt(r.keyStrength, 3) },
]

export default function ResultsDashboard({ results, audioBuffer, fileName }) {
  const r = results
  const keyDisplay = r.key && r.scale ? `${r.key} ${r.scale}` : r.key ?? '—'

  return (
    <div className={styles.wrap}>
      {/* ── Hero cards ────────────────────────────────────────────── */}
      <div className={styles.heroGrid}>
        <Card
          accent
          label="Detected Key"
          value={keyDisplay}
          sub={r.keyStrength != null ? `strength ${fmt(r.keyStrength, 2)}` : undefined}
        />
        <Card
          label="BPM"
          value={r.bpm != null ? r.bpm.toFixed(1) : '—'}
          sub={r.bpmConfidence != null
            ? `confidence ${(r.bpmConfidence * 100).toFixed(0)} %`
            : undefined}
        />
        <Card label="Duration"    value={fmtTime(r.duration)} />
        <Card label="Sample Rate" value={r.sampleRate ? `${(r.sampleRate / 1000).toFixed(1)} kHz` : '—'} />
      </div>

      {/* ── Waveform ──────────────────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Waveform {fileName && <span className={styles.fileName}>{fileName}</span>}</h2>
        <WaveformCanvas buffer={audioBuffer} beatPositions={r.beatPositions} />
      </section>

      {/* ── Chroma + spectral centroid ────────────────────────────── */}
      <div className={styles.twoCol}>
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Chroma / HPCP</h2>
          <ChromaWheel hpcp={r.hpcp} detectedKey={r.key} detectedScale={r.scale} />
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Spectral Centroid over Time</h2>
          <SpectralCentroidChart
            frames={r.spectralCentroidFrames}
            sampleRate={r.sampleRate}
          />
          {r.spectralCentroid != null && (
            <p className={styles.chartCaption}>
              Mean: {fmtHz(r.spectralCentroid)}
            </p>
          )}
        </section>
      </div>

      {/* ── Feature table ─────────────────────────────────────────── */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>All Features</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Feature</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {TABLE_ROWS.map(({ label, key }) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td className={styles.mono}>{key(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
