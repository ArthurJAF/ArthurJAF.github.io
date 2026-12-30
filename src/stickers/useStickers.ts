import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../components/useReducedMotion'
import { createStickers } from './motion'

/** Liga a física aos adesivos da seção. O React só fica sabendo se há algum fora do lugar. */
export function useStickers() {
  const section = useRef<HTMLElement>(null)
  const stickers = useRef<ReturnType<typeof createStickers>>(null)
  const [moved, setMoved] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const created = createStickers(section.current!, setMoved)
    stickers.current = created
    return () => {
      created.destroy()
      stickers.current = null
    }
  }, [])

  useEffect(() => stickers.current?.setReduced(reduced), [reduced])

  return { section, moved, tidy: () => stickers.current?.tidy() }
}
