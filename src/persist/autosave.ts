import { loadCurrentProject, loadLibraryIndex, saveProject } from './db'
import { useProject } from '../store/project-store'
import { hydrateSound } from '../library/hydrate'
import { mergeViz } from '../viz/defaults'

let timer: number | null = null
let lastJson = ''

export async function hydrateProject(): Promise<void> {
  const saved = await loadCurrentProject()
  const index = await loadLibraryIndex().catch(() => [])
  if (saved && saved.version === 1) {
    const fromProject = (saved.userSounds ?? []).map((s) => hydrateSound(s))
    const byId = new Map(fromProject.map((s) => [s.id, s]))
    for (const s of index) if (!byId.has(s.id)) byId.set(s.id, hydrateSound(s))
    useProject.getState().setProject({
      ...saved,
      userSounds: [...byId.values()],
      viz: mergeViz(saved.viz),
    })
  }
  useProject.getState().setHydrated(true)
}

export function startAutosave(): () => void {
  const unsub = useProject.subscribe((state) => {
    const json = JSON.stringify(state.project)
    if (json === lastJson) return
    lastJson = json
    if (timer != null) window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      void saveProject(state.project)
    }, 3000)
  })

  const flush = () => {
    void saveProject(useProject.getState().project)
  }
  document.addEventListener('visibilitychange', flush)
  window.addEventListener('beforeunload', flush)

  return () => {
    unsub()
    document.removeEventListener('visibilitychange', flush)
    window.removeEventListener('beforeunload', flush)
  }
}
