export type Point = readonly [x: number, y: number]

export interface Box {
  left: number
  top: number
  right: number
  bottom: number
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Quanto o contorno ocupa para cada lado do centro, já girado e com a borda. */
export function extentOf(outline: Point[], degrees: number, scale: number, border: number): Box {
  const angle = (degrees * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const xs = outline.map(([x, y]) => x * cos - y * sin)
  const ys = outline.map(([x, y]) => x * sin + y * cos)
  return {
    left: (Math.min(...xs) - border) * scale,
    right: (Math.max(...xs) + border) * scale,
    top: (Math.min(...ys) - border) * scale,
    bottom: (Math.max(...ys) + border) * scale,
  }
}

/** Onde o centro pode ficar para o adesivo caber inteiro na área. Sem folga, fica no meio. */
export function roomIn(area: Box, extent: Box): Box {
  const range = (min: number, max: number) => (min > max ? [(min + max) / 2, (min + max) / 2] : [min, max])
  const [left, right] = range(area.left - extent.left, area.right - extent.right)
  const [top, bottom] = range(area.top - extent.top, area.bottom - extent.bottom)
  return { left, top, right, bottom }
}

/**
 * O centro livre mais próximo de um ponto. Cada obstáculo cresce o tamanho do adesivo, e a resposta
 * fica sempre na coordenada pedida ou na aresta de algum deles.
 */
export function nearestFree([x, y]: Point, extent: Box, room: Box, blocked: Box[]): Point | null {
  const startX = clamp(x, room.left, room.right)
  const startY = clamp(y, room.top, room.bottom)
  const walls = blocked.map((box) => ({
    left: box.left - extent.right,
    right: box.right - extent.left,
    top: box.top - extent.bottom,
    bottom: box.bottom - extent.top,
  }))
  const xs = [startX, ...walls.flatMap((wall) => [wall.left, wall.right])].filter((v) => v >= room.left && v <= room.right)
  const ys = [startY, ...walls.flatMap((wall) => [wall.top, wall.bottom])].filter((v) => v >= room.top && v <= room.bottom)
  // Tolerância de arredondamento: encostar na aresta não é cobrir.
  const isFree = (px: number, py: number) =>
    !walls.some((wall) => px > wall.left + 0.01 && px < wall.right - 0.01 && py > wall.top + 0.01 && py < wall.bottom - 0.01)

  let best: Point | null = null
  let shortest = Infinity
  for (const px of xs) {
    for (const py of ys) {
      const distance = Math.hypot(px - startX, py - startY)
      if (distance < shortest && isFree(px, py)) {
        best = [px, py]
        shortest = distance
      }
    }
  }
  return best
}

/**
 * A dobra: a linha de corte, perpendicular à direção da ponta, e o espelho que mostra o verso.
 * `length` encurta o verso: 1 é papel dobrado rente; menos que isso, uma curva vista de frente.
 */
export function foldAt([nx, ny]: Point, [cx, cy]: Point, reach: number, depth: number, length = 1) {
  const far = 1200
  const cut = reach - depth + cx * nx + cy * ny
  const back = 1 + length
  const middle = cy * nx - cx * ny
  const at = (along: number, out: number): Point => [nx * (cut + out) - ny * along, ny * (cut + out) + nx * along]
  const band = (from: number, to: number) => [at(-far, from), at(far, from), at(far, to), at(-far, to)].join(' ')
  return {
    front: band(-far, 0),
    loose: band(0, far),
    mirror: `matrix(${[1 - back * nx * nx, -back * nx * ny, -back * nx * ny, 1 - back * ny * ny, back * cut * nx, back * cut * ny]})`,
    shade: [at(middle, 0), at(middle, Math.max(depth, 1))] as const,
  }
}
