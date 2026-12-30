import { motion } from 'motion/react'
import { useRef, type CSSProperties, type PointerEvent } from 'react'

/**
 * Centro de cada palavra no campo, em % da largura e da altura: [computador, celular].
 * A ordem é a das palavras nas frases; as vizinhas de frase ficam longe umas das outras.
 */
const SPOTS: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
  [[12, 20], [20, 9]],
  [[86, 74], [85, 44]],
  [[40, 86], [12, 57]],
  [[62, 14], [68, 8]],
  [[27, 58], [32, 82]],
  [[78, 40], [70, 57]],
  [[52, 48], [50, 33]],
  [[92, 16], [84, 20]],
  [[9, 73], [15, 33]],
  [[64, 78], [84, 82]],
  [[38, 30], [30, 45]],
  [[25, 91], [45, 70]],
  [[77, 90], [80, 32]],
  [[50, 10], [47, 21]],
  [[9, 52], [80, 70]],
  [[64, 50], [14, 21]],
]

/** Até que fração do raio da luz a palavra é achada: a parte em que ela já dá para ler. */
const FIND_AT = 0.55
/** No toque, a luz fica acima do dedo, para não ser coberta por ele. */
const ABOVE_FINGER = 56

type Props = { words: string[]; found: ReadonlySet<string>; onFind: (words: string[]) => void }

/** Campo escuro com as palavras. A achada fica acesa no lugar. Só existe para quem vê: o leitor de tela recebe as frases. */
export function Flashlight({ words, found, onFind }: Props) {
  const field = useRef<HTMLDivElement>(null)

  const shine = (event: PointerEvent) => {
    const box = field.current!.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top - (event.pointerType === 'touch' ? ABOVE_FINGER : 0)
    field.current!.style.setProperty('--x', `${x}px`)
    field.current!.style.setProperty('--y', `${y}px`)
    // O brilho tem 2,6 vezes o raio da luz (sections.css).
    const reach = (field.current!.querySelector<HTMLElement>('.field-glow')!.offsetWidth / 2.6) * FIND_AT
    const lit = [...field.current!.querySelectorAll<HTMLElement>('.hidden-word:not([data-found])')]
      .filter((element) => Math.hypot(element.offsetLeft - x, element.offsetTop - y) < reach)
      .map((element) => element.dataset.name!)
    if (lit.length) onFind(lit)
  }

  const place = (word: string, index: number, isFound: boolean) => {
    if (found.has(word) !== isFound) return null
    const [wide, narrow] = SPOTS[index % SPOTS.length]
    const spot = { '--wx': `${wide[0]}%`, '--wy': `${wide[1]}%`, '--nx': `${narrow[0]}%`, '--ny': `${narrow[1]}%` }
    return (
      <span key={word} className="hidden-word" data-name={word} data-found={isFound || undefined} style={spot as CSSProperties}>
        <motion.span className="word" layoutId={word} layoutDependency={false}>
          {word}
        </motion.span>
      </span>
    )
  }

  return (
    <div ref={field} className="field" aria-hidden="true" onPointerDown={shine} onPointerMove={shine}>
      <div className="field-glow" />
      <div className="field-words">{words.map((word, index) => place(word, index, false))}</div>
      <div className="field-found">{words.map((word, index) => place(word, index, true))}</div>
    </div>
  )
}
