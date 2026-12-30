import { useRef } from 'react'
import { useReducedMotion } from '../components/useReducedMotion'
import { CV_URL, NAME } from '../content/shared'
import { useLanguage } from '../i18n/context'
import Magnet from '../vendor/reactbits/Magnet'
import VariableProximity from '../vendor/reactbits/VariableProximity'

const REST = "'wght' 860, 'wdth' 62"
const NEAR = "'wght' 240, 'wdth' 62"

export function Hero() {
  const { t } = useLanguage()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const reduced = useReducedMotion()

  return (
    <section id="inicio" className="hero">
      <h1 ref={titleRef} aria-label={NAME.join(' ')}>
        {NAME.map((word) => (
          <span className="hero-word" key={word} aria-hidden="true">
            <VariableProximity
              label={word}
              containerRef={titleRef}
              fromFontVariationSettings={REST}
              toFontVariationSettings={reduced ? REST : NEAR}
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
            <Magnet padding={50} magnetStrength={5} disabled={reduced}>
              <a className="button" href="#contato">
                {t.hero.contact}
              </a>
            </Magnet>
            {CV_URL && (
              <Magnet padding={50} magnetStrength={5} disabled={reduced}>
                <a className="button button-quiet" href={CV_URL} download="CV Arthur Jardim.pdf">
                  {t.hero.downloadCv}
                </a>
              </Magnet>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
