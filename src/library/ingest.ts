import { engine } from '../audio/engine'
import { saveLibraryEntry, saveUserSample } from '../persist/db'
import { useProject } from '../store/project-store'
import type { CatalogSound, EmotionTag, EnhanceStep, SoundCategory, SourceType, UserSampleMeta } from '../store/types'
import { auditBuffer } from './audit'
import { audioBufferToLike, cleanupCapture } from './enhance'
import { CATEGORY_COLOR, hydrateSound } from './hydrate'

export function bufferToWavBytes(buffer: AudioBuffer): ArrayBuffer {
  const numCh = buffer.numberOfChannels
  const length = buffer.length
  const bytesPerSample = 2
  const blockAlign = numCh * bytesPerSample
  const dataSize = length * blockAlign
  const out = new ArrayBuffer(44 + dataSize)
  const view = new DataView(out)
  writeStr(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(view, 8, 'WAVE')
  writeStr(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, numCh, true)
  view.setUint32(24, buffer.sampleRate, true)
  view.setUint32(28, buffer.sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true)
  writeStr(view, 36, 'data')
  view.setUint32(40, dataSize, true)
  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c))
  let offset = 44
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]))
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
      offset += 2
    }
  }
  return out
}

function writeStr(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
}

export interface IngestOptions {
  name: string
  category?: SoundCategory
  sourceType: SourceType
  variation?: string
  parentId?: string
  enhancementHistory?: EnhanceStep[]
  tags?: string[]
  emotion?: EmotionTag[]
  assignPad?: number
  cleanup?: boolean
  favorite?: boolean
  loop?: boolean
}

export async function ingestBuffer(buffer: AudioBuffer, opts: IngestOptions): Promise<CatalogSound> {
  const processed = opts.cleanup ? cleanupCapture(buffer) : buffer
  const audit = auditBuffer(audioBufferToLike(processed))
  const id = `user-${crypto.randomUUID()}`
  engine.registerBuffer(id, processed)
  const bytes = bufferToWavBytes(processed)
  const category = opts.category ?? 'user'
  const simpleEligible =
    audit.simpleScore >= 0.4 &&
    !audit.silent &&
    category !== 'fx' &&
    opts.variation !== 'dark' &&
    opts.variation !== 'rev'
  const sound = hydrateSound({
    id,
    name: opts.name,
    category,
    color: CATEGORY_COLOR[category],
    loop: opts.loop ?? audit.loopCandidate,
    tags: opts.tags ?? [opts.sourceType],
    baseId: opts.parentId ?? id,
    variation: opts.variation ?? 'orig',
    userSampleId: id,
    sourceType: opts.sourceType,
    subcategory: category,
    emotion: opts.emotion ?? audit.emotion,
    bpm: audit.bpm,
    duration: audit.duration,
    peak: audit.peak,
    rms: audit.rms,
    simpleScore: audit.simpleScore,
    simpleEligible,
    parentId: opts.parentId,
    enhancementHistory: opts.enhancementHistory ?? [],
    favorite: opts.favorite ?? false,
    createdAt: Date.now(),
  })
  const meta: UserSampleMeta = {
    id,
    name: sound.name,
    createdAt: sound.createdAt,
    duration: sound.duration,
    bpmHint: sound.bpm,
    category,
    sourceType: opts.sourceType,
    peak: sound.peak,
    rms: sound.rms,
  }
  await saveUserSample(meta, bytes)
  await saveLibraryEntry(sound)
  useProject.getState().patch((p) => {
    const ids = p.padSoundIds.slice()
    if (opts.assignPad != null) ids[opts.assignPad] = sound.id
    return { ...p, padSoundIds: ids, userSounds: [...p.userSounds, sound] }
  })
  return sound
}

export function nextAssignPad(): number {
  const { project, selected } = useProject.getState()
  if (selected) {
    const track = project.patterns.flatMap((p) => p.tracks).find((t) => t.id === selected.trackId)
    if (track) return track.padIndex
  }
  return 0
}
