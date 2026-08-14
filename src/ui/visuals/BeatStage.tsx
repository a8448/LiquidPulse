import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppMode } from '../../store/types'
import { useProject } from '../../store/project-store'
import { attachBeatBus } from '../../viz/beat-bus'
import { PulseStage } from '../../viz/stage'
import { ROSTER } from '../../viz/roster'
import type { VizPreset, VizSettings, VizSlot } from '../../viz/types'

const PRESETS: VizPreset[] = ['chill', 'dance', 'hyper', 'silly']

export function BeatStage() {
  const mode = useProject((s) => s.project.mode)
  const viz = useProject((s) => s.project.viz)
  const reduced = useProject((s) => s.project.reducedMotion)
  const playing = useProject((s) => s.playing)
  const bpm = useProject((s) => s.project.bpm)
  const patch = useProject((s) => s.patch)
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stageRef = useRef<PulseStage | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => attachBeatBus(), [])

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas || !viz.enabled) return
    let cancelled = false
    let stage: PulseStage | null = null
    void (async () => {
      stage = await PulseStage.create(canvas, host)
      if (cancelled) {
        stage.destroy()
        return
      }
      stageRef.current = stage
      setReady(true)
    })()
    return () => {
      cancelled = true
      stage?.destroy()
      stageRef.current = null
      setReady(false)
    }
  }, [viz.enabled])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !viz.enabled) return
    stage.setTransport(playing, bpm, reduced)
    void stage.apply(viz, mode)
  }, [viz, mode, playing, bpm, reduced, ready])

  const setViz = (fn: (v: VizSettings) => VizSettings) => {
    patch((p) => ({ ...p, viz: fn(p.viz) }))
  }

  const cycle = (dir: -1 | 1) => {
    const ids = ROSTER.map((c) => c.id)
    const i = Math.max(0, ids.indexOf(viz.featuredId))
    const next = ids[(i + dir + ids.length) % ids.length]
    setViz((v) => ({
      ...v,
      featuredId: next,
      slots: v.slots.map((s) => (s.id === next ? { ...s, visible: true } : s)),
    }))
  }

  if (!viz.enabled) {
    return (
      <div className="viz-panel viz-panel-off">
        <button type="button" className="btn" onClick={() => setViz((v) => ({ ...v, enabled: true }))}>
          Show dancers
        </button>
      </div>
    )
  }

  return (
    <div className="viz-panel" ref={hostRef}>
      <canvas ref={canvasRef} className="viz-canvas" aria-hidden="true" />
      {!ready && <div className="viz-loading">Loading dancers…</div>}
      <VizDock mode={mode} cycle={cycle} setViz={setViz} />
    </div>
  )
}

