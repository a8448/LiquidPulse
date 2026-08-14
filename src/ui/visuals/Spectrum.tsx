import { useEffect, useRef } from 'react'
import { engine } from '../../audio/engine'

export function Spectrum() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const draw = () => {
      const spec = engine.getSpectrum()
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      const n = Math.min(32, spec.length)
      const w = width / n
      for (let i = 0; i < n; i++) {
        const mag = Math.max(0, (spec[i] + 90) / 90)
        const h = mag * height
        ctx.fillStyle = `rgba(62,224,200,${0.35 + mag * 0.5})`
        ctx.fillRect(i * w, height - h, w - 1, h)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return <canvas ref={ref} className="spectrum" width={120} height={36} aria-hidden="true" />
}
