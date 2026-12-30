import { motion, MotionConfig, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Flashlight } from '../components/Flashlight'
import { useReducedMotion } from '../components/useReducedMotion'
import { GROUP_IDS } from '../content/shared'
import { useLanguage } from '../i18n/context'

/** As partes ímpares, entre **, são as palavras escondidas. */
const split = (phrase: string) => phrase.split('**')
/** A pontuação depois da palavra fica presa a ela, para não cair sozinha na linha seguinte. */
const punctuation = /^[.,]+/
const flight = { type: 'spring', stiffness: 70, damping: 15 } as const
/** Pausa entre achar a última palavra e formar as frases, em milissegundos. */
const PAUSE = 900

/** Primeiro, o visitante acha as palavras no escuro. Com todas achadas, ou com a luz acesa, elas formam as frases. */
export function Skills() {
  const { t } = useLanguage()
  const reduced = useReducedMotion()
  /** Sem escolha de quem visita, a luz começa acesa só para quem prefere menos movimento. */
  const [choice, setChoice] = useState<boolean | null>(null)
  const [found, setFound] = useState<ReadonlySet<string>>(new Set())

  // A seção chega com a cor da anterior e escurece até ocupar a tela.
  const section = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'start 0.12'] })
  const dusk = useTransform(scrollYProgress, [0.1, 1], [1, 0])

  const words = GROUP_IDS.flatMap((id) => split(t.skills.groups[id].phrase).filter((_, index) => index % 2))
  const lit = choice ?? reduced
  const complete = !lit && words.every((word) => found.has(word))

  useEffect(() => {
    if (!complete) return
    const timer = setTimeout(() => setChoice(true), PAUSE)
    return () => clearTimeout(timer)
  }, [complete])

  const toggle = () => {
    if (lit) setFound(new Set())
    setChoice(!lit)
  }

  return (
    <MotionConfig reducedMotion="user" transition={flight}>
      <section ref={section} id="competencias" className="section skills" aria-labelledby="competencias-titulo" data-lit={lit || undefined}>
        {!reduced && <motion.div className="skills-dusk" style={{ opacity: dusk }} />}
        <div className="skills-bar">
          <h2 id="competencias-titulo">{t.skills.heading}</h2>
          {!lit && (
            <p aria-hidden="true">
              <span className="skills-hint">{t.skills.hint}</span>{' '}
              <span className="skills-count">{t.skills.count(found.size, words.length)}</span>
            </p>
          )}
          <button type="button" className="button" onClick={toggle}>
            {lit ? t.skills.lightOff : t.skills.lightOn}
          </button>
        </div>

        {!lit && <Flashlight words={words} found={found} onFind={(names) => setFound((old) => new Set([...old, ...names]))} />}

        <div className={lit ? 'phrases' : 'sr-only'}>
          {GROUP_IDS.map((id) => {
            const { name, phrase } = t.skills.groups[id]
            return (
              <div key={id} className="phrase">
                <h3>{name}</h3>
                <p className="sr-only">{split(phrase).join('')}</p>
                {lit && (
                  <p className="phrase-text" aria-hidden="true">
                    {split(phrase).map((part, index, parts) =>
                      index % 2 ? (
                        <span key={part} className="word-group">
                          <motion.span className="word" layoutId={part} layoutDependency={lit}>
                            {part}
                          </motion.span>
                          {punctuation.exec(parts[index + 1])?.[0]}
                        </span>
                      ) : index ? (
                        part.replace(punctuation, '')
                      ) : (
                        part
                      ),
                    )}
                  </p>
                )}
              </div>
            )
          })}
        </div>
        {/* Os idiomas também só aparecem para quem vê depois das palavras. O leitor de tela os recebe sempre. */}
        <p className={lit ? 'spoken' : 'sr-only'}>
          <strong>{t.skills.languagesLabel}</strong> {t.skills.languages.join(', ')}
        </p>
      </section>
    </MotionConfig>
  )
}
