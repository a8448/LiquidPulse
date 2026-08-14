import {
  AnimatedSprite,
  Application,
  Container,
  Graphics,
  Sprite,
  Texture,
} from 'pixi.js'
import type { AppMode } from '../store/types'
import { sampleBeat } from './beat-bus'
import { PRESET_GAINS } from './defaults'
import { ROSTER_BY_ID } from './roster'
import { nextAnim, playbackSpeed } from './state-machine'
import { loadClipFrames } from './textures'
import type { AnimName, CharacterDef, VizSettings } from './types'

interface Actor {
  id: string
  def: CharacterDef
  root: Container
  sprite: AnimatedSprite
  anim: AnimName
  oneShotDone: boolean
  targetX: number
  targetY: number
  targetScale: number
  z: number
}

interface Particle {
  sprite: Sprite
  vx: number
  vy: number
  life: number
}

export class PulseStage {
  private app: Application
  private world: Container
  private actorLayer: Container
  private fxLayer: Container
  private specGfx: Graphics
  private waveGfx: Graphics
  private actors = new Map<string, Actor>()
  private particles: Particle[] = []
  private waveHist = new Float32Array(48)
  private waveI = 0
  private settings: VizSettings | null = null
  private mode: AppMode = 'simple'
  private reduced = false
  private playing = false
  private bpm = 174
  private t = 0
  private destroyed = false
  private pixel: Texture

  private constructor(app: Application) {
    this.app = app
    this.world = new Container()
    this.actorLayer = new Container()
    this.fxLayer = new Container()
    this.specGfx = new Graphics()
    this.waveGfx = new Graphics()
    this.pixel = Texture.WHITE
    this.fxLayer.addChild(this.specGfx, this.waveGfx)
    this.world.addChild(this.fxLayer, this.actorLayer)
    app.stage.addChild(this.world)
    this.seedParticles()
    app.ticker.maxFPS = 60
    app.ticker.add(() => this.tick())
  }

  static async create(canvas: HTMLCanvasElement, host: HTMLElement): Promise<PulseStage> {
    const app = new Application()
    await app.init({
      canvas,
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: false,
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      roundPixels: true,
      preference: 'webgl',
    })
    return new PulseStage(app)
  }

  setTransport(playing: boolean, bpm: number, reduced: boolean): void {
    this.playing = playing
    this.bpm = bpm
    this.reduced = reduced
  }

  async apply(settings: VizSettings, mode: AppMode): Promise<void> {
    this.settings = settings
    this.mode = mode
    const laid = this.layout()
    const want = new Set(laid.map((s) => s.id))
    for (const id of [...this.actors.keys()]) {
      if (!want.has(id)) this.removeActor(id)
    }
    for (const slot of laid) {
      if (!this.actors.has(slot.id)) await this.spawn(slot.id)
      const actor = this.actors.get(slot.id)
      if (!actor) continue
      actor.targetX = slot.x
      actor.targetY = slot.y
      actor.targetScale = slot.scale
      actor.z = slot.z
      actor.root.zIndex = slot.z
    }
    this.actorLayer.sortableChildren = true
  }

  destroy(): void {
    this.destroyed = true
    this.app.destroy(true, { children: true })
    this.actors.clear()
  }

  private layout(): { id: string; x: number; y: number; scale: number; z: number }[] {
    const settings = this.settings
    if (!settings) return []
    const visible = settings.slots.filter((s) => s.visible && ROSTER_BY_ID.has(s.id))
    const featured = visible.find((s) => s.id === settings.featuredId) ?? visible[0]
    if (!featured) return []
    if (this.mode === 'toddler') {
      return [{ id: featured.id, x: 0.5, y: 0.68, scale: 1.9 * featured.scale, z: 2 }]
    }
    if (this.mode !== 'deep') {
      const others = visible.filter((s) => s.id !== featured.id).slice(0, 2)
      return [
        { id: featured.id, x: 0.5, y: 0.66, scale: 1.55 * featured.scale, z: 2 },
        ...others.map((o, i) => ({
          id: o.id,
          x: 0.16 + i * 0.68,
          y: 0.72,
          scale: 0.82 * o.scale,
          z: i,
        })),
      ]
    }
    return visible.map((s) => ({
      id: s.id,
      x: s.x,
      y: s.y,
      scale: s.scale,
      z: s.z,
    }))
  }

