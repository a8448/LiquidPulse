import type { AudioLike } from './analyze'
import { channelsOf, mixMonoLike } from './analyze'
import { makeAudioLike } from './audit'

export type EnhancePreset = 'brighter' | 'darker' | 'moreLiquid' | 'funnier'

function cloneChannels(chs: Float32Array[]): Float32Array[] {
  return chs.map((c) => new Float32Array(c))
}

export function normalizeChannels(chs: Float32Array[], target = 0.89): Float32Array[] {
  let peak = 0
  for (const c of chs) {
    for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]))
  }
  if (peak < 1e-8) return cloneChannels(chs)
  const g = target / peak
  return chs.map((c) => {
    const o = new Float32Array(c.length)
    for (let i = 0; i < c.length; i++) o[i] = c[i] * g
    return o
  })
}

export function trimSilenceChannels(chs: Float32Array[], sampleRate: number, thresh = 0.008): Float32Array[] {
  const mono = new Float32Array(chs[0].length)
  for (const c of chs) {
    for (let i = 0; i < c.length; i++) mono[i] += c[i] / chs.length
  }
  let start = 0
  let end = mono.length - 1
  while (start < end && Math.abs(mono[start]) < thresh) start++
  while (end > start && Math.abs(mono[end]) < thresh) end--
  const pad = Math.floor(sampleRate * 0.004)
  start = Math.max(0, start - pad)
  end = Math.min(mono.length - 1, end + pad)
  const len = Math.max(8, end - start + 1)
  return chs.map((c) => c.slice(start, start + len))
}

export function fadeChannels(chs: Float32Array[], sampleRate: number, fadeIn = 0.008, fadeOut = 0.02): Float32Array[] {
  const fi = Math.floor(fadeIn * sampleRate)
  const fo = Math.floor(fadeOut * sampleRate)
  return chs.map((c) => {
    const o = new Float32Array(c)
    for (let i = 0; i < Math.min(fi, o.length); i++) o[i] *= i / fi
    for (let i = 0; i < Math.min(fo, o.length); i++) o[o.length - 1 - i] *= i / fo
    return o
  })
}

export function reverseChannels(chs: Float32Array[]): Float32Array[] {
  return chs.map((c) => {
    const o = new Float32Array(c.length)
    for (let i = 0; i < c.length; i++) o[i] = c[c.length - 1 - i]
    return o
  })
}

export function resampleChannels(chs: Float32Array[], ratio: number): Float32Array[] {
  const r = Math.max(0.25, Math.min(4, ratio))
  return chs.map((c) => {
    const len = Math.max(8, Math.floor(c.length / r))
    const o = new Float32Array(len)
    for (let i = 0; i < len; i++) {
      const x = i * r
      const i0 = Math.floor(x)
      const i1 = Math.min(c.length - 1, i0 + 1)
      const t = x - i0
      o[i] = c[i0] * (1 - t) + c[i1] * t
    }
    return o
  })
}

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

export function applyPreset(chs: Float32Array[], sampleRate: number, preset: EnhancePreset): Float32Array[] {
  if (preset === 'brighter') {
    return normalizeChannels(fadeChannels(onePole(chs, 0.18, 'hp'), sampleRate, 0.004, 0.02))
  }
  if (preset === 'darker') {
    return normalizeChannels(saturate(onePole(chs, 0.08, 'lp'), 0.35))
  }
  if (preset === 'moreLiquid') {
    return normalizeChannels(saturate(onePole(chs, 0.12, 'lp'), 0.22))
  }
  const up = resampleChannels(chs, Math.pow(2, 2 / 12))
  return normalizeChannels(onePole(up, 0.2, 'hp'))
}

export function enhanceLike(
  buffer: AudioLike,
  fn: (chs: Float32Array[], sampleRate: number) => Float32Array[],
): AudioLike {
  const next = fn(channelsOf(buffer), buffer.sampleRate)
  return makeAudioLike(next, buffer.sampleRate)
}

export function copyToAudioBuffer(like: AudioLike): AudioBuffer {
  const ctx = new OfflineAudioContext(like.numberOfChannels, like.length, like.sampleRate)
  const buf = ctx.createBuffer(like.numberOfChannels, like.length, like.sampleRate)
  for (let c = 0; c < like.numberOfChannels; c++) {
    buf.getChannelData(c).set(like.getChannelData(c))
  }
  return buf
}

export function audioBufferToLike(buffer: AudioBuffer): AudioLike {
  return {
    numberOfChannels: buffer.numberOfChannels,
    length: buffer.length,
    sampleRate: buffer.sampleRate,
    duration: buffer.duration,
    getChannelData: (c) => buffer.getChannelData(c),
  }
}

export function processBuffer(
  buffer: AudioBuffer,
  fn: (chs: Float32Array[], sampleRate: number) => Float32Array[],
): AudioBuffer {
  return copyToAudioBuffer(enhanceLike(audioBufferToLike(buffer), fn))
}

export function sliceBuffer(buffer: AudioBuffer, startSec: number, endSec: number, fade = 0.01): AudioBuffer {
  const sr = buffer.sampleRate
  const start = Math.max(0, Math.floor(startSec * sr))
  const end = Math.min(buffer.length, Math.floor(endSec * sr))
  const len = Math.max(8, end - start)
  const chs = channelsOf(audioBufferToLike(buffer)).map((c) => c.slice(start, start + len))
  const faded = fadeChannels(chs, sr, fade, fade)
  return copyToAudioBuffer(makeAudioLike(faded, sr))
}

export function cleanupCapture(buffer: AudioBuffer): AudioBuffer {
  return processBuffer(buffer, (chs, sr) =>
    normalizeChannels(fadeChannels(trimSilenceChannels(chs, sr), sr, 0.006, 0.03)),
  )
}

export { mixMonoLike }
