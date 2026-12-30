import { expect, test, type Page } from '@playwright/test'
import { collectErrors, open } from './helpers'

const canvas = (page: Page) => page.locator('.mixer-3d canvas')

/** A mesa em HTML e CSS precisa continuar visível e funcionando sem a cena. */
async function expectStillDesk(page: Page) {
  await expect(canvas(page)).toHaveCount(0)
  await expect(page.locator('[data-scene]')).toHaveCount(0)
  await expect(page.locator('.hero-desk .fader-cap').first()).toHaveCSS('opacity', '1')
  const fader = page.getByRole('slider', { name: 'Frameworks' })
  await fader.press('End')
  await expect(page.locator('.display span')).toHaveText(['Bootstrap', 'React', 'Laravel'])
}

test('a cena 3D assume a mesa da abertura sem erros', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('.hero-desk')).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await expect(canvas(page)).toHaveCount(1)
  expect(errors).toEqual([])
})

test('em Competências, o fader da mesa 3D segue o arraste; no celular, não há 3D', async ({ page, isMobile }) => {
  await open(page)
  await expect(page.locator('.hero-desk')).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await page.locator('#competencias').scrollIntoViewIfNeeded()
  const fader = page.getByRole('slider', { name: 'Ferramentas' })
  await fader.scrollIntoViewIfNeeded()
  if (isMobile) {
    await expect(page.locator('.skills-desk canvas')).toHaveCount(0)
    return
  }
  await expect(page.locator('.skills-desk')).toHaveAttribute('data-scene', 'on')
  await expect(canvas(page)).toHaveCount(1)
  const box = (await fader.boundingBox())!
  const x = box.x + box.width / 2
  await page.mouse.move(x, box.y + box.height * 0.93)
  await page.mouse.down()
  await page.mouse.move(x, box.y + box.height * 0.25, { steps: 8 })
  await page.mouse.up()
  const value = Number(await fader.inputValue())
  expect(value).toBeGreaterThan(70)
  expect(value).toBeLessThan(90)
})

test('sem WebGL, a mesa parada continua e funciona', async ({ page }) => {
  const errors = collectErrors(page)
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.includes('webgl') ? null : original.call(this, type, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  await open(page)
  await page.waitForTimeout(3000)
  await expectStillDesk(page)
  expect(errors).toEqual([])
})

test('se o arquivo do 3D não carregar, a mesa parada continua', async ({ page }) => {
  await page.route('**/assets/Scene-*.js', (route) => route.abort())
  const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('Scene-'))
  await open(page)
  await failed
  await expectStillDesk(page)
})

test('se o navegador perder o contexto gráfico, a mesa parada volta', async ({ page }) => {
  await open(page)
  await expect(page.locator('.hero-desk')).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await canvas(page).evaluate((element: HTMLCanvasElement) =>
    element.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
  )
  await expectStillDesk(page)
})

test('com menos movimento, o 3D nem é baixado', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await page.waitForTimeout(3000)
  await expectStillDesk(page)
  expect(requests.filter((url) => url.includes('Scene-'))).toEqual([])
})

test('a mesa inclinada não encosta no botão de contato em tela baixa', async ({ page, isMobile }) => {
  test.skip(isMobile, 'No toque, a mesa não segue o ponteiro')
  await page.setViewportSize({ width: 1366, height: 650 })
  await open(page)
  await expect(page.locator('.hero-desk')).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await page.mouse.move(5, 640)
  await page.waitForTimeout(1200)
  const button = (await page.locator('.hero .button').first().boundingBox())!
  const desk = (await page.locator('.hero-desk .desk').boundingBox())!
  expect(desk.y).toBeGreaterThanOrEqual(button.y + button.height)
})
