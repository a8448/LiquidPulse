# Starter kit provenance

LiquidPulse synthesizes a 20-base kit in the browser (kicks, snares, hats, perc, liquid bass, vocals, pads, lo-fi dust, rolling-break *style* loop, arp, pure tone, FX). Six processed variants per base (~120 sounds) are baked on first unlock.

No third-party audio files are bundled. User recordings, imports, and song snippets stay in IndexedDB on this device.

## Grow the library

- **In-app:** Rec (microphone), Cut (song snippet), Import WAV/MP3, then Brighter/Darker/More liquid.
- **Code:** add a renderer in `src/audio/synth-kit.ts` and a matching row in `BASES` (`src/library/catalog.ts`). `bakeVariations` creates orig/bright/dark/rev/down/up buffers.
- **Optional WAV packs:** only vendor files you may redistribute; put a LICENSE.md beside them.

The rolling-break loop is synthesized percussion, not a copyrighted break recording.
