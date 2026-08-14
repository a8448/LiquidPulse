import { useEffect, useState } from 'react'

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  if (window.matchMedia('(display-mode: standalone)').matches) return true
  const nav = navigator as Navigator & { standalone?: boolean }
  return Boolean(nav.standalone)
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
}

export function Portal({ booting, onEnter }: { booting: boolean; onEnter: () => void }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setPromptEvent(e as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    if (!promptEvent) return
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setPromptEvent(null)
  }

  const showIosHint = isIos() && !installed

  return (
    <div className="unlock" role="dialog" aria-label="LiquidPulse portal">
      <div className="portal">
        <img className="portal-mark" src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={88} height={88} />
        <h1>LiquidPulse</h1>
        <p className="portal-sub">Pads, dancers, sequencer, and library — one tap.</p>
        <button type="button" className="btn play portal-enter" onClick={onEnter} aria-label="Start LiquidPulse">
          {booting ? 'Warming oscillators…' : 'Tap to enter'}
        </button>
        {promptEvent && !installed && (
          <button type="button" className="btn" onClick={(ev) => void install(ev)}>
            Install app
          </button>
        )}
        {showIosHint && !promptEvent && (
          <p className="portal-ios">On iPhone: Share → Add to Home Screen</p>
        )}
      </div>
    </div>
  )
}
