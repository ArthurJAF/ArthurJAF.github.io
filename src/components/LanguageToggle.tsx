import type { Lang } from '../content/types'
import { useLanguage } from '../i18n/context'

const OPTIONS: Lang[] = ['pt', 'en']

export function LanguageToggle() {
  const { lang, t, setLang } = useLanguage()
  return (
    <div className="lang" role="group" aria-label={t.language.label}>
      {OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={lang === option}
          aria-label={`${option.toUpperCase()}, ${t.language[option]}`}
          onClick={() => setLang(option)}
        >
          {option.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
