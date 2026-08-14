import { describe, expect, it } from 'vitest'
import {
  secondsPerStep,
  swingDelay,
  stepAudioOffset,
  collectPatternEvents,
  ratchetTimes,
} from '../src/audio/scheduler'
import { createDefaultProject, currentPattern } from '../src/store/defaults'

describe('scheduler', () => {
  it('computes 16th-note duration at 174 BPM', () => {
    const d = secondsPerStep(174)
    expect(d).toBeCloseTo(60 / 174 / 4, 8)
  })

  it('delays only odd 16ths for swing', () => {
    const stepDur = secondsPerStep(174)
    expect(swingDelay(0, stepDur, 1)).toBe(0)
    expect(swingDelay(1, stepDur, 1)).toBeCloseTo(stepDur / 3, 8)
    expect(swingDelay(1, stepDur, 0)).toBe(0)
  })

  it('keeps micro-timing from inverting step order', () => {
    const stepDur = 0.1
    const early = stepAudioOffset(0, stepDur, 0, -1, 0, () => 0)
    const late = stepAudioOffset(1, stepDur, 0, 1, 0, () => 0)
    expect(0 + early).toBeLessThan(stepDur + late)
    expect(Math.abs(early)).toBeLessThan(stepDur * 0.5)
  })

  it('collects default pattern events in time order', () => {
    const project = createDefaultProject()
    const pattern = currentPattern(project)
    const events = collectPatternEvents(pattern, 174, 0.4, 0, 1, () => 0.99)
    expect(events.length).toBeGreaterThan(8)
    for (let i = 1; i < events.length; i++) {
      expect(events[i].time).toBeGreaterThanOrEqual(events[i - 1].time)
    }
  })

  it('spreads ratchets inside a step', () => {
    const times = ratchetTimes(1, 4, 0.2)
    expect(times).toHaveLength(4)
    expect(times[0]).toBe(1)
    expect(times[3]).toBeLessThan(1.2)
  })
})
