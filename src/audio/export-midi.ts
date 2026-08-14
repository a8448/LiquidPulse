import { Midi } from '@tonejs/midi'
import type { Pattern } from '../store/types'
import { secondsPerStep } from './scheduler'

export function patternToMidi(pattern: Pattern, bpm: number, name = 'LiquidPulse'): Midi {
  const midi = new Midi()
  midi.header.setTempo(bpm)
  midi.header.name = name
  const stepDur = secondsPerStep(bpm)

  for (const track of pattern.tracks) {
    const mt = midi.addTrack()
    mt.name = track.name
    mt.channel = track.padIndex % 16
    const note = 36 + track.padIndex
    for (let i = 0; i < track.steps.length; i++) {
      const step = track.steps[i]
      if (!step.on) continue
      const time = i * stepDur + step.microTiming * stepDur * 0.45
      const duration = Math.max(0.05, stepDur / Math.max(1, step.ratchet))
      mt.addNote({
        midi: note,
        time: Math.max(0, time),
        duration,
        velocity: step.ghost ? step.velocity * 0.45 : step.velocity,
      })
    }
  }
  return midi
}

export function midiToBlob(midi: Midi): Blob {
  const bytes = midi.toArray()
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return new Blob([copy], { type: 'audio/midi' })
}
