import type { PointerEvent } from 'react'
import { PAD_KEYS } from '../../midi/webmidi'
import { engine } from '../../audio/engine'
import { useProject } from '../../store/project-store'
import { currentPattern } from '../../store/defaults'
import { buildCatalog } from '../../library/catalog'

function velocityFromEvent(el: HTMLElement, ev: PointerEvent): number {
  const r = el.getBoundingClientRect()
  const y = (ev.clientY - r.top) / r.height
  const touch = ev.width > 0 ? Math.min(1, ev.width / 40) : 0
  return Math.min(1, Math.max(0.15, 1 - y * 0.75 + touch * 0.15))
}

export function PadGrid({ flash }: { flash: Set<number> }) {
  const project = useProject((s) => s.project)
  const setPadSound = useProject((s) => s.setPadSound)
  const catalog = buildCatalog(project.userSounds)
  const pattern = currentPattern(project)
  const toddler = project.mode === 'toddler'

  return (
    <div className="pads" role="grid" aria-label="Drum pads">
      {Array.from({ length: 16 }, (_, i) => {
        const sound = catalog.find((s) => s.id === project.padSoundIds[i])
        const track = pattern.tracks[i]
        const color = sound?.color ?? track?.color ?? '#3ee0c8'
        return (
          <button
            key={i}
            type="button"
            className={`pad${flash.has(i) ? ' hit' : ''}`}
            style={{ background: `linear-gradient(160deg, ${color}, color-mix(in srgb, ${color} 55%, #041016))` }}
            aria-label={sound?.name ?? `Pad ${i + 1}`}
            onPointerDown={(ev) => {
              ev.preventDefault()
              ;(ev.currentTarget as HTMLButtonElement).setPointerCapture(ev.pointerId)
              const vel = velocityFromEvent(ev.currentTarget, ev)
              void engine.unlock().then(() => engine.triggerPad(i, vel))
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const id = e.dataTransfer.getData('text/sound-id')
              if (id) setPadSound(i, id)
            }}
          >
            {!toddler && <span className="k">{PAD_KEYS[i].toUpperCase()}</span>}
            <span className="sub">{sound?.name ?? track?.name}</span>
          </button>
        )
      })}
    </div>
  )
}
