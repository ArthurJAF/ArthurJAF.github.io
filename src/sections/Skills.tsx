import { useLanguage } from '../i18n/context'
import { Desk } from '../mixer/Desk'
import { MixerDisplay } from '../mixer/MixerDisplay'

export function Skills() {
  const { t } = useLanguage()
  return (
    <section id="competencias" className="section skills" aria-labelledby="competencias-titulo">
      <h2 id="competencias-titulo">{t.skills.heading}</h2>
      <p className="skills-hint">{t.skills.hint}</p>
      <MixerDisplay />
      <div className="skills-desk">
        <Desk interactive />
      </div>
      <p className="spoken">
        <strong>{t.skills.languagesLabel}</strong> {t.skills.languages.join(', ')}
      </p>
    </section>
  )
}
