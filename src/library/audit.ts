import type { AudioLike } from './analyze'
import { estimateBpm, firstTransient, mixMonoLike } from './analyze'
import type { EmotionTag } from '../store/types'

export interface AuditReport {
  duration: number
  channels: number
  sampleRate: number
  peak: number
  rms: number
  dcOffset: number
  leadSilence: number
  trailSilence: number
  clickScore: number
  loopCandidate: boolean
  bpm?: number
  brightness: number
  emotion: EmotionTag[]
  simpleScore: number
  silent: boolean
  clipping: boolean
  needsTrim: boolean
}

function peakRms(data: Float32Array): { peak: number; rms: number; dc: number } {
  let peak = 0
  let sum = 0
  let dc = 0
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i])
    if (a > peak) peak = a
    sum += data[i] * data[i]
    dc += data[i]
  }
  const n = Math.max(1, data.length)
  return { peak, rms: Math.sqrt(sum / n), dc: dc / n }
}

function silenceEdges(data: Float32Array, sampleRate: number, thresh = 0.008): { lead: number; trail: number } {
  let start = 0
  let end = data.length - 1
  while (start < data.length && Math.abs(data[start]) < thresh) start++
  while (end > start && Math.abs(data[end]) < thresh) end--
  return {
    lead: start / sampleRate,
    trail: (data.length - 1 - end) / sampleRate,
  }
}

function clickScore(data: Float32Array): number {
  if (data.length < 8) return 0
  let worst = 0
  for (let i = 1; i < Math.min(64, data.length); i++) {
    worst = Math.max(worst, Math.abs(data[i] - data[i - 1]))
  }
  return worst
}

/** Rough spectral centroid 0–1 using a cheap folded-band energy split. */
export function brightnessOf(buffer: AudioLike): number {
  const data = mixMonoLike(buffer)
  const sr = buffer.sampleRate
  const n = Math.min(data.length, 4096)
  let low = 0
  let high = 0
  for (let i = 1; i < n; i++) {
    const d = Math.abs(data[i] - data[i - 1])
    high += d
    low += Math.abs(data[i])
  }
  const ratio = high / (low + 1e-6)
  return Math.max(0, Math.min(1, ratio * (sr / 44100)))
}

export function auditBuffer(buffer: AudioLike): AuditReport {
  const data = mixMonoLike(buffer)
  const { peak, rms, dc } = peakRms(data)
  const edges = silenceEdges(data, buffer.sampleRate)
  const bright = brightnessOf(buffer)
  const bpm = buffer.duration > 0.8 ? estimateBpm(buffer) : undefined
  const click = clickScore(data)
  const silent = peak < 0.004
  const clipping = peak >= 0.99
  const loopCandidate = buffer.duration > 1.2 && edges.lead < 0.05 && edges.trail < 0.05
  const emotion: EmotionTag[] = []
  if (bright > 0.45) emotion.push('uplift')
  else emotion.push('nocturnal')
  if (rms < 0.12 && bright < 0.35) emotion.push('warm')
  if (firstTransient(buffer) < 0.04 && peak > 0.3) emotion.push('kinetic')
  if (loopCandidate) emotion.push('hypnotic')

  let simpleScore = 0.55
  if (silent || clipping || click > 0.85) simpleScore -= 0.35
  if (bright > 0.25 && bright < 0.8 && peak > 0.1) simpleScore += 0.25
  if (buffer.duration > 4) simpleScore -= 0.15
  simpleScore = Math.max(0, Math.min(1, simpleScore))

  return {
    duration: buffer.duration,
    channels: buffer.numberOfChannels,
    sampleRate: buffer.sampleRate,
    peak,
    rms,
    dcOffset: dc,
    leadSilence: edges.lead,
    trailSilence: edges.trail,
    clickScore: click,
    loopCandidate,
    bpm,
    brightness: bright,
    emotion,
    simpleScore,
    silent,
    clipping,
    needsTrim: edges.lead > 0.04 || edges.trail > 0.08,
  }
}

export function makeAudioLike(
  channels: Float32Array[],
  sampleRate = 44100,
): AudioLike {
  const length = channels[0]?.length ?? 0
  return {
    numberOfChannels: channels.length,
    length,
    sampleRate,
    duration: length / sampleRate,
    getChannelData: (c) => channels[c] ?? channels[0],
  }
}
