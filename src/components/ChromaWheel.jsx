import { useEffect, useRef } from 'react'
import styles from './ChromaWheel.module.css'

// Pitch class names starting at A (matching Essentia's HPCP order)
const LABELS = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#']

// Colours cycling around the circle of fifths (hue evenly spaced)
function hpcpColor(index, value, maxVal) {
  const hue = (index / 12) * 360
  const lightness = 30 + value * 40
  const alpha = 0.3 + value * 0.7
  return `hsla(${hue}, 85%, ${lightness}%, ${alpha})`
}

export default function ChromaWheel({ hpcp, detectedKey, detectedScale }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!hpcp || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const SIZE = canvas.offsetWidth
    const DPR  = window.devicePixelRatio || 1

    canvas.width  = SIZE * DPR
    canvas.height = SIZE * DPR
    ctx.scale(DPR, DPR)

    const cx = SIZE / 2
    const cy = SIZE / 2
    const outerR = SIZE * 0.44
    const innerR = SIZE * 0.22
    const labelR = SIZE * 0.49

    ctx.clearRect(0, 0, SIZE, SIZE)

    const maxVal = Math.max(...hpcp, 0.001)

    for (let i = 0; i < 12; i++) {
      const startAngle = (i / 12) * 2 * Math.PI - Math.PI / 2
      const endAngle   = ((i + 1) / 12) * 2 * Math.PI - Math.PI / 2
      const norm = hpcp[i] / maxVal

      // Fill sector
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.arc(cx, cy, outerR * (0.4 + 0.6 * norm), startAngle, endAngle)
      ctx.closePath()
      ctx.fillStyle = hpcpColor(i, norm, maxVal)
      ctx.fill()

      // Sector border
      ctx.beginPath()
      ctx.arc(cx, cy, outerR, startAngle, endAngle)
      ctx.arc(cx, cy, innerR, endAngle, startAngle, true)
      ctx.closePath()
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 1
      ctx.stroke()

      // Label
      const midAngle = (startAngle + endAngle) / 2
      const lx = cx + labelR * Math.cos(midAngle)
      const ly = cy + labelR * Math.sin(midAngle)
      ctx.font = `bold ${Math.round(SIZE * 0.045)}px Inter, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = norm > 0.5 ? '#fff' : '#8892a4'
      ctx.fillText(LABELS[i], lx, ly)
    }

    // Centre label
    if (detectedKey) {
      ctx.font = `bold ${Math.round(SIZE * 0.12)}px Inter, system-ui, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#e2e8f0'
      ctx.fillText(detectedKey, cx, cy - SIZE * 0.04)

      ctx.font = `${Math.round(SIZE * 0.07)}px Inter, system-ui, sans-serif`
      ctx.fillStyle = '#8892a4'
      ctx.fillText(detectedScale ?? '', cx, cy + SIZE * 0.06)
    }
  }, [hpcp, detectedKey, detectedScale])

  return (
    <div className={styles.wrap}>
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}
