import * as Tone from 'tone'
import type { CatalogSound, PerformanceHit, Project, Track } from '../store/types'
import { currentPattern } from '../store/defaults'
import {
  LOOKAHEAD,
  SCHEDULE_INTERVAL_MS,
  collectPatternEvents,
  nextPatternId,
  secondsPerStep,
  stepAudioOffset,
  shouldPlayNote,
  ratchetTimes,
} from './scheduler'
import { applyTrackFx, createMasterChain, createTrackChain, type MasterChain, type TrackChain } from './effects'
import { generateKit, playbackRateFromSemitones, type KitBuffers } from './synth-kit'
import { encodeWav } from './export-wav'
import { buildCatalog } from '../library/catalog'

export type EngineEvent =
  | { type: 'step'; step: number; patternId: string }
  | { type: 'pad'; padIndex: number; velocity: number }
  | { type: 'pattern'; id: string }
  | { type: 'ready' }
  | { type: 'stop' }

type Listener = (event: EngineEvent) => void

export class LiquidEngine {
  private listeners = new Set<Listener>()
  private ready = false
  private playing = false
  private recording = false
  private timer: number | null = null
  private nextNoteTime = 0
  private currentStep = 0
  private origin = 0
  private project: Project | null = null
  private buffers = new Map<string, AudioBuffer>()
  private reversed = new Map<string, AudioBuffer>()
  private master: MasterChain | null = null
  private tracks: TrackChain[] = []
  private loops = new Map<number, Tone.ToneBufferSource>()
  private hits: PerformanceHit[] = []
  private lastPad = 0
  private stuttering = false
  private arrangeBar = 0

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  private emit(event: EngineEvent) {
    this.listeners.forEach((fn) => fn(event))
  }

  isReady() {
    return this.ready
  }

  isPlaying() {
    return this.playing
  }

  getHits() {
    return this.hits.slice()
  }

  clearHits() {
    this.hits = []
  }

  setProject(project: Project) {
    this.project = project
    if (this.ready) {
      Tone.getTransport().bpm.value = project.bpm
      this.syncMixer()
    }
  }

  getMeter(): number {
    if (!this.master) return 0
    const v = this.master.analyser.getValue()
    if (!Array.isArray(v) && !(v instanceof Float32Array)) return 0
    let sum = 0
    for (let i = 0; i < v.length; i++) sum += Number(v[i])
    return Math.min(1, Math.max(0, (sum / v.length + 100) / 80))
  }

  getSpectrum(): Float32Array {
    if (!this.master) return new Float32Array(32)
    const v = this.master.analyser.getValue()
    return v instanceof Float32Array ? v : new Float32Array(32)
  }

  async unlock(): Promise<void> {
    if (this.ready) return
    await Tone.start()
    const kit = await generateKit()
    const { bakeVariations } = await import('../library/variations')
    this.registerKit(await bakeVariations(kit))
    this.master = createMasterChain()
    await this.master.reverb.generate()
    this.tracks = Array.from({ length: 16 }, () => createTrackChain(this.master!))
    this.ready = true
    this.syncMixer()
    this.emit({ type: 'ready' })
  }

  registerKit(kit: KitBuffers) {
    for (const [id, buf] of Object.entries(kit)) this.buffers.set(id, buf)
  }

  registerBuffer(id: string, buffer: AudioBuffer) {
    this.buffers.set(id, buffer)
    this.reversed.delete(id)
  }

  getBuffer(id: string): AudioBuffer | undefined {
    return this.buffers.get(id)
  }

  private bufferFor(sound: CatalogSound): AudioBuffer | undefined {
    const buf = this.buffers.get(sound.id) ?? this.buffers.get(sound.userSampleId ?? sound.baseId)
    if (!buf) return undefined
    if (sound.reverse) return this.reversedBuffer(sound.baseId, buf)
    return buf
  }

