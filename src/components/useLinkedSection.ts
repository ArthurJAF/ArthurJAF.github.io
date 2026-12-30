import { useEffect } from 'react'

const INTERACTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
/** Por quanto tempo a posição é corrigida enquanto a página termina de carregar, em milissegundos. */
const SETTLE = 3000

/** Leva à seção do endereço, como /#contato: o navegador a procura antes de o React desenhar a página. */
export function useLinkedSection() {
  useEffect(() => {
    // Ao recarregar ou voltar, quem manda é a posição que o navegador guardou.
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    const target = document.getElementById(location.hash.slice(1))
    if (!target || entry?.type !== 'navigate') return

    // A fonte muda a altura das seções de cima ao carregar. A correção acaba no primeiro gesto da pessoa.
    const observer = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }))
    observer.observe(document.body)
    const stop = () => {
      observer.disconnect()
      clearTimeout(timer)
      INTERACTIONS.forEach((type) => removeEventListener(type, stop))
    }
    const timer = setTimeout(stop, SETTLE)
    INTERACTIONS.forEach((type) => addEventListener(type, stop, { passive: true }))
    return stop
  }, [])
}
