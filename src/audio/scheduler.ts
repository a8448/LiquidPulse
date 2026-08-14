import type { GrooveId, Pattern, ScheduledEvent, StepNote, Track } from '../store/types'

export const LOOKAHEAD = 0.12
export const SCHEDULE_INTERVAL_MS = 25

export function secondsPerStep(bpm: number): number {
  return 60 / bpm / 4
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Off-beat 16ths delay toward a triplet. swing 1 ≈ 66% 8th-note shuffle. */
export function swingDelay(stepIndex: number, stepDur: number, swing: number): number {
  if (swing <= 0 || stepIndex % 2 === 0) return 0
  return clamp(swing, 0, 1) * stepDur * (1 / 3)
}

export function microDelay(microTiming: number, stepDur: number): number {
  return clamp(microTiming, -1, 1) * stepDur * 0.45
}

export function stepAudioOffset(
  stepIndex: number,
  stepDur: number,
  swing: number,
  microTiming: number,
  humanize = 0,
  rng: () => number = Math.random,
): number {
  const jitter = humanize > 0 ? (rng() * 2 - 1) * humanize * stepDur * 0.2 : 0
  return swingDelay(stepIndex, stepDur, swing) + microDelay(microTiming, stepDur) + jitter
}

export function patternDuration(bpm: number, length: number): number {
  return secondsPerStep(bpm) * length
}

export function shouldPlayNote(note: StepNote, rng: () => number = Math.random): boolean {
  if (!note.on) return false
  if (note.probability >= 1) return true
  return rng() < note.probability
}

export function ratchetTimes(
  start: number,
  ratchet: number,
  stepDur: number,
): number[] {
  const count = Math.max(1, Math.min(8, Math.round(ratchet)))
  if (count === 1) return [start]
  const span = stepDur * 0.92
  const gap = span / count
  return Array.from({ length: count }, (_, i) => start + i * gap)
}

export function collectPatternEvents(
  pattern: Pattern,
  bpm: number,
  swing: number,
  humanize: number,
  cycles = 1,
  rng: () => number = Math.random,
): ScheduledEvent[] {
  const stepDur = secondsPerStep(bpm)
  const events: ScheduledEvent[] = []
  const solos = pattern.tracks.filter((t) => t.solo)
  const soloOn = solos.length > 0

  for (let cycle = 0; cycle < cycles; cycle++) {
    const cycleStart = cycle * pattern.length * stepDur
    for (let step = 0; step < pattern.length; step++) {
      for (const track of pattern.tracks) {
        if (track.muted) continue
        if (soloOn && !track.solo) continue
        const note = track.steps[step]
        if (!note || !shouldPlayNote(note, rng)) continue
        const offset = stepAudioOffset(step, stepDur, swing, note.microTiming, humanize, rng)
        const start = cycleStart + step * stepDur + offset
        const vel = note.ghost ? note.velocity * 0.45 : note.velocity
        for (const time of ratchetTimes(start, note.ratchet, stepDur)) {
          events.push({
            time,
            padIndex: track.padIndex,
            velocity: vel,
            trackId: track.id,
            ghost: note.ghost,
          })
        }
      }
    }
  }
  return events.sort((a, b) => a.time - b.time)
}

export function nextPatternId(
  currentId: string,
  chain: string[],
  chainEnabled: boolean,
  allIds: string[],
): string {
  if (chainEnabled && chain.length > 0) {
    const i = chain.indexOf(currentId)
    if (i >= 0) return chain[(i + 1) % chain.length]
    return chain[0]
  }
  const i = allIds.indexOf(currentId)
  return allIds[(i + 1) % allIds.length]
}

export const GROOVE_MICRO: Record<GrooveId, number[]> = {
  straight: Array(16).fill(0),
  'liquid-shuffle': [0, 0.12, -0.04, 0.18, 0, 0.1, -0.06, 0.16, 0, 0.14, -0.03, 0.2, 0, 0.08, -0.05, 0.15],
  'half-time': [0, -0.08, 0.04, -0.1, 0.12, -0.06, 0.02, -0.12, 0, -0.08, 0.05, -0.1, 0.18, -0.04, 0.03, -0.09],
  'broken-beat': [0, 0.22, -0.16, 0.08, -0.2, 0.18, 0.04, -0.14, 0.1, 0.24, -0.18, 0.06, -0.12, 0.2, -0.08, 0.14],
  'sixteenth-swing': Array.from({ length: 16 }, (_, i) => (i % 2 === 1 ? 0.35 : 0)),
  humanize: [0.02, -0.03, 0.04, -0.02, 0.01, 0.05, -0.04, 0.03, -0.01, 0.04, -0.03, 0.02, 0.05, -0.02, 0.03, -0.04],
}

export const GROOVE_SWING: Record<GrooveId, number> = {
  straight: 0,
  'liquid-shuffle': 0.56,
  'half-time': 0.22,
  'broken-beat': 0.18,
  'sixteenth-swing': 0.62,
  humanize: 0.12,
}

export function applyGrooveToTrack(track: Track, grooveId: GrooveId): Track {
  const micro = GROOVE_MICRO[grooveId]
  return {
    ...track,
    steps: track.steps.map((step, i) => ({
      ...step,
      microTiming: step.on ? micro[i % 16] : step.microTiming,
    })),
  }
}

export function applyGrooveToPattern(pattern: Pattern, grooveId: GrooveId): Pattern {
  return {
    ...pattern,
    tracks: pattern.tracks.map((t) => applyGrooveToTrack(t, grooveId)),
  }
}
