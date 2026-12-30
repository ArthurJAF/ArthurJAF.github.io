import { useLanguage } from '../i18n/context'
import { Desk } from '../mixer/Desk'
import { MixerDisplay } from '../mixer/MixerDisplay'
import { MixerStage } from '../mixer/MixerStage'
import { SoundSwitch } from '../mixer/SoundSwitch'

export function Skills() {
  const { t } = useLanguage()
  return (
    <section id="competencias" className="section skills" aria-labelledby="competencias-titulo">
      <h2 id="competencias-titulo">{t.skills.heading}</h2>
      <div className="skills-intro">
        <p className="skills-hint">{t.skills.hint}</p>
        <SoundSwitch />
      </div>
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
