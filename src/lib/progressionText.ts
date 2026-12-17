import type { ChanceCard } from './deck'
import type { NoteName } from './music'
import { degreeToNote, qualityToSymbol, romanWithQuality } from './music'

export type ProgressionTextInput = {
  cards: readonly ChanceCard[]
  keyNote: NoteName
}

/**
 * Build a Markdown / plain-text summary of the drawn sequence.
 * Kept in its own lightweight module so it can be imported eagerly without
 * pulling in the heavier canvas poster renderer.
 */
export function buildProgressionMarkdown({ cards, keyNote }: ProgressionTextInput): string {
  const roman = cards.map((c) => romanWithQuality(c.degree, c.chordQuality)).join('  –  ')
  const chords = cards
    .map((c) => qualityToSymbol(degreeToNote(keyNote, c.degree), c.chordQuality))
    .join('  –  ')

  const lines: string[] = []
  lines.push(`# Song Chances — ${cards.length} card${cards.length === 1 ? '' : 's'} (key of ${keyNote})`)
  lines.push('')
  if (cards.length > 0) {
    lines.push(`**Roman numerals:** ${roman}`)
    lines.push('')
    lines.push(`**Chords (in ${keyNote}):** ${chords}`)
    lines.push('')
    lines.push('| # | Note | Degree | Quality | Rhythm |')
    lines.push('| - | ---- | ------ | ------- | ------ |')
    cards.forEach((c, i) => {
      const rhythm = c.rhythm.steps.map((on) => (on ? '●' : '○')).join(' ')
      const quality = c.isJoker ? `${c.chordQuality} (joker)` : c.chordQuality
      lines.push(`| ${i + 1} | ${c.note} | ${c.degree} | ${quality} | ${rhythm} |`)
    })
  } else {
    lines.push('_No cards drawn yet._')
  }
  lines.push('')
  lines.push('_Generated with Song Chances._')
  return lines.join('\n')
}
