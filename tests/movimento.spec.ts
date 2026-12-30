import { expect, test, type Page } from '@playwright/test'
import { open } from './helpers'

/** Liga a preferência com a página já aberta, como quem muda o ajuste no sistema. */
const preferLess = (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })

/** Quantos pesos diferentes as letras do nome mostram. Em repouso, é um só. */
const weights = (page: Page) =>
  page.locator('.hero-word [data-word] > span').evaluateAll((all) => new Set(all.map((letter) => getComputedStyle(letter).fontVariationSettings)).size)

test('as letras do nome só reagem ao mouse para quem aceita movimento', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Reação ao mouse')
  await open(page)
  const box = (await page.locator('.hero-word').first().boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 })
  await expect.poll(() => weights(page)).toBeGreaterThan(1)

  // Vale na hora e também para quem já chega com a preferência ligada.
  await preferLess(page)
  await expect.poll(() => weights(page)).toBe(1)
  await page.reload()
  await page.mouse.move(box.x + box.width / 3, box.y + box.height / 2, { steps: 4 })
  await page.waitForTimeout(400)
  expect(await weights(page)).toBe(1)
})

test('o botão da abertura para de seguir o mouse ao ligar menos movimento', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Reação ao mouse')
  await open(page)
  const button = page.locator('.hero').getByRole('link', { name: 'Entrar em contato' })
  const shift = () =>
    button.evaluate((link) => {
      const { e, f } = new DOMMatrix(getComputedStyle(link.parentElement!).transform)
      return Math.hypot(e, f)
    })
  const box = (await button.boundingBox())!
  await page.mouse.move(box.x + box.width - 6, box.y + box.height - 6, { steps: 4 })
  await expect.poll(shift).toBeGreaterThan(3)
  await preferLess(page)
  await expect.poll(shift).toBeLessThan(0.1)
})

test('o plugue salta para o lugar ao ligar menos movimento', async ({ page }) => {
  await open(page)
  await preferLess(page)
  const button = page.getByRole('button', { name: 'Tirar da tomada' })
  await button.scrollIntoViewIfNeeded()
  const positions = await page.evaluate(async () => {
    const plug = document.querySelector('.lamp-plug')!
    const seen = new Set<string>()
    const observer = new MutationObserver(() => seen.add(plug.getAttribute('transform')!.replace(/ rotate.*/, '')))
    observer.observe(plug, { attributes: true, attributeFilter: ['transform'] })
    document.querySelector<HTMLButtonElement>('#abajur button')!.click()
    await new Promise((done) => setTimeout(done, 700))
    observer.disconnect()
    return [...seen]
  })
  // No máximo, um eixo muda e depois o outro, no mesmo instante.
  expect(positions.length).toBeGreaterThan(0)
  expect(positions.length).toBeLessThanOrEqual(2)
})

test('ligar menos movimento acende a luz de Competências, sem desfazer a escolha de quem apagou', async ({ page }) => {
  await open(page)
  const section = page.locator('#competencias')
  await expect(section).not.toHaveAttribute('data-lit')
  await preferLess(page)
  await expect(section).toHaveAttribute('data-lit')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.getByRole('button', { name: 'Acender a luz' }).click()
  await page.getByRole('button', { name: 'Apagar a luz' }).click()
  await preferLess(page)
  await page.waitForTimeout(300)
  await expect(section).not.toHaveAttribute('data-lit')
})

test('o aquário 3D dá lugar às águas-vivas paradas ao ligar menos movimento, e volta ao desligar', async ({ page }) => {
  await open(page)
  await page.locator('#contato').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  const scene = page.locator('.tank-scene')
  await expect(scene).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await preferLess(page)
  await expect(scene.locator('canvas')).toHaveCount(0)
  await expect(scene.locator('.drawn-jelly').first()).toBeVisible()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(scene).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
})

test('o aquário não fica em branco ao mudar o tamanho da janela', async ({ page }) => {
  await open(page)
  await page.locator('#contato').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await expect(page.locator('.tank-scene')).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  // Lê a cena no mesmo quadro do redimensionamento, logo depois de o site reagir a ele.
  await page.evaluate(() => {
    const host = document.querySelector('.tank-scene')!
    const painted: number[] = []
    Object.assign(window, { painted })
    let first = true
    new ResizeObserver(() => {
      if (first) {
        first = false
        return
      }
      const copy = Object.assign(document.createElement('canvas'), { width: 200, height: 150 })
      const context = copy.getContext('2d')!
      context.drawImage(host.querySelector('canvas')!, 0, 0, 200, 150)
      painted.push(context.getImageData(0, 0, 200, 150).data.filter((value, index) => index % 4 === 3 && value > 0).length)
    }).observe(host)
  })
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width: width - 40, height })
  const painted = () => page.evaluate(() => (window as unknown as { painted: number[] }).painted)
  await expect.poll(async () => (await painted()).length).toBeGreaterThan(0)
  expect(Math.min(...(await painted()))).toBeGreaterThan(100)
})
