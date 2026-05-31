import styles from './ProgressBar.module.css'

export default function ProgressBar({ step, fraction }) {
  const pct = Math.round(fraction * 100)
  return (
    <div className={styles.wrap}>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${pct}%` }} />
      </div>
      <p className={styles.label}>{step}</p>
    </div>
  )
}
