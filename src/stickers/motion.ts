import { BORDER, DESIGNS, type StickerId } from './designs'
import { clamp, extentOf, foldAt, nearestFree, roomIn, type Box, type Point } from './geometry'
import { createVisibleTimer } from './visibleTimer'

/** Quem desgruda sozinho, quando e a cada quanto tempo, com a seção na tela. */
const FALLER: StickerId = 'Instagram'
const FIRST_FALL_MS = 3_000
const FALL_EVERY_MS = 30_000
/** Quanto tempo a ponta passa se soltando antes da queda, em segundos, e como ele fica no chão, em graus. */
const LOOSEN_SECONDS = 0.8
const LYING = 11
/** No chão, a parte de cima se curva para a frente: direção, tamanho (em dobras) e quanto do verso aparece. */
const DROOP: Point = [0.05, -0.999]
const DROOP_PEEL = 2.25
const DROOP_LENGTH = 0.75

/** Até esta distância, em px, o gesto ainda é um clique. */
const CLICK_SLOP = 6
const MAX_THROW = 3200
/** Folga em volta do que não pode ser coberto, em px. */
const CLEARANCE = 8

interface Spring {
  value: number
  target: number
  speed: number
}

/**
 * rest: colado. drag: na mão. fly: arremessado. slide: a caminho de um lugar certo.
 * loosen: com a ponta se soltando. fall: caindo.
 */
type Mode = 'rest' | 'drag' | 'fly' | 'slide' | 'loosen' | 'fall'

interface Grip {
  pointer: number
  start: Point
  offset: Point
  dragging: boolean
  samples: { time: number; x: number; y: number }[]
}

type Sticker = ReturnType<typeof readSticker>

const spring = (value: number): Spring => ({ value, target: value, speed: 0 })

function stepSpring(it: Spring, stiffness: number, damping: number, dt: number) {
  it.speed += (stiffness * (it.target - it.value) - damping * it.speed) * dt
  it.value += it.speed * dt
}

function isSettled(it: Spring, tolerance: number) {
  if (Math.abs(it.target - it.value) > tolerance || Math.abs(it.speed) > tolerance * 12) return false
  Object.assign(it, spring(it.target))
  return true
}

function readSticker(holder: HTMLElement) {
  const id = holder.dataset.sticker as StickerId
  const design = DESIGNS[id]
  const find = <T extends Element>(selector: string) => holder.querySelector<T>(selector)!
  const shape = find<SVGPathElement>('.sticker-shape')
  const length = shape.getTotalLength()
  // Contorno em pontos, a partir do centro do desenho.
  const outline = Array.from({ length: 96 }, (_, index): Point => {
    const { x, y } = shape.getPointAtLength((length * index) / 96)
    return [x - design.width / 2, y - design.height / 2]
  })
  return {
    id,
    design,
    holder,
    outline,
    link: find<HTMLAnchorElement>('a'),
    body: find<SVGElement>('.sticker-body'),
    shadow: find<SVGElement>('.sticker-shadow'),
    flap: find<SVGElement>('.sticker-flap'),
    frontCut: find('.sticker-front-cut'),
    looseCut: find('.sticker-loose-cut'),
    mirrors: holder.querySelectorAll('.sticker-mirror'),
    back: find('.sticker-back'),
    /** Centro no CSS, sem deslocamento, e lugar de origem. Todas as posições são relativas à seção. */
    anchor: [0, 0] as Point,
    home: [0, 0] as Point,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** Posição na área, de 0 a 1, para acompanhar o tamanho da janela. */
    fraction: [0, 0] as Point,
    mode: 'rest' as Mode,
    goal: [0, 0] as Point,
    /** Segundos desde que começou a se soltar ou a cair. */
    clock: 0,
    moved: false,
    onFloor: false,
    /** Caiu sozinho e ninguém o levantou: fica solto, com a parte de cima curvada. */
    fallen: false,
    hover: false,
    focus: false,
    grip: null as Grip | null,
    corner: design.corner as Point,
    drawnPeel: -1,
    drawnDroop: 0,
    restAngle: design.angle,
    angle: spring(design.angle),
    lift: spring(0),
    peel: spring(design.loose ?? 0),
    squash: spring(0),
    /** 0: a dobra é na ponta. 1: na parte de cima inteira. */
    droop: spring(0),
  }
}

