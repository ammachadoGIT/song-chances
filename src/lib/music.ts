export type NoteName =
  | 'C'
  | 'C#'
  | 'D'
  | 'D#'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'G#'
  | 'A'
  | 'A#'
  | 'B'

export type RomanDegree = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI' | 'VII'

export type ChordQuality = 'maj' | 'min' | 'dim' | 'aug'

export const CHROMATIC: NoteName[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
]

const ROMAN_TO_DEGREE_INDEX: Record<RomanDegree, number> = {
  I: 0,
  II: 1,
  III: 2,
  IV: 3,
  V: 4,
  VI: 5,
  VII: 6,
}

// Ionian (major scale) semitone steps from tonic.
const MAJOR_SCALE_STEPS = [0, 2, 4, 5, 7, 9, 11] as const

export function noteIndex(note: NoteName): number {
  const idx = CHROMATIC.indexOf(note)
  if (idx < 0) throw new Error(`Unknown note: ${note}`)
  return idx
}

export function transpose(note: NoteName, semitones: number): NoteName {
  const idx = noteIndex(note)
  const next = (idx + semitones + 12 * 10) % 12
  return CHROMATIC[next]
}

export function degreeToNote(key: NoteName, degree: RomanDegree): NoteName {
  const tonic = noteIndex(key)
  const diatonicIdx = ROMAN_TO_DEGREE_INDEX[degree]
  const step = MAJOR_SCALE_STEPS[diatonicIdx]
  return CHROMATIC[(tonic + step) % 12]
}

export function qualityToSymbol(root: NoteName, quality: ChordQuality): string {
  switch (quality) {
    case 'maj':
      return root
    case 'min':
      return `${root}m`
    case 'dim':
      return `${root}dim`
    case 'aug':
      return `${root}aug`
    default:
      return root
  }
}

export function romanWithQuality(roman: RomanDegree, quality: ChordQuality): string {
  switch (quality) {
    case 'maj':
      return roman
    case 'min':
      return roman.toLowerCase() as Lowercase<RomanDegree>
    case 'dim':
      return `${roman.toLowerCase()}°` as const
    case 'aug':
      return `${roman}+` as const
    default:
      return roman
  }
}

