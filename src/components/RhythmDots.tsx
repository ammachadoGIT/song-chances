import type { RhythmFigure } from '../lib/deck'
import styles from './RhythmDots.module.css'

export function RhythmDots({ rhythm }: { rhythm: RhythmFigure }) {
  return (
    <div className={styles.row} aria-label={`rhythm with ${rhythm.density} hits`}>
      {rhythm.steps.map((on, idx) => (
        <span
          key={idx}
          className={on ? styles.dotOn : styles.dotOff}
          title={on ? `hit ${idx + 1}` : `rest ${idx + 1}`}
        />
      ))}
    </div>
  )
}

