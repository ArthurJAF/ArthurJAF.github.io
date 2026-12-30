import type { ChannelId } from '../content/types'

/**
 * As quatro camadas do áudio, compostas aqui e geradas no navegador, sem arquivo de som.
 * Todas têm a mesma duração e tocam em repetição, por isso ficam sempre em sincronia.
 */
const BEAT = 60 / 88
const BARS = 4
const BAR = 4 * BEAT
/** Atraso dos contratempos, para a batida não soar mecânica. */
const SWING = 0.045

const CHORDS = [
  { bass: 41, notes: [57, 60, 64, 67] },
  { bass: 43, notes: [59, 62, 64, 69] },
  { bass: 40, notes: [55, 59, 62, 64] },
  { bass: 45, notes: [55, 60, 64, 71] },
]

/** Compasso, tempo dentro dele, nota e duração em tempos. */
const MELODY = [
  [0, 1, 76, 0.5],
  [0, 1.5, 79, 1],
  [0, 2.5, 76, 1.5],
  [1, 0, 74, 1.5],
  [1, 1.5, 71, 0.5],
  [1, 2, 74, 2],
  [2, 1, 71, 0.5],
  [2, 1.5, 74, 1],
  [2, 2.5, 79, 1.5],
  [3, 0, 76, 1],
  [3, 1, 72, 1],
  [3, 2, 71, 1],
  [3, 3, 69, 1],
]

type Compose = (context: BaseAudioContext, output: AudioNode, start: number) => void

const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)

/** Volume de uma nota: sobe rápido, cai aos poucos e termina em silêncio, sem estalo. */
function envelope(context: BaseAudioContext, output: AudioNode, at: number, peak: number, attack: number, length: number) {
  const gain = context.createGain()
  // O padrão é 1: sem zerar antes, a primeira amostra pode sair em volume cheio e estalar.
  gain.gain.value = 0
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length)
  gain.connect(output)
  return gain
}

function tone(context: BaseAudioContext, output: AudioNode, type: OscillatorType, frequency: number, at: number, length: number) {
  const oscillator = context.createOscillator()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, at)
  oscillator.connect(output)
  oscillator.start(at)
  oscillator.stop(at + length)
  return oscillator
}

function filter(context: BaseAudioContext, output: AudioNode, type: BiquadFilterType, frequency: number) {
  const node = context.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.connect(output)
  return node
}

const beat: Compose = (context, output, start) => {
  const noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const hiss = (target: AudioNode, at: number, peak: number, length: number) => {
    const source = context.createBufferSource()
    source.buffer = noise
    source.connect(envelope(context, target, at, peak, 0.002, length))
    source.start(at)
    source.stop(at + length)
  }
  const snare = filter(context, output, 'bandpass', 1900)
  const hat = filter(context, output, 'highpass', 7500)

  for (let bar = 0; bar < BARS; bar++) {
    const at = start + bar * BAR
    for (const time of bar % 2 ? [0, 1.5, 2.5] : [0, 2.5]) {
      const hit = at + time * BEAT
      const kick = tone(context, envelope(context, output, hit, 0.72, 0.004, 0.32), 'sine', 130, hit, 0.32)
      kick.frequency.exponentialRampToValueAtTime(48, hit + 0.11)
    }
    for (const time of [1, 3]) {
      const hit = at + time * BEAT
      hiss(snare, hit, 0.75, 0.2)
      tone(context, envelope(context, output, hit, 0.22, 0.002, 0.11), 'triangle', 190, hit, 0.11)
    }
    for (let step = 0; step < 8; step++) {
      const offbeat = step % 2 === 1
      hiss(hat, at + step * 0.5 * BEAT + (offbeat ? SWING : 0), offbeat ? 0.24 : 0.14, offbeat ? 0.09 : 0.05)
    }
  }
}

const bass: Compose = (context, output, start) => {
  const warm = filter(context, output, 'lowpass', 720)
  CHORDS.forEach(({ bass: root }, bar) => {
    for (const [time, note, length] of [
      [0, root, 1.4],
      [1.5, root, 0.8],
      [2.5, root + 12, 0.6],
      [3, root + 7, 0.95],
    ]) {
      const at = start + bar * BAR + time * BEAT
      const seconds = length * BEAT
      tone(context, envelope(context, warm, at, 0.5, 0.012, seconds), 'triangle', hz(note), at, seconds)
      // Uma oitava acima, para o baixo ser ouvido também no alto-falante do celular.
      tone(context, envelope(context, warm, at, 0.12, 0.012, seconds * 0.7), 'sawtooth', hz(note + 12), at, seconds * 0.7)
    }
  })
}

const chords: Compose = (context, output, start) => {
  const soft = filter(context, output, 'lowpass', 2400)
  CHORDS.forEach(({ notes }, bar) => {
    for (const [time, length, peak] of [
      [0, 2.4, 0.22],
      [2.5, 1.9, 0.15],
    ]) {
      notes.forEach((note, index) => {
        // As notas entram uma após a outra, como em um piano elétrico tocado à mão.
        const at = start + bar * BAR + time * BEAT + index * 0.014
        const seconds = length * BEAT
        const pan = context.createStereoPanner()
        pan.pan.value = (index / (notes.length - 1) - 0.5) * 0.8
        pan.connect(soft)
        const carrier = tone(context, envelope(context, pan, at, peak, 0.008, seconds), 'sine', hz(note), at, seconds)
        const bell = context.createGain()
        bell.gain.setValueAtTime(hz(note) * 1.1, at)
        bell.gain.exponentialRampToValueAtTime(hz(note) * 0.05, at + 0.5)
        bell.connect(carrier.frequency)
        tone(context, bell, 'sine', hz(note) * 2, at, seconds)
      })
    }
  })
}

const melody: Compose = (context, output, start) => {
  const soft = filter(context, output, 'lowpass', 3200)
  for (const [bar, time, note, length] of MELODY) {
    const at = start + bar * BAR + time * BEAT
    const seconds = length * BEAT + 0.35
    tone(context, envelope(context, soft, at, 0.3, 0.01, seconds), 'triangle', hz(note), at, seconds)
    // O eco é a mesma nota, mais baixa, alternando os lados.
    for (const [echo, side] of [
      [1, 0.6],
      [2, -0.6],
    ]) {
      const pan = context.createStereoPanner()
      pan.pan.value = side
      pan.connect(soft)
      const later = at + echo * 0.75 * BEAT
      tone(context, envelope(context, pan, later, 0.3 * 0.32 ** echo, 0.01, seconds), 'triangle', hz(note), later, seconds)
    }
  }
}

const COMPOSERS: Record<ChannelId, Compose> = {
  linguagens: beat,
  frameworks: bass,
  testes: chords,
  ferramentas: melody,
}

/** Gera uma camada. Toca a volta duas vezes e guarda a segunda, que já traz o fim das notas da anterior. */
export async function renderStem(id: ChannelId, sampleRate: number) {
  const length = Math.round(BARS * BAR * sampleRate)
  const offline = new OfflineAudioContext(2, length * 2, sampleRate)
  COMPOSERS[id](offline, offline.destination, 0)
  COMPOSERS[id](offline, offline.destination, length / sampleRate)
  const rendered = await offline.startRendering()
  const loop = new AudioBuffer({ length, numberOfChannels: 2, sampleRate })
  for (const channel of [0, 1]) loop.copyToChannel(rendered.getChannelData(channel).subarray(length), channel)
  return loop
}
