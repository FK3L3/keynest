import { useEffect, useRef } from 'react'
import styles from './SpectralCentroidChart.module.css'

export default function SpectralCentroidChart({ frames, sampleRate }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!frames?.length || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const W = canvas.offsetWidth
    const H = canvas.offsetHeight
    const DPR = window.devicePixelRatio || 1

    canvas.width  = W * DPR
    canvas.height = H * DPR
    ctx.scale(DPR, DPR)

    const pad = { top: 12, right: 12, bottom: 28, left: 48 }
    const plotW = W - pad.left - pad.right
    const plotH = H - pad.top - pad.bottom

    ctx.fillStyle = '#0d0f14'
    ctx.fillRect(0, 0, W, H)

    const maxHz = Math.max(...frames) * 1.15 || 1
    const minHz = 0

    // Grid lines
    ctx.strokeStyle = '#252a38'
    ctx.lineWidth = 1
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + plotH - (i / 4) * plotH
      ctx.beginPath()
      ctx.moveTo(pad.left, y)
      ctx.lineTo(pad.left + plotW, y)
      ctx.stroke()

      const hz = minHz + (i / 4) * maxHz
      ctx.font = '10px Inter, system-ui, sans-serif'
      ctx.fillStyle = '#8892a4'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.fillText(`${Math.round(hz)} Hz`, pad.left - 6, y)
    }

    // Line
    const grad = ctx.createLinearGradient(pad.left, 0, pad.left + plotW, 0)
    grad.addColorStop(0, '#6c63ff')
    grad.addColorStop(1, '#00d4aa')
    ctx.strokeStyle = grad
    ctx.lineWidth = 2
    ctx.lineJoin = 'round'
    ctx.beginPath()

    for (let i = 0; i < frames.length; i++) {
      const x = pad.left + (i / (frames.length - 1)) * plotW
      const y = pad.top + plotH - ((frames[i] - minHz) / (maxHz - minHz)) * plotH
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
    }
    ctx.stroke()

    // X-axis label
    ctx.font = '10px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#8892a4'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.fillText('Time →', pad.left + plotW / 2, H - pad.bottom + 8)
  }, [frames, sampleRate])

  return (
    <div className={styles.wrap}>
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}
