import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { CanvasTexture, type Group, InstancedMesh, MathUtils, Object3D, type PerspectiveCamera } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { CHANNELS } from '../../content/shared'
import { getMixer, isOn, subscribeMixer, useMixer } from '../state'
import { capGeometry, frameGeometry, knobGeometry } from './geometry'
import type { Box, DeskLayout, StripLayout } from './layout'

const { damp, degToRad } = MathUtils
/** Quanto a mesa acompanha o mouse, em graus. Em Competências é menos, para não atrapalhar o arraste. */
const SWAY = { hero: { x: 5, y: 2.5 }, skills: { x: 2, y: 3 } }

const center = ({ x, y, w, h }: Box): [number, number] => [x + w / 2, -(y + h / 2)]

interface Props {
  stage: HTMLElement
  layout: DeskLayout
  rich: boolean
}

/** Mesa em pixels de CSS: x para a direita, y para cima, z na direção de quem olha. */
export function Desk3D({ stage, layout, rich }: Props) {
  const invalidate = useThree((state) => state.invalidate)
  const mixer = useMixer()
  const pivot = useRef<Group>(null)
  const caps = useRef<(Group | null)[]>([])
  const positions = useRef(CHANNELS.map(({ id }) => getMixer()[id]))
  const target = useRef({ x: 0, y: 0 })
  const sway = useRef({ x: 0, y: 0 })
  const { u, body, strips } = layout
  const place = stage.dataset.place as keyof typeof SWAY

  const shapes = useMemo(() => {
    const detail = rich ? 4 : 2
    const first = strips[0].plate
    const last = strips[strips.length - 1].plate
    const inner = { x: first.x, y: first.y, w: last.x + last.w - first.x, h: first.h }
    const { cap, tape, plate } = strips[0]
    return {
      inner,
      frame: frameGeometry(body, inner, u, detail),
      plate: new RoundedBoxGeometry(plate.w, plate.h, 1.2 * u, detail, 0.18 * u),
      tape: new RoundedBoxGeometry(tape.w, tape.h, 0.16 * u, 1, 0.05 * u),
      cap: capGeometry(cap.w, cap.h, 2.6 * u, u, detail),
      knob: knobGeometry((strips[0].knob?.w ?? 1) / 2, 2.3 * u, rich ? 48 : 24),
    }
  }, [body, rich, strips, u])

  useEffect(
    () => () => {
      const { frame, plate, tape, cap, knob } = shapes
      for (const geometry of [frame, plate, tape, cap, knob]) geometry.dispose()
    },
    [shapes],
  )

  useEffect(() => {
    invalidate()
    return subscribeMixer(() => invalidate())
  }, [invalidate, layout])

  // Com mouse, a mesa inclina com o ponteiro. No toque, com a rolagem.
  useEffect(() => {
    const desk = stage.querySelector<HTMLElement>('.desk')!
    const amount = SWAY[place]
    const onMove = (event: PointerEvent) => {
      // Durante o arraste a mesa fica parada, para o fader não fugir do ponteiro.
      if (event.pointerType !== 'mouse' || event.buttons) return
      target.current.x = -(event.clientY / innerHeight - 0.5) * 2 * amount.x
      target.current.y = (event.clientX / innerWidth - 0.5) * 2 * amount.y
      invalidate()
    }
    const onScroll = () => {
      target.current.x = Math.min(1, scrollY / innerHeight) * 14
      invalidate()
    }
    if (rich) addEventListener('pointermove', onMove, { passive: true })
    else addEventListener('scroll', onScroll, { passive: true })
    return () => {
      removeEventListener('pointermove', onMove)
      removeEventListener('scroll', onScroll)
      target.current = { x: 0, y: 0 }
      sway.current = { x: 0, y: 0 }
      desk.style.removeProperty('--sway-x')
      desk.style.removeProperty('--sway-y')
    }
  }, [invalidate, place, rich, stage])

  useFrame((state, delta) => {
    const step = Math.min(delta, 1 / 30)
    let moving = false
    const follow = (from: number, to: number, speed: number, rest: number) => {
      if (Math.abs(to - from) < rest) return to
      moving = true
      return damp(from, to, speed, step)
    }

    sway.current.x = follow(sway.current.x, target.current.x, 6, 0.01)
    sway.current.y = follow(sway.current.y, target.current.y, 6, 0.01)
    // O HTML e a cena recebem a mesma inclinação: textos e controles ficam colados na mesa.
    const desk = stage.querySelector<HTMLElement>('.desk')!
    desk.style.setProperty('--sway-x', `${sway.current.x}deg`)
    desk.style.setProperty('--sway-y', `${sway.current.y}deg`)
    pivot.current?.rotation.set(-degToRad(layout.tilt + sway.current.x), degToRad(sway.current.y), 0)

    const faders = getMixer()
    CHANNELS.forEach(({ id }, index) => {
      const next = follow(positions.current[index], faders[id], 28, 0.001)
      positions.current[index] = next
      const cap = caps.current[index]
      if (cap) cap.position.y = center(strips[index].cap)[1] + next * strips[index].travel
    })

    alignCamera(state.camera as PerspectiveCamera, stage, state.gl.domElement)
    if (moving) state.invalidate()
  }, -1)

  return (
    <group ref={pivot} position={[layout.pivot.x, -layout.pivot.y, 0]}>
      <group position={[-layout.pivot.x, layout.pivot.y, 0]}>
        <GroundShadow body={body} u={u} />
        <mesh geometry={shapes.frame} castShadow receiveShadow>
          <meshStandardMaterial color="#121b16" roughness={0.5} />
        </mesh>
        <mesh position={[...center(shapes.inner), -0.9 * u]}>
          <boxGeometry args={[shapes.inner.w + u, shapes.inner.h + u, 0.4 * u]} />
          <meshBasicMaterial color="#050806" />
        </mesh>
        <Scale strips={strips} u={u} />
        {CHANNELS.map(({ id }, index) => (
          <Strip key={id} strip={strips[index]} index={index} on={isOn(mixer[id])} u={u} shapes={shapes}>
            <group
              ref={(group) => {
                caps.current[index] = group
              }}
              position={[...center(strips[index].cap), 0.45 * u]}
            >
              <mesh geometry={shapes.cap} castShadow receiveShadow>
                <meshStandardMaterial color="#fbfdf8" roughness={0.45} />
              </mesh>
              <mesh position-z={1.93 * u}>
                <boxGeometry args={[strips[index].cap.w * 0.94, 0.55 * u, 0.2 * u]} />
                <meshStandardMaterial color="#a04f2c" roughness={0.5} />
              </mesh>
            </group>
          </Strip>
        ))}
      </group>
    </group>
  )
}

