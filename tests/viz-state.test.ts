import { describe, expect, it } from 'vitest'
import { nextAnim, playbackSpeed } from '../src/viz/state-machine'

describe('viz state machine', () => {
  it('stays idle when stopped and quiet', () => {
    expect(
      nextAnim({
        current: 'idle',
        oneShotDone: true,
        playing: false,
        energy: 0.02,
        kick: 0,
        snare: 0,
        onset: 0,
        reactGain: 1,
        hasJump: true,
        hasReaction: true,
      }),
    ).toBe('idle')
  })

  it('dances when the transport is running', () => {
    expect(
      nextAnim({
        current: 'idle',
        oneShotDone: true,
        playing: true,
        energy: 0.4,
        kick: 0.1,
        snare: 0.1,
        onset: 0,
        reactGain: 1,
        hasJump: true,
        hasReaction: true,
      }),
    ).toBe('dance')
  })

  it('jumps on a strong kick and holds until the one-shot finishes', () => {
    const jump = nextAnim({
      current: 'dance',
      oneShotDone: true,
      playing: true,
      energy: 0.5,
      kick: 0.9,
      snare: 0.1,
      onset: 0,
      reactGain: 1,
      hasJump: true,
      hasReaction: true,
    })
    expect(jump).toBe('jump')
    expect(
      nextAnim({
        current: 'jump',
        oneShotDone: false,
        playing: true,
        energy: 0.5,
        kick: 0.9,
        snare: 0.9,
        onset: 1,
        reactGain: 1,
        hasJump: true,
        hasReaction: true,
      }),
    ).toBe('jump')
  })

  it('reacts to snares when jump is not winning', () => {
    expect(
      nextAnim({
        current: 'dance',
        oneShotDone: true,
        playing: true,
        energy: 0.4,
        kick: 0.1,
        snare: 0.8,
        onset: 0,
        reactGain: 1,
        hasJump: true,
        hasReaction: true,
      }),
    ).toBe('reaction')
  })

  it('scales playback with BPM so dances lock to the grid', () => {
    const slow = playbackSpeed(87, 8, 1, 0.5)
    const fast = playbackSpeed(174, 8, 1, 0.5)
    expect(fast).toBeCloseTo(slow * 2, 5)
  })
})
