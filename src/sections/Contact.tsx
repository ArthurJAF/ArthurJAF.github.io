import { CopyEmail } from '../components/CopyEmail'
import { LINKS } from '../content/shared'
import { useLanguage } from '../i18n/context'

export function Contact() {
  const { t } = useLanguage()
  return (
    <section id="contato" className="contact" aria-labelledby="contato-titulo">
      <h2 id="contato-titulo">{t.contact.heading}</h2>
      <div className="contact-body">
        <p>{t.contact.text}</p>
        <CopyEmail />
        <ul className="contact-links">
          {LINKS.map(({ name, url }) => (
            <li key={name}>
              <a href={url} target="_blank" rel="noreferrer">
                {name}
                <span className="sr-only"> ({t.contact.newTab})</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
