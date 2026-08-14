import * as Tone from 'tone'

export interface TrackChain {
  input: Tone.Gain
  hp: Tone.Filter
  lp: Tone.Filter
  drive: Tone.Distortion
  crush: Tone.BitCrusher
  panner: Tone.Panner
  volume: Tone.Gain
  reverbSend: Tone.Gain
  delaySend: Tone.Gain
}

export interface MasterChain {
  bus: Tone.Gain
  reverb: Tone.Reverb
  delay: Tone.FeedbackDelay
  glue: Tone.Compressor
  limiter: Tone.Limiter
  analyser: Tone.Analyser
}

export function createMasterChain(): MasterChain {
  const bus = new Tone.Gain(0.9)
  const reverb = new Tone.Reverb({ decay: 3.2, preDelay: 0.02, wet: 1 })
  const delay = new Tone.FeedbackDelay({ delayTime: '8n', feedback: 0.28, wet: 1 })
  const glue = new Tone.Compressor({ threshold: -16, ratio: 2.4, attack: 0.02, release: 0.18 })
  const limiter = new Tone.Limiter(-1.2)
  const analyser = new Tone.Analyser('fft', 64)
  const reverbGain = new Tone.Gain(1)
  const delayGain = new Tone.Gain(0.85)

  reverb.connect(reverbGain)
  delay.connect(delayGain)
  reverbGain.connect(bus)
  delayGain.connect(bus)
  bus.connect(glue)
  glue.connect(limiter)
  limiter.connect(analyser)
  limiter.toDestination()

  return { bus, reverb, delay, glue, limiter, analyser }
}

export function createTrackChain(master: MasterChain): TrackChain {
  const input = new Tone.Gain(1)
  const hp = new Tone.Filter(20, 'highpass')
  const lp = new Tone.Filter(18000, 'lowpass')
  const drive = new Tone.Distortion(0.05)
  const crush = new Tone.BitCrusher(16)
  const panner = new Tone.Panner(0)
  const volume = new Tone.Gain(0.85)
  const reverbSend = new Tone.Gain(0)
  const delaySend = new Tone.Gain(0)

  crush.wet.value = 0
  drive.wet.value = 0.2
  input.connect(hp)
  hp.connect(lp)
  lp.connect(drive)
  drive.connect(crush)
  crush.connect(panner)
  panner.connect(volume)
  volume.connect(master.bus)
  volume.connect(reverbSend)
  volume.connect(delaySend)
  reverbSend.connect(master.reverb)
  delaySend.connect(master.delay)

  return { input, hp, lp, drive, crush, panner, volume, reverbSend, delaySend }
}

export function applyTrackFx(
  chain: TrackChain,
  params: {
    volume: number
    pan: number
    filterHp: number
    filterLp: number
    reverbSend: number
    delaySend: number
    drive: number
    bitcrush: number
  },
  emotion = 0,
): void {
  const hpHz = 20 + params.filterHp * 800 + emotion * 40
  const lpHz = params.filterLp * 18000 + 400
  const open = emotion * 6000
  chain.volume.gain.value = params.volume
  chain.panner.pan.value = params.pan
  chain.hp.frequency.value = hpHz
  chain.lp.frequency.value = Math.min(18000, lpHz + open)
  chain.reverbSend.gain.value = params.reverbSend + emotion * 0.22
  chain.delaySend.gain.value = params.delaySend + emotion * 0.08
  chain.drive.distortion = Math.min(1, params.drive + emotion * 0.15)
  chain.drive.wet.value = 0.15 + params.drive * 0.5
  const bits = Math.round(16 - params.bitcrush * 12)
  chain.crush.bits.value = Math.max(4, bits)
  chain.crush.wet.value = params.bitcrush
}

export function disposeChain(chain: TrackChain): void {
  chain.input.dispose()
  chain.hp.dispose()
  chain.lp.dispose()
  chain.drive.dispose()
  chain.crush.dispose()
  chain.panner.dispose()
  chain.volume.dispose()
  chain.reverbSend.dispose()
  chain.delaySend.dispose()
}