interface StripProps {
  strip: StripLayout
  index: number
  on: boolean
  u: number
  shapes: Record<'plate' | 'tape' | 'knob', React.ComponentProps<'mesh'>['geometry']>
  children: React.ReactNode
}

function Strip({ strip, index, on, u, shapes, children }: StripProps) {
  const { plate, tape, led, knob, slot } = strip
  return (
    <>
      <mesh geometry={shapes.plate} position={[...center(plate), -0.6 * u]} receiveShadow>
        <meshStandardMaterial color="#17241c" roughness={0.75} />
      </mesh>
      <mesh geometry={shapes.tape} position={[...center(tape), 0.02 * u]} receiveShadow>
        <meshStandardMaterial color="#efecdf" roughness={0.95} />
      </mesh>
      <mesh position={[...center(slot), 0.02 * u]}>
        <boxGeometry args={[slot.w, slot.h, 0.1 * u]} />
        <meshBasicMaterial color={on ? '#3fa365' : '#050907'} />
      </mesh>
      <mesh position={[...center(led), 0]} scale={[1, 1, 0.7]}>
        <sphereGeometry args={[led.w / 2, 20, 12]} />
        <meshStandardMaterial color={on ? '#74e592' : '#3a4c42'} emissive={on ? '#2f9a50' : '#000000'} roughness={0.25} />
      </mesh>
      {knob && (
        <group position={[...center(knob), 0]} rotation-z={degToRad(40 - index * 35)}>
          <mesh geometry={shapes.knob} castShadow receiveShadow>
            <meshStandardMaterial color="#a9552f" roughness={0.45} />
          </mesh>
          <mesh position={[0, knob.w * 0.19, 2.3 * u]}>
            <boxGeometry args={[0.36 * u, knob.w * 0.22, 0.12 * u]} />
            <meshStandardMaterial color="#f7dccd" roughness={0.6} />
          </mesh>
        </group>
      )}
      {children}
    </>
  )
}

