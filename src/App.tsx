import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import './App.css'
import { ChanceCardView } from './components/ChanceCardView'
import type { ChanceCard } from './lib/deck'
import { makeDeck, shuffle } from './lib/deck'
import type { NoteName } from './lib/music'
import { CHROMATIC, degreeToNote, qualityToSymbol, romanWithQuality } from './lib/music'
import { preloadSrcImages } from './lib/srcImages'
import { buildProgressionMarkdown } from './lib/progressionText'

type DeckState = {
  seed: number
  deck: ChanceCard[]
  drawn: ChanceCard[]
}

type DeckAction =
  | { type: 'draw'; count: number }
  | { type: 'reshuffle'; seed: number; deck: ChanceCard[] }
  | { type: 'remove'; index: number }
  | { type: 'move'; from: number; to: number }

function moveItem<T>(arr: readonly T[], from: number, to: number): T[] {
  if (from === to) return arr.slice()
  if (from < 0 || from >= arr.length) return arr.slice()
  if (to < 0 || to >= arr.length) return arr.slice()
  const next = arr.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

const CHORDS_PER_LINE = 4

function formatProgressionLines(items: readonly string[]): string {
  const lines: string[] = []
  for (let i = 0; i < items.length; i += CHORDS_PER_LINE) {
    lines.push(items.slice(i, i + CHORDS_PER_LINE).join('  –  '))
  }
  return lines.join('\n')
}

function App() {
  const [keyNote, setKeyNote] = useState<NoteName>('C')

  // Preload card background images so they appear instantly when drawn.
  useEffect(() => {
    preloadSrcImages()
  }, [])

  const baseDeck = useMemo(() => makeDeck(), [])

  const lastRandomKeyRef = useRef<NoteName | null>(null)
  const randomizeKey = () => {
    const choices = CHROMATIC.filter((n) => n !== lastRandomKeyRef.current)
    const next = choices[Math.floor(Math.random() * choices.length)]
    lastRandomKeyRef.current = next
    setKeyNote(next)
  }

  const [state, dispatch] = useReducer(
    (s: DeckState, a: DeckAction): DeckState => {
      switch (a.type) {
        case 'draw': {
          if (s.deck.length === 0) return s
          const take = Math.min(a.count, s.deck.length)
          const picked = s.deck.slice(0, take)
          return {
            ...s,
            deck: s.deck.slice(take),
            drawn: [...s.drawn, ...picked],
          }
        }
        case 'reshuffle': {
          return {
            seed: a.seed,
            deck: a.deck,
            drawn: [],
          }
        }
        case 'remove': {
          return {
            ...s,
            drawn: s.drawn.filter((_, i) => i !== a.index),
          }
        }
        case 'move': {
          return {
            ...s,
            drawn: moveItem(s.drawn, a.from, a.to),
          }
        }
        default:
          return s
      }
    },
    undefined,
    () => {
      const seed = Date.now()
      return { seed, deck: shuffle(baseDeck, seed), drawn: [] }
    },
  )

  const { drawn } = state
  const dragFromIndexRef = useRef<number | null>(null)

  const remaining = state.deck.length

  const drawCards = (count: number) => {
    dispatch({ type: 'draw', count })
  }

  const reshuffle = () => {
    const nextSeed = Date.now()
    dispatch({ type: 'reshuffle', seed: nextSeed, deck: shuffle(baseDeck, nextSeed) })
  }

  const romanProgression = useMemo(() => {
    if (drawn.length === 0) return ''
    return formatProgressionLines(drawn.map((c) => romanWithQuality(c.degree, c.chordQuality)))
  }, [drawn])

  // Actual chord names for the current key, e.g. "C  –  G  –  Am".
  const chordProgression = useMemo(() => {
    if (drawn.length === 0) return ''
    return formatProgressionLines(
      drawn.map((c) => qualityToSymbol(degreeToNote(keyNote, c.degree), c.chordQuality)),
    )
  }, [drawn, keyNote])

  // ---- Export actions -----------------------------------------------------
  // The canvas renderer is heavy, so dynamic-import it on first use to keep
  // it out of the main bundle.
  const [exportingPng, setExportingPng] = useState(false)
  const [copied, setCopied] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const downloadPoster = async () => {
    if (exportingPng) return
    setExportError(null)
    setExportingPng(true)
    try {
      const mod = await import('./lib/export')
      await mod.downloadPosterPng({ cards: drawn, keyNote })
    } catch (err) {
      setExportError('Could not generate the image. Try “Copy progression” instead.')
      console.error(err)
    } finally {
      setExportingPng(false)
    }
  }

  const copyProgression = async () => {
    const text = buildProgressionMarkdown({ cards: drawn, keyNote })
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        // Fallback for insecure contexts / older browsers.
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        ta.remove()
      }
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch (err) {
      setExportError('Could not copy to clipboard.')
      console.error(err)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div>
          <div className="title">Song Chances</div>
          <div className="subtitle">
            Draw cards to generate pitches, roman degrees, chords, and rhythmic gates — then interpret them however you
            want.
          </div>
        </div>

        <div className="controls">
          <div className="field">
            <div className="fieldLabel">Key</div>
            <div className="keyRow">
              <select value={keyNote} onChange={(e) => setKeyNote(e.target.value as NoteName)}>
                {(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as NoteName[]).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <button
                onClick={randomizeKey}
                type="button"
                className="secondary keyRandom"
                title="Randomize key"
                aria-label="Randomize key"
              >
                🎲
              </button>
            </div>
          </div>

          <div className="buttons">
            <button onClick={() => drawCards(1)} type="button" disabled={remaining === 0}>
              Draw 1
            </button>
            <button onClick={() => drawCards(4)} type="button" disabled={remaining === 0}>
              Draw 4
            </button>
            <button onClick={() => drawCards(8)} type="button" disabled={remaining === 0}>
              Draw 8
            </button>
            <button onClick={reshuffle} type="button" className="secondary">
              Reshuffle + reset
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <section className="panel">
          <div className="panelHeader">
            <div className="panelTitle">Sequence</div>
            <div className="panelMeta">{drawn.length} cards</div>
          </div>

          <div className="panelBody">
            {drawn.length === 0 ? (
              <div className="empty">Draw some cards to build a sequence.</div>
            ) : (
              <>
                <div className="sequenceGrid">
                  {drawn.map((c, idx) => (
                    <div
                      key={`${c.id}-${idx}`}
                      className="sequenceItem"
                      draggable
                      onDragStart={() => {
                        dragFromIndexRef.current = idx
                      }}
                      onDragEnd={() => {
                        dragFromIndexRef.current = null
                      }}
                      onDragOver={(e) => {
                        e.preventDefault()
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        const from = dragFromIndexRef.current
                        if (from == null) return
                        if (from === idx) return
                        dispatch({ type: 'move', from, to: idx })
                        dragFromIndexRef.current = idx
                      }}
                    >
                      <div className="reorderBar">
                        <button
                          type="button"
                          className="reorderBtn"
                          onClick={() => dispatch({ type: 'move', from: idx, to: Math.max(0, idx - 1) })}
                          disabled={idx === 0}
                          title="Move left"
                        >
                          ←
                        </button>
                        <button
                          type="button"
                          className="reorderBtn"
                          onClick={() => dispatch({ type: 'move', from: idx, to: Math.min(drawn.length - 1, idx + 1) })}
                          disabled={idx === drawn.length - 1}
                          title="Move right"
                        >
                          →
                        </button>
                        <span className="reorderHint" title="Drag to reorder">
                          drag
                        </span>
                      </div>
                      <ChanceCardView
                        card={c}
                        onRemove={() => dispatch({ type: 'remove', index: idx })}
                      />
                    </div>
                  ))}
                </div>

                <div className="readouts">
                  <div className="readout">
                    <div className="readoutLabel">Roman numerals (relative)</div>
                    <div className="readoutValue">{romanProgression}</div>
                  </div>
                  <div className="readout">
                    <div className="readoutLabel">Chords (in {keyNote})</div>
                    <div className="readoutValue">{chordProgression}</div>
                  </div>
                </div>

                <div className="exportBar">
                  <button
                    type="button"
                    onClick={downloadPoster}
                    disabled={exportingPng}
                    title="Download the sequence as a PNG poster"
                  >
                    {exportingPng ? 'Rendering…' : 'Download card sheet'}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    onClick={copyProgression}
                    title="Copy the progression as Markdown / plain text"
                  >
                    {copied ? 'Copied ✓' : 'Copy progression'}
                  </button>
                  {exportError && <span className="exportError">{exportError}</span>}
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
