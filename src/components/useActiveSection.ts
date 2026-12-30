import { useEffect, useState } from 'react'
import { SECTION_IDS } from '../content/shared'
import type { SectionId } from '../content/types'

/** O abajur não está no menu: sobre ele, Início continua marcado. */
const TRACKED: Record<string, SectionId> = {
  ...Object.fromEntries(SECTION_IDS.map((id) => [id, id])),
  abajur: 'inicio',
}

/** Seção que cruza a linha central da tela. */
export function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>('inicio')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting)
        if (visible) setActive(TRACKED[visible.target.id])
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    Object.keys(TRACKED).forEach((id) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [])

  return active
}
