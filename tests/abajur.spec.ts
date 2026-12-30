import { expect, test, type Page } from '@playwright/test'
import { collectErrors, open } from './helpers'

test('abre no claro; o botão troca o modo pelo teclado, e a escolha é lembrada', async ({ page }) => {
  await open(page)
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'claro')
  await page.getByRole('button', { name: 'Tirar da tomada' }).press('Enter')
  await expect(html).toHaveAttribute('data-theme', 'escuro')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'escuro')
  await page.getByRole('button', { name: 'Ligar na tomada' }).press('Space')
  await expect(html).toHaveAttribute('data-theme', 'claro')
})

/** Posições do plugue na tela, a partir do desenho de 800 x 640. */
async function scene(page: Page) {
  const svg = page.locator('.lamp-scene')
  await svg.scrollIntoViewIfNeeded()
  await page.locator('#abajur').evaluate((section) => section.scrollIntoView({ behavior: 'instant', block: 'end' }))
  const at = (x: number, y: number) =>
    svg.evaluate(
      (element, point) => {
        const { x, y } = new DOMPoint(...point).matrixTransform((element as SVGSVGElement).getScreenCTM()!)
        return { x, y }
      },
      [x, y] as [number, number],
    )
  const plug = async () => {
    const [x, y] = (await page.locator('.lamp-plug').getAttribute('transform'))!.match(/[\d.]+/g)!.map(Number)
    return at(x, y)
  }
  return { at, plug }
}

test('puxar o plugue com o mouse escurece o site, e devolvê-lo volta ao claro', async ({ page, isMobile }) => {
  test.skip(isMobile, 'No celular, o arraste é por toque')
  const errors = collectErrors(page)
  await open(page)
  const { at, plug } = await scene(page)
  const html = page.locator('html')
  const drag = async (to: { x: number; y: number }) => {
    const from = await plug()
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 12 })
  }

  // Um puxão curto não desliga, e o plugue volta ao lugar.
  await drag(await at(615, 385))
  await page.mouse.up()
  await expect(html).toHaveAttribute('data-theme', 'claro')

  // O modo muda durante o arraste, antes de soltar.
  await page.waitForTimeout(600)
  await drag(await at(470, 480))
  await expect(html).toHaveAttribute('data-theme', 'escuro')
  await page.mouse.up()
  await page.waitForTimeout(1200)
  await expect(html).toHaveAttribute('data-theme', 'escuro')

  await drag(await at(640, 372))
  await expect(html).toHaveAttribute('data-theme', 'claro')
  await page.mouse.up()
  await expect(html).toHaveAttribute('data-theme', 'claro')
  expect(errors).toEqual([])
})

test('no celular, o dedo puxa o plugue sem rolar a página', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'Só em tela de toque')
  await open(page)
  const { at, plug } = await scene(page)
  const touch = await context.newCDPSession(page)
  const drag = async (to: { x: number; y: number }) => {
    const from = await plug()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
    for (let step = 1; step <= 12; step++) {
      const point = { x: from.x + ((to.x - from.x) * step) / 12, y: from.y + ((to.y - from.y) * step) / 12 }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const html = page.locator('html')
  const scroll = await page.evaluate(() => scrollY)
  await drag(await at(460, 500))
  await expect(html).toHaveAttribute('data-theme', 'escuro')
  expect(await page.evaluate(() => scrollY)).toBe(scroll)
  await page.waitForTimeout(1200)
  await drag(await at(640, 372))
  await expect(html).toHaveAttribute('data-theme', 'claro')
})

test('com menos movimento, o plugue ainda funciona e a troca é imediata', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Arraste com o mouse')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const { at, plug } = await scene(page)
  const html = page.locator('html')
  for (const [x, y, theme] of [[470, 480, 'escuro'], [640, 372, 'claro']] as const) {
    const from = await plug()
    const to = await at(x, y)
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, to.y, { steps: 8 })
    await page.mouse.up()
    await expect(html).toHaveAttribute('data-theme', theme)
    const running = await page.evaluate(
      () => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 1).length,
    )
    expect(running).toBe(0)
  }
})

test('com o armazenamento bloqueado, o site abre e troca de modo e idioma', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('bloqueado', 'SecurityError')
      },
    }),
  )
  const errors = collectErrors(page)
  await open(page, 'EN')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'claro')
  await page.getByRole('button', { name: 'Unplug' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'escuro')
  expect(errors).toEqual([])
})
