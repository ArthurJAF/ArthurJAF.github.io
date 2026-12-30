import { CopyEmail } from '../components/CopyEmail'
import { useLanguage } from '../i18n/context'
import { EmailSticker, NetworkStickers } from '../stickers/Sticker'
import { useStickers } from '../stickers/useStickers'

/** O que tem data-solid nunca fica coberto por um adesivo. */
export function Contact() {
  const { t } = useLanguage()
  const { section, moved, tidy } = useStickers()

  const tidyUp = () => {
    // O botão some: o foco vai para o adesivo ao lado, em vez de se perder.
    section.current?.querySelector<HTMLElement>('.stickers li:last-child a')?.focus({ preventScroll: true })
    tidy()
  }

  return (
    <section ref={section} id="contato" className="contact" aria-labelledby="contato-titulo">
      <div className="sticker-area" />
      <h2 id="contato-titulo" data-solid>
        {t.contact.heading}
      </h2>
      <p className="contact-text" data-solid>
        {t.contact.text}
      </p>
      <EmailSticker />
      <CopyEmail />
      <NetworkStickers />
      <button type="button" className="button button-quiet tidy" data-solid data-shown={moved || undefined} onClick={tidyUp}>
        {t.contact.tidy}
      </button>
    </section>
  )
}
