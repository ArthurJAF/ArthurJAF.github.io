import { useSyncExternalStore } from 'react'

export type Theme = 'claro' | 'escuro'

const STORAGE_KEY = 'modo'
const listeners = new Set<() => void>()

/** O index.html aplica o modo salvo antes da primeira pintura. Daqui em diante, o atributo é a fonte do estado. */
const getTheme = (): Theme => (document.documentElement.dataset.theme === 'escuro' ? 'escuro' : 'claro')

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Sem armazenamento, a escolha vale só para esta visita.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme)
