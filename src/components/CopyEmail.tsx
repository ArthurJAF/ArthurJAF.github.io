import { useEffect, useState } from 'react'
import { EMAIL } from '../content/shared'
import { useLanguage } from '../i18n/context'

/** Copiar fica fora dos adesivos, sempre no mesmo lugar. Na falha, o aviso traz o endereço para selecionar. */
export function CopyEmail() {
  const { t } = useLanguage()
  // Um número por cópia: repetir o clique recomeça a confirmação.
  const [copied, setCopied] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(0), 4000)
    return () => clearTimeout(timer)
  }, [copied])

  async function copy() {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setFailed(false)
      setCopied((count) => count + 1)
    } catch {
      setCopied(0)
      setFailed(true)
    }
  }

  return (
    <div className="copy-email">
      <button type="button" className="button" data-solid onClick={copy}>
        {t.contact.copyEmail}
      </button>
      <p className="copy-status" role="status" data-solid>
        {copied > 0 && (
          <span key={copied} className="copy-tag">
            {t.contact.copied}
          </span>
        )}
        {failed && <span className="copy-failed">{t.contact.copyFailed}</span>}
      </p>
    </div>
  )
}
