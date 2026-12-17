import type { CSSProperties } from 'react'
import type { ChanceCard } from '../lib/deck'
import { SRC_IMAGES } from '../lib/srcImages'
import { RhythmDots } from './RhythmDots'
import styles from './ChanceCardView.module.css'

const SUIT_SYMBOLS = ['♠', '♥', '♣', '♦'] as const

function hash32(n: number): number {
  // tiny deterministic mixer
  let x = n | 0
  x ^= x >>> 16
  x = Math.imul(x, 0x7feb352d)
  x ^= x >>> 15
  x = Math.imul(x, 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}

export function ChanceCardView({
  card,
  onRemove,
}: {
  card: ChanceCard
  onRemove?: () => void
}) {
  const img = SRC_IMAGES.length ? SRC_IMAGES[(card.index - 1) % SRC_IMAGES.length] : undefined
  const h = hash32(card.index)
  const bgX = h % 101
  // Jokers are outside the suit system: no suit symbol is shown.
  const suitSymbol = card.isJoker ? null : SUIT_SYMBOLS[(card.index - 1) % SUIT_SYMBOLS.length]

  const qualityMark =
    card.chordQuality === 'maj'
      ? 'M'
      : card.chordQuality === 'min'
        ? 'm'
        : card.chordQuality === 'dim'
          ? '°'
          : '+'

  const qualityWord =
    card.chordQuality === 'maj'
      ? 'Major'
      : card.chordQuality === 'min'
        ? 'Minor'
        : card.chordQuality === 'dim'
          ? 'Diminished'
          : 'Augmented'

  return (
    <div
      className={styles.card}
      data-joker={card.isJoker ? 'true' : 'false'}
      style={
        img
          ? ({
              ['--card-bg-image' as never]: `url(${img})`,
              ['--card-bg-x' as never]: `${bgX}%`,
            } as CSSProperties)
          : undefined
      }
    >
      <div className={styles.header}>
        <div className={styles.cornerTop} aria-hidden="true">
          <span className={styles.rank}>{card.rank}</span>
          {suitSymbol && <span className={styles.suit}>{suitSymbol}</span>}
        </div>

        <div className={styles.badges}>
          <span className={styles.badge} title="Chord quality">
            {qualityMark}
          </span>
          <span className={styles.badge} title="Roman degree">
            {card.degree}
          </span>
        </div>
      </div>

      <div className={styles.titleWrap}>
        <div className={styles.title}>
          <span>{card.note}</span>
          <span>{qualityWord}</span>
        </div>
      </div>

      <div className={styles.footer}>
        {onRemove ? (
          <button
            className={styles.remove}
            onClick={onRemove}
            type="button"
            aria-label="Remove from sequence"
            title="Remove from sequence"
          >
            ×
          </button>
        ) : (
          <span />
        )}

        <div className={styles.rhythm}>
          <RhythmDots rhythm={card.rhythm} />
        </div>

        <div className={styles.cornerBottom} aria-hidden="true">
          <span className={styles.rank}>{card.rank}</span>
          {suitSymbol && <span className={styles.suit}>{suitSymbol}</span>}
        </div>
      </div>
    </div>
  )
}
