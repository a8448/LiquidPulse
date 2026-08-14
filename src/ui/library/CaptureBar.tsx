import { BASES, buildCatalog, simpleEligibleSounds } from '../../library/catalog'
import { CATEGORY_COLOR } from '../../library/hydrate'
import { useProject } from '../../store/project-store'
import type { SoundCategory } from '../../store/types'
import { Recorder } from './Recorder'
import { SnippetStudio } from './SnippetStudio'

const CHIPS: { id: SoundCategory; label: string }[] = [
  { id: 'kick', label: 'Kick' },
  { id: 'snare', label: 'Snare' },
  { id: 'hat', label: 'Hats' },
  { id: 'perc', label: 'Perc' },
  { id: 'bass', label: 'Bass' },
  { id: 'melodic', label: 'Tune' },
  { id: 'vocal', label: 'Vox' },
  { id: 'loop', label: 'Loop' },
]

export function CaptureBar() {
  const project = useProject((s) => s.project)
  const panel = useProject((s) => s.capturePanel)
  const setPadSound = useProject((s) => s.setPadSound)
  const toddler = project.mode === 'toddler'
  const catalog = simpleEligibleSounds(buildCatalog(project.userSounds), project.mode)

  const applyCategory = (cat: SoundCategory) => {
    const picks = catalog.filter((s) => s.category === cat && s.variation === 'orig').slice(0, 16)
    const fallback = catalog.filter((s) => s.variation === 'orig' || s.variation === 'bright')
    for (let i = 0; i < 16; i++) {
      const sound = picks[i] ?? fallback[i] ?? catalog[i]
      if (sound) setPadSound(i, sound.id)
    }
  }

  return (
    <div className="capture-bar" aria-label="Capture and fun sounds">
      <div className="row">
        <Recorder compact />
        <button
          type="button"
          className={`btn${panel === 'cut' ? ' active' : ''}`}
          onClick={() => useProject.setState({ capturePanel: panel === 'cut' ? 'none' : 'cut' })}
        >
          {toddler ? '✂' : 'Cut'}
        </button>
        {!toddler &&
          CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              style={{ background: CATEGORY_COLOR[c.id] }}
              onClick={() => applyCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        {toddler &&
          BASES.slice(0, 8).map((b) => (
            <button
              key={b.name}
              type="button"
              className="chip"
              style={{ background: CATEGORY_COLOR[b.category], fontSize: 0, minWidth: 28, minHeight: 28 }}
              aria-label={b.name}
              onClick={() => applyCategory(b.category)}
            />
          ))}
      </div>
      {panel === 'cut' && <SnippetStudio compact={project.mode !== 'deep'} />}
    </div>
  )
}
