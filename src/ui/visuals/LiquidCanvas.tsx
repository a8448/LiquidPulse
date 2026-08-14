import { useEffect, useRef } from 'react'
import { engine } from '../../audio/engine'
import { useProject } from '../../store/project-store'

export function LiquidCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useProject((s) => s.project.reducedMotion)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas || reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    const blobs = Array.from({ length: 5 }, (_, i) => ({
      x: 0.2 + i * 0.15,
      y: 0.35 + (i % 3) * 0.12,
      r: 80 + i * 18,
      p: i,
    }))

    const draw = () => {
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      const energy = engine.getMeter()
      const t = performance.now() / 3000
      blobs.forEach((b) => {
        const x = (b.x + Math.sin(t + b.p) * 0.05) * width
        const y = (b.y + Math.cos(t * 0.8 + b.p) * 0.04) * height
        const g = ctx.createRadialGradient(x, y, 10, x, y, b.r * (1 + energy))
        g.addColorStop(0, `rgba(62,224,200,${0.07 + energy * 0.12})`)
        g.addColorStop(1, 'rgba(62,224,200,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(x, y, b.r * (1 + energy * 0.4), 0, Math.PI * 2)
        ctx.fill()
      })
      raf = requestAnimationFrame(draw)
    }
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)
    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reduced])

  return <canvas ref={ref} className="liquid-bg" aria-hidden="true" />
}
