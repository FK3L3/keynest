import { useEffect, useRef } from 'react'
import styles from './WaveformCanvas.module.css'

export default function WaveformCanvas({ buffer, beatPositions }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!buffer || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')
    const W      = canvas.offsetWidth
    const H      = canvas.offsetHeight

    canvas.width  = W * window.devicePixelRatio
    canvas.height = H * window.devicePixelRatio
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio)

    // Downmix to mono for display
    const data = buffer.getChannelData(0)
    const step = Math.ceil(data.length / W)

    // Background
    ctx.fillStyle = '#0d0f14'
    ctx.fillRect(0, 0, W, H)

    // Centre line
    ctx.strokeStyle = '#252a38'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, H / 2)
    ctx.lineTo(W, H / 2)
    ctx.stroke()

    // Waveform gradient
    const grad = ctx.createLinearGradient(0, 0, W, 0)
    grad.addColorStop(0,   '#6c63ff')
    grad.addColorStop(0.5, '#00d4aa')
    grad.addColorStop(1,   '#6c63ff')
    ctx.strokeStyle = grad
    ctx.lineWidth = 1

    ctx.beginPath()
    for (let x = 0; x < W; x++) {
      let min = Infinity, max = -Infinity
      for (let j = x * step; j < (x + 1) * step && j < data.length; j++) {
        if (data[j] < min) min = data[j]
        if (data[j] > max) max = data[j]
      }
      const y1 = ((1 + min) / 2) * H
      const y2 = ((1 + max) / 2) * H
      ctx.moveTo(x, y1)
      ctx.lineTo(x, y2)
    }
    ctx.stroke()

    // Beat markers
    if (beatPositions?.length && buffer.duration > 0) {
      ctx.strokeStyle = 'rgba(237, 137, 54, 0.7)'
      ctx.lineWidth = 1
      for (const pos of beatPositions) {
        const x = (pos / buffer.duration) * W
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
      }
    }
  }, [buffer, beatPositions])

  return (
    <div className={styles.wrap}>
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}
