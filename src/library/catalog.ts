import type {
  AppMode,
  CatalogSound,
  EmotionTag,
  SoundCategory,
} from '../store/types'
import { CATEGORY_COLOR, hydrateSound } from './hydrate'

export { CATEGORY_COLOR, hydrateSound }

export const HARSH_VARIATIONS = new Set(['dark', 'rev'])
export const HARSH_BASES = new Set(['base-9', 'base-15'])

interface BaseDef {
  name: string
  category: SoundCategory
  loop: boolean
  tags: string[]
  emotion: EmotionTag[]
  simpleEligible: boolean
  subcategory: string
}

export const BASES: BaseDef[] = [
  { name: 'Sub Kick', category: 'kick', loop: false, tags: ['808', 'sub', 'liquid'], emotion: ['warm', 'kinetic'], simpleEligible: true, subcategory: 'sub' },
  { name: 'Punch Kick', category: 'kick', loop: false, tags: ['punch', 'dnb'], emotion: ['kinetic'], simpleEligible: true, subcategory: 'punch' },
  { name: 'Liquid Snare', category: 'snare', loop: false, tags: ['snare', 'liquid'], emotion: ['kinetic'], simpleEligible: true, subcategory: 'snare' },
  { name: 'Soft Clap', category: 'snare', loop: false, tags: ['clap'], emotion: ['uplift'], simpleEligible: true, subcategory: 'clap' },
  { name: 'Closed Hat', category: 'hat', loop: false, tags: ['hat', 'tick'], emotion: ['kinetic'], simpleEligible: true, subcategory: 'closed' },
  { name: 'Open Hat', category: 'hat', loop: false, tags: ['hat', 'open'], emotion: ['uplift'], simpleEligible: true, subcategory: 'open' },
  { name: 'Ride Shimmer', category: 'hat', loop: false, tags: ['ride'], emotion: ['hypnotic'], simpleEligible: true, subcategory: 'ride' },
  { name: 'Shaker', category: 'perc', loop: false, tags: ['shaker', 'organic'], emotion: ['warm'], simpleEligible: true, subcategory: 'organic' },
  { name: 'Rim Click', category: 'perc', loop: false, tags: ['rim'], emotion: ['kinetic'], simpleEligible: true, subcategory: 'rim' },
  { name: 'Glitch Tick', category: 'perc', loop: false, tags: ['glitch'], emotion: ['nocturnal'], simpleEligible: false, subcategory: 'glitch' },
  { name: 'Liquid Bass', category: 'bass', loop: false, tags: ['bass', 'liquid'], emotion: ['warm', 'nocturnal'], simpleEligible: true, subcategory: 'liquid' },
  { name: 'Reese Stab', category: 'bass', loop: false, tags: ['reese', 'dnb'], emotion: ['nocturnal'], simpleEligible: true, subcategory: 'reese' },
  { name: 'Vocal Chop', category: 'vocal', loop: false, tags: ['vocal', 'chop'], emotion: ['uplift'], simpleEligible: true, subcategory: 'chop' },
  { name: 'Air Pad', category: 'melodic', loop: true, tags: ['pad', 'atmos'], emotion: ['hypnotic', 'warm'], simpleEligible: true, subcategory: 'pad' },
  { name: 'Dust Loop', category: 'loop', loop: true, tags: ['lofi', 'vinyl'], emotion: ['warm'], simpleEligible: true, subcategory: 'lofi' },
  { name: 'Tape Stop FX', category: 'fx', loop: false, tags: ['fx', 'tape'], emotion: ['nocturnal'], simpleEligible: false, subcategory: 'tape' },
  { name: 'Rolling Break', category: 'loop', loop: true, tags: ['break', 'dnb', 'liquid'], emotion: ['kinetic', 'hypnotic'], simpleEligible: true, subcategory: 'break' },
  { name: 'Deep Sub', category: 'bass', loop: false, tags: ['sub', 'tone'], emotion: ['warm'], simpleEligible: true, subcategory: 'sub' },
  { name: 'Key Arp', category: 'melodic', loop: false, tags: ['arp', 'keys'], emotion: ['uplift'], simpleEligible: true, subcategory: 'arp' },
  { name: 'Pure Tone', category: 'tone', loop: false, tags: ['sine', 'tone'], emotion: ['warm'], simpleEligible: true, subcategory: 'sine' },
]

export const VARIATION_IDS = ['orig', 'bright', 'dark', 'rev', 'down', 'up'] as const
export type VariationId = (typeof VARIATION_IDS)[number]

function variationLabel(v: VariationId): string {
  const map: Record<VariationId, string> = {
    orig: '',
    bright: 'Air',
    dark: 'Dark',
    rev: 'Rev',
    down: '↓5',
    up: '↑7',
  }
  return map[v]
}

export function generatedCatalog(): CatalogSound[] {
  const out: CatalogSound[] = []
  BASES.forEach((b, i) => {
    const baseId = `base-${i}`
    for (const variation of VARIATION_IDS) {
      const id = variation === 'orig' ? baseId : `${baseId}-${variation}`
      const simple =
        b.simpleEligible &&
        (variation === 'orig' || variation === 'bright') &&
        !HARSH_BASES.has(baseId)
      out.push(
        hydrateSound({
          id,
          baseId,
          name: variation === 'orig' ? b.name : `${b.name} ${variationLabel(variation)}`.trim(),
          category: b.category,
          color: CATEGORY_COLOR[b.category],
          loop: b.loop && variation !== 'rev',
          tags: [...b.tags, variation],
          pitch: 0,
          reverse: variation === 'rev',
          dark: variation === 'dark',
          bright: variation === 'bright',
          variation,
          sourceType: 'generated',
          subcategory: b.subcategory,
          emotion: b.emotion,
          simpleEligible: simple,
          simpleScore: simple ? 0.85 : 0.35,
          duration: b.loop ? 2 : 0.6,
        }),
      )
    }
  })
  return out
}

export function buildCatalog(userSounds: CatalogSound[] = []): CatalogSound[] {
  return [...generatedCatalog(), ...userSounds.map((s) => hydrateSound(s))]
}

export function simpleEligibleSounds(catalog: CatalogSound[], mode: AppMode): CatalogSound[] {
  if (mode === 'deep') return catalog
  return catalog.filter(
    (s) =>
      s.simpleEligible &&
      (s.variation === 'orig' || s.variation === 'bright') &&
      !HARSH_VARIATIONS.has(s.variation) &&
      s.category !== 'fx',
  )
}

export function soundsForCategory(catalog: CatalogSound[], category: SoundCategory, mode: AppMode): CatalogSound[] {
  return simpleEligibleSounds(catalog, mode).filter((s) => s.category === category || (category === 'user' && s.sourceType !== 'generated'))
}

export function defaultPadSoundIds(): string[] {
  return BASES.slice(0, 16).map((_, i) => `base-${i}`)
}
