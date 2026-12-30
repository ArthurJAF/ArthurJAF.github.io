import { Nav } from './components/Nav'
import { useLanguage } from './i18n/context'
import { Mixer3D } from './mixer/Mixer3D'
import { About } from './sections/About'
import { Contact } from './sections/Contact'
import { Education } from './sections/Education'
import { Experience } from './sections/Experience'
import { Hero } from './sections/Hero'
import { Skills } from './sections/Skills'

export default function App() {
  const { t } = useLanguage()
  return (
    <>
      <a className="skip-link" href="#conteudo">
        {t.skipLink}
      </a>
      <Nav />
      <main id="conteudo" tabIndex={-1}>
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Education />
        <Contact />
      </main>
      <Mixer3D />
    </>
  )
}
