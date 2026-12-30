import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three'
import { createJellyfish, createShapes } from './jellyfish'

/**
 * Lugar de cada água-viva: x e y de -1 a 1 na tela larga e na estreita, profundidade, tamanho e cores.
 * As duas últimas passam atrás do título e são mais escuras, para o texto continuar legível.
 */
const JELLIES = [
  { wide: [0.1, -0.42], narrow: [0.4, -0.8], z: 1, size: 0.72, body: 0xb86fae, glow: 0xffc4e4, fade: 0.95 },
  { wide: [0.9, 0.5], narrow: [0.8, 0.72], z: -1, size: 0.74, body: 0x5a86cf, glow: 0xbfe0ff, fade: 0.8 },
  { wide: [-0.74, -0.62], narrow: [-0.62, -0.74], z: -0.5, size: 0.46, body: 0xd0805f, glow: 0xffd2ae, fade: 0.9 },
  { wide: [0.94, -0.62], narrow: [0.9, 0.12], z: -2.5, size: 0.62, body: 0xa574c4, glow: 0xe8ccff, fade: 0.6 },
  { wide: [-0.3, -0.66], narrow: [0.95, -0.42], z: -4, size: 0.6, body: 0x4f93bf, glow: 0xb4e6f5, fade: 0.5 },
  { wide: [0.42, 0.66], narrow: [-0.5, 0.86], z: -6, size: 0.66, body: 0x3f6fae, glow: 0x7fb0dc, fade: 0.3 },
  { wide: [-0.55, 0.3], narrow: [0.15, 0.5], z: -7, size: 0.62, body: 0x2f7898, glow: 0x74b4c8, fade: 0.26 },
] as const

const DISTANCE = 13
const FIELD = 32
/** Em telas mais estreitas que isto, na proporção, vale a posição estreita. */
const NARROW = 0.95
/** O mouse afasta a água-viva dentro desta distância, na escala da tela. */
const SHY = 0.42

/** Monta o aquário em `host` e o desenha só enquanto ele está na tela. */
export function createAquarium(host: HTMLElement, { onReady, onFail }: { onReady: () => void; onFail: () => void }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
  renderer.setClearColor(0x000000, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(FIELD, 1, 0.1, 60)
  camera.position.z = DISTANCE

  const shapes = createShapes()
  const jellies = JELLIES.map((spec, index) => {
    const seed = (index * 0.37) % 1
    const jelly = createJellyfish(shapes, { ...spec, seed })
    // As do fundo são desenhadas primeiro.
    jelly.group.renderOrder = spec.z
    jelly.group.children.forEach((child) => (child.renderOrder = spec.z))
    scene.add(jelly.group)
    return { ...jelly, spec, seed, push: new Vector3() }
  })

  const pointer = { x: 9, y: 9 }
  const onPointer = (event: PointerEvent) => {
    const box = host.getBoundingClientRect()
    pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1
    pointer.y = 1 - ((event.clientY - box.top) / box.height) * 2
  }

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    // Mudar o tamanho apaga a tela. Sem isto, ela ficaria em branco até o próximo quadro.
    if (ready) renderer.render(scene, camera)
  }

  let seconds = 0
  let last = 0
  let ready = false
  const draw = (now: number) => {
    // Depois de uma pausa, a cena continua de onde parou.
    const delta = Math.min((now - last) / 1000, 0.05)
    last = now
    seconds += delta
    const narrow = camera.aspect < NARROW
    for (const { group, spec, seed, push, setTime } of jellies) {
      const [fx, fy] = narrow ? spec.narrow : spec.wide
      const halfHeight = Math.tan((FIELD * Math.PI) / 360) * (DISTANCE - spec.z)
      const halfWidth = halfHeight * camera.aspect
      const phase = seed * 20
      const x = fx + Math.sin(seconds * 0.09 + phase) * 0.07
      const y = fy + Math.sin(seconds * 0.13 + phase * 1.7) * 0.09

      const dx = x - pointer.x
      const dy = y - pointer.y
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / SHY)
      const ease = 1 - Math.exp(-delta * 1.6)
      push.x += (Math.sign(dx) * near * 0.9 - push.x) * ease
      push.y += (Math.sign(dy) * near * 0.6 - push.y) * ease

      group.position.set(x * halfWidth + push.x, y * halfHeight + push.y, spec.z)
      group.rotation.set(0.24 + Math.sin(seconds * 0.17 + phase) * 0.12, seconds * 0.06 + phase, Math.sin(seconds * 0.12 + phase) * 0.22 - push.x * 0.25)
      group.scale.setScalar(spec.size * (narrow ? 0.72 : 1))
      setTime(seconds)
    }
    renderer.render(scene, camera)
    if (!ready) {
      ready = true
      onReady()
    }
  }

  const onLost = (event: Event) => {
    event.preventDefault()
    onFail()
  }
  const sizes = new ResizeObserver(resize)
  const visible = new IntersectionObserver(([entry]) => {
    last = performance.now()
    renderer.setAnimationLoop(entry.isIntersecting ? draw : null)
  })
  host.append(renderer.domElement)
  resize()
  sizes.observe(host)
  visible.observe(host)
  renderer.domElement.addEventListener('webglcontextlost', onLost)
  addEventListener('pointermove', onPointer, { passive: true })

  return () => {
    renderer.setAnimationLoop(null)
    sizes.disconnect()
    visible.disconnect()
    removeEventListener('pointermove', onPointer)
    renderer.domElement.removeEventListener('webglcontextlost', onLost)
    jellies.forEach((jelly) => jelly.dispose())
    shapes.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
