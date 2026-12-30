import { ExtrudeGeometry, LatheGeometry, Matrix4, Path, Shape, Vector2, Vector3 } from 'three'
import type { Box } from './layout'

function trace(path: Path, { x, y, w, h }: Box, r: number) {
  const top = -y
  const bottom = -(y + h)
  path.moveTo(x + r, top)
  path.lineTo(x + w - r, top)
  path.quadraticCurveTo(x + w, top, x + w, top - r)
  path.lineTo(x + w, bottom + r)
  path.quadraticCurveTo(x + w, bottom, x + w - r, bottom)
  path.lineTo(x + r, bottom)
  path.quadraticCurveTo(x, bottom, x, bottom + r)
  path.lineTo(x, top - r)
  path.quadraticCurveTo(x, top, x + r, top)
}

/** Moldura da mesa, com o miolo vazado onde entram os canais. Topo em z = 0.5u. */
export function frameGeometry(body: Box, inner: Box, u: number, detail: number) {
  const bevel = 0.35 * u
  const inset = (box: Box, by: number): Box => ({ x: box.x + by, y: box.y + by, w: box.w - 2 * by, h: box.h - 2 * by })
  const shape = new Shape()
  trace(shape, inset(body, bevel), 1.5 * u)
  const hole = new Path()
  trace(hole, inset(inner, -bevel), 0.7 * u)
  shape.holes.push(hole)
  const depth = 3.2 * u
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: detail,
    curveSegments: detail * 3,
  })
  return geometry.translate(0, 0, 0.5 * u - depth - bevel)
}

/** Capa do fader: lados inclinados e topo côncavo, onde o dedo encosta. Base em z = 0. */
export function capGeometry(width: number, length: number, height: number, u: number, detail: number) {
  const bevel = 0.22 * u
  const half = length / 2 - bevel
  const top = half - 0.45 * u
  const profile = new Shape()
  profile.moveTo(-half, bevel)
  profile.lineTo(-top, height - bevel)
  profile.quadraticCurveTo(0, height - 1.5 * u, top, height - bevel)
  profile.lineTo(half, bevel)
  profile.closePath()
  const geometry = new ExtrudeGeometry(profile, {
    depth: width - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: detail,
    curveSegments: detail * 4,
  })
  geometry.translate(0, 0, bevel - width / 2)
  // O perfil é desenhado em (y, z) e a extrusão segue x.
  return geometry.applyMatrix4(
    new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)),
  )
}

/** Botão giratório torneado, apoiado em z = 0. */
export function knobGeometry(radius: number, height: number, segments: number) {
  const points = [
    [0, height],
    [0.62, height],
    [0.72, height * 0.94],
    [0.8, height * 0.3],
    [0.86, height * 0.22],
    [0.86, 0],
  ].map(([r, y]) => new Vector2(r * radius, y))
  // O torno termina de cima para baixo, por isso a ordem é invertida.
  return new LatheGeometry(points.reverse(), segments).rotateX(Math.PI / 2)
}