  private reversedBuffer(id: string, buf: AudioBuffer): AudioBuffer {
    const cached = this.reversed.get(id)
    if (cached) return cached
    const ctx = Tone.getContext().rawContext as AudioContext
    const out = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate)
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const src = buf.getChannelData(c)
      const dst = out.getChannelData(c)
      for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i]
    }
    this.reversed.set(id, out)
    return out
  }

  private soundForPad(padIndex: number): CatalogSound | undefined {
    if (!this.project) return undefined
    const catalog = buildCatalog(this.project.userSounds)
    const id = this.project.padSoundIds[padIndex]
    return catalog.find((s) => s.id === id) ?? catalog[padIndex]
  }

  triggerPad(padIndex: number, velocity: number, time?: number, trackOverride?: Track) {
    if (!this.ready || !this.master) return
    const when = time ?? Tone.now()
    const track = trackOverride ?? currentPattern(this.project!).tracks[padIndex]
    const sound = this.soundForPad(padIndex)
    if (!sound) return
    const buf = this.bufferFor(sound)
    if (!buf) return

    this.lastPad = padIndex
    const chain = this.tracks[padIndex]
    const extraPitch = (track?.pitch ?? 0) + sound.pitch
    const rate = playbackRateFromSemitones(extraPitch)
    const reverse = Boolean(track?.reverse) || sound.reverse
    const playBuf = reverse && !sound.reverse ? this.reversedBuffer(sound.baseId + '-tr', buf) : buf
    const startOff = (track?.sampleStart ?? 0) * playBuf.duration
    const endOff = (track?.sampleEnd ?? 1) * playBuf.duration
    const dur = Math.max(0.02, endOff - startOff)
    const fadeIn = Math.max(0, track?.attack ?? 0) * 0.25
    const fadeOut = (1 - (track?.decay ?? 1)) * 0.4

    if (sound.loop) {
      this.loops.get(padIndex)?.stop(when)
      const src = new Tone.ToneBufferSource({
        url: playBuf,
        loop: true,
        fadeIn: 0.02,
        fadeOut: 0.04,
      })
      src.playbackRate.value = rate * (this.project ? this.project.bpm / 174 : 1)
      src.connect(chain.input)
      src.start(when, startOff)
      this.loops.set(padIndex, src)
    } else {
      const src = new Tone.ToneBufferSource({
        url: playBuf,
        fadeIn,
        fadeOut,
      })
      src.playbackRate.value = rate
      src.connect(chain.input)
      src.start(when, startOff, dur, velocity)
      src.onended = () => src.dispose()
    }

    if (this.recording && this.playing && time === undefined) {
      const t = (when - this.origin) % (secondsPerStep(this.project!.bpm) * currentPattern(this.project!).length)
      this.hits.push({ padIndex, time: Math.max(0, t), velocity })
    }
    this.emit({ type: 'pad', padIndex, velocity })
  }

  preview(sound: CatalogSound, velocity = 0.85) {
    if (!this.ready) return
    const buf = this.bufferFor(sound)
    if (!buf) return
    const src = new Tone.ToneBufferSource(buf)
    src.connect(this.tracks[0].input)
    src.start(Tone.now(), 0, Math.min(buf.duration, 1.5), velocity)
    src.onended = () => src.dispose()
  }

  stopLoop(padIndex: number) {
    const src = this.loops.get(padIndex)
    if (src) {
      src.stop()
      this.loops.delete(padIndex)
    }
  }

  start() {
    if (!this.ready || !this.project || this.playing) return
    this.playing = true
    this.currentStep = 0
    this.arrangeBar = 0
    this.origin = Tone.now() + 0.06
    this.nextNoteTime = this.origin
    this.tick()
  }

  stop() {
    this.playing = false
    if (this.timer != null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
    this.loops.forEach((s) => s.stop())
    this.loops.clear()
    this.currentStep = 0
    this.emit({ type: 'stop' })
  }

  setRecording(on: boolean) {
    this.recording = on
    if (on) this.hits = []
  }

  private tick() {
    if (!this.playing || !this.project) return
    const now = Tone.now()
    const pattern = currentPattern(this.project)
    const stepDur = secondsPerStep(this.project.bpm)
    const swing = this.project.swing + this.project.emotion * 0.15

    while (this.nextNoteTime < now + LOOKAHEAD) {
      this.scheduleStep(pattern, this.currentStep, this.nextNoteTime, stepDur, swing)
      this.emit({ type: 'step', step: this.currentStep, patternId: pattern.id })
      this.nextNoteTime += stepDur
      this.currentStep += 1
      if (this.currentStep >= pattern.length) {
        this.currentStep = 0
        this.advancePattern()
      }
    }
    this.timer = window.setTimeout(() => this.tick(), SCHEDULE_INTERVAL_MS)
  }

  private scheduleStep(
    pattern: ReturnType<typeof currentPattern>,
    step: number,
    time: number,
    stepDur: number,
    swing: number,
  ) {
    const solos = pattern.tracks.some((t) => t.solo)
    for (const track of pattern.tracks) {
      if (track.muted) continue
      if (solos && !track.solo) continue
      const note = track.steps[step]
      if (!note || !shouldPlayNote(note)) continue
      const offset = stepAudioOffset(step, stepDur, swing, note.microTiming, this.project!.humanize)
      const vel = (note.ghost ? note.velocity * 0.45 : note.velocity)
      for (const t of ratchetTimes(time + offset, note.ratchet, stepDur)) {
        this.triggerPad(track.padIndex, vel, t, track)
      }
    }
  }

  private advancePattern() {
    if (!this.project) return
    if (this.project.arrangementEnabled && this.project.arrangement.length) {
      this.arrangeBar += 1
      const clips = [...this.project.arrangement].sort((a, b) => a.startBar - b.startBar)
      const total = clips.reduce((m, c) => Math.max(m, c.startBar + c.lengthBars), 1)
      const bar = this.arrangeBar % total
      const clip = clips.find((c) => bar >= c.startBar && bar < c.startBar + c.lengthBars) ?? clips[0]
      if (clip.patternId !== this.project.currentPatternId) {
        this.project = { ...this.project, currentPatternId: clip.patternId }
        this.emit({ type: 'pattern', id: clip.patternId })
      }
      return
    }
    if (!this.project.chainEnabled) return
    const ids = this.project.patterns.map((p) => p.id)
    const next = nextPatternId(this.project.currentPatternId, this.project.chain, true, ids)
    this.project = { ...this.project, currentPatternId: next }
    this.emit({ type: 'pattern', id: next })
  }

  syncMixer() {
    if (!this.master || !this.project) return
    const pattern = currentPattern(this.project)
    for (let i = 0; i < 16; i++) {
      const track = pattern.tracks[i]
      if (!track || !this.tracks[i]) continue
      applyTrackFx(this.tracks[i], track, this.project.emotion)
    }
  }

  stutter(on: boolean) {
    this.stuttering = on
    if (on) this.stutterTick()
  }

  private stutterTick() {
    if (!this.stuttering || !this.project) return
    this.triggerPad(this.lastPad, 0.85)
    window.setTimeout(() => this.stutterTick(), (60 / this.project.bpm / 4) * 1000)
  }

  async exportMix(cycles = 2): Promise<Blob> {
    return this.renderStem('all', cycles)
  }

  async exportStem(kind: 'drums' | 'bass' | 'music' | 'all', cycles = 2): Promise<Blob> {
    return this.renderStem(kind, cycles)
  }

  private async renderStem(kind: 'drums' | 'bass' | 'music' | 'all', cycles: number): Promise<Blob> {
    if (!this.project) throw new Error('No project')
    const project = this.project
    const pattern = currentPattern(project)
    const events = collectPatternEvents(pattern, project.bpm, project.swing, 0, cycles, () => 0.99)
    const duration = secondsPerStep(project.bpm) * pattern.length * cycles + 1.5
    const catalog = buildCatalog(project.userSounds)
    const kitSnapshot = this.buffers

    const buffer = await Tone.Offline(async () => {
      const master = createMasterChain()
      await master.reverb.generate()
      const chains = Array.from({ length: 16 }, () => createTrackChain(master))
      pattern.tracks.forEach((track, i) => applyTrackFx(chains[i], track, project.emotion))

      for (const ev of events) {
        const track = pattern.tracks[ev.padIndex]
        const cat = catalog.find((s) => s.id === project.padSoundIds[ev.padIndex])
        if (!track || !cat) continue
        if (kind === 'drums' && !['kick', 'snare', 'hat', 'perc'].includes(cat.category)) continue
        if (kind === 'bass' && cat.category !== 'bass') continue
        if (kind === 'music' && !['melodic', 'vocal', 'loop', 'fx'].includes(cat.category)) continue
        const buf = kitSnapshot.get(cat.baseId) ?? kitSnapshot.get(cat.id)
        if (!buf) continue
        const src = new Tone.ToneBufferSource(buf)
        src.playbackRate.value = playbackRateFromSemitones(track.pitch + cat.pitch)
        src.connect(chains[ev.padIndex].input)
        src.start(ev.time, track.sampleStart * buf.duration, Math.max(0.05, (track.sampleEnd - track.sampleStart) * buf.duration), ev.velocity)
      }
    }, duration)

    const raw = buffer.get()
    if (!raw) throw new Error('Silent render')
    return encodeWav(raw)
  }
}

export const engine = new LiquidEngine()
