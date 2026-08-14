import { describe, expect, it } from 'vitest'
import { makeAudioLike } from '../src/library/audit'
import {
  fadeChannels,
  normalizeChannels,
  reverseChannels,
  trimSilenceChannels,
} from '../src/library/enhance'

describe('enhance', () => {
  it('normalizes peak to the target', () => {
    const chs = [new Float32Array([0, 0.2, -0.2, 0])]
    const out = normalizeChannels(chs, 0.89)
    let peak = 0
    for (const s of out[0]) peak = Math.max(peak, Math.abs(s))
    expect(peak).toBeCloseTo(0.89, 5)
  })

  it('trims leading and trailing silence', () => {
    const d = new Float32Array(1000)
    for (let i = 400; i < 600; i++) d[i] = 0.5
    const trimmed = trimSilenceChannels([d], 44100, 0.01)
    expect(trimmed[0].length).toBeLessThan(800)
    expect(trimmed[0].length).toBeGreaterThan(150)
  })

  it('reverses without changing length', () => {
    const d = new Float32Array([0.1, 0.2, 0.3, 0.4])
    const rev = reverseChannels([d])[0]
    expect(rev.length).toBe(4)
    expect(rev[0]).toBeCloseTo(0.4)
    expect(rev[3]).toBeCloseTo(0.1)
  })

  it('fades start and end toward zero', () => {
    const d = new Float32Array(441)
    d.fill(1)
    const faded = fadeChannels([d], 44100, 0.005, 0.005)[0]
    expect(faded[0]).toBeCloseTo(0, 5)
    expect(faded[faded.length - 1]).toBeCloseTo(0, 5)
    expect(faded[220]).toBeGreaterThan(0.9)
    makeAudioLike([faded])
  })
})