  private async spawn(id: string): Promise<void> {
    if (this.destroyed) return
    const def = ROSTER_BY_ID.get(id)
    if (!def) return
    const idle = def.animations.idle
    if (!idle) return
    const frames = await loadClipFrames(idle)
    if (this.destroyed || !frames.length) return
    const sprite = new AnimatedSprite(frames)
    sprite.anchor.set(0.5, 1)
    sprite.animationSpeed = 0.12
    sprite.loop = true
    sprite.play()
    const root = new Container()
    root.addChild(sprite)
    this.actorLayer.addChild(root)
    this.actors.set(id, {
      id,
      def,
      root,
      sprite,
      anim: 'idle',
      oneShotDone: true,
      targetX: 0.5,
      targetY: 0.8,
      targetScale: 1,
      z: 0,
    })
  }

  private removeActor(id: string): void {
    const actor = this.actors.get(id)
    if (!actor) return
    actor.root.destroy({ children: true })
    this.actors.delete(id)
  }

  private seedParticles(): void {
    for (let i = 0; i < 40; i++) {
      const sprite = new Sprite(this.pixel)
      sprite.anchor.set(0.5)
      sprite.width = 4
      sprite.height = 4
      sprite.alpha = 0
      this.fxLayer.addChild(sprite)
      this.particles.push({ sprite, vx: 0, vy: 0, life: 0 })
    }
  }

  private emitParticles(count: number, w: number, h: number): void {
    let left = count
    for (const p of this.particles) {
      if (left <= 0) break
      if (p.life > 0) continue
      p.life = 1
      p.sprite.x = w * (0.2 + Math.random() * 0.6)
      p.sprite.y = h * 0.82
      p.vx = (Math.random() - 0.5) * 6
      p.vy = -2 - Math.random() * 5
      p.sprite.tint = Math.random() > 0.5 ? 0x3ee0c8 : 0x8b7cff
      p.sprite.alpha = 0.9
      left--
    }
  }

  private async setAnim(actor: Actor, name: AnimName): Promise<void> {
    if (actor.anim === name && name !== 'jump' && name !== 'reaction') return
    const clip = actor.def.animations[name] ?? actor.def.animations.idle
    if (!clip) return
    const frames = await loadClipFrames(clip)
    if (this.destroyed || !frames.length) return
    actor.sprite.textures = frames
    actor.anim = name
    const oneShot = name === 'jump' || name === 'reaction'
    actor.oneShotDone = !oneShot
    actor.sprite.loop = !oneShot
    actor.sprite.gotoAndPlay(0)
    actor.sprite.onComplete = () => {
      actor.oneShotDone = true
    }
  }

  private tick(): void {
    if (this.destroyed || !this.settings) return
    const { width, height } = this.app.renderer
    const mapping = this.settings.mapping
    const beat = sampleBeat(this.bpm, this.playing, mapping)
    const gains = PRESET_GAINS[this.settings.preset]
    this.t += 0.016

    for (const actor of this.actors.values()) {
      this.updateActor(actor, beat, gains, width, height)
    }

    const showFx = this.mode === 'deep'
    this.drawSpectrum(showFx && this.settings.layers.spectrum, beat, width, height)
    this.drawWave(showFx && this.settings.layers.waveform, beat, width)
    this.updateParticles(this.settings.layers.particles, beat, gains, width, height)
  }

