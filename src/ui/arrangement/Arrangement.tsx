import { useProject } from '../../store/project-store'

export function Arrangement() {
  const project = useProject((s) => s.project)
  const patch = useProject((s) => s.patch)

  return (
    <section className="arr-wrap" aria-label="Arrangement">
      <div className="arr">
        <label className="btn">
          <input
            type="checkbox"
            checked={project.arrangementEnabled}
            onChange={(e) => patch((p) => ({ ...p, arrangementEnabled: e.target.checked }))}
          />
          Arrange
        </label>
        {project.arrangement.map((clip) => {
          const pat = project.patterns.find((p) => p.id === clip.patternId)
          return (
            <div key={clip.id} className="clip">
              {pat?.name ?? '?'} · {clip.lengthBars} bars
            </div>
          )
        })}
        <button
          type="button"
          className="btn"
          onClick={() =>
            patch((p) => ({
              ...p,
              arrangement: [
                ...p.arrangement,
                {
                  id: `clip-${Math.random().toString(36).slice(2, 7)}`,
                  patternId: p.currentPatternId,
                  startBar: p.arrangement.reduce((a, c) => a + c.lengthBars, 0),
                  lengthBars: 2,
                },
              ],
            }))
          }
        >
          + Clip
        </button>
      </div>
    </section>
  )
}
