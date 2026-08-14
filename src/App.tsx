import { useEffect, useState } from 'react'
import * as Tone from 'tone'
import { engine } from './audio/engine'
import { useProject } from './store/project-store'
import { hydrateProject, startAutosave } from './persist/autosave'
import { loadAllUserSamples } from './persist/db'
import { padIndexFromKey, enableWebMidi } from './midi/webmidi'
import { AppShell } from './ui/shell/AppShell'
import { Transport } from './ui/transport/Transport'
import { PadGrid } from './ui/pads/PadGrid'
import { Sequencer } from './ui/sequencer/Sequencer'
import { Mixer } from './ui/mixer/Mixer'
import { Library } from './ui/library/Library'
import { Arrangement } from './ui/arrangement/Arrangement'
import { HelpOverlay } from './ui/help/HelpOverlay'
import { LiquidCanvas } from './ui/visuals/LiquidCanvas'
import { Spectrum } from './ui/visuals/Spectrum'
import { BeatStage } from './ui/visuals/BeatStage'
import { CaptureBar } from './ui/library/CaptureBar'
import { Portal } from './ui/shell/Portal'

export default function App() {
  const audioReady = useProject((s) => s.audioReady)
  const togglePlay = useProject((s) => s.togglePlay)
  const setMode = useProject((s) => s.setMode)
  const mode = useProject((s) => s.project.mode)
  const markHelp = useProject((s) => s.markHelp)
  const helpSeen = useProject((s) => s.project.helpSeen)
  const hydrated = useProject((s) => s.hydrated)
  const [flash, setFlash] = useState<Set<number>>(new Set())
  const [booting, setBooting] = useState(false)

  useEffect(() => {
    void hydrateProject()
  }, [])

  useEffect(() => {
    if (!hydrated) return
    return startAutosave()
  }, [hydrated])

  useEffect(() => {
    return engine.subscribe((ev) => {
      if (ev.type === 'step') useProject.setState({ currentStep: ev.step })
      if (ev.type === 'pad') {
        setFlash((prev) => new Set(prev).add(ev.padIndex))
        window.setTimeout(() => {
          setFlash((prev) => {
            const n = new Set(prev)
            n.delete(ev.padIndex)
            return n
          })
        }, 120)
      }
      if (ev.type === 'pattern') useProject.getState().selectPattern(ev.id)
      if (ev.type === 'stop') useProject.setState({ playing: false, currentStep: 0 })
    })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return
      if (e.code === 'Space') {
        e.preventDefault()
        togglePlay()
        return
      }
      if (e.key === '?') {
        useProject.setState({ helpOpen: true })
        return
      }
      if (e.key === 'Tab' && e.shiftKey) {
        e.preventDefault()
        setMode(mode === 'simple' ? 'deep' : mode === 'deep' ? 'toddler' : 'simple')
        return
      }
      const pad = padIndexFromKey(e.key)
      if (pad == null || e.repeat) return
      e.preventDefault()
      void engine.unlock().then(() => engine.triggerPad(pad, 0.9))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [togglePlay, setMode, mode])

  const enter = async () => {
    setBooting(true)
    await engine.unlock()
    const samples = await loadAllUserSamples()
    for (const row of samples) {
      try {
        const ctx = Tone.getContext().rawContext as AudioContext
        const buf = await ctx.decodeAudioData(row.bytes.slice(0))
        engine.registerBuffer(row.meta.id, buf)
      } catch {
        /* skip corrupt sample */
      }
    }
    engine.setProject(useProject.getState().project)
    const midi = await enableWebMidi((pad, vel) => engine.triggerPad(pad, vel))
    useProject.setState({ audioReady: true, midiOn: midi })
    setBooting(false)
  }

  return (
    <>
      <LiquidCanvas />
      {!audioReady && <Portal booting={booting} onEnter={() => void enter()} />}
      <AppShell>
        <Transport />
        <CaptureBar />
        <div className="stage">
          <BeatStage />
          <PadGrid flash={flash} />
          <div className="side">
            <Library />
            <Mixer />
          </div>
        </div>
        <Sequencer />
        <Arrangement />
        <Spectrum />
      </AppShell>
      <HelpOverlay />
      {audioReady && !helpSeen.includes('pads') && (
        <div className="tip" style={{ left: 20, top: 128 }}>
          Tap a pad — higher is louder. Space plays the sequence.
          <div>
            <button type="button" className="btn" style={{ marginTop: 8 }} onClick={() => markHelp('pads')}>
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  )
}
