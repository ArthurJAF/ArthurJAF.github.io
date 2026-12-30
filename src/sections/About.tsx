import photo480 from '../assets/arthur-480.webp'
import photo960 from '../assets/arthur-960.webp'
import { useLanguage } from '../i18n/context'

export function About() {
  const { t } = useLanguage()
  const [statement, ...story] = t.about.paragraphs
  return (
    <section id="sobre" className="about" aria-labelledby="sobre-titulo">
      <div className="about-text">
        <h2 id="sobre-titulo">{t.about.heading}</h2>
        <p className="about-statement">{statement}</p>
        <div className="about-story">
          {story.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
      </div>
      <img
        src={photo960}
        srcSet={`${photo480} 480w, ${photo960} 960w`}
        sizes="(max-width: 899px) 100vw, 42vw"
        width="960"
        height="1200"
        loading="lazy"
        alt={t.about.photoAlt}
      />
    </section>
  )
}
