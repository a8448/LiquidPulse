const SR = 44100

async function render(
  seconds: number,
  channels: 1 | 2,
  fn: (ctx: OfflineAudioContext) => void,
): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(channels, Math.ceil(seconds * SR), SR)
  fn(ctx)
  return ctx.startRendering()
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number, color: 'white' | 'pink' = 'white'): AudioBuffer {
  const len = Math.floor(seconds * ctx.sampleRate)
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  let b0 = 0
  let b1 = 0
  let b2 = 0
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1
    if (color === 'white') {
      data[i] = w
    } else {
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.5703 * b2 + w * 1.052691
      data[i] = b0 + b1 + b2 + w * 0.1848
    }
  }
  return buf
}

function envGain(ctx: OfflineAudioContext, attack: number, decay: number, peak = 1): GainNode {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, 0)
  g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), attack)
  g.gain.exponentialRampToValueAtTime(0.0001, attack + decay)
  return g
}

function kick(ctx: OfflineAudioContext, startPitch: number, endPitch: number, decay: number, click = true) {
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(startPitch, 0)
  osc.frequency.exponentialRampToValueAtTime(endPitch, 0.12)
  const g = ctx.createGain()
  g.gain.setValueAtTime(1, 0)
  g.gain.exponentialRampToValueAtTime(0.0001, decay)
  const shaper = ctx.createWaveShaper()
  shaper.curve = makeDrive(12)
  osc.connect(shaper).connect(g).connect(ctx.destination)
  osc.start(0)
  osc.stop(decay)

  if (click) {
    const c = ctx.createOscillator()
    c.frequency.value = 1800
    const cg = ctx.createGain()
    cg.gain.setValueAtTime(0.35, 0)
    cg.gain.exponentialRampToValueAtTime(0.0001, 0.012)
    c.connect(cg).connect(ctx.destination)
    c.start(0)
    c.stop(0.02)
  }
}

function makeDrive(amount: number): Float32Array<ArrayBuffer> {
  const n = 256
  const curve = new Float32Array(n)
  const k = amount
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x))
  }
  return curve
}

export type KitBuffers = Record<string, AudioBuffer>

