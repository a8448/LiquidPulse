# LiquidPulse

Local-first, offline-capable browser instrument: drum pads + step sequencer + light arrangement, focused on liquid drum & bass. No accounts. No servers. Everything lives in this tab and IndexedDB.

## Run

```bash
npm install
npm run dev
```

Open the URL Vite prints. Tap **Tap to enter** (required to unlock Web Audio on Safari / iPad).

```bash
npm test
npm run build
npm run preview
```

After the first production load, the PWA service worker caches the app shell so it works offline.

## Play

| Action | Control |
| --- | --- |
| Play pad | Click / tap (higher on the pad = louder). Keys `1-4 QWER ASDF ZXCV` |
| Play / stop | Space or Play |
| Record into the grid | Rec, then play pads, then **Put on track** |
| Simple / Deep / Toddler | Header buttons (Shift+Tab cycles) |
| Swap dancer | Thumbnail or ‹ › in the visualizer |
| Dance intensity | Chill / Dance / Hyper / Silly |
| Tempo / swing / emotion | Transport dials |
| Export | WAV (mix). Deep Mode also exports stems + MIDI |

Toddler Mode hides labels and locks quantize on. Deep Mode adds mixer, library, grooves, per-step velocity/probability/micro-timing/ratchet, pattern chain, arrangement clips, Euclidean perc, and sample import.

## Architecture

```
src/audio/     engine, lookahead scheduler, synth kit, FX, export
src/store/     Zustand project document
src/persist/   IndexedDB autosave + user samples
src/library/   catalog, variations, analysis, Liquid Flow
src/ui/        dual-mode shell (simple / deep / toddler)
src/viz/       beat-reactive PixiJS dancers (open-source sprite sheets)
src/midi/      WebMIDI + QWERTY map
```

The audio engine is a singleton outside React. UI never owns `AudioContext`. The sequencer uses a lookahead scheduler on `AudioContext.currentTime` (not `setInterval` for musical time). Live pads fire immediately.

## Sample library

About **120 generated assets** (20 bases × orig/bright/dark/rev/down/up) are synthesized on first unlock (`src/audio/synth-kit.ts` + `src/library/variations.ts`). Dark/bright/tape variants are real processed buffers, not playback flags.

Simple / Toddler Mode only shows fun, `simpleEligible` orig+bright sounds. Deep Mode sees the full catalog plus your recordings and song clips.

### Grow the library

1. **Mic** — Rec in the capture bar (Simple) or Library (Deep). Auto-trim + normalize, then it lands on a pad.
2. **Song snippets** — Cut: load a local file, drag a region on the waveform, Cut (or batch slices in Deep).
3. **Import** — WAV/MP3 in Deep Mode.
4. **Enhance** — Brighter / Darker / More liquid / Funnier saves a new variant; the original is kept.
5. **Recipes** — add a new base in `synth-kit.ts` and a row in `BASES` inside `src/library/catalog.ts`. Variations bake automatically.

All user audio lives in IndexedDB (`samples` + `libraryIndex`). See [`public/samples/LICENSE.md`](public/samples/LICENSE.md).

## Dancers

The beat-reactive visualizer uses **real CC0 sprite sheets** (SpriteCook, Kenney, OpenGameArt) — nothing is drawn by hand. Play the sequencer and they lock to the transport. Deep Mode adds show/hide, size, position, spectrum/waveform/particles, and kick/snare/bass mapping. Credits: [`public/assets/sprites/CREDITS.md`](public/assets/sprites/CREDITS.md). Add a pack by dropping sheets under `public/assets/sprites/` and appending a `CharacterDef` in `src/viz/roster.ts`.

## Manual audio checklist

- Chrome and Safari: first tap unlocks audio, pads glow and sound
- Record a messy take → Put on track still grooves
- Reload restores the session
- WAV export is audible and matches the pattern
- After `npm run build && npm run preview`, disable network and reload (offline shell)

## License

MIT for code. Starter sounds are generated at runtime, not copied from commercial libraries.
