import { buildCatalog } from '../../library/catalog'
import { filterCatalog, similarSounds, type LibraryFilter } from '../../library/search'
import { ingestBuffer } from '../../library/ingest'
import { engine } from '../../audio/engine'
import { useProject } from '../../store/project-store'
import type { EmotionTag, SourceType } from '../../store/types'
import { QuickAdjust } from './QuickAdjust'
import { Recorder } from './Recorder'
import { SnippetStudio } from './SnippetStudio'
import * as Tone from 'tone'

export function Library() {
  const project = useProject((s) => s.project)
  const query = useProject((s) => s.libraryQuery)
  const category = useProject((s) => s.libraryCategory)
  const emotion = useProject((s) => s.libraryEmotion)
  const source = useProject((s) => s.librarySource)
  const quick = useProject((s) => s.libraryQuick)
  const selectedId = useProject((s) => s.selectedSoundId)
  const batchIds = useProject((s) => s.batchIds)
  const catalog = buildCatalog(project.userSounds)
  const filter: LibraryFilter = { query, category, emotion, source, quick }
  const filtered = filterCatalog(catalog, filter)
  const selected = catalog.find((s) => s.id === selectedId) ?? filtered[0]
  const similar = selected ? similarSounds(selected.id, catalog) : []

  return (
    <section className="panel library" aria-label="Sample library">
      <strong>Library</strong>
      <input
        type="search"
        placeholder="Search name, tag, emotion…"
        value={query}
        onChange={(e) => useProject.setState({ libraryQuery: e.target.value })}
      />
      <div className="row" style={{ marginTop: 8 }}>
        <select className="btn" value={category} onChange={(e) => useProject.setState({ libraryCategory: e.target.value })}>
          <option value="all">All</option>
          <option value="kick">Kicks</option>
          <option value="snare">Snares</option>
          <option value="hat">Hats</option>
          <option value="perc">Perc</option>
          <option value="bass">Bass</option>
          <option value="melodic">Melodic</option>
          <option value="vocal">Vocal</option>
          <option value="loop">Loops</option>
          <option value="fx">FX</option>
          <option value="tone">Tones</option>
          <option value="user">User</option>
        </select>
        <select
          className="btn"
          value={emotion}
          onChange={(e) => useProject.setState({ libraryEmotion: e.target.value as EmotionTag | 'all' })}
        >
          <option value="all">Emotion</option>
          <option value="uplift">Uplift</option>
          <option value="nocturnal">Nocturnal</option>
          <option value="warm">Warm</option>
          <option value="kinetic">Kinetic</option>
          <option value="hypnotic">Hypnotic</option>
        </select>
        <select
          className="btn"
          value={source}
          onChange={(e) => useProject.setState({ librarySource: e.target.value as SourceType | 'all' })}
        >
          <option value="all">Source</option>
          <option value="generated">Kit</option>
          <option value="import">Import</option>
          <option value="recording">Mic</option>
          <option value="snippet">Clips</option>
        </select>
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        {(['all', 'favorites', 'recent', 'recordings', 'clips'] as const).map((q) => (
          <button key={q} type="button" className={`btn${quick === q ? ' active' : ''}`} onClick={() => useProject.setState({ libraryQuick: q })}>
            {q}
          </button>
        ))}
      </div>
      <div className="sound-list">
        {filtered.slice(0, 80).map((s) => (
          <button
            key={s.id}
            type="button"
            className={`sound${selected?.id === s.id ? ' active' : ''}${batchIds.includes(s.id) ? ' batched' : ''}`}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/sound-id', s.id)}
            onClick={(e) => {
              if (e.shiftKey) {
                const next = batchIds.includes(s.id) ? batchIds.filter((id) => id !== s.id) : [...batchIds, s.id]
                useProject.setState({ batchIds: next, selectedSoundId: s.id })
              } else {
                useProject.setState({ selectedSoundId: s.id })
                engine.preview(s)
              }
            }}
            style={{ borderLeft: `3px solid ${s.color}` }}
          >
            <span>{s.name}</span>
            <small>
              {s.variation} {s.favorite ? '★' : ''}
            </small>
          </button>
        ))}
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)' }}>Drag onto a pad. Shift-click to batch.</p>
      {selected && <QuickAdjust sound={selected} />}
      <div className="row" style={{ marginTop: 8 }}>
        {similar.slice(0, 4).map((s) => (
          <button key={s.id} type="button" className="btn" onClick={() => useProject.setState({ selectedSoundId: s.id })}>
            {s.name}
          </button>
        ))}
      </div>
      {batchIds.length > 0 && (
        <div className="row" style={{ marginTop: 8 }}>
          <span className="seq-name">{batchIds.length} selected</span>
          <select
            className="btn"
            onChange={(e) => {
              const cat = e.target.value
              if (!cat) return
              useProject.getState().patch((p) => ({
                ...p,
                userSounds: p.userSounds.map((s) => (batchIds.includes(s.id) ? { ...s, category: cat as typeof s.category } : s)),
              }))
            }}
            defaultValue=""
          >
            <option value="">Categorize batch…</option>
            <option value="kick">kick</option>
            <option value="snare">snare</option>
            <option value="perc">perc</option>
            <option value="bass">bass</option>
            <option value="vocal">vocal</option>
            <option value="loop">loop</option>
            <option value="user">user</option>
          </select>
        </div>
      )}
      <label className="btn" style={{ marginTop: 10, display: 'block' }}>
        Import WAV/MP3
        <input
          type="file"
          accept="audio/wav,audio/mpeg,audio/mp3,.wav,.mp3"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void importFile(file)
            e.target.value = ''
          }}
        />
      </label>
      <Recorder />
      <SnippetStudio />
    </section>
  )
}

async function importFile(file: File) {
  const bytes = await file.arrayBuffer()
  const ctx = Tone.getContext().rawContext as AudioContext
  const audio = await ctx.decodeAudioData(bytes.slice(0))
  await ingestBuffer(audio, {
    name: file.name.replace(/\.[^.]+$/, ''),
    category: 'user',
    sourceType: 'import',
    tags: ['imported'],
    cleanup: true,
  })
}
