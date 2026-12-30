import { expect, test, type Locator, type Page } from '@playwright/test'
import { collectErrors, open } from './helpers'

const state = (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).animationPlayState)
const centerOf = (locator: Locator) =>
  locator.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x: x + width / 2, y: y + height / 2 }
  })
const showContact = (section: Locator) => section.evaluate((element) => element.scrollIntoView({ behavior: 'instant' }))

test('o endereço abre o e-mail, pode ser selecionado e fica separado do botão de copiar', async ({ page, isMobile }) => {
  await open(page)
  const email = page.locator('#contato').getByRole('link', { name: 'arthurjaf@gmail.com' })
  await expect(email).toHaveAttribute('href', 'mailto:arthurjaf@gmail.com')
  await expect(page.locator('#contato').getByRole('button', { name: 'Copiar e-mail' })).toBeVisible()
  test.skip(isMobile, 'Seleção com o mouse')
  await showContact(page.locator('#contato'))
  const box = (await email.boundingBox())!
  await page.mouse.move(box.x + 3, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 3, box.y + box.height / 2, { steps: 8 })
  await page.mouse.up()
  expect(await page.evaluate(() => getSelection()!.toString())).toContain('jaf@gmail')
})

test('e-mail e links boiam, param com ponteiro ou foco e continuam clicáveis', async ({ page, context, isMobile }) => {
  const errors = collectErrors(page)
  await context.route(/linkedin|github|instagram/, (route) => route.fulfill({ body: 'ok' }))
  await open(page)
  await showContact(page.locator('#contato'))
  const floats = page.locator('#contato .float')
  await expect(floats).toHaveCount(4)
  for (const item of await floats.all()) {
    await page.mouse.move(2, 200)
    await expect.poll(() => state(item)).toBe('running')
    await item.locator('a').focus()
    expect(await state(item)).toBe('paused')
    await item.locator('a').blur()
    if (isMobile) continue
    const { x, y } = await centerOf(item)
    await page.mouse.move(x, y)
    await expect.poll(() => state(item)).toBe('paused')
  }
  const link = floats.nth(1).locator('a')
  const popup = context.waitForEvent('page')
  const { x, y } = await centerOf(link)
  await page.mouse.click(x, y)
  expect((await popup).url()).toContain('linkedin.com/in/arthur-jaf')
  expect(errors).toEqual([])
})

const scene = (page: Page) => page.locator('.tank-scene')

test('o aquário 3D aparece perto do contato, sem erros e sem cobrir os links', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  const section = page.locator('#contato')
  expect(await state(section.locator('.spill-wave').first())).toBe('paused')
  await showContact(section)
  await expect(scene(page)).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await expect(scene(page).locator('canvas')).toHaveCount(1)
  await expect(scene(page).locator('.drawn-jelly').first()).toBeHidden()
  await expect.poll(() => state(section.locator('.spill-wave').first())).toBe('running')
  const covered = await section.evaluate((element) =>
    [...element.querySelectorAll('a, button')]
      .filter((link) => {
        const { x, y, width, height } = link.getBoundingClientRect()
        return y + height / 2 < innerHeight && document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a, button') !== link
      })
      .map((link) => link.textContent),
  )
  expect(covered).toEqual([])
  expect(errors).toEqual([])
})

test('a água passa da borda, mas não cobre o texto de Formação', async ({ page }) => {
  await open(page)
  await showContact(page.locator('#contato'))
  const edge = (await page.locator('#contato').boundingBox())!.y
  const waves = await page.locator('.spill-wave').evaluateAll((all) => all.map((wave) => wave.getBoundingClientRect().top))
  const text = await page.locator('#formacao .courses').evaluate((list) => list.getBoundingClientRect().bottom)
  expect(Math.min(...waves)).toBeLessThan(edge - 20)
  expect(Math.min(...waves)).toBeGreaterThan(text)
})

async function expectDrawn(page: Page) {
  await expect(scene(page).locator('.drawn-jelly').first()).toBeVisible()
  await expect(page.locator('.tank-scene[data-scene]')).toHaveCount(0)
  await expect(page.locator('#contato').getByRole('link', { name: 'GitHub' })).toBeVisible()
}

test('sem WebGL, ficam as águas-vivas desenhadas', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...args: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.includes('webgl') ? null : original.call(this, type, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
  const exceptions: string[] = []
  page.on('pageerror', (error) => exceptions.push(error.message))
  await open(page)
  const loaded = page.waitForResponse(/assets\/scene-/)
  await showContact(page.locator('#contato'))
  await loaded
  await page.waitForTimeout(500)
  await expectDrawn(page)
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(exceptions).toEqual([])
})

test('se o arquivo do 3D não carregar, ficam as águas-vivas desenhadas', async ({ page }) => {
  await page.route('**/assets/scene-*.js', (route) => route.abort())
  const failed = page.waitForEvent('requestfailed')
  await open(page)
  await showContact(page.locator('#contato'))
  await failed
  await expectDrawn(page)
})

test('se o navegador perder o contexto gráfico, as desenhadas voltam', async ({ page }) => {
  await open(page)
  await showContact(page.locator('#contato'))
  await expect(scene(page)).toHaveAttribute('data-scene', 'on', { timeout: 15_000 })
  await page.locator('.tank-scene canvas').evaluate((canvas) =>
    (canvas as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(),
  )
  await expectDrawn(page)
})

test('com menos movimento, o 3D nem é baixado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await open(page)
  await showContact(page.locator('#contato'))
  await page.waitForTimeout(800)
  await expectDrawn(page)
  expect(requests.filter((url) => /scene-/.test(url))).toEqual([])
})

test('no celular, as três bolhas ficam na mesma linha', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Só em tela estreita')
  await page.setViewportSize({ width: 360, height: 740 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const boxes = await page.locator('.contact-links a').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON()))
  for (const box of boxes) {
    expect(box.top).toBeLessThan(boxes[0].bottom)
    expect(box.right).toBeLessThanOrEqual(360)
  }
})
