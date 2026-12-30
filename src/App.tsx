import { Nav } from './components/Nav'
import { useLinkedSection } from './components/useLinkedSection'
import { useLanguage } from './i18n/context'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Education } from './sections/Education'
import { Experience } from './sections/Experience'
import { Hero } from './sections/Hero'
import { Lamp } from './sections/Lamp'
import { Skills } from './sections/Skills'

export default function App() {
  const { t } = useLanguage()
  useLinkedSection()
  return (
    <>
      <a className="skip-link" href="#conteudo">
        {t.skipLink}
      </a>
      <Nav />
      <main id="conteudo" tabIndex={-1}>
        <Hero />
        <Lamp />
        <About />
        <Experience />
        <Skills />
        <Education />
        <Contact />
      </main>
    </>
  )
}
