import { describe, expect, it } from 'vitest'
import { complementaryHats, euclidean } from '../src/audio/euclidean'

describe('euclidean', () => {
  it('places the requested number of pulses', () => {
    const pat = euclidean(16, 5)
    expect(pat.filter(Boolean)).toHaveLength(5)
    expect(pat).toHaveLength(16)
  })

  it('builds complementary offbeat hats', () => {
    const kicks = Array.from({ length: 16 }, (_, i) => i === 0 || i === 8)
    const hats = complementaryHats(kicks)
    expect(hats[0]).toBe(false)
    expect(hats[1]).toBe(true)
  })
})
