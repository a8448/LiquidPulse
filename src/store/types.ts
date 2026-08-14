import type { VizSettings } from '../viz/types'

export type AppMode = 'simple' | 'deep' | 'toddler'
export type GrooveId =
  | 'straight'
  | 'liquid-shuffle'
  | 'half-time'
  | 'broken-beat'
  | 'sixteenth-swing'
  | 'humanize'

export type SoundCategory =
  | 'kick'
  | 'snare'
  | 'hat'
  | 'perc'
  | 'bass'
  | 'melodic'
  | 'vocal'
  | 'loop'
  | 'fx'
  | 'user'
  | 'tone'

export type SourceType = 'generated' | 'import' | 'recording' | 'snippet'
export type EmotionTag = 'uplift' | 'nocturnal' | 'warm' | 'kinetic' | 'hypnotic'

export interface EnhanceStep {
  fx: string
  params: Record<string, number>
}

export interface StepNote {
  on: boolean
  velocity: number
  probability: number
  microTiming: number
  ratchet: number
  ghost: boolean
}

export interface Track {
  id: string
  padIndex: number
  name: string
  color: string
  muted: boolean
  solo: boolean
  volume: number
  pan: number
  filterHp: number
  filterLp: number
  reverbSend: number
  delaySend: number
  drive: number
  bitcrush: number
  pitch: number
  reverse: boolean
  attack: number
  decay: number
  sampleStart: number
  sampleEnd: number
  steps: StepNote[]
}

export interface Pattern {
  id: string
  name: string
  length: 16 | 32 | 64
  tracks: Track[]
}

export interface ArrangementClip {
  id: string
  patternId: string
  startBar: number
  lengthBars: number
}

export interface CatalogSound {
  id: string
  name: string
  category: SoundCategory
  color: string
  loop: boolean
  tags: string[]
  pitch: number
  reverse: boolean
  dark: boolean
  bright: boolean
  baseId: string
  variation: string
  userSampleId?: string
  sourceType: SourceType
  subcategory: string
  emotion: EmotionTag[]
  bpm?: number
  key?: string
  duration: number
  peak: number
  rms: number
  simpleScore: number
  simpleEligible: boolean
  parentId?: string
  enhancementHistory: EnhanceStep[]
  favorite: boolean
  createdAt: number
}

export interface UserSampleMeta {
  id: string
  name: string
  createdAt: number
  duration: number
  bpmHint?: number
  transient?: number
  category?: SoundCategory
  sourceType?: SourceType
  peak?: number
  rms?: number
}

export interface Project {
  id: string
  name: string
  version: 1
  bpm: number
  swing: number
  quantizeOn: boolean
  quantizeStrength: number
  humanize: number
  mode: AppMode
  highContrast: boolean
  reducedMotion: boolean
  emotion: number
  grooveId: GrooveId
  currentPatternId: string
  chain: string[]
  chainEnabled: boolean
  arrangement: ArrangementClip[]
  arrangementEnabled: boolean
  kitId: string
  padSoundIds: string[]
  patterns: Pattern[]
  helpSeen: string[]
  userSounds: CatalogSound[]
  viz: VizSettings
}

export interface PerformanceHit {
  padIndex: number
  time: number
  velocity: number
}

export interface ScheduledEvent {
  time: number
  padIndex: number
  velocity: number
  trackId: string
  ghost: boolean
}

export function emptyStep(): StepNote {
  return {
    on: false,
    velocity: 0.9,
    probability: 1,
    microTiming: 0,
    ratchet: 1,
    ghost: false,
  }
}

export function makeSteps(length: number): StepNote[] {
  return Array.from({ length }, () => emptyStep())
}
