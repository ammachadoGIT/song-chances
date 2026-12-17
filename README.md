# Song Chances

A music-theory card deck for songwriting. Draw cards to generate pitches, roman-numeral degrees, chord qualities, and rhythmic gates — then interpret them however you like.

**Live:** https://ammachadogit.github.io/song-chances/

![Song Chances screenshot](docs/screenshot.png)

## Features

- **52-card deck** — 25 major, 24 minor, and 3 jokers (diminished/augmented).
- **Draw 1 / 4 / 8** cards at a time, or **Reshuffle + reset**.
- Each card shows a **note**, **roman degree**, **chord quality**, and a 4-step **rhythm figure**.
- **Sequence panel** — reorder drawn cards (drag or ←/→), remove cards, and read the combined **roman-numeral progression**.
- Pick a **key** to transpose the sequence readout.

## Run locally

```bash
npm install
npm run dev      # start dev server
npm run build    # type-check + production build
npm run lint     # eslint
```

Built with React + TypeScript + Vite.

---

**Disclaimer:** Song Chances is an unofficial, fan-made web toy inspired by [The Book of Chances](https://andrewhuang.com/store/p/the-book-of-chances) by Andrew Huang. It is not affiliated with, endorsed by, or connected to Andrew Huang or their company.

