export type CharacterType = 'cat' | 'anime' | 'fun'
export type AnimName = 'idle' | 'dance' | 'jump' | 'reaction'
export type VizPreset = 'chill' | 'dance' | 'hyper' | 'silly'

/** Horizontal strip or uniform grid cut from a real spritesheet. */
export interface AnimClip {
  src: string
  layout: 'strip' | 'grid' | 'still'
  frameW: number
  frameH: number
  /** Strip: frame count. Omit to use texture.width / frameW. */
  count?: number
  /** Grid columns (required for layout: grid). */
  cols?: number
  /** Grid frame indices in row-major order. */
  frames?: number[]
  loop: boolean
}

export interface CharacterDef {
  id: string
  name: string
  type: CharacterType
  thumb: string
  /** Base on-stage scale before mode/preset multipliers. */
  scale: number
  animations: Partial<Record<AnimName, AnimClip>>
  reactivityBindings: {
    bounce: 'kick' | 'beat' | 'energy'
    rate: 'energy' | 'bpm'
    reaction: 'snare' | 'kick' | 'onset'
  }
}

export interface VizSlot {
  id: string
  visible: boolean
  scale: number
  /** Normalized stage position, 0–1. */
  x: number
  y: number
  z: number
}

export interface VizLayers {
  spectrum: boolean
  waveform: boolean
  particles: boolean
}

export interface VizMapping {
  kick: number
  snare: number
  bass: number
  mid: number
  high: number
}

export interface VizSettings {
  enabled: boolean
  preset: VizPreset
  featuredId: string
  slots: VizSlot[]
  layers: VizLayers
  mapping: VizMapping
}

export interface BeatFrame {
  step: number
  playing: boolean
  bpm: number
  energy: number
  bass: number
  mid: number
  high: number
  kick: number
  snare: number
  onset: number
  beat: number
  sixteenth: number
  lastPad: number
  lastPadVel: number
}

export interface PresetGains {
  bounce: number
  rate: number
  react: number
  tint: number
  particles: number
  wobble: number
}
