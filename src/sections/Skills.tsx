import { useLanguage } from '../i18n/context'
import { Desk } from '../mixer/Desk'
import { MixerDisplay } from '../mixer/MixerDisplay'
import { MixerStage } from '../mixer/MixerStage'

export function Skills() {
  const { t } = useLanguage()
  return (
    <section id="competencias" className="section skills" aria-labelledby="competencias-titulo">
      <h2 id="competencias-titulo">{t.skills.heading}</h2>
      <p className="skills-hint">{t.skills.hint}</p>
      <MixerDisplay />
      <MixerStage place="skills">
        <Desk interactive />
      </MixerStage>
      <p className="spoken">
        <strong>{t.skills.languagesLabel}</strong> {t.skills.languages.join(', ')}
      </p>
    </section>
  )
}
