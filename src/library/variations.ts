import type { KitBuffers } from '../audio/synth-kit'
import { playbackRateFromSemitones } from '../audio/synth-kit'
import { audioBufferToLike, copyToAudioBuffer, enhanceLike } from './enhance'
import {
  fadeChannels,
  normalizeChannels,
  resampleChannels,
  reverseChannels,
} from './enhance'
import { VARIATION_IDS } from './catalog'

function onePole(chs: Float32Array[], coeff: number, mode: 'lp' | 'hp'): Float32Array[] {
  return chs.map((c) => {
    const o = new Float32Array(c.length)
    let y = 0
    for (let i = 0; i < c.length; i++) {
      y = y + coeff * (c[i] - y)
      o[i] = mode === 'lp' ? y : c[i] - y
    }
    return o
  })
}

function saturate(chs: Float32Array[], amount: number): Float32Array[] {
  const k = 1 + amount * 6
  return chs.map((c) => {
    const o = new Float32Array(c.length)
    for (let i = 0; i < c.length; i++) o[i] = Math.tanh(c[i] * k) / Math.tanh(k)
    return o
  })
}

export async function bakeVariations(kit: KitBuffers): Promise<KitBuffers> {
  const out: KitBuffers = {}
  for (const [baseId, raw] of Object.entries(kit)) {
    const orig = copyToAudioBuffer(
      enhanceLike(audioBufferToLike(raw), (chs, sr) =>
        normalizeChannels(fadeChannels(chs, sr, 0.002, 0.012)),
      ),
    )
    out[baseId] = orig
    for (const variation of VARIATION_IDS) {
      if (variation === 'orig') continue
      const id = `${baseId}-${variation}`
      out[id] = copyToAudioBuffer(
        enhanceLike(audioBufferToLike(orig), (chs) => {
          if (variation === 'bright') return normalizeChannels(onePole(chs, 0.16, 'hp'))
          if (variation === 'dark') return normalizeChannels(saturate(onePole(chs, 0.09, 'lp'), 0.32))
          if (variation === 'rev') return reverseChannels(chs)
          if (variation === 'down') return resampleChannels(chs, playbackRateFromSemitones(-5))
          return resampleChannels(chs, playbackRateFromSemitones(7))
        }),
      )
    }
  }
  return out
}
