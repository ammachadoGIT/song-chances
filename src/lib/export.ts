import type { ChanceCard } from './deck'
import type { NoteName } from './music'
import { degreeToNote, qualityToSymbol, romanWithQuality } from './music'
import { SRC_IMAGES } from './srcImages'

// ---------------------------------------------------------------------------
// Layout constants (all in "poster pixels" at 2x device scale for crisp PNGs)
// ---------------------------------------------------------------------------

const SCALE = 2 // render at 2x for retina-crisp export

const PAD = 56
const GAP = 24
const HEADER_H = 132
const READOUT_TOP = 50 // baseline of the first value line inside a readout box
const READOUT_LINE_H = 26
const READOUT_BOTTOM_PAD = 18
const READOUT_GAP = 10

const CARD_RATIO = 7 / 5 // height / width
const CARD_W = 300
const CARD_RADIUS = 26

const MIN_COLS = 1
const MAX_COLS = 4

const SUIT_SYMBOLS = ['♠', '♥', '♣', '♦'] as const

const FONT_SANS = "'Bahnschrift', 'Avenir Next', 'Segoe UI', sans-serif"
const FONT_SERIF = "Georgia, 'Times New Roman', serif"
const READOUT_VALUE_FONT = `600 19px ${FONT_SANS}`

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

function qualityMark(quality: ChanceCard['chordQuality']): string {
  switch (quality) {
    case 'maj':
      return 'M'
    case 'min':
      return 'm'
    case 'dim':
      return '°'
    case 'aug':
      return '+'
  }
}

function suitSymbolFor(card: ChanceCard): string | null {
  if (card.isJoker) return null
  return SUIT_SYMBOLS[(card.index - 1) % SUIT_SYMBOLS.length]
}

function bgImageFor(card: ChanceCard): string | undefined {
  const images: readonly string[] = SRC_IMAGES
  if (images.length === 0) return undefined
  return images[(card.index - 1) % images.length]
}

