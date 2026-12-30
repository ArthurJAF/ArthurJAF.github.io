import { animate, useMotionValue } from 'motion/react'
import { useEffect, useRef, type PointerEvent } from 'react'
import { setTheme, useTheme } from '../theme/theme'
import { useReducedMotion } from './useReducedMotion'

/** Medidas no sistema do desenho: 800 x 640, com o chão em y = 540. */
const HOME = { x: 640, y: 372, turn: 0 }
const FLOOR_Y = 588
const LYING = 78
/** Onde o plugue cai quando é o botão que o tira da tomada. */
const DROPPED = { x: 520, y: FLOOR_Y, turn: LYING }
const CORD_START = { x: 304, y: 574 }
/** Distância em que o plugue sai e em que volta a encaixar. A diferença evita que a luz pisque no limite. */
const UNPLUG_AT = 64
const PLUG_AT = 40
/** Ao soltar perto da tomada, o plugue encaixa sozinho. */
const SNAP_AT = 90

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const fromHome = (x: number, y: number) => Math.hypot(x - HOME.x, y - HOME.y)

/** Do pé do abajur até a base do plugue, com a folga apoiada no chão. */
function cordPath(x: number, y: number, turn: number) {
  const angle = (turn * Math.PI) / 180
  const out = { x: -Math.sin(angle), y: Math.cos(angle) }
  const end = { x: x + out.x * 32, y: y + out.y * 32 }
  const reach = 60 + Math.abs(FLOOR_Y - end.y) * 0.75
  const middle = CORD_START.x + (end.x - CORD_START.x) * 0.55
  return `M${CORD_START.x} ${CORD_START.y}C${middle} 640 ${end.x + out.x * reach} ${end.y + out.y * reach} ${end.x} ${end.y}`
}

