import type { ChangeEvent } from 'react'
import { useProject } from '../../store/project-store'
import { currentPattern } from '../../store/defaults'

export function Mixer() {
  const project = useProject((s) => s.project)
  const setTrack = useProject((s) => s.setTrack)
  const selected = useProject((s) => s.selected)
  const pattern = currentPattern(project)
  const track = selected
    ? pattern.tracks.find((t) => t.id === selected.trackId)
    : pattern.tracks[0]
  if (!track) return null

  const bind = (key: string) => (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value)
    setTrack(track.id, { [key]: v })
  }

  return (
    <section className="panel mixer" aria-label="Track mixer">
      <strong>{track.name}</strong>
      <div className="mix-row">
        <span>Vol</span>
        <input type="range" min={0} max={1.2} step={0.01} value={track.volume} onChange={bind('volume')} />
      </div>
      <div className="mix-row">
        <span>Pan</span>
        <input type="range" min={-1} max={1} step={0.01} value={track.pan} onChange={bind('pan')} />
      </div>
      <div className="mix-row">
        <span>HP</span>
        <input type="range" min={0} max={1} step={0.01} value={track.filterHp} onChange={bind('filterHp')} />
      </div>
      <div className="mix-row">
        <span>LP</span>
        <input type="range" min={0} max={1} step={0.01} value={track.filterLp} onChange={bind('filterLp')} />
      </div>
      <div className="mix-row">
        <span>Verb</span>
        <input type="range" min={0} max={1} step={0.01} value={track.reverbSend} onChange={bind('reverbSend')} />
      </div>
      <div className="mix-row">
        <span>Delay</span>
        <input type="range" min={0} max={1} step={0.01} value={track.delaySend} onChange={bind('delaySend')} />
      </div>
      <div className="mix-row">
        <span>Drive</span>
        <input type="range" min={0} max={1} step={0.01} value={track.drive} onChange={bind('drive')} />
      </div>
      <div className="mix-row">
        <span>Crush</span>
        <input type="range" min={0} max={1} step={0.01} value={track.bitcrush} onChange={bind('bitcrush')} />
      </div>
      <div className="mix-row">
        <span>Pitch</span>
        <input type="range" min={-12} max={12} step={1} value={track.pitch} onChange={bind('pitch')} />
      </div>
      <div className="mix-row">
        <span>Attack</span>
        <input type="range" min={0} max={1} step={0.01} value={track.attack} onChange={bind('attack')} />
      </div>
      <div className="mix-row">
        <span>Decay</span>
        <input type="range" min={0} max={1} step={0.01} value={track.decay} onChange={bind('decay')} />
      </div>
      <div className="mix-row">
        <span>Start</span>
        <input type="range" min={0} max={0.9} step={0.01} value={track.sampleStart} onChange={bind('sampleStart')} />
      </div>
      <div className="mix-row">
        <span>End</span>
        <input type="range" min={0.1} max={1} step={0.01} value={track.sampleEnd} onChange={bind('sampleEnd')} />
      </div>
      <div className="row">
        <label>
          <input type="checkbox" checked={track.reverse} onChange={bind('reverse')} /> Reverse
        </label>
        <label>
          <input type="checkbox" checked={track.muted} onChange={bind('muted')} /> Mute
        </label>
        <label>
          <input type="checkbox" checked={track.solo} onChange={bind('solo')} /> Solo
        </label>
      </div>
    </section>
  )
}
