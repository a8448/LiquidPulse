import { defaultSlots } from './roster'
import type { PresetGains, VizPreset, VizSettings } from './types'

export const PRESET_GAINS: Record<VizPreset, PresetGains> = {
  chill: { bounce: 0.42, rate: 0.62, react: 0.5, tint: 0.08, particles: 0.35, wobble: 0 },
  dance: { bounce: 1, rate: 1, react: 1, tint: 0.16, particles: 1, wobble: 0 },
  hyper: { bounce: 1.55, rate: 1.42, react: 1.35, tint: 0.28, particles: 1.45, wobble: 0.25 },
  silly: { bounce: 1.85, rate: 1.2, react: 1.65, tint: 0.55, particles: 1.7, wobble: 1 },
}

export function defaultViz(): VizSettings {
  return {
    enabled: true,
    preset: 'dance',
    featuredId: 'ginger',
    slots: defaultSlots(),
    layers: { spectrum: true, waveform: true, particles: true },
    mapping: { kick: 1, snare: 1, bass: 0.85, mid: 0.55, high: 0.4 },
  }
}

export function mergeViz(raw: Partial<VizSettings> | undefined): VizSettings {
  const base = defaultViz()
  if (!raw) return base
  const slots = raw.slots?.length ? raw.slots : base.slots
  return {
    enabled: raw.enabled ?? base.enabled,
    preset: raw.preset ?? base.preset,
    featuredId: raw.featuredId ?? base.featuredId,
    slots,
    layers: { ...base.layers, ...raw.layers },
    mapping: { ...base.mapping, ...raw.mapping },
  }
}
