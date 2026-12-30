import { useEffect, useRef, type CSSProperties } from 'react'
import { useReducedMotion } from '../components/useReducedMotion'

/** Bolhas: posição na largura (%), tamanho (rem), duração (s) e altura de repouso (%). */
const BUBBLES = [
  [6, 0.7, 13, 24], [9, 0.4, 10, 40], [31, 0.5, 15, 12], [47, 0.9, 17, 30], [50, 0.4, 12, 55],
  [68, 0.6, 14, 18], [83, 1.1, 18, 36], [86, 0.5, 11, 62], [94, 0.7, 16, 48],
] as const

/** Águas-vivas desenhadas, para quem não vê a cena 3D: posição (%), tamanho (rem) e cor. */
const DRAWN = [
  [55, 56, 9, '#e6a6cf'], [88, 14, 8, '#a5c8ee'], [10, 68, 6, '#eab48f'], [36, 74, 5, '#93c9dc'], [93, 66, 6, '#cdb0e6'],
] as const

/** Gotas que saltam da borda: posição (%), altura do salto (rem), deslocamento (rem), duração e atraso (s). */
const DROPS = [
  [12, 3.4, 1.4, 3.6, 0], [14, 2.2, -0.9, 3.6, 0.12], [38, 2.8, -1.6, 4.4, 1.7], [40, 4, 0.8, 4.4, 1.8],
  [63, 3, 1.2, 3.9, 2.6], [81, 3.8, -1.2, 4.8, 0.9], [83, 2.4, 1.5, 4.8, 1.05],
] as const

/** Filetes que escorrem pelo vidro: posição (%), largura (rem), comprimento (rem), duração e atraso (s). */
const RUNS = [
  [11, 0.55, 11, 9, 0], [13.2, 0.3, 7.5, 7, 2.4], [39, 0.45, 9.5, 8, 4.1], [62, 0.3, 8, 7.5, 1.2],
  [80, 0.6, 12, 10, 3], [82.6, 0.32, 8.5, 8, 5.5], [95, 0.4, 9, 9, 6.4],
] as const

const WAVES = {
  back: 'M0 30C100 6 200 6 300 28S500 54 600 30 800 4 900 26s200 26 300 4V80H0z',
  // Onde a onda baixa até o fim, a borda do vidro aparece: a água só passa em alguns pontos.
  front: 'M0 80C50 80 70 22 150 20S260 78 330 80s80-4 130-30 90-44 150-30 60 58 120 60 90 2 140-24 60-40 120-36 70 58 120 60h90z',
}

function useScene() {
  const host = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const element = host.current
    if (!element || reduced) return
    let stop: (() => void) | undefined
    let gone = false
    const fail = () => {
      delete element.dataset.scene
      stop?.()
      stop = undefined
    }
    // O 3D só é baixado quando a seção está perto. Se algo falhar, ficam as águas-vivas desenhadas.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        near.disconnect()
        import('./scene')
          .then(({ createAquarium }) => {
            if (gone) return
            stop = createAquarium(element, { onReady: () => (element.dataset.scene = 'on'), onFail: fail })
          })
          .catch(fail)
      },
      { rootMargin: '900px 0px' },
    )
    near.observe(element)
    return () => {
      gone = true
      near.disconnect()
      fail()
    }
  }, [reduced])

  return host
}

const vars = (values: Record<string, string | number>) => values as CSSProperties

/** Cenário de Contato: um aquário com águas-vivas, que transborda pela borda de cima. Não recebe cliques. */
export function Aquarium() {
  const host = useScene()
  return (
    <>
      <div className="tank" aria-hidden="true">
        <div className="tank-rays" />
        {BUBBLES.map(([x, size, seconds, rest], index) => (
          <i
            key={index}
            className="bubble"
            style={{ left: `${x}%`, bottom: `${rest}%`, width: `${size}rem`, ...vars({ '--time': `${seconds}s`, '--start': (index * 0.37) % 1 }) }}
          />
        ))}
        <div ref={host} className="tank-scene">
          {DRAWN.map(([x, y, size, color], index) => (
            <svg
              key={index}
              className="drawn-jelly"
              viewBox="0 0 100 190"
              style={{ left: `${x}%`, top: `${y}%`, width: `${size}rem`, color, ...vars({ '--time': `${6 + index}s` }) }}
            >
              <path className="drawn-arms" d="M18 58c-8 30 12 50 0 90M34 62c8 34-10 54 2 104M50 62c-8 30 10 60 0 118M66 62c-8 34 10 54-2 104M82 58c8 30-12 50 0 90" />
              <path className="drawn-bell" d="M6 58C6 20 26 4 50 4s44 16 44 54c-8 8-14 0-22 4s-14 4-22 0-14 4-22 0-14 4-22-4z" />
              <path className="drawn-inner" d="M30 46c0-16 8-24 20-24s20 8 20 24c-12 6-28 6-40 0z" />
            </svg>
          ))}
        </div>
        <div className="tank-glass" />
      </div>
      <div className="spill" aria-hidden="true">
        <div className="spill-runs">
          {RUNS.map(([x, width, length, seconds, delay], index) => (
            <i
              key={index}
              className="spill-run"
              style={{ left: `${x}%`, width: `${width}rem`, height: `${length}rem`, ...vars({ '--time': `${seconds}s`, '--delay': `${-delay}s` }) }}
            />
          ))}
        </div>
        <div className="spill-rim" />
        {(['back', 'front'] as const).map((layer) => (
          <div key={layer} className="spill-wave" data-layer={layer}>
            {/* Duas cópias lado a lado, para a onda andar sem emenda. */}
            {[0, 1].map((copy) => (
              <svg key={copy} viewBox="0 0 1200 80" preserveAspectRatio="none">
                <path d={WAVES[layer]} />
              </svg>
            ))}
          </div>
        ))}
        {DROPS.map(([x, height, shift, seconds, delay], index) => (
          <i
            key={index}
            className="spill-drop"
            style={{ left: `${x}%`, ...vars({ '--up': `${-height}rem`, '--shift': `${shift}rem`, '--time': `${seconds}s`, '--delay': `${-delay}s` }) }}
          />
        ))}
      </div>
    </>
  )
}
