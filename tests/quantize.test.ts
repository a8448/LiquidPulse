import { describe, expect, it } from 'vitest'
import { applyHitsToTracks, hitToStep, quantizeTimestamp } from '../src/audio/quantize'
import { secondsPerStep } from '../src/audio/scheduler'
import { createDefaultProject, currentPattern } from '../src/store/defaults'

describe('quantize', () => {
  it('strength 1 snaps exactly to the grid', () => {
    const stepDur = secondsPerStep(174)
    const raw = stepDur * 4.4
    expect(quantizeTimestamp(raw, stepDur, 1)).toBeCloseTo(stepDur * 4, 8)
  })

  it('strength 0 leaves timing untouched', () => {
    const stepDur = secondsPerStep(120)
    expect(quantizeTimestamp(0.37, stepDur, 0)).toBe(0.37)
  })

  it('maps a hit onto a step index', () => {
    const stepDur = 0.1
    const { step } = hitToStep(0.53, stepDur, 16)
    expect(step).toBe(5)
  })

  it('writes recorded hits onto tracks and preserves residual when asked', () => {
    const project = createDefaultProject()
    const pattern = currentPattern(project)
    const stepDur = secondsPerStep(project.bpm)
    const tracks = applyHitsToTracks(
      [{ padIndex: 0, time: stepDur * 2.2, velocity: 0.7 }],
      pattern.tracks,
      project.bpm,
      pattern.length,
      0.5,
      true,
    )
    const note = tracks[0].steps[2]
    expect(note.on).toBe(true)
    expect(note.velocity).toBeCloseTo(0.7, 5)
    expect(note.microTiming).not.toBe(0)
  })
})
