import { useProject } from '../../store/project-store'
import { currentPattern } from '../../store/defaults'
import { engine } from '../../audio/engine'
import { downloadBlob } from '../../audio/export-wav'
import { midiToBlob, patternToMidi } from '../../audio/export-midi'
import type { GrooveId } from '../../store/types'

const GROOVES: { id: GrooveId; label: string }[] = [
  { id: 'straight', label: 'Straight' },
  { id: 'liquid-shuffle', label: 'Liquid' },
  { id: 'half-time', label: 'Half-time' },
  { id: 'broken-beat', label: 'Broken' },
  { id: 'sixteenth-swing', label: '16th swing' },
  { id: 'humanize', label: 'Human' },
]

export function Transport() {
  const project = useProject((s) => s.project)
  const playing = useProject((s) => s.playing)
  const recording = useProject((s) => s.recording)
  const togglePlay = useProject((s) => s.togglePlay)
  const toggleRecord = useProject((s) => s.toggleRecord)
  const setBpm = useProject((s) => s.setBpm)
  const setSwing = useProject((s) => s.setSwing)
  const setEmotion = useProject((s) => s.setEmotion)
  const putOnTrack = useProject((s) => s.putOnTrack)
  const liquidFlow = useProject((s) => s.liquidFlow)
  const applyGroove = useProject((s) => s.applyGroove)
  const patch = useProject((s) => s.patch)
  const selectPattern = useProject((s) => s.selectPattern)
  const deep = project.mode === 'deep'

  return (
    <div className="transport" role="toolbar" aria-label="Transport">
      <button type="button" className={`btn play${playing ? ' active' : ''}`} onClick={togglePlay} aria-label={playing ? 'Stop' : 'Play'}>
        {playing ? 'Stop' : 'Play'}
      </button>
      <button type="button" className={`btn rec${recording ? ' active' : ''}`} onClick={toggleRecord} aria-label="Record">
        Rec
      </button>
      <button type="button" className="btn" onClick={putOnTrack} title="Snap free playing onto the grid while keeping feel">
        Put on track
      </button>
      <div className="dial">
        <label htmlFor="bpm">Tempo</label>
        <input id="bpm" type="range" min={70} max={180} value={project.bpm} onChange={(e) => setBpm(Number(e.target.value))} />
        <span className="val">{project.bpm} BPM</span>
      </div>
      <div className="dial">
        <label htmlFor="swing">Swing</label>
        <input id="swing" type="range" min={0} max={1} step={0.01} value={project.swing} onChange={(e) => setSwing(Number(e.target.value))} />
        <span className="val">{Math.round(project.swing * 100)}%</span>
      </div>
      <div className="dial">
        <label htmlFor="emotion">Emotion</label>
        <input id="emotion" type="range" min={0} max={1} step={0.01} value={project.emotion} onChange={(e) => setEmotion(Number(e.target.value))} />
        <span className="val">Liquid</span>
      </div>
      {deep && (
        <>
          <label className="dial deep-only">
            Quantize
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={project.quantizeStrength}
              onChange={(e) => patch((p) => ({ ...p, quantizeStrength: Number(e.target.value), quantizeOn: true }))}
            />
          </label>
          <select
            className="btn"
            value={project.grooveId}
            onChange={(e) => applyGroove(e.target.value as GrooveId)}
            aria-label="Groove template"
          >
            {GROOVES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={liquidFlow}>
            Liquid Flow
          </button>
          <div className="row">
            {project.patterns.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`btn${p.id === project.currentPatternId ? ' active' : ''}`}
                onClick={() => selectPattern(p.id)}
              >
                {p.name}
              </button>
            ))}
          </div>
          <label className="btn">
            <input
              type="checkbox"
              checked={project.chainEnabled}
              onChange={(e) => patch((p) => ({ ...p, chainEnabled: e.target.checked }))}
            />{' '}
            Chain
          </label>
        </>
      )}
      <button
        type="button"
        className="btn"
        onClick={async () => {
          const blob = await engine.exportMix(2)
          downloadBlob(blob, `${project.name}.wav`)
        }}
      >
        WAV
      </button>
      {deep && (
        <>
          <button
            type="button"
            className="btn deep-only"
            onClick={async () => {
              downloadBlob(await engine.exportStem('drums'), 'stems-drums.wav')
              downloadBlob(await engine.exportStem('bass'), 'stems-bass.wav')
              downloadBlob(await engine.exportStem('music'), 'stems-music.wav')
            }}
          >
            Stems
          </button>
          <button
            type="button"
            className="btn deep-only"
            onClick={() => {
              const midi = patternToMidi(currentPattern(project), project.bpm, project.name)
              downloadBlob(midiToBlob(midi), `${project.name}.mid`)
            }}
          >
            MIDI
          </button>
          <button type="button" className="btn" onPointerDown={() => engine.stutter(true)} onPointerUp={() => engine.stutter(false)}>
            Stutter
          </button>
        </>
      )}
    </div>
  )
}
