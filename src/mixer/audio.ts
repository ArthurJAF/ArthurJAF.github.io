import { useSyncExternalStore } from 'react'
import { CHANNELS } from '../content/shared'
import { getMixer, isOn, subscribeMixer } from './state'
import { renderStem } from './stems'

const VOLUME = 0.7
/** Constante de tempo, em segundos, das mudanças de volume. Evita estalos. */
const SMOOTH = 0.04
const FADE_OUT_MS = 250

interface Player {
  context: AudioContext
  master: GainNode
}

/** Desligado a cada visita: a escolha não é guardada. */
let on = false
let player: Player | undefined
let stopping: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function setOn(next: boolean) {
  on = next
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useSound = () => useSyncExternalStore(subscribe, () => on)

/** Só é chamado por um clique: antes disso, nada de áudio existe na página. */
function createPlayer(): Player {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0
  // Segura os picos quando as quatro camadas tocam juntas.
  const limiter = new DynamicsCompressorNode(context, { threshold: -8, ratio: 12, attack: 0.003, release: 0.2 })
  master.connect(limiter).connect(context.destination)
  void loadStems(context, master).catch(stopNow)
  return { context, master }
}

async function loadStems(context: AudioContext, master: GainNode) {
  const buffers = await Promise.all(CHANNELS.map(({ id }) => renderStem(id, context.sampleRate)))
  const startAt = context.currentTime + 0.05
  const gains = buffers.map((buffer) => {
    const gain = context.createGain()
    gain.gain.value = 0
    gain.connect(master)
    const source = new AudioBufferSourceNode(context, { buffer, loop: true })
    source.connect(gain)
    source.start(startAt)
    return gain
  })
  // O canal entra ao ligar, e o volume acompanha o fader.
  const follow = () => {
    const mixer = getMixer()
    CHANNELS.forEach(({ id }, index) => {
      gains[index].gain.setTargetAtTime(isOn(mixer[id]) ? mixer[id] : 0, context.currentTime, SMOOTH)
    })
  }
  follow()
  subscribeMixer(follow)
}

/** Corta o som na hora: aba em segundo plano ou falha. */
function stopNow() {
  clearTimeout(stopping)
  void player?.context.suspend()
  if (on) setOn(false)
}

export function setSound(next: boolean) {
  if (next === on) return
  clearTimeout(stopping)
  try {
    player ??= createPlayer()
  } catch {
    return
  }
  const { context, master } = player
  master.gain.cancelScheduledValues(context.currentTime)
  master.gain.setTargetAtTime(next ? VOLUME : 0, context.currentTime, SMOOTH)
  if (next) void context.resume()
  else stopping = setTimeout(() => void context.suspend(), FADE_OUT_MS)
  setOn(next)
}

/**
 * No toque, o navegador só libera o áudio quando o dedo solta a tela.
 * Se o botão foi ligado por arraste, a liberação acontece aqui.
 */
export function confirmSound() {
  if (on && player?.context.state !== 'running') void player?.context.resume()
}

// Ao voltar para a aba o som continua desligado: áudio só com clique.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopNow()
})
