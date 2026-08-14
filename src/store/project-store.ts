import { create } from 'zustand'
import type { AppMode, EmotionTag, GrooveId, Project, SourceType, StepNote, UserSampleMeta } from './types'
import { createDefaultProject, currentPattern, resizePattern } from './defaults'
import { applyHitsToTracks, quantizeExistingSteps } from '../audio/quantize'
import { applyGrooveToPattern, GROOVE_SWING } from '../audio/scheduler'
import { applyLiquidFlow, randomizeWithConstraints } from '../library/flow'
import { engine } from '../audio/engine'
import { emptyStep } from './types'

interface LPState {
  project: Project
  playing: boolean
  recording: boolean
  audioReady: boolean
  currentStep: number
  selected: { trackId: string; step: number } | null
  libraryQuery: string
  libraryCategory: string
  libraryEmotion: EmotionTag | 'all'
  librarySource: SourceType | 'all'
  libraryQuick: 'all' | 'favorites' | 'recent' | 'recordings' | 'clips'
  selectedSoundId: string | null
  capturePanel: 'none' | 'rec' | 'cut'
  assignPad: number
  batchIds: string[]
  helpOpen: boolean
  aboutOpen: boolean
  midiOn: boolean
  flash: number[]
  userSamples: UserSampleMeta[]
  hydrated: boolean
  setProject: (p: Project) => void
  patch: (fn: (p: Project) => Project) => void
  setMode: (mode: AppMode) => void
  setBpm: (bpm: number) => void
  setSwing: (swing: number) => void
  setEmotion: (emotion: number) => void
  togglePlay: () => void
  stop: () => void
  toggleRecord: () => void
  putOnTrack: () => void
  toggleStep: (trackId: string, step: number) => void
  setStep: (trackId: string, step: number, note: Partial<StepNote>) => void
  setTrack: (trackId: string, patch: Record<string, unknown>) => void
  setPatternLength: (length: 16 | 32 | 64) => void
  selectPattern: (id: string) => void
  setPadSound: (padIndex: number, soundId: string) => void
  applyGroove: (id: GrooveId) => void
  liquidFlow: () => void
  randomizeTrack: (trackId: string) => void
  markHelp: (id: string) => void
  setHydrated: (v: boolean) => void
  toggleFavorite: (id: string) => void
}

function sync(project: Project) {
  engine.setProject(project)
}

