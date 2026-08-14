import { useEffect, useRef, useState } from 'react'
import { MicCapture } from '../../audio/recorder'
import { ingestBuffer, nextAssignPad } from '../../library/ingest'
import { useProject } from '../../store/project-store'

export function Recorder({ compact }: { compact?: boolean }) {
  const [phase, setPhase] = useState<'idle' | 'count' | 'rec' | 'preview' | 'err'>('idle')
  const [count, setCount] = useState(3)
  const [level, setLevel] = useState(0)
  const [err, setErr] = useState('')
  const cap = useRef<MicCapture | null>(null)
  const preview = useRef<AudioBuffer | null>(null)
  const raf = useRef(0)
  const assignPad = useProject((s) => s.assignPad)
  const deep = useProject((s) => s.project.mode === 'deep')

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const meter = () => {
    if (cap.current?.recording) {
      setLevel(cap.current.level())
      raf.current = requestAnimationFrame(meter)
    }
  }

  const begin = async () => {
    setErr('')
    setPhase('count')
    setCount(3)
    for (let n = 3; n > 0; n--) {
      setCount(n)
      await new Promise((r) => setTimeout(r, 400))
    }
    try {
      cap.current = new MicCapture()
      await cap.current.start({
        monitor: deep,
        onSilence: () => {
          if (cap.current?.recording) finish()
        },
      })
      setPhase('rec')
      meter()
    } catch {
      setErr('Microphone blocked')
      setPhase('err')
    }
  }

  const finish = () => {
    if (!cap.current) return
    preview.current = cap.current.stop()
    cap.current = null
    setPhase('preview')
    setLevel(0)
  }

  const save = async () => {
    if (!preview.current) return
    await ingestBuffer(preview.current, {
      name: 'Recording',
      category: 'user',
      sourceType: 'recording',
      tags: ['recording', 'mine'],
      assignPad: assignPad ?? nextAssignPad(),
      cleanup: true,
    })
    setPhase('idle')
    preview.current = null
    useProject.setState({ capturePanel: 'none' })
  }

  if (compact) {
    return (
      <button
        type="button"
        className={`btn rec-giant${phase === 'rec' ? ' active rec' : ''}`}
        onClick={() => {
          if (phase === 'idle' || phase === 'err') void begin()
          else if (phase === 'rec') finish()
          else if (phase === 'preview') void save()
        }}
        aria-label="Record"
      >
        {phase === 'count' ? count : phase === 'rec' ? 'Stop' : phase === 'preview' ? 'Keep' : 'Rec'}
      </button>
    )
  }

  return (
    <section className="panel recorder" aria-label="Microphone recorder">
      <strong>Record</strong>
      <div className="meter" aria-hidden="true">
        <i style={{ width: `${Math.round(level * 100)}%` }} />
      </div>
      {err && <p className="err">{err}</p>}
      <div className="row">
        {phase === 'idle' || phase === 'err' ? (
          <button type="button" className="btn rec-giant" onClick={() => void begin()}>
            Rec
          </button>
        ) : null}
        {phase === 'count' && <span className="val">{count}</span>}
        {phase === 'rec' && (
          <button type="button" className="btn rec active" onClick={finish}>
            Stop
          </button>
        )}
        {phase === 'preview' && (
          <>
            <button type="button" className="btn play" onClick={() => void save()}>
              Keep
            </button>
            <button type="button" className="btn" onClick={() => void begin()}>
              Redo
            </button>
          </>
        )}
      </div>
      {deep && (
        <label className="seq-name">
          Pad
          <select
            className="btn"
            value={assignPad}
            onChange={(e) => useProject.setState({ assignPad: Number(e.target.value) })}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <option key={i} value={i}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
      )}
    </section>
  )
}
