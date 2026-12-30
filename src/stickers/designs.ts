import type { NetworkName } from '../content/types'

export type StickerId = 'email' | NetworkName

/** Metade do traço da borda branca, na medida do desenho. */
export const BORDER = 11

interface Design {
  /** Tamanho do desenho e contorno recortado. */
  width: number
  height: number
  shape: string
  /** Inclinação de origem, em graus, e quanto o adesivo pode inclinar na mão e ao colar. */
  angle: number
  tilt: number
  /** Direção da ponta direita de cima, a partir do centro. As outras três são espelhadas. */
  corner: readonly [number, number]
  /** Tamanho da dobra. No limite, ela ainda não alcança o nome nem a frase. */
  fold: number
  /** Parte da dobra já solta na origem: a pista de que dá para mexer. */
  loose?: number
}

export const DESIGNS: Record<StickerId, Design> = {
  email: {
    width: 760,
    height: 160,
    shape: 'M30 16H730a14 14 0 0 1 14 14V130a14 14 0 0 1-14 14H30a14 14 0 0 1-14-14V30a14 14 0 0 1 14-14Z',
    angle: -1.5,
    tilt: 4,
    corner: [0.7, -0.714],
    fold: 26,
  },
  LinkedIn: {
    width: 400,
    height: 240,
    shape:
      'M52 24H348a30 30 0 0 1 30 30V150a30 30 0 0 1-30 30H156L88 222 98 180H52a30 30 0 0 1-30-30V54a30 30 0 0 1 30-30Z',
    angle: -5,
    tilt: 20,
    corner: [0.72, -0.694],
    fold: 30,
  },
  GitHub: {
    width: 300,
    height: 300,
    shape:
      'M274 150A27 27 0 0 1 264.6 197.5A27 27 0 0 1 237.7 237.7A27 27 0 0 1 197.5 264.6A27 27 0 0 1 150 274A27 27 0 0 1 102.5 264.6A27 27 0 0 1 62.3 237.7A27 27 0 0 1 35.4 197.5A27 27 0 0 1 26 150A27 27 0 0 1 35.4 102.5A27 27 0 0 1 62.3 62.3A27 27 0 0 1 102.5 35.4A27 27 0 0 1 150 26A27 27 0 0 1 197.5 35.4A27 27 0 0 1 237.7 62.3A27 27 0 0 1 264.6 102.5A27 27 0 0 1 274 150Z',
    angle: 9,
    tilt: 20,
    corner: [0.97, -0.243],
    fold: 29,
  },
  Instagram: {
    width: 420,
    height: 276,
    shape: 'M24 62C90 22 160 26 212 42S330 66 396 28V214C330 252 262 244 212 228S90 208 24 248Z',
    angle: -3,
    tilt: 20,
    corner: [0.8, -0.6],
    fold: 27,
    loose: 0.8,
  },
}