function hash32(n: number): number {
  let x = n | 0
  x ^= x >>> 16
  x = Math.imul(x, 0x7feb352d)
  x ^= x >>> 15
  x = Math.imul(x, 0x846ca68b)
  x ^= x >>> 16
  return x >>> 0
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

/** Split a long string into lines that fit `maxWidth`, breaking on spaces. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test
    } else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Load an image, resolving to null on failure (CORS/offline etc.). */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

// ---------------------------------------------------------------------------
// Canvas poster renderer
// ---------------------------------------------------------------------------

export type PosterOptions = {
  cards: readonly ChanceCard[]
  keyNote: NoteName
  /** Optional device pixel scale override (defaults to the module default). */
  scale?: number
}

type CardRect = { x: number; y: number; w: number; h: number }

function computeGrid(
  count: number,
  posterW: number,
): { cols: number; rows: number; cardW: number; cardH: number; gridH: number } {
  const innerW = posterW - PAD * 2
  // Choose the column count that produces the most balanced grid while keeping
  // cards reasonably large. Prefer more columns as the count grows.
  const desiredCols = Math.min(MAX_COLS, Math.max(MIN_COLS, Math.ceil(Math.sqrt(count))))
  const cols = Math.min(desiredCols, Math.max(1, count))
  const rows = Math.max(1, Math.ceil(count / cols))

  // Fit the cards to the available width.
  const availableCardW = (innerW - GAP * (cols - 1)) / cols
  const cardW = Math.min(CARD_W, availableCardW)
  const cardH = cardW * CARD_RATIO
  const gridH = rows * cardH + (rows - 1) * GAP
  return { cols, rows, cardW, cardH, gridH }
}

export async function renderPosterCanvas({ cards, keyNote, scale = SCALE }: PosterOptions): Promise<HTMLCanvasElement> {
  const count = cards.length
  // Width fits up to MAX_COLS cards plus padding; for fewer cards keep it snug.
  const cols = Math.min(MAX_COLS, Math.max(MIN_COLS, count || 1))
  const posterW = PAD * 2 + cols * CARD_W + GAP * (cols - 1)

  const grid = computeGrid(count, posterW)
  const gridH = count === 0 ? 80 : grid.gridH
  const innerW = posterW - PAD * 2

  const roman = cards.map((c) => romanWithQuality(c.degree, c.chordQuality)).join('  –  ')
  const chords = cards
    .map((c) => qualityToSymbol(degreeToNote(keyNote, c.degree), c.chordQuality))
    .join('  –  ')

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not acquire 2D canvas context')

  // Measure the readout text before sizing the poster so the boxes can grow
  // to fit every wrapped line instead of clipping after the first one.
  ctx.font = READOUT_VALUE_FONT
  const romanLines = wrapText(ctx, roman || '—', innerW - 32)
  const chordLines = wrapText(ctx, chords || '—', innerW - 32)
  const readoutHeight = (lineCount: number) => READOUT_TOP + (lineCount - 1) * READOUT_LINE_H + READOUT_BOTTOM_PAD
  const romanH = readoutHeight(romanLines.length)
  const chordsH = readoutHeight(chordLines.length)
  const readoutsH = romanH + READOUT_GAP + chordsH

  const posterH = PAD + HEADER_H + gridH + readoutsH + PAD

  canvas.width = Math.round(posterW * scale)
  canvas.height = Math.round(posterH * scale)
  // Resizing the canvas resets the context state, so scale afterwards.
  ctx.scale(scale, scale)

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, posterH)
  bg.addColorStop(0, '#0e1424')
  bg.addColorStop(1, '#07080b')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, posterW, posterH)

  // Soft color glows (mirrors the app's radial background)
  const glow1 = ctx.createRadialGradient(posterW * 0.2, 0, 0, posterW * 0.2, 0, posterW * 0.9)
  glow1.addColorStop(0, 'rgba(60, 80, 200, 0.30)')
  glow1.addColorStop(1, 'rgba(7, 8, 11, 0)')
  ctx.fillStyle = glow1
  ctx.fillRect(0, 0, posterW, posterH)

  // ---- Header ----
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#ffffff'
  ctx.font = `700 40px ${FONT_SANS}`
  ctx.fillText('Song Chances', PAD, PAD + 40)

  ctx.fillStyle = 'rgba(190, 200, 220, 0.78)'
  ctx.font = `400 18px ${FONT_SANS}`
  const sub = `${count} card${count === 1 ? '' : 's'} · key of ${keyNote}`
  ctx.fillText(sub, PAD, PAD + 72)

  // ---- Cards ----
  const images = await Promise.all(cards.map((c) => (bgImageFor(c) ? loadImage(bgImageFor(c)!) : null)))

  const gridStartY = PAD + HEADER_H
  const rowWidth = grid.cols * grid.cardW + (grid.cols - 1) * GAP
  const rowStartX = PAD + Math.max(0, (innerW - rowWidth) / 2)

  cards.forEach((card, i) => {
    const col = i % grid.cols
    const row = Math.floor(i / grid.cols)
    const rect: CardRect = {
      x: rowStartX + col * (grid.cardW + GAP),
      y: gridStartY + row * (grid.cardH + GAP),
      w: grid.cardW,
      h: grid.cardH,
    }
    drawCard(ctx, card, rect, images[i])
  })

  if (count === 0) {
    ctx.fillStyle = 'rgba(190, 200, 220, 0.7)'
    ctx.font = `400 20px ${FONT_SANS}`
    ctx.textAlign = 'center'
    ctx.fillText('Draw some cards to build a sequence.', posterW / 2, gridStartY + 40)
    ctx.textAlign = 'left'
  }

  // ---- Readouts ----
  const readoutY = gridStartY + gridH + 8

  drawReadout(ctx, PAD, readoutY, innerW, romanH, 'Roman numerals (relative)', romanLines)
  drawReadout(ctx, PAD, readoutY + romanH + READOUT_GAP, innerW, chordsH, `Chords (in ${keyNote})`, chordLines)

  // Footer credit
  ctx.fillStyle = 'rgba(150, 160, 180, 0.6)'
  ctx.font = `400 13px ${FONT_SANS}`
  ctx.textAlign = 'right'
  ctx.fillText('Generated with Song Chances', posterW - PAD, posterH - 18)
  ctx.textAlign = 'left'

  return canvas
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  card: ChanceCard,
  rect: CardRect,
  img: HTMLImageElement | null,
): void {
  const { x, y, w, h } = rect

  ctx.save()
  // Clip to rounded card
  roundRect(ctx, x, y, w, h, CARD_RADIUS)
  ctx.clip()

  // Base background
  ctx.fillStyle = '#06070b'
  ctx.fillRect(x, y, w, h)

  // Background image (cover-ish, positioned by hash)
  if (img) {
    const imageAspect = img.width / img.height || 1
    const boxAspect = w / h
    let drawW: number
    let drawH: number
    if (imageAspect > boxAspect) {
      drawH = h
      drawW = h * imageAspect
    } else {
      drawW = w
      drawH = w / imageAspect
    }
    const bgX = (hash32(card.index) % 101) / 100
    const dx = x - (drawW - w) * bgX
    const dy = y - (drawH - h) * 0.45
    try {
      ctx.drawImage(img, dx, dy, drawW, drawH)
    } catch {
      // Ignore tainted/failed draw; base background remains.
    }
  }

  // Darkening gradient overlay for legibility (mirrors ::after)
  const overlay = ctx.createLinearGradient(0, y, 0, y + h)
  overlay.addColorStop(0, 'rgba(4,5,9,0.94)')
  overlay.addColorStop(0.14, 'rgba(4,5,9,0.72)')
  overlay.addColorStop(0.32, 'rgba(4,5,9,0.22)')
  overlay.addColorStop(0.58, 'rgba(4,5,9,0.06)')
  overlay.addColorStop(0.84, 'rgba(4,5,9,0.62)')
  overlay.addColorStop(1, 'rgba(4,5,9,0.96)')
  ctx.fillStyle = overlay
  ctx.fillRect(x, y, w, h)

  // Corner rank/suit
  const padX = w * 0.055
  const topPad = h * 0.05
  const suit = suitSymbolFor(card)

  const rankFont = card.isJoker
    ? `400 ${Math.round(w * 0.1)}px ${FONT_SERIF}`
    : `400 ${Math.round(w * 0.2)}px ${FONT_SERIF}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#ffffff'
  ctx.font = rankFont
  const rankX = x + padX + w * 0.055
  ctx.fillText(card.rank, rankX, y + topPad + w * 0.18)

  if (suit) {
    ctx.font = `400 ${Math.round(w * 0.13)}px ${FONT_SERIF}`
    ctx.fillText(suit, rankX, y + topPad + w * 0.18 + w * 0.13)
  }

  // Badges (top-right, stacked)
  const badgeR = w * 0.075
  const badgeCx = x + w - padX - badgeR
  let badgeCy = y + topPad + badgeR
  const badges = [qualityMark(card.chordQuality), card.degree]
  for (const label of badges) {
    ctx.beginPath()
    ctx.arc(badgeCx, badgeCy, badgeR, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(7,8,12,0.28)'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = card.isJoker ? 'rgba(255,226,178,0.95)' : 'rgba(255,255,255,0.9)'
    ctx.stroke()

    ctx.fillStyle = card.isJoker ? '#ffe9c7' : '#ffffff'
    ctx.font = `700 ${Math.round(w * 0.1)}px ${FONT_SERIF}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(label, badgeCx, badgeCy + 1)
    badgeCy += badgeR * 2 + w * 0.04
  }

  // Title (note name) centered
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#ffffff'
  ctx.font = `500 ${Math.round(w * 0.13)}px ${FONT_SANS}`
  ctx.fillText(card.note, x + w / 2, y + h * 0.28)

  // Rhythm dots (bottom center)
  const dotR = w * 0.017
  const dotGap = w * 0.036
  const dotCount = card.rhythm.steps.length
  const dotsW = dotCount * dotR * 2 + (dotCount - 1) * dotGap
  let dotCx = x + w / 2 - dotsW / 2 + dotR
  const dotCy = y + h - h * 0.07
  card.rhythm.steps.forEach((on) => {
    ctx.beginPath()
    ctx.arc(dotCx, dotCy, dotR, 0, Math.PI * 2)
    if (on) {
      ctx.fillStyle = '#ffffff'
      ctx.fill()
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.08)'
      ctx.fill()
      ctx.lineWidth = 1.2
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'
      ctx.stroke()
    }
    dotCx += dotR * 2 + dotGap
  })

  // Bottom-right rotated rank/suit (mirror)
  ctx.save()
  ctx.translate(x + w - padX - w * 0.055, y + h - topPad)
  ctx.rotate(Math.PI)
  ctx.fillStyle = '#ffffff'
  ctx.font = rankFont
  ctx.textAlign = 'center'
  ctx.fillText(card.rank, 0, -w * 0.18)
  if (suit) {
    ctx.font = `400 ${Math.round(w * 0.13)}px ${FONT_SERIF}`
    ctx.fillText(suit, 0, -w * 0.18 - w * 0.13)
  }
  ctx.restore()

  ctx.restore()

  // Card border on top
  ctx.save()
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, CARD_RADIUS)
  ctx.lineWidth = card.isJoker ? 2 : 1
  ctx.strokeStyle = card.isJoker ? 'rgba(255,211,137,0.6)' : 'rgba(255,255,255,0.12)'
  ctx.stroke()
  ctx.restore()
}

