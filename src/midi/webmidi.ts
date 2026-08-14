export const PAD_KEYS = ['1', '2', '3', '4', 'q', 'w', 'e', 'r', 'a', 's', 'd', 'f', 'z', 'x', 'c', 'v'] as const

export function padIndexFromKey(key: string): number | null {
  const i = (PAD_KEYS as readonly string[]).indexOf(key.toLowerCase())
  return i >= 0 ? i : null
}

type Handler = (note: number, velocity: number) => void

export async function enableWebMidi(onNote: Handler): Promise<boolean> {
  if (!('requestMIDIAccess' in navigator)) return false
  try {
    const access = await navigator.requestMIDIAccess()
    const listen = (port: MIDIInput) => {
      port.onmidimessage = (ev: MIDIMessageEvent) => {
        const d = ev.data
        if (!d || d.length < 3) return
        const status = d[0] & 0xf0
        if (status === 0x90 && d[2] > 0) {
          const note = d[1]
          const vel = d[2] / 127
          const pad = ((note - 36) % 16 + 16) % 16
          onNote(pad, vel)
        }
      }
    }
    access.inputs.forEach((input) => listen(input))
    access.onstatechange = () => access.inputs.forEach((input) => listen(input))
    return true
  } catch {
    return false
  }
}
