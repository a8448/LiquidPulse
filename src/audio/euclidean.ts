/** Bjorklund Euclidean rhythm. */
export function euclidean(steps: number, pulses: number, rotation = 0): boolean[] {
  const n = Math.max(1, Math.floor(steps))
  const p = Math.max(0, Math.min(n, Math.floor(pulses)))
  if (p === 0) return Array(n).fill(false)
  if (p === n) return Array(n).fill(true)

  const pattern: boolean[] = []
  let bucket = 0
  for (let i = 0; i < n; i++) {
    bucket += p
    if (bucket >= n) {
      bucket -= n
      pattern.push(true)
    } else {
      pattern.push(false)
    }
  }
  const rot = ((rotation % n) + n) % n
  return pattern.slice(rot).concat(pattern.slice(0, rot))
}

export function complementaryHats(kickSteps: boolean[]): boolean[] {
  return kickSteps.map((kick, i) => !kick && i % 2 === 1)
}
