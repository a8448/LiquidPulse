import type { PerformanceHit, StepNote, Track } from '../store/types'
import { emptyStep } from '../store/types'
import { clamp, secondsPerStep } from './scheduler'

export function quantizeTimestamp(time: number, stepDur: number, strength: number): number {
  if (stepDur <= 0) return time
  const grid = Math.round(time / stepDur) * stepDur
  return time + (grid - time) * clamp(strength, 0, 1)
}

export function hitToStep(
  time: number,
  stepDur: number,
  length: number,
): { step: number; residual: number } {
  const raw = time / stepDur
  const rounded = Math.round(raw)
  const step = ((rounded % length) + length) % length
  return { step, residual: raw - rounded }
}

export function applyHitsToTracks(
  hits: PerformanceHit[],
  tracks: Track[],
  bpm: number,
  length: number,
  strength: number,
  preserveFeel: boolean,
): Track[] {
  const stepDur = secondsPerStep(bpm)
  const next = tracks.map((t) => ({
    ...t,
    steps: t.steps.map((s) => ({ ...s })),
  }))

  for (const hit of hits) {
    const track = next.find((t) => t.padIndex === hit.padIndex)
    if (!track) continue
    const { step, residual } = hitToStep(hit.time, stepDur, length)
    const note: StepNote = {
      ...emptyStep(),
      on: true,
      velocity: clamp(hit.velocity, 0.05, 1),
      microTiming: preserveFeel ? residual * (1 - strength) * 2 : 0,
    }
    track.steps[step] = note
  }
  return next
}

export function quantizeExistingSteps(tracks: Track[], strength: number, preserveFeel: boolean): Track[] {
  return tracks.map((track) => ({
    ...track,
    steps: track.steps.map((step) => {
      if (!step.on) return step
      return {
        ...step,
        microTiming: preserveFeel ? step.microTiming * (1 - strength) : 0,
      }
    }),
  }))
}
