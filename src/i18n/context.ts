import { createContext, useContext } from 'react'
import type { Content, Lang } from '../content/types'

interface LanguageValue {
  lang: Lang
  t: Content
  setLang: (lang: Lang) => void
}

export const LanguageContext = createContext<LanguageValue | null>(null)

export function useLanguage(): LanguageValue {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage precisa estar dentro de LanguageProvider')
  return value
}