/**
 * Dá movimento aos adesivos que já estão na seção. Escreve direto nos elementos, fora do React,
 * e só pede quadros enquanto algo se move.
 */
export function createStickers(section: HTMLElement, onMovedChange: (moved: boolean) => void) {
  const stickers = [...section.querySelectorAll<HTMLElement>('[data-sticker]')].map(readSticker)
  const email = stickers.find((sticker) => sticker.id === 'email')!
  const faller = stickers.find((sticker) => sticker.id === FALLER)!
  const areaElement = section.querySelector<HTMLElement>('.sticker-area')!
  const solids = [...section.querySelectorAll<HTMLElement>('[data-solid]')]
  const listeners = new AbortController()

  let area: Box = { left: 0, top: 0, right: 0, bottom: 0 }
  let solidBoxes: Box[] = []
  let reduced = false
  let onScreen = false
  let arrived = false
  let frame = 0
  let lastFrame = 0
  let topLayer = 1
  let anyMoved = false

  /* Desenho */

  function drawPeel(sticker: Sticker) {
    const peel = Math.max(0, sticker.peel.value)
    const droop = clamp(sticker.droop.value, 0, 1)
    if (Math.abs(peel - sticker.drawnPeel) < 0.002 && Math.abs(droop - sticker.drawnDroop) < 0.002) return
    sticker.drawnPeel = peel
    sticker.drawnDroop = droop
    const folded = peel > 0.01
    const { design, outline } = sticker
    const mixed = sticker.corner.map((value, axis) => value + (DROOP[axis] - value) * droop)
    const size = Math.hypot(mixed[0], mixed[1])
    const corner: Point = [mixed[0] / size, mixed[1] / size]
    const reach = Math.max(...outline.map(([x, y]) => x * corner[0] + y * corner[1])) + BORDER
    // Sem dobra, o corte passa longe, para não aparar a borda nem o anel de foco.
    const fold = foldAt(corner, [design.width / 2, design.height / 2], reach, folded ? peel * design.fold : -60, 1 + (DROOP_LENGTH - 1) * droop)
    sticker.flap.style.display = folded ? '' : 'none'
    sticker.frontCut.setAttribute('points', fold.front)
    sticker.looseCut.setAttribute('points', fold.loose)
    sticker.mirrors.forEach((mirror) => mirror.setAttribute('transform', fold.mirror))
    const [from, to] = fold.shade
    Object.entries({ x1: from[0], y1: from[1], x2: to[0], y2: to[1] }).forEach(([name, value]) =>
      sticker.back.setAttribute(name, String(value)),
    )
  }

  function draw(sticker: Sticker) {
    const { x, y, anchor, lift, squash, angle } = sticker
    const scale = 1 + 0.06 * lift.value
    const turn = `rotate(${angle.value}deg) scale(${scale * (1 + squash.value)}, ${scale * (1 - squash.value)})`
    sticker.holder.style.transform = `translate(${x - anchor[0]}px, ${y - anchor[1]}px)`
    sticker.body.style.transform = turn
    // A sombra se afasta quando o adesivo sobe.
    sticker.shadow.style.transform = `translate(${lift.value * 7}px, ${2 + lift.value * 20}px) ${turn}`
    sticker.shadow.style.opacity = String(0.5 - 0.18 * clamp(lift.value, 0, 1))
    drawPeel(sticker)
    sticker.holder.toggleAttribute('data-fallen', sticker.fallen)
  }

  const bringToFront = (sticker: Sticker) => {
    sticker.holder.style.zIndex = String(++topLayer)
  }

  /* Lugares */

  const extent = (sticker: Sticker, angle: number) =>
    extentOf(sticker.outline, angle, sticker.holder.offsetWidth / sticker.design.width, BORDER)
  const room = (sticker: Sticker, angle: number) => roomIn(area, extent(sticker, angle))

  /** O espaço que um adesivo ocupa ou vai ocupar. */
  function footprint(sticker: Sticker): Box {
    const [x, y] = sticker.mode === 'slide' ? sticker.goal : [sticker.x, sticker.y]
    const size = extent(sticker, sticker.restAngle)
    return {
      left: x + size.left - CLEARANCE,
      right: x + size.right + CLEARANCE,
      top: y + size.top - CLEARANCE,
      bottom: y + size.bottom + CLEARANCE,
    }
  }

  /** O e-mail nunca fica coberto nem cobre: desvia dos outros, e os outros desviam dele. */
  function obstaclesFor(sticker: Sticker) {
    const others =
      sticker === email
        ? stickers.filter((other) => other !== email && (other.mode === 'rest' || other.mode === 'slide'))
        : [email]
    return [...solidBoxes, ...others.map(footprint)]
  }

  const freeSpot = (sticker: Sticker, near: Point, angle: number) =>
    nearestFree(near, extent(sticker, angle), room(sticker, angle), obstaclesFor(sticker))

  /** O ponto livre mais próximo sem sair do chão. */
  function floorSpot(sticker: Sticker, x: number, angle: number) {
    const bounds = room(sticker, angle)
    return nearestFree([x, bounds.bottom], extent(sticker, angle), { ...bounds, top: bounds.bottom }, obstaclesFor(sticker))
  }

  function measure() {
    const origin = section.getBoundingClientRect()
    const relative = (box: DOMRect, gap: number, trim = 0): Box => ({
      left: box.left - origin.left - gap,
      right: box.right - origin.left + gap,
      top: box.top - origin.top - gap + trim,
      bottom: box.bottom - origin.top + gap - trim,
    })
    area = relative(areaElement.getBoundingClientRect(), 0)
    solidBoxes = solids.flatMap((element) => {
      if (!(element instanceof HTMLHeadingElement)) return relative(element.getBoundingClientRect(), CLEARANCE)
      // Do título, vale cada linha, sem a folga vertical da fonte: ao lado da palavra curta há espaço livre.
      const range = document.createRange()
      range.selectNodeContents(element)
      return [...range.getClientRects()].map((line) => relative(line, CLEARANCE, line.height * 0.12))
    })
  }

  function remember(sticker: Sticker) {
    sticker.fraction = [
      (sticker.x - area.left) / (area.right - area.left),
      (sticker.y - area.top) / (area.bottom - area.top),
    ]
  }

  /** Refaz as medidas. Quem saiu do lugar mantém a posição relativa; quem está no chão continua no chão. */
  function layout() {
    measure()
    for (const sticker of stickers) {
      const { holder, design } = sticker
      sticker.anchor = [holder.offsetLeft + holder.offsetWidth / 2, holder.offsetTop + holder.offsetHeight / 2]
      const bounds = room(sticker, design.angle)
      const size = extent(sticker, design.angle)
      sticker.home = nearestFree(sticker.anchor, size, bounds, solidBoxes) ?? sticker.anchor
    }
    const place = (sticker: Sticker, spot: Point) => {
      if (sticker.mode === 'slide') sticker.goal = spot
      else if (sticker.mode === 'rest' || sticker.mode === 'loosen') [sticker.x, sticker.y] = spot
      draw(sticker)
    }
    // Primeiro quem está na origem; depois o e-mail; por último os que precisam desviar dele.
    const order = [
      ...stickers.filter((sticker) => !sticker.moved),
      ...stickers.filter((sticker) => sticker.moved && sticker === email),
      ...stickers.filter((sticker) => sticker.moved && sticker !== email),
    ]
    for (const sticker of order) {
      if (!sticker.moved) {
        place(sticker, sticker.home)
        continue
      }
      const wanted: Point = [
        area.left + sticker.fraction[0] * (area.right - area.left),
        area.top + sticker.fraction[1] * (area.bottom - area.top),
      ]
      const spot =
        (sticker.onFloor && floorSpot(sticker, wanted[0], sticker.restAngle)) ||
        freeSpot(sticker, wanted, sticker.restAngle) ||
        sticker.home
      place(sticker, spot)
    }
    wake()
  }

  /* Movimento */

  function updateMoved() {
    const moved = stickers.some((sticker) => sticker.moved)
    if (moved === anyMoved) return
    anyMoved = moved
    onMovedChange(moved)
  }

  function slideTo(sticker: Sticker, goal: Point, angle: number) {
    sticker.mode = 'slide'
    sticker.goal = goal
    sticker.restAngle = angle
    // Guardado já aqui: se a janela mudar no caminho, o destino acompanha.
    const position: Point = [sticker.x, sticker.y]
    ;[sticker.x, sticker.y] = goal
    remember(sticker)
    ;[sticker.x, sticker.y] = position
    sticker.onFloor = sticker.moved && goal[1] > room(sticker, angle).bottom - 4
  }

  /** Cola: desce, amassa e assenta. */
  function stick(sticker: Sticker) {
    ;[sticker.x, sticker.y] = sticker.goal
    sticker.mode = 'rest'
    sticker.vx = sticker.vy = 0
    sticker.hover = false
    sticker.squash.speed += 2.4
    sticker.angle.target = sticker.restAngle
  }

  /** Solto: vai para o lugar livre mais próximo. */
  function land(sticker: Sticker) {
    const { tilt } = sticker.design
    const angle = clamp(sticker.angle.value * 0.7, -tilt * 0.65, tilt * 0.65)
    const ahead: Point = [sticker.x + sticker.vx * 0.12, sticker.y + sticker.vy * 0.12]
    slideTo(sticker, freeSpot(sticker, ahead, angle) ?? sticker.home, angle)
  }

  function startFall() {
    // Na mão, fica para o próximo ciclo. No chão, ou sem lugar no chão, não há para onde cair.
    if (faller.mode === 'drag' || faller.onFloor || !floorSpot(faller, faller.x, LYING)) return
    faller.mode = 'loosen'
    faller.clock = 0
    faller.vx = faller.vy = 0
    faller.corner = faller.design.corner
    faller.drawnPeel = -1
    bringToFront(faller)
    wake()
  }

  function stepFall(sticker: Sticker, dt: number, bounds: Box) {
    const sway = Math.sin(sticker.clock * 5.2)
    sticker.vy += (1700 - 1.7 * sticker.vy) * dt
    sticker.vx += (34 * (sticker.goal[0] + sway * 46 - sticker.x) - 7 * sticker.vx) * dt
    sticker.x = clamp(sticker.x + sticker.vx * dt, bounds.left, bounds.right)
    sticker.y += sticker.vy * dt
    sticker.angle.target = LYING + sway * 17
    if (sticker.y < bounds.bottom) return
    sticker.y = bounds.bottom
    sticker.fallen = true
    sticker.squash.speed += Math.min(sticker.vy / 450, 2.4)
    sticker.angle.speed += sticker.vy * 0.09
    sticker.vy *= -0.55
    if (sticker.vy > -130) {
      const spot = floorSpot(sticker, sticker.x, LYING) ?? freeSpot(sticker, [sticker.x, sticker.y], LYING)
      slideTo(sticker, spot ?? sticker.home, LYING)
    }
  }

  function stepFlight(sticker: Sticker, dt: number, bounds: Box) {
    const drag = Math.exp(-3.4 * dt)
    sticker.vx *= drag
    sticker.vy *= drag
    sticker.x += sticker.vx * dt
    sticker.y += sticker.vy * dt
    const walls = [
      { at: 'x', speed: 'vx', min: bounds.left, max: bounds.right, press: -1 },
      { at: 'y', speed: 'vy', min: bounds.top, max: bounds.bottom, press: 1 },
    ] as const
    for (const { at, speed, min, max, press } of walls) {
      const inside = clamp(sticker[at], min, max)
      if (inside === sticker[at]) continue
      const leaving = sticker[at] < inside === sticker[speed] < 0
      sticker[at] = inside
      if (!leaving) continue
      // Amassa contra a parede em que bateu e gira um pouco.
      sticker.squash.speed += press * Math.min(Math.abs(sticker[speed]) / 700, 2)
      sticker.angle.speed += clamp(sticker[speed] * 0.12, -160, 160) * (sticker.design.tilt / 20)
      sticker[speed] *= -0.42
    }
    if (Math.hypot(sticker.vx, sticker.vy) < 90) land(sticker)
  }

  function step(sticker: Sticker, dt: number, bounds: Box) {
    // Com o botão apertado em cima dele, espera no ar: assim o clique não se perde.
    const waiting = sticker.grip !== null && sticker.mode !== 'drag'
    if (!waiting) {
      sticker.clock += dt
      if (sticker.mode === 'fly') stepFlight(sticker, dt, bounds)
      else if (sticker.mode === 'fall') stepFall(sticker, dt, bounds)
      else if (sticker.mode === 'loosen' && sticker.clock > LOOSEN_SECONDS) {
        sticker.mode = 'fall'
        sticker.clock = 0
        sticker.moved = true
        sticker.goal = floorSpot(sticker, sticker.x, LYING) ?? [sticker.x, sticker.y]
        updateMoved()
      } else if (sticker.mode === 'slide') {
        const [goalX, goalY] = sticker.goal
        sticker.vx += (110 * (goalX - sticker.x) - 20 * sticker.vx) * dt
        sticker.vy += (110 * (goalY - sticker.y) - 20 * sticker.vy) * dt
        sticker.x += sticker.vx * dt
        sticker.y += sticker.vy * dt
        const near = Math.hypot(goalX - sticker.x, goalY - sticker.y) < 1
        if (near && Math.hypot(sticker.vx, sticker.vy) < 25) stick(sticker)
      }
    }

    const { mode, design } = sticker
    const airborne = mode !== 'rest' && mode !== 'loosen'
    const near = sticker.hover || sticker.focus || sticker.grip !== null
    const hurry = Math.min(Math.hypot(sticker.vx, sticker.vy) / 2600, 0.45)
    if (mode === 'drag' || mode === 'fly' || mode === 'slide') {
      sticker.angle.target = sticker.restAngle + clamp(sticker.vx * 0.0007, -1, 1) * design.tilt
    }
    if (mode === 'loosen') sticker.angle.target = sticker.restAngle + 7
    sticker.lift.target = airborne ? 1 : sticker.fallen ? (near ? 0.7 : 0.4) : mode === 'loosen' ? 0.35 : near ? 0.45 : 0
    if (mode === 'loosen' || mode === 'fall') sticker.peel.target = 2.4
    else if (sticker.fallen) sticker.peel.target = DROOP_PEEL
    else if (airborne) sticker.peel.target = 0.55 + hurry
    else sticker.peel.target = near ? 1 : sticker.moved ? 0 : (design.loose ?? 0)
    stepSpring(sticker.angle, 170, 15, dt)
    stepSpring(sticker.lift, 260, 24, dt)
    stepSpring(sticker.peel, 190, 21, dt)
    sticker.droop.target = sticker.fallen ? 1 : 0
    stepSpring(sticker.squash, 520, 19, dt)
    // Mais lenta que as outras: a folha cede depois da batida.
    stepSpring(sticker.droop, 60, 13, dt)
  }

  function tick() {
    const now = performance.now()
    const elapsed = clamp((now - lastFrame) / 1000, 0.001, 0.034)
    lastFrame = now
    let busy = false
    for (const sticker of stickers) {
      if (sticker.mode === 'drag') followHand(sticker, elapsed)
      const bounds = room(sticker, sticker.angle.value)
      const steps = Math.ceil(elapsed / 0.004)
      for (let index = 0; index < steps; index++) step(sticker, elapsed / steps, bounds)
      const settled = [
        isSettled(sticker.angle, 0.02),
        isSettled(sticker.lift, 0.002),
        isSettled(sticker.peel, 0.002),
        isSettled(sticker.squash, 0.0005),
        isSettled(sticker.droop, 0.002),
      ].every(Boolean)
      const still = sticker.mode === 'rest' || (sticker.mode === 'drag' && Math.hypot(sticker.vx, sticker.vy) < 1)
      if (!settled || !still) busy = true
      draw(sticker)
    }
    frame = busy ? requestAnimationFrame(tick) : 0
  }

  function wake() {
    if (frame || reduced || !onScreen) return
    lastFrame = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function sleep() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  /** Leva tudo direto ao fim do movimento, sem quadros intermediários. */
  function finish() {
    sleep()
    for (const sticker of stickers) {
      if (sticker.mode === 'fall') {
        sticker.fallen = true
        slideTo(sticker, floorSpot(sticker, sticker.x, LYING) ?? sticker.home, LYING)
      } else if (sticker.mode === 'drag' || sticker.mode === 'fly') {
        sticker.moved = true
        land(sticker)
      }
      if (sticker.mode === 'slide') [sticker.x, sticker.y] = sticker.goal
      sticker.mode = 'rest'
      sticker.grip = null
      sticker.hover = sticker.focus = false
      sticker.vx = sticker.vy = 0
      sticker.link.removeAttribute('data-dragging')
      sticker.angle = spring(sticker.restAngle)
      sticker.lift = spring(sticker.fallen ? 0.4 : 0)
      sticker.peel = spring(sticker.fallen ? DROOP_PEEL : sticker.moved ? 0 : (sticker.design.loose ?? 0))
      sticker.squash = spring(0)
      sticker.droop = spring(sticker.fallen ? 1 : 0)
      draw(sticker)
    }
    updateMoved()
  }

  /** Devolve todos à origem. */
  function tidy() {
    for (const sticker of stickers) {
      if (!sticker.moved) continue
      sticker.moved = false
      sticker.fallen = false
      sticker.corner = sticker.design.corner
      sticker.drawnPeel = -1
      slideTo(sticker, sticker.home, sticker.design.angle)
    }
    if (reduced) finish()
    updateMoved()
    wake()
  }

  /* Ponteiro, toque e teclado */

  /** A velocidade suavizada inclina o adesivo. Parado na mão, ele volta a endireitar. */
  function followHand(sticker: Sticker, elapsed: number) {
    const [fromX, fromY] = sticker.goal
    const blend = 1 - Math.exp(-14 * elapsed)
    sticker.vx += ((sticker.x - fromX) / elapsed - sticker.vx) * blend
    sticker.vy += ((sticker.y - fromY) / elapsed - sticker.vy) * blend
    sticker.goal = [sticker.x, sticker.y]
  }

  /** Descola a ponta mais perto do ponteiro. Só troca de ponta com o adesivo assentado. */
  function pickCorner(sticker: Sticker, event: PointerEvent) {
    if (sticker.mode !== 'rest' || sticker.peel.value > 0.1) return
    const box = sticker.holder.getBoundingClientRect()
    const angle = (-sticker.angle.value * Math.PI) / 180
    const dx = event.clientX - (box.left + box.width / 2)
    const dy = event.clientY - (box.top + box.height / 2)
    const x = dx * Math.cos(angle) - dy * Math.sin(angle)
    const y = dx * Math.sin(angle) + dy * Math.cos(angle)
    const [cornerX, cornerY] = sticker.design.corner
    sticker.corner = [x < 0 ? -cornerX : cornerX, y < 0 ? cornerY : -cornerY]
    sticker.drawnPeel = -1
  }

  function listenTo(sticker: Sticker) {
    const { link } = sticker
    let dragged = false
    const on = <K extends keyof HTMLElementEventMap>(name: K, listener: (event: HTMLElementEventMap[K]) => void) =>
      link.addEventListener(name, listener, { signal: listeners.signal })

    on('pointerenter', (event) => {
      if (reduced || event.pointerType === 'touch' || sticker.mode !== 'rest') return
      pickCorner(sticker, event)
      sticker.hover = true
      wake()
    })
    on('pointerleave', () => {
      sticker.hover = false
      wake()
    })
    on('focus', () => {
      if (!link.matches(':focus-visible')) return
      bringToFront(sticker)
      sticker.focus = !reduced
      wake()
    })
    on('blur', () => {
      sticker.focus = false
      wake()
    })
    on('dragstart', (event) => event.preventDefault())

    on('pointerdown', (event) => {
      dragged = false
      if (reduced || event.button !== 0 || !event.isPrimary) return
      pickCorner(sticker, event)
      sticker.grip = {
        pointer: event.pointerId,
        start: [event.pageX, event.pageY],
        offset: [sticker.x - event.pageX, sticker.y - event.pageY],
        dragging: false,
        samples: [],
      }
      bringToFront(sticker)
      wake()
    })

    // Na janela toda: num puxão rápido, o primeiro movimento já acontece fora do adesivo.
    const move = (event: PointerEvent) => {
      const { grip } = sticker
      if (grip?.pointer !== event.pointerId) return
      if (!grip.dragging) {
        const dx = Math.abs(event.pageX - grip.start[0])
        const dy = Math.abs(event.pageY - grip.start[1])
        if (Math.hypot(dx, dy) < CLICK_SLOP) return
        // No toque, gesto vertical é rolagem: o navegador cancela o ponteiro logo depois.
        if (event.pointerType === 'touch' && dy > dx) return
        grip.dragging = true
        link.setPointerCapture(event.pointerId)
        link.setAttribute('data-dragging', '')
        sticker.mode = 'drag'
        sticker.onFloor = false
        // Na mão, a folha volta a esticar.
        sticker.fallen = false
        sticker.vx = sticker.vy = 0
        sticker.goal = [sticker.x, sticker.y]
      }
      const bounds = room(sticker, sticker.angle.value)
      sticker.x = clamp(event.pageX + grip.offset[0], bounds.left, bounds.right)
      sticker.y = clamp(event.pageY + grip.offset[1], bounds.top, bounds.bottom)
      grip.samples = [...grip.samples.slice(-11), { time: event.timeStamp, x: event.pageX, y: event.pageY }]
      wake()
    }
    addEventListener('pointermove', move, { signal: listeners.signal })

    const release = (event: PointerEvent) => {
      const { grip } = sticker
      if (grip?.pointer !== event.pointerId) return
      sticker.grip = null
      link.removeAttribute('data-dragging')
      if (grip.dragging) {
        // O clique que o navegador gera logo depois não vale; o próximo, sim.
        dragged = true
        setTimeout(() => (dragged = false))
        // Arremesso: velocidade dos últimos 80 ms. Quem para antes de soltar não arremessa.
        const recent = grip.samples.filter(({ time }) => event.timeStamp - time < 80)
        const seconds = recent.length > 1 ? (recent.at(-1)!.time - recent[0].time) / 1000 : 0
        const throwing = event.type === 'pointerup' && seconds > 0.008
        const speed = (axis: 'x' | 'y') =>
          throwing ? clamp((recent.at(-1)![axis] - recent[0][axis]) / seconds, -MAX_THROW, MAX_THROW) : 0
        sticker.vx = speed('x')
        sticker.vy = speed('y')
        sticker.mode = 'fly'
        sticker.moved = true
        remember(sticker)
        updateMoved()
      }
      wake()
    }
    on('pointerup', release)
    on('pointercancel', release)
    on('lostpointercapture', (event) => {
      // No toque, a peça sob o dedo perde a captura para o link: esse aviso não encerra o gesto.
      if (event.target === link) release(event)
    })
    // Aperto que termina fora do adesivo, sem virar arrasto.
    addEventListener('pointerup', release, { signal: listeners.signal })
    on('click', (event) => {
      if (dragged) event.preventDefault()
    })
  }

  /* Ligar e desligar */

  const countToFall = createVisibleTimer(FIRST_FALL_MS, FALL_EVERY_MS, startFall)
  const updateTimer = () => countToFall(arrived && !reduced && !document.hidden)

  // Fora da tela, tudo para. A contagem só vale com a seção no meio da tela.
  const screen = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) wake()
    else sleep()
  })
  const middle = new IntersectionObserver(
    ([entry]) => {
      arrived = entry.isIntersecting
      updateTimer()
    },
    { rootMargin: '-40% 0px' },
  )
  const resize = new ResizeObserver(layout)

  stickers.forEach(listenTo)
  document.addEventListener('visibilitychange', updateTimer, { signal: listeners.signal })
  layout()
  screen.observe(section)
  middle.observe(section)
  for (const element of [section, ...solids]) resize.observe(element)

  return {
    tidy,
    setReduced(value: boolean) {
      if (value === reduced) return
      reduced = value
      if (reduced) finish()
      updateTimer()
    },
    destroy() {
      listeners.abort()
      screen.disconnect()
      middle.disconnect()
      resize.disconnect()
      countToFall(false)
      sleep()
    },
  }
}
