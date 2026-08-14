import type { ReactNode } from 'react'
import { useProject } from '../../store/project-store'
import type { AppMode } from '../../store/types'

export function AppShell({ children }: { children: ReactNode }) {
  const project = useProject((s) => s.project)
  const setMode = useProject((s) => s.setMode)
  const patch = useProject((s) => s.patch)
  const midiOn = useProject((s) => s.midiOn)

  return (
    <div
      className="app"
      data-mode={project.mode}
      data-contrast={project.highContrast ? 'high' : 'normal'}
      data-motion={project.reducedMotion ? 'reduce' : 'full'}
    >
      <header className="header">
        <div className="brand">
          <svg className="logo-drop" viewBox="0 0 64 64" aria-hidden="true">
            <path d="M32 8c8 12 18 18 18 30a18 18 0 1 1-36 0c0-12 10-18 18-30z" fill="#3ee0c8" />
          </svg>
          <div>
            LiquidPulse
            <small>Local liquid instrument</small>
          </div>
        </div>
        <div className="row">
          {(['simple', 'deep', 'toddler'] as AppMode[]).map((m) => (
            <button key={m} type="button" className={`btn${project.mode === m ? ' active' : ''}`} onClick={() => setMode(m)}>
              {m === 'simple' ? 'Simple' : m === 'deep' ? 'Deep' : 'Toddler'}
            </button>
          ))}
          <button type="button" className="btn" onClick={() => useProject.setState({ helpOpen: true })} aria-label="Help">
            ?
          </button>
          <button type="button" className="btn" onClick={() => useProject.setState({ aboutOpen: true })}>
            About
          </button>
          <button
            type="button"
            className={`btn${project.highContrast ? ' active' : ''}`}
            onClick={() => patch((p) => ({ ...p, highContrast: !p.highContrast }))}
          >
            Contrast
          </button>
          <button
            type="button"
            className={`btn${project.reducedMotion ? ' active' : ''}`}
            onClick={() => patch((p) => ({ ...p, reducedMotion: !p.reducedMotion }))}
          >
            Calm
          </button>
          {midiOn && <span className="seq-name">MIDI</span>}
        </div>
      </header>
      {children}
    </div>
  )
}
