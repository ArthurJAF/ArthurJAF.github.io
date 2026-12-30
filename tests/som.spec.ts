import { expect, test, type Page } from '@playwright/test'
import { collectErrors, open } from './helpers'

/** Escuta a saída de áudio real da página: quantos contextos existem, o estado e o nível do sinal. */
async function listen(page: Page) {
  await page.addInitScript(() => {
    const taps: { context: AudioContext; analyser: AnalyserNode }[] = []
    const connect = AudioNode.prototype.connect as (...args: unknown[]) => unknown
    AudioNode.prototype.connect = function (this: AudioNode, target: unknown, ...rest: unknown[]) {
      if (this.context instanceof AudioContext && target === this.context.destination) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 32768
        connect.call(this, analyser)
        taps.push({ context: this.context, analyser })
      }
      return connect.call(this, target, ...rest)
    } as typeof AudioNode.prototype.connect
    const Original = window.AudioContext
    let created = 0
    window.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options)
        created += 1
      }
    }
    Object.assign(window, {
      sound: () => {
        const tap = taps[0]
        if (!tap) return { created, state: 'nenhum', level: 0 }
        const samples = new Float32Array(tap.analyser.fftSize)
        tap.analyser.getFloatTimeDomainData(samples)
        return { created, state: tap.context.state, level: Math.max(...samples.map(Math.abs)) }
      },
    })
  })
}

const sound = (page: Page) =>
  page.evaluate(() => (window as unknown as { sound: () => { created: number; state: string; level: number } }).sound())
const level = (page: Page) => async () => (await sound(page)).level
const state = (page: Page) => async () => (await sound(page)).state

test('nenhum áudio existe antes do clique no botão de som', async ({ page }) => {
  await listen(page)
  await open(page)
  await expect(page.getByRole('switch', { name: 'Som' })).not.toBeChecked()
  await page.getByRole('slider', { name: 'Frameworks' }).press('End')
  await page.locator('h2').first().click()
  await page.waitForTimeout(500)
  expect(await sound(page)).toEqual({ created: 0, state: 'nenhum', level: 0 })
})

test('o botão liga e desliga, e o som sai dos canais ligados', async ({ page }) => {
  const errors = collectErrors(page)
  await listen(page)
  await open(page)
  const button = page.getByRole('switch', { name: 'Som' })
  const fader = page.getByRole('slider', { name: 'Testes e automação' })

  await button.click()
  await expect(button).toBeChecked()
  await expect(page.locator('.display')).toHaveText('Suba um fader para ouvir')
  await expect.poll(state(page)).toBe('running')
  await page.waitForTimeout(1500)
  expect(await level(page)()).toBeLessThan(0.001)

  await fader.press('End')
  await expect.poll(level(page)).toBeGreaterThan(0.02)
  await fader.press('Home')
  await expect.poll(level(page)).toBeLessThan(0.001)

  await fader.press('End')
  await expect.poll(level(page)).toBeGreaterThan(0.02)
  await button.click()
  await expect(button).not.toBeChecked()
  await expect.poll(state(page)).toBe('suspended')

  await button.click()
  await expect.poll(state(page)).toBe('running')
  expect((await sound(page)).created).toBe(1)
  expect(errors).toEqual([])
})

for (const channel of ['Linguagens e web', 'Frameworks', 'Testes e automação', 'Ferramentas']) {
  test(`o canal ${channel} tem uma camada de som`, async ({ page }) => {
    await listen(page)
    await open(page)
    await page.getByRole('slider', { name: channel }).press('End')
    await page.getByRole('switch', { name: 'Som' }).click()
    await expect.poll(level(page)).toBeGreaterThan(0.02)
  })
}

test('o som para em segundo plano, não volta sozinho e recomeça desligado ao recarregar', async ({ page }) => {
  await listen(page)
  await open(page)
  const button = page.getByRole('switch', { name: 'Som' })
  const setHidden = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)

  await page.getByRole('slider', { name: 'Frameworks' }).press('End')
  await button.click()
  await expect.poll(state(page)).toBe('running')
  await setHidden(true)
  await expect.poll(state(page)).toBe('suspended')
  await setHidden(false)
  await page.waitForTimeout(400)
  await expect(button).not.toBeChecked()
  expect((await sound(page)).state).toBe('suspended')

  await button.click()
  await expect(button).toBeChecked()
  await page.reload()
  await expect(button).not.toBeChecked()
  expect((await sound(page)).created).toBe(0)
})

test('o som liga pelo teclado e tem nome em inglês', async ({ page }) => {
  await listen(page)
  await open(page, 'EN')
  const button = page.getByRole('switch', { name: 'Sound' })
  await button.press('Space')
  await expect(button).toBeChecked()
  await expect(page.locator('.display')).toHaveText('Push a fader up to listen')
  await expect.poll(state(page)).toBe('running')
})
