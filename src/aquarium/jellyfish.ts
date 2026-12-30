import { BufferAttribute, BufferGeometry, DoubleSide, Group, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three'

/** Pulso da água-viva: contrai depressa e relaxa devagar. É o mesmo no sino e nos tentáculos, para andarem juntos. */
const PULSE = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  float pulse(float delay) {
    float beat = fract(uTime * 0.32 + uSeed - delay);
    return smoothstep(0.0, 0.22, beat) * (1.0 - smoothstep(0.22, 0.95, beat));
  }
`

const BELL_VERTEX = /* glsl */ `
  ${PULSE}
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vRim;
  varying float vAngle;
  void main() {
    // 0 no topo do sino, 1 na borda.
    float rim = clamp(1.0 - position.y, 0.0, 1.25);
    float angle = atan(position.z, position.x);
    float squeeze = pulse(rim * 0.12);
    vec3 p = position;
    p.xz *= 1.0 - 0.24 * squeeze * rim * rim;
    p.xz *= 1.0 + 0.035 * sin(angle * 16.0) * smoothstep(0.75, 1.15, rim);
    p.y = p.y * (0.78 + 0.16 * squeeze) + 0.04 * sin(angle * 8.0 + uTime) * smoothstep(0.8, 1.2, rim);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalMatrix * normal;
    vView = -view.xyz;
    vRim = rim;
    vAngle = angle;
    gl_Position = projectionMatrix * view;
  }
`

const BELL_FRAGMENT = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uGlow;
  uniform float uFade;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vRim;
  varying float vAngle;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float edge = pow(1.0 - facing, 2.2);
    // Nervuras que descem do topo até a borda.
    float ribs = pow(abs(cos(vAngle * 8.0)), 14.0) * smoothstep(0.12, 0.6, vRim) * 0.4;
    float hem = smoothstep(0.94, 1.12, vRim) * 0.5;
    float light = clamp(edge + ribs + hem, 0.0, 1.0);
    gl_FragColor = vec4(mix(uBody, uGlow, light), (0.13 + 0.62 * light) * uFade);
  }
`

const ARM_VERTEX = /* glsl */ `
  ${PULSE}
  attribute vec4 aArm;   // ângulo, raio, comprimento, largura
  attribute vec3 aPoint; // posição ao longo do braço (0 a 1), lado (-1 ou 1), semente
  varying float vAlong;
  varying float vSide;
  varying float vWide;
  void main() {
    float along = aPoint.x;
    float squeeze = pulse(0.14 + along * 0.35);
    float radius = aArm.y * (1.0 - 0.3 * squeeze * (1.0 - along * 0.6));
    float sway = along * along * 0.42 + along * 0.06;
    vec3 p = vec3(cos(aArm.x) * radius, -0.1 - along * aArm.z * (1.0 - 0.1 * squeeze), sin(aArm.x) * radius);
    p.x += sin(along * 5.0 - uTime * 1.3 + aPoint.z * 6.28) * sway;
    p.z += cos(along * 4.2 - uTime * 1.1 + aPoint.z * 9.0) * sway;
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    // A fita fica sempre de frente para a câmera. As largas têm babados.
    float wide = step(0.05, aArm.w);
    float frill = 1.0 + wide * 0.45 * sin(along * 26.0 - uTime * 1.6 + aPoint.y * 1.5 + aPoint.z * 20.0);
    float width = aArm.w * frill * mix(1.0 - along * 0.75, sin(min(along * 1.5 + 0.2, 1.0) * 3.14159) + 0.1, wide);
    view.x += aPoint.y * width * length(modelViewMatrix[0].xyz);
    vAlong = along;
    vSide = aPoint.y;
    vWide = wide;
    gl_Position = projectionMatrix * view;
  }
`

const ARM_FRAGMENT = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uGlow;
  uniform float uFade;
  varying float vAlong;
  varying float vSide;
  varying float vWide;
  void main() {
    float soft = 1.0 - smoothstep(0.35, 1.0, abs(vSide));
    float alpha = mix(0.6, 0.34, vWide) * (1.0 - smoothstep(0.45, 1.0, vAlong)) * mix(soft, 0.45 + 0.55 * abs(vSide), vWide);
    gl_FragColor = vec4(mix(uGlow, uBody, vAlong * 0.7), alpha * uFade);
  }
`

/** Todos os tentáculos e braços de uma água-viva em uma só geometria: um desenho por animal. */
function armGeometry(tentacles: number) {
  const steps = 30
  const arm: number[] = []
  const point: number[] = []
  const index: number[] = []
  const add = (angle: number, radius: number, length: number, width: number, seed: number) => {
    const first = point.length / 3
    for (let step = 0; step <= steps; step++) {
      for (const side of [-1, 1]) {
        arm.push(angle, radius, length, width)
        point.push(step / steps, side, seed)
      }
      if (step === steps) continue
      const at = first + step * 2
      index.push(at, at + 1, at + 2, at + 1, at + 3, at + 2)
    }
  }
  for (let i = 0; i < tentacles; i++) {
    const seed = (i * 0.618) % 1
    add((i / tentacles) * Math.PI * 2, 0.9, 2.1 + seed * 1.3, 0.017, seed)
  }
  for (let i = 0; i < 5; i++) add((i / 5) * Math.PI * 2 + 0.4, 0.17, 1.7 + (i % 3) * 0.35, 0.13, i * 0.23)

  const geometry = new BufferGeometry()
  // A posição real é calculada na placa de vídeo. Esta só informa quantos pontos existem.
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(point.length), 3))
  geometry.setAttribute('aArm', new BufferAttribute(new Float32Array(arm), 4))
  geometry.setAttribute('aPoint', new BufferAttribute(new Float32Array(point), 3))
  geometry.setIndex(index)
  return geometry
}

/** Cor da tela, sem conversão: o sombreador escreve o valor final. */
const rgb = (hex: number) => new Vector3(((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255)

export type Look = { body: number; glow: number; fade: number; seed: number }

export function createShapes() {
  const bell = new SphereGeometry(1, 72, 32, 0, Math.PI * 2, 0, Math.PI * 0.56)
  const arms = armGeometry(18)
  return { bell, arms, dispose: () => [bell, arms].forEach((geometry) => geometry.dispose()) }
}

export function createJellyfish({ bell, arms }: ReturnType<typeof createShapes>, { body, glow, fade, seed }: Look) {
  const uniforms = {
    uTime: { value: 0 },
    uSeed: { value: seed },
    uBody: { value: rgb(body) },
    uGlow: { value: rgb(glow) },
    uFade: { value: fade },
  }
  const common = { uniforms, transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true }
  const bellMaterial = new ShaderMaterial({ ...common, vertexShader: BELL_VERTEX, fragmentShader: BELL_FRAGMENT })
  const armMaterial = new ShaderMaterial({ ...common, vertexShader: ARM_VERTEX, fragmentShader: ARM_FRAGMENT })
  const outer = new Mesh(bell, bellMaterial)
  const inner = new Mesh(bell, bellMaterial)
  inner.scale.set(0.5, 0.42, 0.5)
  inner.position.y = 0.16
  const tendrils = new Mesh(arms, armMaterial)
  tendrils.frustumCulled = false
  const group = new Group()
  group.add(tendrils, inner, outer)
  return {
    group,
    setTime: (seconds: number) => {
      uniforms.uTime.value = seconds
    },
    dispose: () => [bellMaterial, armMaterial].forEach((material) => material.dispose()),
  }
}
