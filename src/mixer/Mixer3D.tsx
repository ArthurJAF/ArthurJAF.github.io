import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

const Scene = lazy(() => import('./scene/Scene'))

const REDUCED = '(prefers-reduced-motion: reduce)'
/** A mesma condição do CSS que deixa os faders de Competências na vertical. */
const DESKTOP = '(min-width: 1000px) and (pointer: fine)'
/** Tempo para a entrada da mesa em CSS terminar antes de a cena assumir. */
const INTRO_MS = 2100

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => matchMedia(query).matches)
  useEffect(() => {
    const media = matchMedia(query)
    const update = () => setMatches(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [query])
  return matches
}

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError = () => ({ failed: true })
  componentDidCatch() {
    this.props.onError()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/**
 * Carrega a cena depois do conteúdo e a move para a mesa que estiver por perto:
 * a da abertura ou a de Competências. É um único canvas para as duas.
 */
export function Mixer3D() {
  const reduced = useMedia(REDUCED)
  const [failed, setFailed] = useState(false)
  if (reduced || failed) return null
  return <Mover onFail={() => setFailed(true)} />
}

function Mover({ onFail }: { onFail: () => void }) {
  const desktop = useMedia(DESKTOP)
  const [ready, setReady] = useState(false)
  const [stage, setStage] = useState<HTMLElement | null>(null)
  const [host] = useState(() => {
    const element = document.createElement('div')
    element.className = 'mixer-3d'
    element.setAttribute('aria-hidden', 'true')
    return element
  })

  useEffect(() => {
    const wait = Math.max(0, INTRO_MS - performance.now())
    const timer = setTimeout(() => hasWebGL() && setReady(true), wait)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (!ready) return
    // No toque, Competências usa faixas horizontais em HTML, sem 3D.
    const places = document.querySelectorAll<HTMLElement>(desktop ? '.mixer-stage' : '.mixer-stage.hero-desk')
    const near = new Set<Element>()
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? near.add(entry.target) : near.delete(entry.target)))
        setStage(([...near][0] as HTMLElement | undefined) ?? null)
      },
      { rootMargin: '25% 0px' },
    )
    places.forEach((place) => observer.observe(place))
    return () => observer.disconnect()
  }, [ready, desktop])

  useEffect(() => {
    if (!stage) return
    stage.append(host)
    return () => {
      delete stage.dataset.scene
      host.remove()
    }
  }, [stage, host])

  if (!ready) return null
  return createPortal(
    <Guard onError={onFail}>
      <Suspense>
        <Scene stage={stage} rich={desktop} onFail={onFail} />
      </Suspense>
    </Guard>,
    host,
  )
}
