import type { CatalogSound, Pattern, Track } from '../store/types'
import { emptyStep } from '../store/types'
import { complementaryHats, euclidean } from '../audio/euclidean'

export function applyLiquidFlow(pattern: Pattern): Pattern {
  const tracks = pattern.tracks.map((t) => ({
    ...t,
    steps: t.steps.map((s) => ({ ...s })),
  }))

  const kick = tracks.find((t) => t.padIndex === 0)
  const hats = tracks.find((t) => t.padIndex === 4)
  const perc = tracks.find((t) => t.padIndex === 7)
  const snare = tracks.find((t) => t.padIndex === 2)

  if (kick && hats) {
    const kicks = kick.steps.map((s) => s.on)
    const hatCount = hats.steps.filter((s) => s.on).length
    if (hatCount < pattern.length / 4) {
      complementaryHats(kicks).forEach((on, i) => {
        if (on && !hats.steps[i].on) {
          hats.steps[i] = { ...emptyStep(), on: true, velocity: 0.4, ghost: i % 4 === 3 }
        }
      })
    }
  }

  if (perc) {
    const filled = perc.steps.filter((s) => s.on).length
    if (filled < 3) {
      euclidean(pattern.length, 5, 2).forEach((on, i) => {
        if (on) perc.steps[i] = { ...emptyStep(), on: true, velocity: 0.42 }
      })
    }
  }

  if (snare) {
    const snares = snare.steps.filter((s) => s.on).length
    if (snares === 0) {
      snare.steps[4] = { ...emptyStep(), on: true, velocity: 0.9 }
      snare.steps[12] = { ...emptyStep(), on: true, velocity: 0.88 }
    }
  }

  return { ...pattern, tracks }
}

export function randomizeWithConstraints(track: Track): Track {
  const next = { ...track, steps: track.steps.map((s) => ({ ...s })) }
  const density = track.padIndex <= 1 ? 0.18 : track.padIndex <= 3 ? 0.14 : 0.35
  for (let i = 0; i < next.steps.length; i++) {
    const keepDownbeat = i % 4 === 0 && track.padIndex === 0
    if (keepDownbeat) {
      next.steps[i] = { ...emptyStep(), on: true, velocity: 1 }
      continue
    }
    if (Math.random() < density) {
      next.steps[i] = {
        ...emptyStep(),
        on: true,
        velocity: 0.4 + Math.random() * 0.5,
        probability: 0.75 + Math.random() * 0.25,
      }
    } else {
      next.steps[i] = emptyStep()
    }
  }
  return next
}

export function complementaryPad(currentId: string, catalog: CatalogSound[]): CatalogSound | undefined {
  const cur = catalog.find((s) => s.id === currentId)
  if (!cur) return catalog[0]
  const prefer: Record<string, string[]> = {
    kick: ['snare', 'hat'],
    snare: ['perc', 'hat'],
    hat: ['perc', 'kick'],
    perc: ['hat', 'fx'],
    bass: ['melodic', 'kick'],
    melodic: ['vocal', 'bass'],
    vocal: ['melodic', 'fx'],
    loop: ['perc', 'fx'],
    fx: ['loop', 'perc'],
    user: ['perc', 'fx'],
    tone: ['melodic', 'bass'],
  }
  const cats = prefer[cur.category] ?? ['perc']
  return catalog.find((s) => cats.includes(s.category) && s.variation === 'orig') ?? catalog[0]
}
