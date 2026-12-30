import { useEffect, useState, type MouseEvent } from 'react'
import { EMAIL } from '../content/shared'
import { useLanguage } from '../i18n/context'

type Status = 'idle' | 'copied' | 'failed'

/** Quem arrasta para selecionar o endereço não quer abrir o programa de e-mail. */
const keepSelection = (event: MouseEvent) => {
  if (getSelection()?.toString()) event.preventDefault()
}

/** O endereço abre o programa de e-mail e pode ser selecionado. Copiar fica em um botão à parte. */
export function CopyEmail() {
  const { t } = useLanguage()
  const [status, setStatus] = useState<Status>('idle')

  useEffect(() => {
    if (status !== 'copied') return
    const timer = setTimeout(() => setStatus('idle'), 4000)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div className="contact-email">
      <span className="float">
        <a className="email" href={`mailto:${EMAIL}`} draggable={false} onClick={keepSelection}>
          {EMAIL}
        </a>
      </span>
      <button type="button" className="button" onClick={copy}>
        {t.contact.copyEmail}
      </button>
      <p className="copy-status" role="status">
        {status === 'copied' && t.contact.copied}
        {status === 'failed' && t.contact.copyFailed}
      </p>
    </div>
  )
}
