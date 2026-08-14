import type { CatalogSound, SoundCategory } from '../store/types'

export const CATEGORY_COLOR: Record<SoundCategory, string> = {
  kick: '#2ee6c5',
  snare: '#c084fc',
  hat: '#7dd3fc',
  perc: '#fbbf24',
  bass: '#60a5fa',
  melodic: '#a78bfa',
  vocal: '#fb7185',
  loop: '#34d399',
  fx: '#94a3b8',
  user: '#e2e8f0',
  tone: '#67e8f9',
}

export function hydrateSound(
  partial: Partial<CatalogSound> & Pick<CatalogSound, 'id' | 'name' | 'category'>,
): CatalogSound {
  const tags = partial.tags ?? []
  const emotion = partial.emotion ?? []
  const enhancementHistory = partial.enhancementHistory ?? []
  return {
    color: CATEGORY_COLOR[partial.category] ?? CATEGORY_COLOR.user,
    loop: false,
    pitch: 0,
    reverse: false,
    dark: false,
    bright: false,
    baseId: partial.id,
    variation: 'orig',
    sourceType: 'generated',
    subcategory: partial.category,
    duration: 0,
    peak: 0,
    rms: 0,
    simpleScore: 0.6,
    simpleEligible: true,
    favorite: false,
    createdAt: 0,
    ...partial,
    tags,
    emotion,
    enhancementHistory,
  }
}
