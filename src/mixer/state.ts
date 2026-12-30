import { useSyncExternalStore } from 'react'
import { CHANNELS } from '../content/shared'
import type { ChannelId } from '../content/types'

/** Posição de cada fader, de 0 a 1. Única fonte de estado da mesa: controles HTML, 3D e áudio leem daqui. */
export type MixerState = Readonly<Record<ChannelId, number>>

let state: MixerState = { linguagens: 0, frameworks: 0, testes: 0, ferramentas: 0 }
const listeners = new Set<() => void>()

export const getMixer = () => state

export function subscribeMixer(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setFader(id: ChannelId, position: number) {
  const next = Math.min(1, Math.max(0, position))
  if (next === state[id]) return
  state = { ...state, [id]: next }
  listeners.forEach((listener) => listener())
}

/** O canal liga quando o fader passa da metade. A posição não indica nível de domínio. */
export const isOn = (position: number) => position > 0.5

export const useMixer = () => useSyncExternalStore(subscribeMixer, getMixer)

export const activeChannels = (mixer: MixerState) => CHANNELS.filter(({ id }) => isOn(mixer[id]))