function drawReadout(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  lines: readonly string[],
): void {
  roundRect(ctx, x, y, w, h, 16)
  ctx.fillStyle = 'rgba(22, 26, 36, 0.85)'
  ctx.fill()
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(122, 133, 153, 0.25)'
  ctx.stroke()

  ctx.fillStyle = 'rgba(170, 180, 200, 0.85)'
  ctx.font = `400 13px ${FONT_SANS}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(label, x + 16, y + 24)

  ctx.fillStyle = '#ffffff'
  ctx.font = READOUT_VALUE_FONT
  const visible = lines.length > 0 ? lines : ['—']
  visible.forEach((line, i) => {
    ctx.fillText(line, x + 16, y + READOUT_TOP + i * READOUT_LINE_H)
  })
}

// ---------------------------------------------------------------------------
// Download helpers
// ---------------------------------------------------------------------------

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Failed to encode PNG'))
    }, 'image/png')
  })
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Revoke on next tick so Safari has a chance to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export function posterFilename(keyNote: NoteName): string {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
  return `song-chances-${keyNote.replace('#', 'sharp')}-${stamp}.png`
}

export async function downloadPosterPng(options: PosterOptions): Promise<void> {
  const canvas = await renderPosterCanvas(options)
  const blob = await canvasToPngBlob(canvas)
  triggerDownload(blob, posterFilename(options.keyNote))
}
