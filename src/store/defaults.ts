import { defaultViz } from '../viz/defaults'
import { emptyStep, makeSteps, type Pattern, type Project, type Track } from './types'
import { defaultPadSoundIds } from '../library/catalog'
import { CATEGORY_COLOR } from '../library/catalog'

const PAD_NAMES = [
  'Sub Kick',
  'Punch Kick',
  'Snare',
  'Clap',
  'Closed Hat',
  'Open Hat',
  'Ride',
  'Shaker',
  'Rim',
  'Glitch',
  'Liquid Bass',
  'Reese',
  'Vocal',
  'Air Pad',
  'Dust Loop',
  'Tape FX',
]

const PAD_COLORS = [
  CATEGORY_COLOR.kick,
  CATEGORY_COLOR.kick,
  CATEGORY_COLOR.snare,
  CATEGORY_COLOR.snare,
  CATEGORY_COLOR.hat,
  CATEGORY_COLOR.hat,
  CATEGORY_COLOR.hat,
  CATEGORY_COLOR.perc,
  CATEGORY_COLOR.perc,
  CATEGORY_COLOR.perc,
  CATEGORY_COLOR.bass,
  CATEGORY_COLOR.bass,
  CATEGORY_COLOR.vocal,
  CATEGORY_COLOR.melodic,
  CATEGORY_COLOR.loop,
  CATEGORY_COLOR.fx,
]

function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

function makeTrack(padIndex: number, length: number): Track {
  return {
    id: uid('tr'),
    padIndex,
    name: PAD_NAMES[padIndex],
    color: PAD_COLORS[padIndex],
    muted: false,
    solo: false,
    volume: padIndex === 14 ? 0.35 : 0.82,
    pan: 0,
    filterHp: 0,
    filterLp: 1,
    reverbSend: padIndex === 13 || padIndex === 12 ? 0.28 : 0.04,
    delaySend: padIndex === 12 ? 0.12 : 0,
    drive: padIndex <= 1 ? 0.15 : 0.05,
    bitcrush: 0,
    pitch: 0,
    reverse: false,
    attack: 0,
    decay: 1,
    sampleStart: 0,
    sampleEnd: 1,
    steps: makeSteps(length),
  }
}

function makePattern(name: string, length: 16 | 32 | 64): Pattern {
  return {
    id: uid('pat'),
    name,
    length,
    tracks: Array.from({ length: 16 }, (_, i) => makeTrack(i, length)),
  }
}

function on(track: Track, steps: number[], velocity = 0.9) {
  for (const s of steps) {
    if (s >= 0 && s < track.steps.length) {
      track.steps[s] = { ...emptyStep(), on: true, velocity }
    }
  }
}

export function createDefaultProject(): Project {
  const names = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
  const patterns = names.map((n) => makePattern(n, 16))
  const a = patterns[0]
  on(a.tracks[0], [0, 6, 10], 1)
  on(a.tracks[2], [4, 12], 0.92)
  on(a.tracks[4], [0, 2, 4, 6, 8, 10, 12, 14], 0.55)
  a.tracks[4].steps[2].velocity = 0.35
  a.tracks[4].steps[6].velocity = 0.3
  a.tracks[4].steps[10].ghost = true
  on(a.tracks[7], [3, 7, 11, 15], 0.45)
  on(a.tracks[10], [0, 8], 0.8)
  on(a.tracks[13], [0], 0.6)

  return {
    id: uid('proj'),
    name: 'Liquid Session',
    version: 1,
    bpm: 174,
    swing: 0.42,
    quantizeOn: true,
    quantizeStrength: 0.85,
    humanize: 0.08,
    mode: 'simple',
    highContrast: false,
    reducedMotion: false,
    emotion: 0.35,
    grooveId: 'liquid-shuffle',
    currentPatternId: a.id,
    chain: patterns.map((p) => p.id),
    chainEnabled: false,
    arrangement: [
      { id: uid('clip'), patternId: a.id, startBar: 0, lengthBars: 4 },
    ],
    arrangementEnabled: false,
    kitId: 'liquid-pulse',
    padSoundIds: defaultPadSoundIds(),
    patterns,
    helpSeen: [],
    userSounds: [],
    viz: defaultViz(),
  }
}

export function currentPattern(project: Project): Pattern {
  return project.patterns.find((p) => p.id === project.currentPatternId) ?? project.patterns[0]
}

export function resizePattern(pattern: Pattern, length: 16 | 32 | 64): Pattern {
  return {
    ...pattern,
    length,
    tracks: pattern.tracks.map((t) => ({
      ...t,
      steps: Array.from({ length }, (_, i) => t.steps[i] ?? emptyStep()),
    })),
  }
}
