import { useEffect, useState } from 'react'
import { SECTION_IDS } from '../content/shared'
import type { SectionId } from '../content/types'

/** Seção que cruza a linha central da tela. */
export function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>('inicio')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting)
        if (visible) setActive(visible.target.id as SectionId)
      },
      { rootMargin: '-50% 0px -50% 0px' },
    )
    SECTION_IDS.forEach((id) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [])

  return active
}
