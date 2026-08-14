import { useProject } from '../../store/project-store'

const TIPS: { id: string; title: string; body: string }[] = [
  { id: 'pads', title: 'Pads', body: 'Tap a pad to play. Hit higher on the pad for more velocity. Keys 1-4 QWER ASDF ZXCV also fire pads.' },
  { id: 'modes', title: 'Modes', body: 'Simple is giant colorful pads. Deep adds mixer, library, grooves, and per-step editing. Toddler hides text so anyone can jam.' },
  { id: 'seq', title: 'Sequencer', body: 'Click a cell to place a hit. In Deep mode, select a step to set velocity, probability, micro-timing, ratchet, and ghost notes.' },
  { id: 'groove', title: 'Groove', body: 'Swing delays off-beat 16ths. Put on track snaps free playing to the grid while keeping a little human feel. Emotion opens the filter and adds space.' },
  { id: 'library', title: 'Library', body: 'Simple Mode: Rec, Cut, and color chips swap the 16 pads. Deep Mode: search, similar sounds, quick adjust (brighter/darker/liquid), mic record, and song-snippet cutting. Everything stays on this device.' },
  { id: 'viz', title: 'Dancers', body: 'Cats and pixel characters dance on the beat. Tap a thumbnail or the arrows to swap. Chill / Dance / Hyper / Silly change how hard they bounce. Deep Mode adds show/hide, size, position, and kick/snare mapping.' },
]

export function HelpOverlay() {
  const open = useProject((s) => s.helpOpen)
  const about = useProject((s) => s.aboutOpen)
  if (!open && !about) return null

  return (
    <div className="help" role="dialog" aria-modal="true">
      <div className="help-card">
        <h2>{about ? 'About LiquidPulse' : 'How it works'}</h2>
        {about ? (
          <p>
            LiquidPulse is a local-first liquid drum & bass instrument. Sounds in the starter kit are
            procedurally generated (no third-party samples bundled). You can import your own WAV/MP3.
            Code is MIT. Dancers use CC0 sprite sheets (SpriteCook, Kenney, OpenGameArt) — see public/assets/sprites/CREDITS.md.
          </p>
        ) : (
          <dl>
            {TIPS.map((t) => (
              <div key={t.id}>
                <dt>{t.title}</dt>
                <dd>{t.body}</dd>
              </div>
            ))}
          </dl>
        )}
        <button
          type="button"
          className="btn"
          style={{ marginTop: 16 }}
          onClick={() => useProject.setState({ helpOpen: false, aboutOpen: false })}
        >
          Close
        </button>
      </div>
    </div>
  )
}