export const useProject = create<LPState>((set, get) => ({
  project: createDefaultProject(),
  playing: false,
  recording: false,
  audioReady: false,
  currentStep: 0,
  selected: null,
  libraryQuery: '',
  libraryCategory: 'all',
  libraryEmotion: 'all',
  librarySource: 'all',
  libraryQuick: 'all',
  selectedSoundId: null,
  capturePanel: 'none',
  assignPad: 0,
  batchIds: [],
  helpOpen: false,
  aboutOpen: false,
  midiOn: false,
  flash: [],
  userSamples: [],
  hydrated: false,
  setProject: (p) => {
    sync(p)
    set({ project: p })
  },
  patch: (fn) => {
    const p = fn(get().project)
    sync(p)
    set({ project: p })
  },
  setMode: (mode) => {
    get().patch((p) => ({
      ...p,
      mode,
      quantizeOn: mode === 'toddler' ? true : p.quantizeOn,
    }))
  },
  setBpm: (bpm) => get().patch((p) => ({ ...p, bpm: Math.min(180, Math.max(70, bpm)) })),
  setSwing: (swing) => get().patch((p) => ({ ...p, swing })),
  setEmotion: (emotion) => get().patch((p) => ({ ...p, emotion })),
  togglePlay: () => {
    if (!engine.isReady()) return
    if (engine.isPlaying()) {
      engine.stop()
      set({ playing: false, currentStep: 0 })
    } else {
      engine.start()
      set({ playing: true })
    }
  },
  stop: () => {
    engine.stop()
    set({ playing: false, currentStep: 0 })
  },
  toggleRecord: () => {
    const next = !get().recording
    engine.setRecording(next)
    if (next && !engine.isPlaying()) {
      engine.start()
      set({ recording: true, playing: true })
    } else {
      set({ recording: next })
    }
  },
  putOnTrack: () => {
    const hits = engine.getHits()
    const { project } = get()
    const pattern = currentPattern(project)
    const strength = project.quantizeOn ? project.quantizeStrength : 0
    const tracks = hits.length
      ? applyHitsToTracks(hits, pattern.tracks, project.bpm, pattern.length, strength, true)
      : quantizeExistingSteps(pattern.tracks, strength, true)
    get().patch((p) => ({
      ...p,
      patterns: p.patterns.map((pat) => (pat.id === pattern.id ? { ...pat, tracks } : pat)),
    }))
    engine.clearHits()
  },
  toggleStep: (trackId, step) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const tracks = pattern.tracks.map((t) => {
        if (t.id !== trackId) return t
        const note = t.steps[step]
        const next = note.on ? emptyStep() : { ...emptyStep(), on: true }
        const steps = t.steps.slice()
        steps[step] = next
        return { ...t, steps }
      })
      return {
        ...p,
        patterns: p.patterns.map((pat) => (pat.id === pattern.id ? { ...pat, tracks } : pat)),
      }
    })
    set({ selected: { trackId, step } })
  },
  setStep: (trackId, step, note) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const tracks = pattern.tracks.map((t) => {
        if (t.id !== trackId) return t
        const steps = t.steps.slice()
        steps[step] = { ...steps[step], ...note }
        return { ...t, steps }
      })
      return {
        ...p,
        patterns: p.patterns.map((pat) => (pat.id === pattern.id ? { ...pat, tracks } : pat)),
      }
    })
  },
  setTrack: (trackId, patch) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const tracks = pattern.tracks.map((t) => (t.id === trackId ? { ...t, ...patch } : t))
      return {
        ...p,
        patterns: p.patterns.map((pat) => (pat.id === pattern.id ? { ...pat, tracks } : pat)),
      }
    })
  },
  setPatternLength: (length) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const next = resizePattern(pattern, length)
      return { ...p, patterns: p.patterns.map((pat) => (pat.id === pattern.id ? next : pat)) }
    })
  },
  selectPattern: (id) => get().patch((p) => ({ ...p, currentPatternId: id })),
  setPadSound: (padIndex, soundId) => {
    get().patch((p) => {
      const ids = p.padSoundIds.slice()
      ids[padIndex] = soundId
      return { ...p, padSoundIds: ids }
    })
  },
  applyGroove: (id) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const grooved = applyGrooveToPattern(pattern, id)
      return {
        ...p,
        grooveId: id,
        swing: GROOVE_SWING[id],
        humanize: id === 'humanize' ? 0.22 : p.humanize,
        patterns: p.patterns.map((pat) => (pat.id === pattern.id ? grooved : pat)),
      }
    })
  },
  liquidFlow: () => {
    get().patch((p) => {
      const pattern = applyLiquidFlow(currentPattern(p))
      return { ...p, patterns: p.patterns.map((pat) => (pat.id === pattern.id ? pattern : pat)) }
    })
  },
  randomizeTrack: (trackId) => {
    get().patch((p) => {
      const pattern = currentPattern(p)
      const tracks = pattern.tracks.map((t) => (t.id === trackId ? randomizeWithConstraints(t) : t))
      return { ...p, patterns: p.patterns.map((pat) => (pat.id === pattern.id ? { ...pat, tracks } : pat)) }
    })
  },
  markHelp: (id) => {
    get().patch((p) => (p.helpSeen.includes(id) ? p : { ...p, helpSeen: [...p.helpSeen, id] }))
  },
  setHydrated: (v) => set({ hydrated: v }),
  toggleFavorite: (id) => {
    get().patch((p) => ({
      ...p,
      userSounds: p.userSounds.map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s)),
    }))
  },
}))
