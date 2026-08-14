import { useEffect, useRef, useState, type PointerEvent } from 'react'
import * as Tone from 'tone'
import { detectOnsets } from '../../library/analyze'
import { sliceBuffer } from '../../library/enhance'
import { ingestBuffer, nextAssignPad } from '../../library/ingest'
import { useProject } from '../../store/project-store'
import { audioBufferToLike } from '../../library/enhance'

function drawWave(canvas: HTMLCanvasElement, buffer: AudioBuffer, start: number, end: number, onsets: number[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { width, height } = canvas
  ctx.clearRect(0, 0, width, height)
  const data = buffer.getChannelData(0)
  const step = Math.max(1, Math.floor(data.length / width))
  ctx.strokeStyle = 'rgba(62,224,200,0.85)'
  ctx.beginPath()
  for (let x = 0; x < width; x++) {
    let peak = 0
    const i0 = x * step
    for (let i = 0; i < step && i0 + i < data.length; i++) peak = Math.max(peak, Math.abs(data[i0 + i]))
    const y = (1 - peak) * height
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  const dur = buffer.duration
  ctx.fillStyle = 'rgba(139,124,255,0.28)'
  ctx.fillRect((start / dur) * width, 0, ((end - start) / dur) * width, height)
  ctx.fillStyle = 'rgba(251,113,133,0.7)'
  for (const t of onsets) ctx.fillRect((t / dur) * width, 0, 1, height)
}

export function SnippetStudio({ compact }: { compact?: boolean }) {
  const [buffer, setBuffer] = useState<AudioBuffer | null>(null)
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(1)
  const [onsets, setOnsets] = useState<number[]>([])
  const [slices, setSlices] = useState<{ start: number; end: number }[]>([])
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const dragging = useRef<'start' | 'end' | null>(null)
  const assignPad = useProject((s) => s.assignPad)
  const deep = useProject((s) => s.project.mode === 'deep')

  useEffect(() => {
    if (buffer && canvasRef.current) drawWave(canvasRef.current, buffer, start, end, onsets)
  }, [buffer, start, end, onsets])

  const load = async (file: File) => {
    const bytes = await file.arrayBuffer()
    const ctx = Tone.getContext().rawContext as AudioContext
    const audio = await ctx.decodeAudioData(bytes.slice(0))
    setBuffer(audio)
    setStart(0)
    setEnd(Math.min(audio.duration, 1.5))
    setOnsets(detectOnsets(audioBufferToLike(audio)))
    setSlices([])
  }

  const cutOne = async () => {
    if (!buffer) return
    const clip = sliceBuffer(buffer, start, end, 0.012)
    await ingestBuffer(clip, {
      name: 'Snippet',
      category: 'user',
      sourceType: 'snippet',
      tags: ['snippet', 'clip'],
      assignPad: assignPad ?? nextAssignPad(),
      cleanup: false,
      loop: clip.duration > 1.2,
    })
    useProject.setState({ capturePanel: 'none' })
  }

  const cutAll = async () => {
    if (!buffer) return
    const regions = slices.length ? slices : [{ start, end }]
    for (let i = 0; i < regions.length; i++) {
      const clip = sliceBuffer(buffer, regions[i].start, regions[i].end, 0.01)
      await ingestBuffer(clip, {
        name: `Snippet ${i + 1}`,
        category: 'user',
        sourceType: 'snippet',
        tags: ['snippet', 'batch'],
        assignPad: i === 0 ? assignPad : undefined,
      })
    }
    useProject.setState({ capturePanel: 'none' })
  }

  const onPointer = (ev: PointerEvent<HTMLCanvasElement>) => {
    if (!buffer || !canvasRef.current) return
    const r = canvasRef.current.getBoundingClientRect()
    const t = ((ev.clientX - r.left) / r.width) * buffer.duration
    const mid = (start + end) / 2
    if (!dragging.current) dragging.current = t < mid ? 'start' : 'end'
    if (dragging.current === 'start') setStart(Math.max(0, Math.min(t, end - 0.05)))
    else setEnd(Math.min(buffer.duration, Math.max(t, start + 0.05)))
  }

  return (
    <section className="panel snippet" aria-label="Song snippet cutter">
      {!compact && <strong>Cut</strong>}
      <label className="btn" style={{ display: 'block' }}>
        Load song
        <input
          type="file"
          accept="audio/*"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void load(f)
            e.target.value = ''
          }}
        />
      </label>
      <canvas
        ref={canvasRef}
        className="wave"
        width={640}
        height={compact ? 72 : 110}
        onPointerDown={onPointer}
        onPointerMove={(e) => dragging.current && onPointer(e)}
        onPointerUp={() => {
          dragging.current = null
        }}
        onPointerLeave={() => {
          dragging.current = null
        }}
      />
      {buffer && (
        <div className="row">
          <button type="button" className="btn play" onClick={() => void cutOne()}>
            Cut
          </button>
          {deep && (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => setSlices((s) => [...s, { start, end }])}
              >
                Add slice
              </button>
              <button type="button" className="btn" onClick={() => void cutAll()}>
                Cut all ({slices.length || 1})
              </button>
            </>
          )}
        </div>
      )}
    </section>
  )
}
