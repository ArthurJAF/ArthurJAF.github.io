import { EMAIL } from '../content/shared'
import { BORDER, DESIGNS, type StickerId } from './designs'

/** Antes do primeiro cálculo, o corte da dobra deixa o adesivo inteiro à mostra. */
const UNCUT = '-999,-999 1999,-999 1999,1999 -999,1999'

function EmailFace() {
  return (
    <>
      <pattern id="sticker-airmail" width="72" height="20" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)">
        <path className="sticker-stripe-a" d="M0 0h20v20H0z" />
        <path className="sticker-stripe-b" d="M36 0h20v20H36z" />
      </pattern>
      <path fill="url(#sticker-airmail)" d={DESIGNS.email.shape} />
      <rect className="sticker-face" x="30" y="30" width="700" height="100" rx="5" />
      <text className="sticker-ink sticker-address" x="380" y="103">
        {EMAIL}
      </text>
    </>
  )
}

function LinkedInFace({ phrase }: { phrase: string }) {
  return (
    <>
      <text className="sticker-relief" x="205" y="115">
        LinkedIn
      </text>
      <text className="sticker-ink sticker-name" x="200" y="110">
        LinkedIn
      </text>
      <text className="sticker-ink sticker-phrase" x="200" y="156">
        {phrase}
      </text>
    </>
  )
}

/** A frase aparece em cima e embaixo do selo, sempre de pé. */
function GitHubFace({ phrase }: { phrase: string }) {
  return (
    <>
      <path id="sticker-ring-top" fill="none" d="M54 150a96 96 0 0 1 192 0" />
      <path id="sticker-ring-bottom" fill="none" d="M34 150a116 116 0 0 0 232 0" />
      <text className="sticker-ink sticker-phrase">
        <textPath href="#sticker-ring-top" startOffset="50%">
          {phrase}
        </textPath>
      </text>
      <text className="sticker-ink sticker-phrase">
        <textPath href="#sticker-ring-bottom" startOffset="50%">
          {phrase}
        </textPath>
      </text>
      <text className="sticker-ink sticker-name" x="150" y="147">
        Git
      </text>
      <text className="sticker-ink sticker-name" x="150" y="209">
        Hub
      </text>
    </>
  )
}

function InstagramFace({ phrase }: { phrase: string }) {
  return (
    <>
      <path id="sticker-wave-name" fill="none" d="M24 178C90 142 160 146 212 160S330 182 396 146" />
      <path id="sticker-wave-phrase" fill="none" d="M24 221C90 185 160 189 212 203S330 225 396 189" />
      <text className="sticker-ink sticker-name">
        <textPath href="#sticker-wave-name" startOffset="50%">
          Instagram
        </textPath>
      </text>
      <text className="sticker-ink sticker-phrase">
        <textPath href="#sticker-wave-phrase" startOffset="50%">
          {phrase}
        </textPath>
      </text>
    </>
  )
}

function Face({ id, phrase }: { id: StickerId; phrase: string }) {
  if (id === 'email') return <EmailFace />
  if (id === 'LinkedIn') return <LinkedInFace phrase={phrase} />
  if (id === 'GitHub') return <GitHubFace phrase={phrase} />
  return <InstagramFace phrase={phrase} />
}

/**
 * O desenho em camadas: sombra no chão, frente cortada na linha da dobra e verso espelhado.
 * A física (motion.ts) muda só as transformações e os cortes.
 */
export function StickerArt({ id, phrase = '' }: { id: StickerId; phrase?: string }) {
  const { width, height, shape, angle } = DESIGNS[id]
  const name = `sticker-${id}`
  const box = `0 0 ${width} ${height}`
  const start = { transform: `rotate(${angle}deg)` }
  const outline = { href: `#${name}`, strokeWidth: BORDER * 2, strokeLinejoin: 'round' } as const
  return (
    <>
      <svg className="sticker-shadow" viewBox={box} style={start} aria-hidden="true">
        <use {...outline} clipPath={`url(#${name}-front)`} />
      </svg>
      <svg className="sticker-body" viewBox={box} style={start} aria-hidden="true">
        <defs>
          <path id={name} className="sticker-shape" d={shape} />
          <clipPath id={`${name}-front`}>
            <polygon className="sticker-front-cut" points={UNCUT} />
          </clipPath>
          <clipPath id={`${name}-loose`}>
            <polygon className="sticker-loose-cut" />
          </clipPath>
          <linearGradient id={`${name}-back`} className="sticker-back" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#a9ada6" />
            <stop offset=".14" stopColor="#dfe2dc" />
            <stop offset=".34" stopColor="#fff" />
            <stop offset=".7" stopColor="#eceee9" />
            <stop offset="1" stopColor="#cdd2ca" />
          </linearGradient>
          <filter id={`${name}-blur`} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <g clipPath={`url(#${name}-front)`}>
          <use className="sticker-ring" href={`#${name}`} />
          <use className="sticker-gap" href={`#${name}`} />
          <use className="sticker-edge" {...outline} />
          <use className="sticker-face" href={`#${name}`} />
          <Face id={id} phrase={phrase} />
        </g>
        <g className="sticker-flap" style={{ display: 'none' }}>
          <g clipPath={`url(#${name}-front)`}>
            <g filter={`url(#${name}-blur)`} opacity="0.5">
              <g className="sticker-mirror">
                <g clipPath={`url(#${name}-loose)`}>
                  <use {...outline} fill="#1a0a02" stroke="#1a0a02" />
                </g>
              </g>
            </g>
          </g>
          <g className="sticker-mirror">
            <g clipPath={`url(#${name}-loose)`}>
              <use {...outline} fill={`url(#${name}-back)`} stroke={`url(#${name}-back)`} />
            </g>
          </g>
        </g>
        <use className="sticker-hit" {...outline} />
      </svg>
    </>
  )
}