/** O abajur. Tirar o plugue da tomada, com mouse ou dedo, põe o site no modo escuro. */
export function LampScene() {
  const plugged = useTheme() === 'claro'
  const reduced = useReducedMotion()
  const start = plugged ? HOME : DROPPED
  const x = useMotionValue(start.x)
  const y = useMotionValue(start.y)
  const turn = useMotionValue(start.turn)
  const svg = useRef<SVGSVGElement>(null)
  const plug = useRef<SVGGElement>(null)
  const cord = useRef<SVGPathElement>(null)
  const grip = useRef<{ dx: number; dy: number } | null>(null)

  useEffect(() => {
    const draw = () => {
      plug.current?.setAttribute('transform', `translate(${x.get()} ${y.get()}) rotate(${turn.get()})`)
      cord.current?.setAttribute('d', cordPath(x.get(), y.get(), turn.get()))
    }
    draw()
    const stops = [x, y, turn].map((value) => value.on('change', draw))
    return () => stops.forEach((stop) => stop())
  }, [x, y, turn])

  // Dentro de um SVG, touch-action não basta: sem isto, o navegador rola a página e cancela o arraste.
  useEffect(() => {
    const element = plug.current
    const hold = (event: TouchEvent) => event.preventDefault()
    element?.addEventListener('touchstart', hold, { passive: false })
    return () => element?.removeEventListener('touchstart', hold)
  }, [])

  const moveTo = (to: typeof HOME, falling = false) => {
    if (reduced) {
      x.jump(to.x)
      y.jump(to.y)
      turn.jump(to.turn)
      return
    }
    const spring = { type: 'spring', stiffness: 420, damping: 30 } as const
    animate(x, to.x, spring)
    animate(y, to.y, falling ? { type: 'spring', stiffness: 260, damping: 15 } : spring)
    animate(turn, to.turn, falling ? { type: 'spring', stiffness: 160, damping: 12 } : spring)
  }

  // O botão e o teclado mudam o modo sem arraste: o plugue acompanha.
  const settle = useRef(moveTo)
  useEffect(() => {
    settle.current = moveTo
  })
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!grip.current) settle.current(plugged ? HOME : DROPPED, !plugged)
  }, [plugged])

  const pointAt = (event: PointerEvent) =>
    new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse())

  const down = (event: PointerEvent<SVGGElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const point = pointAt(event)
    for (const value of [x, y, turn]) value.stop()
    grip.current = { dx: x.get() - point.x, dy: y.get() - point.y }
  }

  const move = (event: PointerEvent<SVGGElement>) => {
    if (!grip.current) return
    const point = pointAt(event)
    const nextX = clamp(point.x + grip.current.dx, 60, 770)
    const nextY = clamp(point.y + grip.current.dy, 90, FLOOR_Y)
    x.set(nextX)
    y.set(nextY)
    // Longe da tomada, o plugue inclina para o lado do puxão.
    turn.set(clamp((HOME.x - nextX) * 0.16, -25, LYING * 0.7))
    const distance = fromHome(nextX, nextY)
    if (plugged && distance > UNPLUG_AT) setTheme('escuro')
    else if (!plugged && distance < PLUG_AT) setTheme('claro')
  }

  const up = () => {
    if (!grip.current) return
    grip.current = null
    if (fromHome(x.get(), y.get()) < SNAP_AT) {
      setTheme('claro')
      moveTo(HOME)
    } else moveTo({ x: clamp(x.get(), 380, 740), y: FLOOR_Y, turn: LYING }, true)
  }

  return (
    <svg ref={svg} className="lamp-scene" viewBox="0 0 800 640" aria-hidden="true" data-plugged={plugged || undefined}>
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffe9b0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffe9b0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lamp-shade-on" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cf7246" />
          <stop offset="0.65" stopColor="#f0a468" />
          <stop offset="1" stopColor="#ffd08f" />
        </linearGradient>
        <linearGradient id="lamp-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#1f5c36" />
          <stop offset="0.45" stopColor="#3b8a59" />
          <stop offset="1" stopColor="#174629" />
        </linearGradient>
      </defs>

      <ellipse className="lamp-glow" cx="220" cy="270" rx="430" ry="400" fill="url(#lamp-glow)" />
      {/* O chão atravessa a seção inteira, para fora do desenho. */}
      <rect className="lamp-floor" x="-3000" y="540" width="7000" height="400" />
      <rect className="lamp-skirting" x="-3000" y="526" width="7000" height="14" />
      <ellipse className="lamp-pool" cx="220" cy="590" rx="340" ry="42" fill="url(#lamp-glow)" />

      <g className="lamp-outlet">
        <rect x="596" y="300" width="88" height="124" rx="12" />
        <path d="M622 344h36l18 28-18 28h-36l-18-28z" />
        <circle cx="626" cy="372" r="5" />
        <circle cx="640" cy="367" r="5" />
        <circle cx="654" cy="372" r="5" />
      </g>

      <ellipse className="lamp-shadow" cx="224" cy="588" rx="112" ry="13" />
      <path className="lamp-pole" d="M214 300h12v90h-12z" />
      <path
        className="lamp-body"
        d="M204 384h32c2 22 10 34 30 52 30 26 40 52 34 82-5 26-20 44-34 56v10h-92v-10c-14-12-29-30-34-56-6-30 4-56 34-82 20-18 28-30 30-52z"
      />
      <path className="lamp-shine" d="M172 456c-14 18-18 40-12 62" />
      <path className="lamp-shade" d="M156 128h128l72 188H84z" />
      <path className="lamp-shade-lit" d="M156 128h128l72 188H84z" fill="url(#lamp-shade-on)" />
      <path className="lamp-rim" d="M156 128h128M84 316h272" />

      <path ref={cord} className="lamp-cord" d={cordPath(start.x, start.y, start.turn)} />
      <g
        ref={plug}
        className="lamp-plug"
        transform={`translate(${start.x} ${start.y}) rotate(${start.turn})`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
      >
        <circle className="lamp-grip" r="72" />
        <path className="lamp-pins" d="M-12-24v-24M0-24v-24M12-24v-24" />
        <path className="lamp-plug-body" d="M-24-26h48q5 0 5 5v22q0 10-8 17L10 28q-2 6-10 6t-10-6L-21 18q-8-7-8-17v-22q0-5 5-5z" />
        <path className="lamp-plug-lines" d="M-13-10h26M-13-1h26M-13 8h26" />
      </g>
    </svg>
  )
}
