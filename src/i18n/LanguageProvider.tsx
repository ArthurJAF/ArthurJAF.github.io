import { useEffect, useState, type ReactNode } from 'react'
import { en } from '../content/en'
import { pt } from '../content/pt'
import type { Lang } from '../content/types'
import { LanguageContext } from './context'

const STORAGE_KEY = 'idioma'
const CONTENT = { pt, en }

// O armazenamento pode estar bloqueado; nesse caso, o site abre em português.
function readSavedLang(): Lang {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'pt'
  } catch {
    return 'pt'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readSavedLang)
  const t = CONTENT[lang]

  useEffect(() => {
    document.documentElement.lang = t.htmlLang
    document.title = t.title
    try {
      localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Sem armazenamento, a escolha vale só para esta visita.
    }
  }, [lang, t])

  return <LanguageContext value={{ lang, t, setLang }}>{children}</LanguageContext>
}
