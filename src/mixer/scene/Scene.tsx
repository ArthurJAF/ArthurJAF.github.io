import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { type DirectionalLight, PMREMGenerator, type Scene as ThreeScene, type WebGLRenderer } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Desk3D } from './Desk3D'
import { type DeskLayout, measure } from './layout'

interface Props {
  /** Mesa em HTML onde o canvas está encaixado, ou nenhuma quando as duas estão longe da tela. */
  stage: HTMLElement | null
  /** Computador: sombras e mais detalhe. */
  rich: boolean
  onFail: () => void
}

/** Só desenha quando algo muda: parada ou fora da tela, a mesa não gasta processamento. */
export default function Scene({ stage, rich, onFail }: Props) {
  return (
    <Canvas
      key={rich ? 'rica' : 'leve'}
      flat
      frameloop="demand"
      shadows={rich && 'percentage'}
      dpr={rich ? [1, 2] : [1, 1.5]}
      camera={{ manual: true }}
      resize={{ scroll: false }}
    >
      <ContextGuard onFail={onFail} />
      <Studio />
      {stage && <Fitted key={stage.dataset.place} stage={stage} rich={rich} />}
    </Canvas>
  )
}

/** Se o navegador perder o contexto gráfico, a mesa em CSS volta. */
function ContextGuard({ onFail }: { onFail: () => void }) {
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    const canvas = gl.domElement
    canvas.addEventListener('webglcontextlost', onFail)
    return () => canvas.removeEventListener('webglcontextlost', onFail)
  }, [gl, onFail])
  return null
}

/** Reflexos suaves de um estúdio gerado em código, sem baixar imagem. */
function Studio() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    const remove = installStudio(gl, scene)
    invalidate()
    return remove
  }, [gl, invalidate, scene])
  return null
}

function installStudio(gl: WebGLRenderer, scene: ThreeScene) {
  const generator = new PMREMGenerator(gl)
  const room = new RoomEnvironment()
  const target = generator.fromScene(room, 0.04)
  room.dispose()
  generator.dispose()
  scene.environment = target.texture
  scene.environmentIntensity = 0.16
  return () => {
    scene.environment = null
    target.dispose()
  }
}

function Fitted({ stage, rich }: { stage: HTMLElement; rich: boolean }) {
  const [layout, setLayout] = useState<DeskLayout>(() => measure(stage))

  useEffect(() => {
    const observer = new ResizeObserver(() => setLayout(measure(stage)))
    observer.observe(stage)
    stage.querySelectorAll('.desk, .strip').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [stage])

  return (
    <>
      <KeyLight layout={layout} shadows={rich} />
      <Desk3D stage={stage} layout={layout} rich={rich} />
      <Reveal stage={stage} />
    </>
  )
}

function KeyLight({ layout: { body, u }, shadows }: { layout: DeskLayout; shadows: boolean }) {
  const light = useRef<DirectionalLight>(null)
  const x = body.x + body.w / 2
  const y = -(body.y + body.h / 2)
  const reach = Math.hypot(body.w, body.h) / 2 + 4 * u

  useEffect(() => {
    const { target, shadow } = light.current!
    target.position.set(x, y, 0)
    target.updateMatrixWorld()
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 })
    shadow.camera.updateProjectionMatrix()
  }, [reach, x, y])

  return (
    <directionalLight
      ref={light}
      position={[x - reach * 0.7, y + reach * 0.9, reach * 1.5]}
      intensity={2.3}
      castShadow={shadows}
      shadow-mapSize={[2048, 2048]}
      shadow-normalBias={0.12 * u}
      shadow-radius={3}
    />
  )
}

/** Troca a mesa em CSS pela cena só depois do primeiro quadro pronto. */
function Reveal({ stage }: { stage: HTMLElement }) {
  const invalidate = useThree((state) => state.invalidate)
  const frames = useRef(0)
  useFrame(() => {
    frames.current += 1
    if (frames.current === 2) stage.setAttribute('data-scene', 'on')
    if (frames.current < 3) invalidate()
  })
  return null
}
