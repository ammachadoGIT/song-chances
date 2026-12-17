import type { ChordQuality, NoteName, RomanDegree } from './music'

export type RhythmFigure = {
  // 4-step grid (interpret as 8ths or 16ths; user decides)
  steps: boolean[]
  density: number
}

export type ChanceCard = {
  id: string
  index: number
  rank: CardRank
  suit?: string
  note: NoteName
  degree: RomanDegree
  chordQuality: ChordQuality
  rhythm: RhythmFigure
  isJoker?: boolean
}

export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'JOKER'

const NOTES: NoteName[] = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const DEGREES: RomanDegree[] = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII']

function mulberry32(seed: number) {
  let a = seed >>> 0
  return function next() {
    a += 0x6d2b79f5
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeRhythmFromNumber(n: number): RhythmFigure {
  const rand = mulberry32(0x9e3779b9 ^ n)
  const steps = Array.from({ length: 4 }, () => false)

  // 1..3 hits
  const hits = 1 + Math.floor(rand() * 3)
  let placed = 0
  while (placed < hits) {
    const idx = Math.floor(rand() * steps.length)
    if (!steps[idx]) {
      steps[idx] = true
      placed++
    }
  }

  // Nudge toward a downbeat
  steps[0] = true
  const density = steps.filter(Boolean).length
  return { steps, density }
}

function rankFromIndex(index: number, isJoker?: boolean): CardRank {
  if (isJoker) return 'JOKER'
  const v = ((index - 1) % 13) + 1
  if (v === 1) return 'A'
  if (v >= 2 && v <= 10) return String(v) as CardRank
  if (v === 11) return 'J'
  if (v === 12) return 'Q'
  return 'K'
}

export function makeDeck(): ChanceCard[] {
  // A small “Book of Chances”-style deck:
  // - balanced major/minor
  // - 2 diminished jokers, 1 augmented joker
  // (Total 24 + 24 + 3 = 51 cards)
  const cards: ChanceCard[] = []
  let n = 1

  const pushCard = (opts: Omit<ChanceCard, 'id' | 'index' | 'rank' | 'rhythm' > & { index?: number }) => {
    const index = opts.index ?? n++
    cards.push({
      id: `c${index}`,
      index,
      rank: rankFromIndex(index, opts.isJoker),
      note: opts.note,
      degree: opts.degree,
      chordQuality: opts.chordQuality,
      rhythm: makeRhythmFromNumber(index),
      isJoker: opts.isJoker,
      suit: `${opts.suit}`, // Placeholder, not used in logic but could be extended for UI grouping
    })
  }

  // 25 major, 24 minor (distributed across notes/degrees) + 3 jokers = 52 cards
  for (let i = 0; i < 25; i++) {
    pushCard({
      note: NOTES[i % NOTES.length],
      degree: DEGREES[i % DEGREES.length],
      chordQuality: 'maj',
      suit: 'Major',
    })
  }
  for (let i = 0; i < 24; i++) {
    pushCard({
      note: NOTES[(i * 5) % NOTES.length],
      degree: DEGREES[(i * 3) % DEGREES.length],
      chordQuality: 'min',
    })
  }

  // Jokers
  pushCard({
    note: 'C',
    degree: 'I',
    chordQuality: 'dim',
    isJoker: true,
  })
  pushCard({
    note: 'F#',
    degree: 'IV',
    chordQuality: 'dim',
    isJoker: true,
  })
  pushCard({
    note: 'G',
    degree: 'V',
    chordQuality: 'aug',
    isJoker: true,
  })

  return cards
}

export function shuffle<T>(arr: readonly T[], seed = Date.now()): T[] {
  const rand = mulberry32(seed)
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

