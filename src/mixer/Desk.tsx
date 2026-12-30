import type { CSSProperties } from 'react'
import { CHANNELS } from '../content/shared'
import { useLanguage } from '../i18n/context'
import { isOn, setFader, useMixer } from './state'

/**
 * A mesa de som em HTML e CSS, um canal por grupo de competências.
 * Em Competências (`interactive`), os faders desenhados são controles nativos.
 * Na abertura, é só a imagem da mesma mesa.
 */
export function Desk({ interactive = false }: { interactive?: boolean }) {
  const { t } = useLanguage()
  const mixer = useMixer()
  const Title = interactive ? 'h3' : 'span'

  return (
    <div className="desk">
      <div className="desk-strips">
        {CHANNELS.map(({ id, technologies }, index) => {
          const on = isOn(mixer[id])
          return (
            <div
              key={id}
              className="strip"
              data-on={on || undefined}
              style={{ '--pos': mixer[id], '--strip': index } as CSSProperties}
            >
              <div className="strip-head">
                <Title className="tape" id={interactive ? `canal-${id}` : undefined}>
                  {t.skills.groups[id]}
                </Title>
                <span className="led" aria-hidden="true" />
              </div>
              <ul className="strip-list">
                {technologies.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <span className="knob" aria-hidden="true" />
              <div className="fader">
                <span className="fader-slot" aria-hidden="true" />
                <span className="fader-cap" aria-hidden="true" />
                {interactive && (
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={Math.round(mixer[id] * 100)}
                    aria-labelledby={`canal-${id}`}
                    aria-valuetext={on ? t.skills.on : t.skills.off}
                    onChange={(event) => setFader(id, Number(event.target.value) / 100)}
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
