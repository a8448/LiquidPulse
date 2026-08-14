export function mixMonoLike(buffer: AudioLike): Float32Array {
  const len = buffer.length
  const out = new Float32Array(len)
  const n = Math.max(1, buffer.numberOfChannels)
  for (let c = 0; c < n; c++) {
    const ch = buffer.getChannelData(c)
    for (let i = 0; i < len; i++) out[i] += ch[i] / n
  }
  return out
}

export interface AudioLike {
  numberOfChannels: number
  length: number
  sampleRate: number
  duration: number
  getChannelData: (channel: number) => Float32Array
}

export function channelsOf(buffer: AudioLike): Float32Array[] {
  return Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))
}

/** Simple onset-envelope autocorrelation BPM hint (70–180). */
export function estimateBpm(buffer: AudioLike): number | undefined {
  const data = mixMonoLike(buffer)
  const sr = buffer.sampleRate
  const hop = 512
  const win = 1024
  const env: number[] = []
  for (let i = 0; i + win < data.length; i += hop) {
    let sum = 0
    for (let j = 0; j < win; j++) sum += data[i + j] * data[i + j]
    env.push(Math.sqrt(sum / win))
  }
  if (env.length < 8) return undefined

  const minBpm = 70
  const maxBpm = 180
  const minLag = Math.round((60 / maxBpm) * (sr / hop))
  const maxLag = Math.round((60 / minBpm) * (sr / hop))
  let bestLag = minLag
  let best = -Infinity
  for (let lag = minLag; lag <= maxLag && lag < env.length; lag++) {
    let corr = 0
    for (let i = 0; i < env.length - lag; i++) corr += env[i] * env[i + lag]
    if (corr > best) {
      best = corr
      bestLag = lag
    }
  }
  const bpm = 60 / ((bestLag * hop) / sr)
  if (!Number.isFinite(bpm)) return undefined
  return Math.round(clampBpm(bpm))
}

export function firstTransient(buffer: AudioLike, threshold = 0.12): number {
  const data = mixMonoLike(buffer)
  let peak = 0
  for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]))
  const cut = peak * threshold
  for (let i = 0; i < data.length; i++) {
    if (Math.abs(data[i]) >= cut) return i / buffer.sampleRate
  }
  return 0
}

export function detectOnsets(buffer: AudioLike, maxPoints = 24): number[] {
  const data = mixMonoLike(buffer)
  const sr = buffer.sampleRate
  const hop = 256
  const env: number[] = []
  for (let i = 0; i + hop < data.length; i += hop) {
    let sum = 0
    for (let j = 0; j < hop; j++) sum += Math.abs(data[i + j])
    env.push(sum / hop)
  }
  const times: number[] = []
  for (let i = 1; i < env.length - 1; i++) {
    if (env[i] > env[i - 1] * 1.6 && env[i] > env[i + 1] && env[i] > 0.02) {
      times.push((i * hop) / sr)
    }
  }
  if (times.length <= maxPoints) return times
  const step = times.length / maxPoints
  return Array.from({ length: maxPoints }, (_, i) => times[Math.floor(i * step)])
}

function clampBpm(bpm: number): number {
  let v = bpm
  while (v < 70) v *= 2
  while (v > 180) v /= 2
  return v
}
