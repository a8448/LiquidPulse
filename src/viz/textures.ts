import { Assets, Rectangle, Texture } from 'pixi.js'
import type { AnimClip } from './types'

const cache = new Map<string, Texture[]>()

function keyOf(clip: AnimClip): string {
  const extra = clip.frames?.join(',') ?? String(clip.count ?? '')
  return `${clip.src}|${clip.layout}|${clip.frameW}x${clip.frameH}|${extra}`
}

function slice(base: Texture, clip: AnimClip): Texture[] {
  base.source.scaleMode = 'nearest'
  base.source.autoGenerateMipmaps = false
  if (clip.layout === 'still') {
    return [base]
  }
  if (clip.layout === 'strip') {
    const count = clip.count ?? Math.max(1, Math.floor(base.width / clip.frameW))
    const frames: Texture[] = []
    for (let i = 0; i < count; i++) {
      frames.push(
        new Texture({
          source: base.source,
          frame: new Rectangle(i * clip.frameW, 0, clip.frameW, clip.frameH),
        }),
      )
    }
    return frames
  }
  const cols = clip.cols ?? 1
  const indices = clip.frames ?? [0]
  return indices.map((i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    return new Texture({
      source: base.source,
      frame: new Rectangle(c * clip.frameW, r * clip.frameH, clip.frameW, clip.frameH),
    })
  })
}

export async function loadClipFrames(clip: AnimClip): Promise<Texture[]> {
  const key = keyOf(clip)
  const hit = cache.get(key)
  if (hit) return hit
  const base = (await Assets.load(clip.src)) as Texture
  const frames = slice(base, clip)
  for (const t of frames) {
    t.source.scaleMode = 'nearest'
  }
  cache.set(key, frames)
  return frames
}

export function clearTextureCache(): void {
  cache.clear()
}
