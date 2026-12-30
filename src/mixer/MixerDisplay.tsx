import { useLanguage } from '../i18n/context'
import { activeChannels, useMixer } from './state'

/** Visor da mesa: tecnologias dos canais ligados. */
export function MixerDisplay() {
  const { t } = useLanguage()
  const active = activeChannels(useMixer())
  return (
    <output className="display" aria-label={t.skills.displayLabel} data-empty={active.length === 0 || undefined}>
      {active.length === 0 ? (
        <span>{t.skills.emptyDisplay}</span>
      ) : (
        active.flatMap(({ technologies }) => technologies).map((name) => <span key={name}>{name}</span>)
      )}
    </output>
  )
}