function VizDock({
  mode,
  cycle,
  setViz,
}: {
  mode: AppMode
  cycle: (dir: -1 | 1) => void
  setViz: (fn: (v: VizSettings) => VizSettings) => void
}) {
  const viz = useProject((s) => s.project.viz)
  const deep = mode === 'deep'
  const toddler = mode === 'toddler'
  const byType = useMemo(() => {
    return {
      cat: ROSTER.filter((c) => c.type === 'cat'),
      anime: ROSTER.filter((c) => c.type === 'anime'),
      fun: ROSTER.filter((c) => c.type === 'fun'),
    }
  }, [])

  return (
    <div className="viz-dock">
      <button type="button" className="btn viz-nav" aria-label="Previous character" onClick={() => cycle(-1)}>
        ‹
      </button>
      <div className="viz-thumbs" role="listbox" aria-label="Characters">
        {(['cat', 'anime', 'fun'] as const).map((type) => (
          <div key={type} className="viz-group">
            {byType[type].map((c) => {
              const slot = viz.slots.find((s) => s.id === c.id)
              const on = viz.featuredId === c.id
              const hidden = slot ? !slot.visible : true
              return (
                <button
                  key={c.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={`viz-thumb${on ? ' on' : ''}${hidden && deep ? ' dim' : ''}`}
                  title={c.name}
                  onClick={() => {
                    setViz((v) => ({
                      ...v,
                      featuredId: c.id,
                      slots: v.slots.map((s) => (s.id === c.id ? { ...s, visible: true } : s)),
                    }))
                  }}
                >
                  <img src={c.thumb} alt={c.name} />
                  {!toddler && <span>{c.name}</span>}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <button type="button" className="btn viz-nav" aria-label="Next character" onClick={() => cycle(1)}>
        ›
      </button>
      <div className="viz-presets">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            className={`btn${viz.preset === p ? ' active' : ''}`}
            onClick={() => setViz((v) => ({ ...v, preset: p }))}
          >
            {p}
          </button>
        ))}
        <button type="button" className="btn" onClick={() => setViz((v) => ({ ...v, enabled: false }))}>
          Hide
        </button>
      </div>
      {deep && <DeepVizControls slots={viz.slots} />}
    </div>
  )
}

function DeepVizControls({ slots }: { slots: VizSlot[] }) {
  const viz = useProject((s) => s.project.viz)
  const patch = useProject((s) => s.patch)
  const setViz = (fn: (v: VizSettings) => VizSettings) => patch((p) => ({ ...p, viz: fn(p.viz) }))

  return (
    <div className="viz-deep">
      <div className="row">
        {(['spectrum', 'waveform', 'particles'] as const).map((layer) => (
          <button
            key={layer}
            type="button"
            className={`btn${viz.layers[layer] ? ' active' : ''}`}
            onClick={() => setViz((v) => ({ ...v, layers: { ...v.layers, [layer]: !v.layers[layer] } }))}
          >
            {layer}
          </button>
        ))}
      </div>
      <div className="viz-knobs">
        {(['kick', 'snare', 'bass', 'mid', 'high'] as const).map((k) => (
          <label key={k}>
            {k}
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={viz.mapping[k]}
              onChange={(e) =>
                setViz((v) => ({ ...v, mapping: { ...v.mapping, [k]: Number(e.target.value) } }))
              }
            />
          </label>
        ))}
      </div>
      <div className="viz-slots">
        {slots.map((slot) => {
          const name = ROSTER.find((c) => c.id === slot.id)?.name ?? slot.id
          return (
            <div key={slot.id} className="viz-slot">
              <button
                type="button"
                className={`btn${slot.visible ? ' active' : ''}`}
                onClick={() =>
                  setViz((v) => ({
                    ...v,
                    slots: v.slots.map((s) => (s.id === slot.id ? { ...s, visible: !s.visible } : s)),
                  }))
                }
              >
                {name}
              </button>
              {slot.visible && (
                <>
                  <label>
                    size
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.05}
                      value={slot.scale}
                      onChange={(e) =>
                        setViz((v) => ({
                          ...v,
                          slots: v.slots.map((s) =>
                            s.id === slot.id ? { ...s, scale: Number(e.target.value) } : s,
                          ),
                        }))
                      }
                    />
                  </label>
                  <label>
                    x
                    <input
                      type="range"
                      min={0.08}
                      max={0.92}
                      step={0.01}
                      value={slot.x}
                      onChange={(e) =>
                        setViz((v) => ({
                          ...v,
                          slots: v.slots.map((s) => (s.id === slot.id ? { ...s, x: Number(e.target.value) } : s)),
                        }))
                      }
                    />
                  </label>
                  <label>
                    y
                    <input
                      type="range"
                      min={0.45}
                      max={0.95}
                      step={0.01}
                      value={slot.y}
                      onChange={(e) =>
                        setViz((v) => ({
                          ...v,
                          slots: v.slots.map((s) => (s.id === slot.id ? { ...s, y: Number(e.target.value) } : s)),
                        }))
                      }
                    />
                  </label>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
