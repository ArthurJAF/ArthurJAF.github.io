import { useSyncExternalStore } from 'react'

const media = matchMedia('(prefers-reduced-motion: reduce)')

function subscribe(listener: () => void) {
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}

/** Preferência por menos movimento. Diferente do hook da Motion, acompanha a mudança com a página aberta. */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => media.matches)
