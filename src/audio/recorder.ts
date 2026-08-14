export class MicCapture {
  private stream: MediaStream | null = null
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private proc: ScriptProcessorNode | null = null
  private chunks: Float32Array[] = []
  private silentMs = 0
  private onSilence: (() => void) | null = null
  recording = false

  async start(opts: { monitor?: boolean; onSilence?: () => void } = {}): Promise<void> {
    this.chunks = []
    this.silentMs = 0
    this.onSilence = opts.onSilence ?? null
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    this.ctx = new AudioContext()
    await this.ctx.resume()
    const src = this.ctx.createMediaStreamSource(this.stream)
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 512
    src.connect(this.analyser)
    const mute = this.ctx.createGain()
    mute.gain.value = opts.monitor ? 0.28 : 0
    this.proc = this.ctx.createScriptProcessor(2048, 1, 1)
    this.proc.onaudioprocess = (ev) => {
      const data = new Float32Array(ev.inputBuffer.getChannelData(0))
      this.chunks.push(data)
      let peak = 0
      for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]))
      if (peak < 0.02) this.silentMs += (data.length / (this.ctx?.sampleRate ?? 44100)) * 1000
      else this.silentMs = 0
      if (this.silentMs > 1200 && this.chunks.length > 8) this.onSilence?.()
    }
    src.connect(this.proc)
    this.proc.connect(mute)
    mute.connect(this.ctx.destination)
    this.recording = true
  }

  level(): number {
    if (!this.analyser) return 0
    const arr = new Uint8Array(this.analyser.fftSize)
    this.analyser.getByteTimeDomainData(arr)
    let peak = 0
    for (let i = 0; i < arr.length; i++) peak = Math.max(peak, Math.abs(arr[i] - 128) / 128)
    return peak
  }

  stop(): AudioBuffer {
    this.recording = false
    this.proc?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    const ctx = this.ctx
    const sr = ctx?.sampleRate ?? 44100
    const total = this.chunks.reduce((n, c) => n + c.length, 0)
    const data = new Float32Array(Math.max(8, total))
    let o = 0
    for (const c of this.chunks) {
      data.set(c, o)
      o += c.length
    }
    const offline = new OfflineAudioContext(1, data.length, sr)
    const buf = offline.createBuffer(1, data.length, sr)
    buf.getChannelData(0).set(data)
    this.ctx?.close()
    this.ctx = null
    this.stream = null
    this.proc = null
    return buf
  }
}
