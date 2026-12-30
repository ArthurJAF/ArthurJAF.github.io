import photo256 from '../assets/arthur-256.webp'
import photo512 from '../assets/arthur-512.webp'
import { useLanguage } from '../i18n/context'

export function About() {
  const { t } = useLanguage()
  const [statement, ...story] = t.about.paragraphs
  return (
    <section id="sobre" className="section about" aria-labelledby="sobre-titulo">
      <h2 id="sobre-titulo">{t.about.heading}</h2>
      <img
        src={photo512}
        srcSet={`${photo256} 256w, ${photo512} 512w`}
        sizes="240px"
        width="240"
        height="240"
        loading="lazy"
        alt={t.about.photoAlt}
      />
      <p className="about-statement">{statement}</p>
      <div className="about-story">
        {story.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  )
}