  private updateActor(
    actor: Actor,
    beat: ReturnType<typeof sampleBeat>,
    gains: (typeof PRESET_GAINS)[keyof typeof PRESET_GAINS],
    width: number,
    height: number,
  ): void {
    const def = actor.def
    const next = this.reduced
      ? 'idle'
      : nextAnim({
          current: actor.anim,
          oneShotDone: actor.oneShotDone,
          playing: beat.playing,
          energy: beat.energy,
          kick: beat.kick,
          snare: beat.snare,
          onset: beat.onset,
          reactGain: gains.react,
          hasJump: Boolean(def.animations.jump),
          hasReaction: Boolean(def.animations.reaction),
        })
    if (next !== actor.anim) void this.setAnim(actor, next)

    const frames = actor.sprite.textures.length
    const rate = playbackSpeed(beat.bpm, frames, gains.rate, beat.energy)
    actor.sprite.animationSpeed = this.reduced ? 0 : rate
    if (this.reduced) actor.sprite.gotoAndStop(0)

    const bind = def.reactivityBindings.bounce
    const pulse =
      bind === 'kick' ? beat.kick : bind === 'energy' ? beat.energy : Math.max(beat.beat, beat.sixteenth * 0.45)
    const bounce = pulse * gains.bounce * (this.mode === 'simple' || this.mode === 'toddler' ? 1.15 : 1)

    const floorX = actor.targetX * width
    const floorY = actor.targetY * height
    actor.root.x += (floorX - actor.root.x) * 0.18
    actor.root.y += (floorY - actor.root.y) * 0.18
    const scale = actor.targetScale * def.scale * (1 + bounce * 0.12 + beat.bass * 0.06 * gains.bounce)
    actor.sprite.scale.set(scale, scale * (1 - bounce * 0.08))
    actor.sprite.y = this.reduced ? 0 : -bounce * 28
    actor.root.rotation = this.reduced ? 0 : Math.sin(this.t * 8 + actor.z) * 0.12 * gains.wobble * beat.energy

    const tintAmt = Math.min(1, (beat.high + beat.mid) * gains.tint)
    const r = 255
    const g = Math.round(255 - tintAmt * 40)
    const b = Math.round(255 - beat.kick * gains.tint * 50)
    actor.sprite.tint = (r << 16) | (g << 8) | b
  }

  private drawSpectrum(on: boolean, beat: ReturnType<typeof sampleBeat>, width: number, height: number): void {
    this.specGfx.clear()
    if (!on) return
    const spec = beat
    const bands = [spec.kick, spec.bass, spec.mid, spec.high, spec.energy]
    const n = bands.length
    const w = Math.min(220, width * 0.28)
    const h = 52
    const x0 = 12
    const y0 = height - h - 10
    const bw = w / n
    for (let i = 0; i < n; i++) {
      const mag = Math.max(0.06, bands[i])
      this.specGfx.rect(x0 + i * bw + 2, y0 + h - mag * h, bw - 4, mag * h)
      this.specGfx.fill({ color: 0x3ee0c8, alpha: 0.35 + mag * 0.4 })
    }
  }

  private drawWave(on: boolean, beat: ReturnType<typeof sampleBeat>, width: number): void {
    this.waveGfx.clear()
    if (!on) return
    this.waveHist[this.waveI % this.waveHist.length] = beat.energy
    this.waveI++
    const w = Math.min(240, width * 0.32)
    const h = 36
    const x0 = width - w - 12
    const y0 = 12
    const n = this.waveHist.length
    const step = w / n
    this.waveGfx.moveTo(x0, y0 + h)
    for (let i = 0; i < n; i++) {
      const idx = (this.waveI + i) % n
      const mag = this.waveHist[idx]
      this.waveGfx.lineTo(x0 + i * step, y0 + h - mag * h)
    }
    this.waveGfx.stroke({ width: 2, color: 0x8b7cff, alpha: 0.7 })
  }

  private updateParticles(
    on: boolean,
    beat: ReturnType<typeof sampleBeat>,
    gains: (typeof PRESET_GAINS)[keyof typeof PRESET_GAINS],
    width: number,
    height: number,
  ): void {
    if (!on || this.reduced) {
      for (const p of this.particles) {
        p.life = 0
        p.sprite.alpha = 0
      }
      return
    }
    if (beat.kick > 0.55 || beat.beat > 0.7) {
      this.emitParticles(Math.round(3 * gains.particles + beat.kick * 4), width, height)
    }
    for (const p of this.particles) {
      if (p.life <= 0) continue
      p.life -= 0.025
      p.sprite.x += p.vx
      p.sprite.y += p.vy
      p.vy += 0.12
      p.sprite.alpha = Math.max(0, p.life)
      if (p.life <= 0) p.sprite.alpha = 0
    }
  }
}
