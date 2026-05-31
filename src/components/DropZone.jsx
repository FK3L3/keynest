import { useRef, useState } from 'react'
import styles from './DropZone.module.css'

const ACCEPTED = '.wav,.mp3,.m4a,.flac,.ogg,.aac,.opus'
const MAX_MB = 200

export default function DropZone({ onFile, disabled }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [sizeError, setSizeError] = useState(null)

  function handleFile(file) {
    if (!file) return
    setSizeError(null)
    if (file.size > MAX_MB * 1024 * 1024) {
      setSizeError(`File is ${(file.size / 1024 / 1024).toFixed(1)} MB — limit is ${MAX_MB} MB.`)
      return
    }
    onFile(file)
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    if (disabled) return
    handleFile(e.dataTransfer.files[0])
  }

  function onDragOver(e) {
    e.preventDefault()
    if (!disabled) setDragging(true)
  }

  return (
    <div
      className={`${styles.zone} ${dragging ? styles.over : ''} ${disabled ? styles.disabled : ''}`}
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={() => setDragging(false)}
      onClick={() => !disabled && inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && !disabled && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        onChange={e => handleFile(e.target.files[0])}
      />

      <div className={styles.icon}>🎵</div>
      <p className={styles.primary}>
        {disabled ? 'Analyzing…' : 'Drop an audio file here'}
      </p>
      <p className={styles.secondary}>
        {disabled
          ? 'Please wait'
          : `or click to browse — WAV, MP3, M4A, FLAC, OGG (max ${MAX_MB} MB)`}
      </p>

      {sizeError && (
        <p className={styles.error}>{sizeError}</p>
      )}
    </div>
  )
}
