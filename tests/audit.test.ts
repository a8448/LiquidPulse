import { describe, expect, it } from 'vitest'
import { auditBuffer, makeAudioLike } from '../src/library/audit'

function sine(n: number, amp = 0.5) {
  const d = new Float32Array(n)
  for (let i = 0; i < n; i++) d[i] = Math.sin((i / n) * Math.PI * 8) * amp
  return d
}

describe('audit', () => {
  it('measures peak and flags silence', () => {
    const loud = auditBuffer(makeAudioLike([sine(2048, 0.8)]))
    expect(loud.peak).toBeGreaterThan(0.7)
    expect(loud.silent).toBe(false)
    const quiet = auditBuffer(makeAudioLike([new Float32Array(2048)]))
    expect(quiet.silent).toBe(true)
    expect(quiet.simpleScore).toBeLessThan(0.4)
  })

  it('detects leading silence that needs trim', () => {
    const d = new Float32Array(4410)
    for (let i = 2205; i < d.length; i++) d[i] = 0.4
    const report = auditBuffer(makeAudioLike([d], 44100))
    expect(report.leadSilence).toBeGreaterThan(0.04)
    expect(report.needsTrim).toBe(true)
  })
})