/** Sombra difusa da mesa sobre o papel. Um único plano, sem custo de sombra real. */
function GroundShadow({ body, u }: { body: Box; u: number }) {
  const margin = 7 * u
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    const scale = 512 / (body.w + 2 * margin)
    canvas.width = 512
    canvas.height = Math.round((body.h + 2 * margin) * scale)
    const context = canvas.getContext('2d')!
    context.filter = `blur(${2.2 * u * scale}px)`
    context.fillStyle = '#14201a'
    context.fillRect(margin * scale, margin * scale, body.w * scale, body.h * scale)
    return new CanvasTexture(canvas)
  }, [body, margin, u])
  useEffect(() => () => texture.dispose(), [texture])
  const [x, y] = center(body)
  return (
    <mesh position={[x + 0.6 * u, y - 2.4 * u, -3.4 * u]} renderOrder={-1}>
      <planeGeometry args={[body.w + 2 * margin, body.h + 2 * margin]} />
      <meshBasicMaterial map={texture} transparent opacity={0.42} depthWrite={false} />
    </mesh>
  )
}

/** Riscos ao lado de cada fader, em uma só chamada de desenho. */
function Scale({ strips, u }: { strips: StripLayout[]; u: number }) {
  const ref = useRef<InstancedMesh>(null)
  const perStrip = Math.floor(strips[0].travel / (2.2 * u)) + 1
  useLayoutEffect(() => {
    const mesh = ref.current!
    const mark = new Object3D()
    strips.forEach(({ cap, travel }, strip) => {
      for (let line = 0; line < perStrip; line++) {
        mark.position.set(cap.x - 0.6 * u, center(cap)[1] + (travel * line) / (perStrip - 1), 0.03 * u)
        mark.updateMatrix()
        mesh.setMatrixAt(strip * perStrip + line, mark.matrix)
      }
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [perStrip, strips, u])
  return (
    <instancedMesh key={perStrip} ref={ref} args={[undefined, undefined, strips.length * perStrip]}>
      <boxGeometry args={[0.95 * u, 0.16 * u, 0.06 * u]} />
      <meshBasicMaterial color="#6d8478" />
    </instancedMesh>
  )
}

/** Repete na câmera a perspectiva do CSS: mesmo ponto de fuga e mesma distância, em pixels. */
function alignCamera(camera: PerspectiveCamera, stage: HTMLElement, canvas: HTMLCanvasElement) {
  const host = canvas.closest<HTMLElement>('.mixer-3d')
  if (!host?.offsetWidth) return
  const style = getComputedStyle(stage)
  const distance = parseFloat(style.perspective)
  const [eyeX, eyeY] = style.perspectiveOrigin.split(' ').map(parseFloat)
  const near = distance / 10
  const far = distance * 3
  const scale = near / distance
  camera.position.set(eyeX, -eyeY, distance)
  camera.rotation.set(0, 0, 0)
  camera.projectionMatrix.makePerspective(
    (host.offsetLeft - eyeX) * scale,
    (host.offsetLeft + host.offsetWidth - eyeX) * scale,
    (eyeY - host.offsetTop) * scale,
    (eyeY - host.offsetTop - host.offsetHeight) * scale,
    near,
    far,
  )
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}
