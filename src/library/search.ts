import type { CatalogSound, EmotionTag, SourceType } from '../store/types'

export function similarSounds(id: string, catalog: CatalogSound[]): CatalogSound[] {
  const src = catalog.find((s) => s.id === id)
  if (!src) return []
  return catalog
    .filter((s) => s.id !== id)
    .map((s) => ({ s, score: similarity(src, s) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((x) => x.s)
}

function similarity(a: CatalogSound, b: CatalogSound): number {
  let n = 0
  if (a.category === b.category) n += 3
  if (a.baseId === b.baseId) n += 4
  if (a.sourceType === b.sourceType) n += 1
  n += a.emotion.filter((e) => b.emotion.includes(e)).length
  n += a.tags.filter((t) => b.tags.includes(t)).length * 0.3
  return n
}

export interface LibraryFilter {
  query: string
  category: string
  emotion: EmotionTag | 'all'
  source: SourceType | 'all'
  quick: 'all' | 'favorites' | 'recent' | 'recordings' | 'clips'
}

export function filterCatalog(catalog: CatalogSound[], f: LibraryFilter): CatalogSound[] {
  const q = f.query.trim().toLowerCase()
  return catalog.filter((s) => {
    const matchQ =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q)) ||
      s.emotion.some((e) => e.includes(q)) ||
      s.category.includes(q)
    const matchC = f.category === 'all' || s.category === f.category
    const matchE = f.emotion === 'all' || s.emotion.includes(f.emotion)
    const matchS = f.source === 'all' || s.sourceType === f.source
    const matchQuick =
      f.quick === 'all' ||
      (f.quick === 'favorites' && s.favorite) ||
      (f.quick === 'recordings' && s.sourceType === 'recording') ||
      (f.quick === 'clips' && s.sourceType === 'snippet') ||
      (f.quick === 'recent' && s.sourceType !== 'generated')
    return matchQ && matchC && matchE && matchS && matchQuick
  })
}
