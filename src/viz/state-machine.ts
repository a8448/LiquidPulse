import type { AnimName } from './types'

export interface AnimInput {
  current: AnimName
  oneShotDone: boolean
  playing: boolean
  energy: number
  kick: number
  snare: number
  onset: number
  reactGain: number
  hasJump: boolean
  hasReaction: boolean
}

/** Idle / dance / one-shot reactions from energy + drum pulses. */
export function nextAnim(input: AnimInput): AnimName {
  if ((input.current === 'jump' || input.current === 'reaction') && !input.oneShotDone) {
    return input.current
  }
  if (input.hasJump && input.kick * input.reactGain > 0.62) return 'jump'
  if (input.hasReaction && (input.snare * input.reactGain > 0.58 || input.onset * input.reactGain > 0.75)) {
    return 'reaction'
  }
  if (input.playing && input.energy > 0.1) return 'dance'
  return 'idle'
}

export function playbackSpeed(bpm: number, frameCount: number, rateGain: number, energy: number): number {
  const beatsPerSec = Math.max(1, bpm) / 60
  const framesPerBeat = Math.max(1, frameCount)
  const fps = framesPerBeat * beatsPerSec * rateGain * (0.65 + energy * 0.7)
  return fps / 60
}
