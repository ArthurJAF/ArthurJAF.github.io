import { useEffect, useState } from 'react'
import { EMAIL } from '../content/shared'
import { useLanguage } from '../i18n/context'

type Status = 'idle' | 'copied' | 'failed'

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
    <div>
      <button type="button" className="copy-email" onClick={copy}>
        <span className="email">{EMAIL}</span>
        <span className="copy-label">{t.contact.copyEmail}</span>
      </button>
      <p className="copy-status" role="status">
        {status === 'copied' && t.contact.copied}
        {status === 'failed' && t.contact.copyFailed}
      </p>
    </div>
  )
}