export async function generateKit(): Promise<KitBuffers> {
  const buffers: KitBuffers = {}

  buffers['base-0'] = await render(1.4, 1, (ctx) => kick(ctx, 92, 38, 1.2))
  buffers['base-1'] = await render(0.7, 1, (ctx) => kick(ctx, 160, 52, 0.45))

  buffers['base-2'] = await render(0.55, 1, (ctx) => {
    const body = ctx.createOscillator()
    body.frequency.value = 190
    const bg = ctx.createGain()
    bg.gain.setValueAtTime(0.7, 0)
    bg.gain.exponentialRampToValueAtTime(0.0001, 0.22)
    body.connect(bg).connect(ctx.destination)
    body.start(0)
    body.stop(0.3)

    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 0.4, 'white')
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2400
    bp.Q.value = 0.9
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.9, 0)
    ng.gain.exponentialRampToValueAtTime(0.0001, 0.28)
    src.connect(bp).connect(ng).connect(ctx.destination)
    src.start(0)
  })

  buffers['base-3'] = await render(0.45, 1, (ctx) => {
    for (let i = 0; i < 4; i++) {
      const t = i * 0.012
      const src = ctx.createBufferSource()
      src.buffer = noiseBuffer(ctx, 0.2)
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 1400
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.8, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
      src.connect(bp).connect(g).connect(ctx.destination)
      src.start(t)
    }
  })

  buffers['base-4'] = await render(0.12, 1, (ctx) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 0.12)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 8000
    const g = envGain(ctx, 0.001, 0.05, 0.7)
    src.connect(hp).connect(g).connect(ctx.destination)
    src.start(0)
  })

  buffers['base-5'] = await render(0.45, 1, (ctx) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 0.45)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6200
    const g = envGain(ctx, 0.002, 0.32, 0.55)
    src.connect(hp).connect(g).connect(ctx.destination)
    src.start(0)
  })

  buffers['base-6'] = await render(1.2, 2, (ctx) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 1.2, 'pink')
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 5500
    bp.Q.value = 2.2
    const g = envGain(ctx, 0.004, 1.0, 0.35)
    const pan = ctx.createStereoPanner()
    pan.pan.value = 0.15
    src.connect(bp).connect(g).connect(pan).connect(ctx.destination)
    src.start(0)
    const metal = ctx.createOscillator()
    metal.frequency.value = 880
    metal.type = 'triangle'
    const mg = envGain(ctx, 0.001, 0.8, 0.08)
    metal.connect(mg).connect(ctx.destination)
    metal.start(0)
    metal.stop(1.1)
  })

  buffers['base-7'] = await render(0.28, 1, (ctx) => {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx, 0.28, 'pink')
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 7200
    bp.Q.value = 0.6
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.5, 0)
    g.gain.exponentialRampToValueAtTime(0.0001, 0.22)
    src.connect(bp).connect(g).connect(ctx.destination)
    src.start(0)
  })

  buffers['base-8'] = await render(0.18, 1, (ctx) => {
    const osc = ctx.createOscillator()
    osc.frequency.value = 820
    osc.type = 'triangle'
    const g = envGain(ctx, 0.001, 0.09, 0.7)
    osc.connect(g).connect(ctx.destination)
    osc.start(0)
    osc.stop(0.16)
  })

  buffers['base-9'] = await render(0.14, 1, (ctx) => {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(2400, 0)
    osc.frequency.exponentialRampToValueAtTime(400, 0.08)
    osc.type = 'square'
    const g = envGain(ctx, 0.001, 0.08, 0.25)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 900
    osc.connect(hp).connect(g).connect(ctx.destination)
    osc.start(0)
    osc.stop(0.12)
  })

  buffers['base-10'] = await render(0.9, 1, (ctx) => {
    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'sawtooth'
    o2.type = 'sawtooth'
    o1.frequency.value = 55
    o2.frequency.value = 55.35
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(420, 0)
    lp.frequency.exponentialRampToValueAtTime(140, 0.35)
    lp.Q.value = 6
    const g = envGain(ctx, 0.01, 0.7, 0.55)
    o1.connect(lp)
    o2.connect(lp)
    lp.connect(g).connect(ctx.destination)
    o1.start(0)
    o2.start(0)
    o1.stop(0.85)
    o2.stop(0.85)
  })

  buffers['base-11'] = await render(1.1, 1, (ctx) => {
    const o1 = ctx.createOscillator()
    const o2 = ctx.createOscillator()
    o1.type = 'square'
    o2.type = 'square'
    o1.frequency.value = 73.4
    o2.frequency.value = 73.4 * 1.01
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(280, 0)
    lp.frequency.linearRampToValueAtTime(900, 0.2)
    lp.frequency.exponentialRampToValueAtTime(180, 0.9)
    lp.Q.value = 8
    const g = envGain(ctx, 0.02, 0.85, 0.42)
    o1.connect(lp)
    o2.connect(lp)
    lp.connect(g).connect(ctx.destination)
    o1.start(0)
    o2.start(0)
    o1.stop(1.05)
    o2.stop(1.05)
  })

  buffers['base-12'] = await render(0.35, 1, (ctx) => {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(330, 0)
    osc.frequency.exponentialRampToValueAtTime(220, 0.28)
    const f1 = ctx.createBiquadFilter()
    f1.type = 'peaking'
    f1.frequency.value = 720
    f1.Q.value = 8
    f1.gain.value = 14
    const f2 = ctx.createBiquadFilter()
    f2.type = 'peaking'
    f2.frequency.value = 1250
    f2.Q.value = 6
    f2.gain.value = 10
    const f3 = ctx.createBiquadFilter()
    f3.type = 'peaking'
    f3.frequency.value = 2600
    f3.Q.value = 4
    f3.gain.value = 6
    const g = envGain(ctx, 0.02, 0.26, 0.35)
    osc.connect(f1).connect(f2).connect(f3).connect(g).connect(ctx.destination)
    osc.start(0)
    osc.stop(0.32)
  })

  buffers['base-13'] = await render(4, 2, (ctx) => {
    const notes = [196, 246.9, 293.7, 392]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq * (i % 2 === 0 ? 1 : 1.002)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, 0)
      g.gain.linearRampToValueAtTime(0.12, 1.2)
      g.gain.linearRampToValueAtTime(0.08, 4)
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.12 + i * 0.03
      const lg = ctx.createGain()
      lg.gain.value = 8
      lfo.connect(lg).connect(osc.frequency)
      const pan = ctx.createStereoPanner()
      pan.pan.value = i < 2 ? -0.4 : 0.4
      osc.connect(g).connect(pan).connect(ctx.destination)
      osc.start(0)
      lfo.start(0)
    })
  })

  buffers['base-14'] = await render(2.2, 2, (ctx) => {
    const len = Math.floor(2.2 * SR)
    const buf = ctx.createBuffer(2, len, SR)
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch)
      for (let i = 0; i < len; i++) {
        const crackle = Math.random() > 0.997 ? (Math.random() * 2 - 1) * 0.4 : 0
        const hiss = (Math.random() * 2 - 1) * 0.03
        d[i] = crackle + hiss
      }
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 800
    src.connect(hp).connect(ctx.destination)
    src.start(0)
  })

  buffers['base-15'] = await render(1.1, 1, (ctx) => {
    const osc = ctx.createOscillator()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(220, 0)
    osc.frequency.exponentialRampToValueAtTime(40, 1.0)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.4, 0)
    g.gain.linearRampToValueAtTime(0.0001, 1.05)
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(4000, 0)
    lp.frequency.exponentialRampToValueAtTime(200, 1)
    osc.connect(lp).connect(g).connect(ctx.destination)
    osc.start(0)
    osc.stop(1.08)
  })

  const step = 60 / 174 / 4
  buffers['base-16'] = await render(step * 16, 1, (ctx) => {
    const hit = (t: number, freq: number, decay: number, noiseAmt: number) => {
      const osc = ctx.createOscillator()
      osc.frequency.setValueAtTime(freq, t)
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.4), t + decay)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.7, t + 0.004)
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
      osc.connect(g).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + decay + 0.02)
      if (noiseAmt > 0) {
        const src = ctx.createBufferSource()
        src.buffer = noiseBuffer(ctx, decay)
        const hp = ctx.createBiquadFilter()
        hp.type = 'highpass'
        hp.frequency.value = 4000
        const ng = ctx.createGain()
        ng.gain.setValueAtTime(noiseAmt, t)
        ng.gain.exponentialRampToValueAtTime(0.0001, t + decay)
        src.connect(hp).connect(ng).connect(ctx.destination)
        src.start(t)
      }
    }
    hit(0, 90, 0.22, 0)
    hit(step * 6, 80, 0.18, 0)
    hit(step * 10, 85, 0.16, 0)
    hit(step * 4, 200, 0.12, 0.35)
    hit(step * 12, 190, 0.12, 0.32)
    for (let i = 0; i < 16; i += 2) hit(step * i, 8000, 0.04, 0.12)
  })

  buffers['base-17'] = await render(1.6, 1, (ctx) => kick(ctx, 70, 32, 1.5, false))

  buffers['base-18'] = await render(0.9, 1, (ctx) => {
    const notes = [261.6, 329.6, 392, 523.3]
    notes.forEach((freq, i) => {
      const t = i * 0.12
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28)
      osc.connect(g).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.3)
    })
  })

  buffers['base-19'] = await render(0.8, 1, (ctx) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = 220
    const g = envGain(ctx, 0.02, 0.7, 0.45)
    osc.connect(g).connect(ctx.destination)
    osc.start(0)
    osc.stop(0.78)
  })

  return buffers
}

export function playbackRateFromSemitones(semi: number): number {
  return Math.pow(2, semi / 12)
}
