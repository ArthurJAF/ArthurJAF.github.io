/** Medidas em pixels da mesa em HTML, sem a inclinação. A cena 3D é montada sobre elas. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface StripLayout {
  plate: Box
  tape: Box
  led: Box
  knob: Box | null
  slot: Box
  cap: Box
  /** Curso do fader, para cima, a partir de `cap`. */
  travel: number
}

export interface DeskLayout {
  /** Unidade da mesa em pixels, igual à variável --u do CSS. */
  u: number
  body: Box
  strips: StripLayout[]
  /** Ponto em torno do qual a mesa inclina. */
  pivot: { x: number; y: number }
  tilt: number
}

function boxIn(element: HTMLElement, desk: HTMLElement): Box {
  let x = 0
  let y = 0
  for (let node: HTMLElement | null = element; node && node !== desk; node = node.offsetParent as HTMLElement | null) {
    x += node.offsetLeft
    y += node.offsetTop
  }
  return { x, y, w: element.offsetWidth, h: element.offsetHeight }
}

export function measure(stage: HTMLElement): DeskLayout {
  const desk = stage.querySelector<HTMLElement>('.desk')!
  const find = (root: Element, name: string) => root.querySelector<HTMLElement>(name)!
  const style = getComputedStyle(desk)
  const [pivotX, pivotY] = style.transformOrigin.split(' ').map(parseFloat)

  const strips = [...desk.querySelectorAll<HTMLElement>('.strip')].map((strip): StripLayout => {
    const fader = boxIn(find(strip, '.fader'), desk)
    const slot = boxIn(find(strip, '.fader-slot'), desk)
    const cap = boxIn(find(strip, '.fader-cap'), desk)
    const knob = find(strip, '.knob')
    return {
      plate: boxIn(strip, desk),
      tape: boxIn(find(strip, '.tape'), desk),
      led: boxIn(find(strip, '.led'), desk),
      knob: knob.offsetWidth ? boxIn(knob, desk) : null,
      // offsetLeft ignora o translate que centraliza a fenda.
      slot: { ...slot, x: slot.x - slot.w / 2 },
      cap,
      travel: fader.h - cap.h,
    }
  })

  return {
    u: strips[0].cap.h / 4.2,
    body: boxIn(find(desk, '.desk-strips'), desk),
    strips,
    pivot: { x: pivotX, y: pivotY },
    tilt: parseFloat(style.getPropertyValue('--tilt')) || 0,
  }
}
