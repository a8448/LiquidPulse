import { engine } from '../../audio/engine'
import { applyPreset, processBuffer, type EnhancePreset } from '../../library/enhance'
import { ingestBuffer } from '../../library/ingest'
import { useProject } from '../../store/project-store'
import { downloadBlob, encodeWav } from '../../audio/export-wav'
import type { CatalogSound, SoundCategory } from '../../store/types'
import { CATEGORY_COLOR } from '../../library/hydrate'

const PRESETS: { id: EnhancePreset; label: string }[] = [
  { id: 'funnier', label: 'Funnier' },
  { id: 'brighter', label: 'Brighter' },
  { id: 'darker', label: 'Darker' },
  { id: 'moreLiquid', label: 'More liquid' },
]

export function QuickAdjust({ sound }: { sound: CatalogSound }) {
  const setPadSound = useProject((s) => s.setPadSound)
  const assignPad = useProject((s) => s.assignPad)
  const toggleFavorite = useProject((s) => s.toggleFavorite)
  const patch = useProject((s) => s.patch)

  const saveVariant = async (preset: EnhancePreset) => {
    const buf = engine.getBuffer(sound.id) ?? engine.getBuffer(sound.userSampleId ?? sound.baseId)
    if (!buf) return
    const next = processBuffer(buf, (chs, sr) => applyPreset(chs, sr, preset))
    await ingestBuffer(next, {
      name: `${sound.name} ${preset}`,
      category: sound.category,
      sourceType: sound.sourceType === 'generated' ? 'import' : sound.sourceType,
      parentId: sound.id,
      variation: preset,
      enhancementHistory: [...sound.enhancementHistory, { fx: preset, params: {} }],
      tags: [...sound.tags, preset],
      assignPad,
    })
  }

  const exportOne = () => {
    const buf = engine.getBuffer(sound.id) ?? engine.getBuffer(sound.userSampleId ?? sound.baseId)
    if (!buf) return
    downloadBlob(encodeWav(buf), `${sound.name}.wav`)
  }

  return (
    <div className="quick" aria-label="Quick adjust">
      <div className="row">
        <button type="button" className="btn" onClick={() => engine.preview(sound)}>
          Preview
        </button>
        <button type="button" className="btn" onClick={() => setPadSound(assignPad, sound.id)}>
          To pad {assignPad + 1}
        </button>
        <button type="button" className={`btn${sound.favorite ? ' active' : ''}`} onClick={() => toggleFavorite(sound.id)}>
          Fav
        </button>
        <button type="button" className="btn" onClick={exportOne}>
          WAV
        </button>
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        {PRESETS.map((p) => (
          <button key={p.id} type="button" className="btn" onClick={() => void saveVariant(p.id)}>
            {p.label}
          </button>
        ))}
      </div>
      <label className="seq-name" style={{ marginTop: 8, display: 'block' }}>
        Category
        <select
          className="btn"
          value={sound.category}
          onChange={(e) => {
            const category = e.target.value as SoundCategory
            patch((proj) => ({
              ...proj,
              userSounds: proj.userSounds.map((s) =>
                s.id === sound.id ? { ...s, category, color: CATEGORY_COLOR[category] } : s,
              ),
            }))
          }}
        >
          {Object.keys(CATEGORY_COLOR).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
