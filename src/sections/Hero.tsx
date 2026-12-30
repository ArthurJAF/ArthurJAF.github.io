import { useRef } from 'react'
import { CV_URL, NAME } from '../content/shared'
import { useLanguage } from '../i18n/context'
import { Desk } from '../mixer/Desk'
import { MixerStage } from '../mixer/MixerStage'
import Magnet from '../vendor/reactbits/Magnet'
import VariableProximity from '../vendor/reactbits/VariableProximity'

export function Hero() {
  const { t } = useLanguage()
  const titleRef = useRef<HTMLHeadingElement>(null)

  return (
    <section id="inicio" className="hero">
      <h1 ref={titleRef} aria-label={NAME.join(' ')}>
        {NAME.map((word) => (
          <span className="hero-word" key={word} aria-hidden="true">
            <VariableProximity
              label={word}
              containerRef={titleRef}
              fromFontVariationSettings="'wght' 860, 'wdth' 62"
              toFontVariationSettings="'wght' 240, 'wdth' 62"
              radius={260}
              falloff="gaussian"
            />
          </span>
        ))}
      </h1>
      <div className="hero-text">
        <p className="hero-lead">{t.hero.lead}</p>
        <div className="hero-side">
          <p>{t.hero.support}</p>
          <div className="actions">
            <Magnet padding={50} magnetStrength={5}>
              <a className="button" href="#contato">
                {t.hero.contact}
              </a>
            </Magnet>
            {CV_URL && (
              <Magnet padding={50} magnetStrength={5}>
                <a className="button button-quiet" href={CV_URL} download="CV Arthur Jardim.pdf">
                  {t.hero.downloadCv}
                </a>
              </Magnet>
            )}
          </div>
        </div>
      </div>
      <MixerStage place="hero" label={t.skills.mixerAlt}>
        <Desk />
      </MixerStage>
    </section>
  )
}
