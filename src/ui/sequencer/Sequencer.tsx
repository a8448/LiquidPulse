import { useProject } from '../../store/project-store'
import { currentPattern } from '../../store/defaults'

export function Sequencer() {
  const project = useProject((s) => s.project)
  const currentStep = useProject((s) => s.currentStep)
  const selected = useProject((s) => s.selected)
  const toggleStep = useProject((s) => s.toggleStep)
  const setStep = useProject((s) => s.setStep)
  const setPatternLength = useProject((s) => s.setPatternLength)
  const randomizeTrack = useProject((s) => s.randomizeTrack)
  const pattern = currentPattern(project)
  const deep = project.mode === 'deep'
  const visibleTracks = project.mode === 'simple' || project.mode === 'toddler' ? pattern.tracks.slice(0, 8) : pattern.tracks
  const selNote = selected
    ? pattern.tracks.find((t) => t.id === selected.trackId)?.steps[selected.step]
    : undefined

  return (
    <section className="seq-wrap" aria-label="Step sequencer">
      {deep && (
        <div className="row deep-only" style={{ marginBottom: 8 }}>
          <span className="seq-name">Steps</span>
          {([16, 32, 64] as const).map((n) => (
            <button
              key={n}
              type="button"
              className={`btn${pattern.length === n ? ' active' : ''}`}
              onClick={() => setPatternLength(n)}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <div className="seq" style={{ ['--steps' as string]: pattern.length }}>
        {visibleTracks.map((track) => (
          <div className="seq-row" key={track.id}>
            <button type="button" className="seq-name btn" style={{ minHeight: 28, padding: '2px 8px' }} onClick={() => randomizeTrack(track.id)}>
              {track.name}
            </button>
            {track.steps.map((note, i) => (
              <button
                key={i}
                type="button"
                className={`cell${note.on ? ' on' : ''}${currentStep === i ? ' play' : ''}${i % 4 === 0 ? ' beat' : ''}`}
                style={{ ['--cell' as string]: track.color, ['--vel' as string]: String(0.35 + note.velocity * 0.65) }}
                aria-label={`${track.name} step ${i + 1}${note.on ? ' on' : ' off'}`}
                onClick={() => toggleStep(track.id, i)}
              />
            ))}
          </div>
        ))}
      </div>
      {deep && selected && selNote && (
        <div className="inspector deep-only">
          <label>
            Velocity
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.01}
              value={selNote.velocity}
              onChange={(e) => setStep(selected.trackId, selected.step, { velocity: Number(e.target.value), on: true })}
            />
          </label>
          <label>
            Probability
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={selNote.probability}
              onChange={(e) => setStep(selected.trackId, selected.step, { probability: Number(e.target.value) })}
            />
          </label>
          <label>
            Micro
            <input
              type="range"
              min={-1}
              max={1}
              step={0.01}
              value={selNote.microTiming}
              onChange={(e) => setStep(selected.trackId, selected.step, { microTiming: Number(e.target.value) })}
            />
          </label>
          <label>
            Ratchet
            <input
              type="range"
              min={1}
              max={8}
              step={1}
              value={selNote.ratchet}
              onChange={(e) => setStep(selected.trackId, selected.step, { ratchet: Number(e.target.value) })}
            />
          </label>
          <label>
            Ghost
            <input
              type="checkbox"
              checked={selNote.ghost}
              onChange={(e) => setStep(selected.trackId, selected.step, { ghost: e.target.checked })}
            />
          </label>
        </div>
      )}
    </section>
  )
}
