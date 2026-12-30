import { motion, MotionConfig } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { SECTION_IDS } from '../content/shared'
import { useLanguage } from '../i18n/context'
import { LanguageToggle } from './LanguageToggle'
import { useActiveSection } from './useActiveSection'

/** Barra no topo, translúcida depois de rolar. No celular, mostra só a seção atual e abre a lista ao toque. */
export function Nav() {
  const { t } = useLanguage()
  const active = useActiveSection()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const toggleRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const update = () => setScrolled(scrollY > 8)
    update()
    addEventListener('scroll', update, { passive: true })
    return () => removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      toggleRef.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <MotionConfig reducedMotion="user">
      <nav ref={navRef} className="nav" aria-label={t.nav.label} data-open={open || undefined} data-scrolled={scrolled || undefined}>
        <img className="nav-logo" src="/logo.svg" alt="" width="32" height="36" />
        <button
          ref={toggleRef}
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="nav-list"
          aria-label={`${open ? t.nav.close : t.nav.open}, ${t.nav.sections[active]}`}
          onClick={() => setOpen(!open)}
        >
          {t.nav.sections[active]}
          <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
            <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <ul id="nav-list">
          {SECTION_IDS.map((id) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={active === id ? 'true' : undefined} onClick={() => setOpen(false)}>
                {active === id && (
                  <motion.span
                    layoutId="nav-marker"
                    className="nav-marker"
                    transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                  />
                )}
                <span className="nav-text">{t.nav.sections[id]}</span>
              </a>
            </li>
          ))}
        </ul>
        <LanguageToggle />
      </nav>
    </MotionConfig>
  )
}
