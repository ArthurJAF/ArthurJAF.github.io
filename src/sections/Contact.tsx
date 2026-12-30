import { useEffect, useRef } from 'react'
import { Aquarium } from '../aquarium/Aquarium'
import { CopyEmail } from '../components/CopyEmail'
import { LINKS } from '../content/shared'
import { useLanguage } from '../i18n/context'

export function Contact() {
  const { t } = useLanguage()
  const section = useRef<HTMLElement>(null)

  // Fora da tela, água, bolhas e links param.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.target.toggleAttribute('data-moving', entry.isIntersecting))
    observer.observe(section.current!)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={section} id="contato" className="contact" aria-labelledby="contato-titulo">
      <Aquarium />
      <h2 id="contato-titulo">{t.contact.heading}</h2>
      <p className="contact-text">{t.contact.text}</p>
      <CopyEmail />
      <ul className="contact-links">
        {LINKS.map(({ name, url }) => (
          <li key={name} className="float">
            <a href={url} target="_blank" rel="noreferrer">
              {name}
              <span className="sr-only"> ({t.contact.newTab})</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
