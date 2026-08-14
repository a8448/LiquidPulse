import { engine } from '../audio/engine'
import type { BeatFrame, VizMapping } from './types'

export const beatFrame: BeatFrame = {
  step: 0,
  playing: false,
  bpm: 174,
  energy: 0,
  bass: 0,
  mid: 0,
  high: 0,
  kick: 0,
  snare: 0,
  onset: 0,
  beat: 0,
  sixteenth: 0,
  lastPad: -1,
  lastPadVel: 0,
}

let unsub: (() => void) | null = null
let prevEnergy = 0
let smoothEnergy = 0

function mag(spec: Float32Array, i: number): number {
  return Math.max(0, Math.min(1, (spec[i] + 90) / 90))
}

function band(spec: Float32Array, a: number, b: number): number {
  let sum = 0
  let n = 0
  const last = Math.min(b, spec.length - 1)
  for (let i = a; i <= last; i++) {
    sum += mag(spec, i)
    n++
  }
  return n ? sum / n : 0
}

export function attachBeatBus(): () => void {
  unsub?.()
  unsub = engine.subscribe((ev) => {
    if (ev.type === 'step') {
      beatFrame.step = ev.step
      beatFrame.sixteenth = 1
      if (ev.step % 4 === 0) beatFrame.beat = 1
    }
    if (ev.type === 'pad') {
      beatFrame.lastPad = ev.padIndex
      beatFrame.lastPadVel = ev.velocity
      if (ev.padIndex <= 1) beatFrame.kick = Math.max(beatFrame.kick, ev.velocity)
      else if (ev.padIndex <= 3) beatFrame.snare = Math.max(beatFrame.snare, ev.velocity)
      else if (ev.padIndex === 10 || ev.padIndex === 11) {
        beatFrame.bass = Math.max(beatFrame.bass, ev.velocity * 0.85)
      }
    }
    if (ev.type === 'stop') {
      beatFrame.playing = false
      beatFrame.beat = 0
      beatFrame.sixteenth = 0
    }
  })
  return () => {
    unsub?.()
    unsub = null
  }
}

/** Sample analyser + decay pulses. Call once per visual frame, never from the audio thread. */
export function sampleBeat(bpm: number, playing: boolean, mapping: VizMapping): BeatFrame {
  beatFrame.bpm = bpm
  beatFrame.playing = playing
  const spec = engine.getSpectrum()
  const energy = engine.getMeter()
  const kickBand = band(spec, 0, 2) * mapping.kick
  const bass = band(spec, 1, 5) * mapping.bass
  const mid = band(spec, 6, 18) * mapping.mid
  const high = band(spec, 19, Math.min(31, spec.length - 1)) * mapping.high
  const onsetRaw = Math.max(0, energy - prevEnergy - 0.07)
  prevEnergy = energy
  smoothEnergy = smoothEnergy * 0.72 + energy * 0.28

  beatFrame.energy = smoothEnergy
  beatFrame.bass = Math.max(beatFrame.bass * 0.78, bass)
  beatFrame.mid = mid
  beatFrame.high = high
  beatFrame.kick = Math.max(beatFrame.kick * 0.7, kickBand)
  beatFrame.snare = Math.max(beatFrame.snare * 0.68, band(spec, 8, 20) * mapping.snare * (onsetRaw > 0.05 ? 1 : 0.3))
  beatFrame.onset = Math.max(beatFrame.onset * 0.55, onsetRaw)
  beatFrame.beat *= 0.8
  beatFrame.sixteenth *= 0.72
  return beatFrame
}
