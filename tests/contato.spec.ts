import { expect, test, type Page } from '@playwright/test'
import { collectErrors, open } from './helpers'

type Id = 'email' | 'LinkedIn' | 'GitHub' | 'Instagram'
type Place = { x: number; y: number }
const NETWORKS = ['LinkedIn', 'GitHub', 'Instagram'] as const
const IDS: Id[] = ['email', ...NETWORKS]

const holder = (page: Page, id: Id) => page.locator(`[data-sticker=${id}]`)
const section = (page: Page) => page.locator('#contato')
const tidy = (page: Page) => page.getByRole('button', { name: 'Arrumar' })

const showContact = (page: Page) =>
  section(page).evaluate((element) => element.scrollIntoView({ behavior: 'instant', block: 'end' }))

/**
 * O recorte de cada adesivo e o que não pode ser coberto, em relação à seção. Mede pelo contorno,
 * porque a caixa de um desenho girado é maior que ele.
 */
const layout = (page: Page) =>
  section(page).evaluate((element) => {
    const origin = element.getBoundingClientRect()
    const box = (left: number, top: number, right: number, bottom: number) => ({
      left: left - origin.left,
      top: top - origin.top,
      right: right - origin.left,
      bottom: bottom - origin.top,
    })
    const stickers = Object.fromEntries(
      [...element.querySelectorAll<HTMLElement>('[data-sticker]')].map((item) => {
        const shape = item.querySelector<SVGPathElement>('.sticker-hit')!
        const outline = item.querySelector<SVGPathElement>('.sticker-shape')!
        const matrix = (shape as unknown as SVGGraphicsElement).getScreenCTM()!
        const length = outline.getTotalLength()
        const points = Array.from({ length: 80 }, (_, index) => outline.getPointAtLength((length * index) / 80).matrixTransform(matrix))
        const xs = points.map(({ x }) => x)
        const ys = points.map(({ y }) => y)
        return [item.dataset.sticker!, box(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))]
      }),
    )
    const solids = [...element.querySelectorAll<HTMLElement>('[data-solid]')]
      .filter((item) => getComputedStyle(item).visibility !== 'hidden')
      .flatMap((item) => {
        const range = document.createRange()
        range.selectNodeContents(item)
        const lines = item.matches('h2') ? [...range.getClientRects()] : [item.getBoundingClientRect()]
        // A linha do título tem folga vertical da fonte.
        return lines
          .filter(({ width, height }) => width > 0 && height > 0)
          .map(({ left, top, right, bottom, height }) => {
            const trim = item.matches('h2') ? height * 0.14 : 0
            return { name: item.textContent!, ...box(left, top + trim, right, bottom - trim) }
          })
      })
    return { stickers, solids, width: origin.width, height: origin.height }
  })

/** Quem cobre texto, botão ou o e-mail, ou sai da seção. Vazio quando está tudo em lugar livre. */
async function problems(page: Page) {
  const { stickers, solids, width, height } = await layout(page)
  const hits = (a: { left: number; top: number; right: number; bottom: number }, b: typeof a) =>
    a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1
  return Object.entries(stickers).flatMap(([id, box]) => [
    ...(box.left < 0 || box.top < 0 || box.right > width || box.bottom > height ? [`${id} fora da seção`] : []),
    ...solids.filter((solid) => hits(box, solid)).map(({ name }) => `${id} cobre ${name}`),
    ...(id !== 'email' && hits(box, stickers.email) ? [`${id} cobre o e-mail`] : []),
  ])
}

const centerOf = async (page: Page, id: Id): Promise<Place> => {
  const box = (await holder(page, id).boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

const middle = async (page: Page, id: Id): Promise<Place> => {
  const { left, right, top, bottom } = (await layout(page)).stickers[id]
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}
const apart = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y)

/** Espera todos pararem: 12 quadros seguidos sem mudança. Conta quadros, e não tempo, para valer com a máquina cheia. */
const settle = (page: Page) =>
  section(page).evaluate(
    (element) =>
      new Promise<void>((done) => {
        let [before, still] = ['', 0]
        const check = () => {
          const now = [...element.querySelectorAll<HTMLElement>('.sticker-holder, .sticker-body')].map((item) => item.style.transform).join()
          still = now === before ? still + 1 : 0
          before = now
          if (still < 12) requestAnimationFrame(check)
          else done()
        }
        requestAnimationFrame(check)
      }),
  )

/** Arrasta com o mouse. Sem parar antes de soltar, o gesto arremessa. */
async function drag(page: Page, id: Id, to: Place, { throwing = false } = {}) {
  const from = await centerOf(page, id)
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: throwing ? 4 : 10 })
  if (!throwing) await page.waitForTimeout(120)
  await page.mouse.up()
}

/** Abre a seção com o relógio simulado: 30 segundos passam de uma vez. */
async function openWithClock(page: Page) {
  await page.clock.install()
  await open(page)
  await showContact(page)
  // O observador de tela não usa o relógio simulado.
  await page.waitForTimeout(400)
}

async function fall(page: Page, wait = 3000) {
  await page.clock.fastForward(wait)
  await expect(holder(page, 'Instagram')).toHaveAttribute('data-fallen')
  await settle(page)
}

/** Abre a seção com a primeira queda já feita e arrumada: ninguém cai no meio do teste. */
async function openBetweenFalls(page: Page) {
  await openWithClock(page)
  await fall(page)
  await tidy(page).click()
  await settle(page)
}

/** Distância do adesivo até a borda de baixo da seção. */
async function aboveFloor(page: Page, id: Id) {
  const { stickers, height } = await layout(page)
  return height - stickers[id].bottom
}

/* Links e textos */

test('cada adesivo é anunciado uma vez, com a frase da rede, nos dois idiomas', async ({ page }) => {
  const names = {
    PT: ['LinkedIn: Minha trajetória (abre em nova aba)', 'GitHub: Meu código (abre em nova aba)', 'Instagram: Fora do trabalho (abre em nova aba)'],
    EN: ['LinkedIn: My career (opens in a new tab)', 'GitHub: My code (opens in a new tab)', 'Instagram: Outside work (opens in a new tab)'],
  }
  for (const lang of ['PT', 'EN'] as const) {
    await open(page, lang)
    for (const name of ['arthurjaf@gmail.com', ...names[lang]])
      await expect(section(page).getByRole('link', { name, exact: true })).toHaveCount(1)
    await expect(section(page).getByRole('link')).toHaveCount(4)
    for (const [index, id] of NETWORKS.entries()) {
      const phrase = names[lang][index].match(/: (.+) \(/)![1]
      await expect(holder(page, id).locator('svg text', { hasText: phrase }).first()).toBeVisible()
    }
  }
})

test('clique, toque e Enter abrem cada rede em nova aba, e o e-mail abre o programa de e-mail', async ({ page, context, isMobile }) => {
  const errors = collectErrors(page)
  await context.route(/linkedin|github|instagram/, (route) => route.fulfill({ body: 'ok' }))
  await open(page)
  const urls = { LinkedIn: 'linkedin.com/in/arthur-jaf', GitHub: 'github.com/ArthurJAF', Instagram: 'instagram.com/arthur_jaf' }
  await expect(holder(page, 'email').locator('a')).toHaveAttribute('href', 'mailto:arthurjaf@gmail.com')
  for (const id of NETWORKS) {
    const link = holder(page, id).locator('a')
    for (const act of [() => (isMobile ? link.tap() : link.click()), () => link.press('Enter')]) {
      const popup = context.waitForEvent('page')
      await act()
      const opened = await popup
      expect(opened.url()).toContain(urls[id])
      await opened.close()
    }
  }
  expect(errors).toEqual([])
})

test('o Tab passa por e-mail, copiar e as três redes', async ({ page }) => {
  await open(page)
  await holder(page, 'email').locator('a').focus()
  const names: string[] = []
  for (let index = 0; index < 4; index++) {
    await page.keyboard.press('Tab')
    names.push(await page.evaluate(() => document.activeElement!.textContent!.trim().split(/[:\s]/)[0]))
  }
  expect(names).toEqual(['Copiar', 'LinkedIn', 'GitHub', 'Instagram'])
})

test('a confirmação de cópia aparece ao lado do botão, sem ficar coberta', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  await showContact(page)
  const button = page.getByRole('button', { name: 'Copiar e-mail' })
  await button.click()
  const tag = page.locator('.copy-tag')
  await expect(tag).toHaveText('E-mail copiado')
  await tag.evaluate((element) => element.getAnimations().find((animation) => (animation as CSSAnimation).animationName === 'copy-tag')?.finished)
  const [from, to] = [(await button.boundingBox())!, (await tag.boundingBox())!]
  expect(to.x).toBeGreaterThanOrEqual(from.x + from.width - 1)
  expect(await problems(page)).toEqual([])
})

/* Lugares */

for (const [width, height] of [[360, 740], [768, 1024], [1440, 900]]) {
  test(`em ${width} px, nada fica coberto nem cortado, antes e depois da queda`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Basta um projeto')
    await page.setViewportSize({ width, height })
    await openWithClock(page)
    expect(await problems(page)).toEqual([])
    await fall(page)
    expect(await problems(page)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

/* Arrasto com o mouse */

test('arrastar move o adesivo, inclusive o do e-mail, e não abre o link', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Arrasto com o mouse')
  await openBetweenFalls(page)
  await expect(tidy(page)).toBeHidden()
  for (const [id, dx, dy] of [['GitHub', 160, 60], ['email', 60, 130]] as const) {
    const before = await middle(page, id)
    const { x, y } = await centerOf(page, id)
    await drag(page, id, { x: x + dx, y: y + dy })
    await settle(page)
    expect(apart(before, await middle(page, id))).toBeGreaterThan(50)
    expect(await problems(page)).toEqual([])
  }
  await expect(tidy(page)).toBeVisible()
  expect(context.pages()).toHaveLength(1)
  expect(page.url()).toMatch(/localhost:4173/)
})

test('arremessado contra título, e-mail ou botão, o adesivo para em lugar livre', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Arremesso com o mouse')
  test.slow()
  await openBetweenFalls(page)
  const targets = [page.locator('#contato h2'), holder(page, 'email'), page.getByRole('button', { name: 'Copiar e-mail' })]
  for (const [index, target] of targets.entries()) {
    const id = NETWORKS[index]
    const before = await middle(page, id)
    const box = (await target.boundingBox())!
    await drag(page, id, { x: box.x + box.width / 2, y: box.y + box.height / 2 }, { throwing: true })
    await settle(page)
    expect(apart(before, await middle(page, id))).toBeGreaterThan(50)
    expect(await problems(page)).toEqual([])
  }
  expect(context.pages()).toHaveLength(1)
})

test('o último adesivo tocado fica por cima', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Arrasto com o mouse')
  await openBetweenFalls(page)
  const layer = (id: Id) => holder(page, id).evaluate((element) => Number(getComputedStyle(element).zIndex) || 0)
  for (const id of ['LinkedIn', 'GitHub', 'LinkedIn'] as const) {
    const { x, y } = await centerOf(page, id)
    await drag(page, id, { x: x + 20, y: y + 20 })
    await settle(page)
    for (const other of IDS.filter((name) => name !== id)) expect(await layer(id)).toBeGreaterThan(await layer(other))
  }
})

test('"Arrumar" só aparece depois de um movimento e devolve todos; recarregar também', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Arrasto com o mouse')
  await openBetweenFalls(page)
  await settle(page)
  const home = await Promise.all(IDS.map((id) => middle(page, id)))
  const mess = async () => {
    for (const id of ['LinkedIn', 'GitHub'] as const) {
      const { x, y } = await centerOf(page, id)
      await drag(page, id, { x: x + 90, y: y + 90 })
    }
    await settle(page)
    expect(apart(home[1], await middle(page, 'LinkedIn'))).toBeGreaterThan(50)
  }
  const expectHome = async () => {
    for (const [index, id] of IDS.entries()) expect(apart(home[index], await middle(page, id)), id).toBeLessThan(2)
  }
  await expect(tidy(page)).toBeHidden()
  await mess()
  await tidy(page).click()
  await settle(page)
  await expectHome()
  await expect(tidy(page)).toBeHidden()

  await mess()
  await page.reload()
  await showContact(page)
  await page.evaluate(() => document.fonts.ready)
  await settle(page)
  await expectHome()
})

test('ao mudar a janela, todos continuam na seção e em lugar livre', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Muda o tamanho a partir do computador')
  await openWithClock(page)
  const { x, y } = await centerOf(page, 'GitHub')
  await drag(page, 'GitHub', { x: x + 200, y: y - 120 })
  await fall(page)
  for (const [width, height] of [[1024, 700], [768, 1024], [390, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await settle(page)
    expect(await problems(page), `${width} px`).toEqual([])
    // Quem caiu continua no chão.
    expect(await aboveFloor(page, 'Instagram'), `${width} px`).toBeLessThan(30)
  }
})

/* Toque */

test('no celular, o dedo na horizontal arrasta e na vertical rola a página', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'Só em tela de toque')
  await openBetweenFalls(page)
  await settle(page)
  const touch = await context.newCDPSession(page)
  const swipe = async (from: Place, dx: number, dy: number) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
    for (let step = 1; step <= 12; step++)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: from.x + (dx * step) / 12, y: from.y + (dy * step) / 12 }],
      })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  const scroll = () => page.evaluate(() => scrollY)

  const [start, home] = [await scroll(), await middle(page, 'GitHub')]
  await swipe(await centerOf(page, 'GitHub'), 140, 0)
  await settle(page)
  expect((await middle(page, 'GitHub')).x - home.x).toBeGreaterThan(50)
  expect(await scroll()).toBe(start)

  const place = await middle(page, 'GitHub')
  await swipe(await centerOf(page, 'GitHub'), 0, 160)
  await expect.poll(scroll).toBeLessThan(start - 50)
  await settle(page)
  expect(apart(place, await middle(page, 'GitHub'))).toBeLessThan(2)
  expect(context.pages()).toHaveLength(1)
})

/* Queda */

test('o Instagram cai no chão depois de 3 segundos, e só ele', async ({ page }) => {
  const errors = collectErrors(page)
  await openWithClock(page)
  const before = await Promise.all(IDS.map((id) => middle(page, id)))
  await page.clock.fastForward(1500)
  await page.waitForTimeout(200)
  await expect(holder(page, 'Instagram')).not.toHaveAttribute('data-fallen')

  await fall(page, 1500)
  expect(await aboveFloor(page, 'Instagram')).toBeLessThan(30)
  expect(await problems(page)).toEqual([])
  await expect(tidy(page)).toBeVisible()
  for (const [index, id] of IDS.entries()) {
    if (id === 'Instagram') continue
    expect(apart(before[index], await middle(page, id)), id).toBeLessThan(2)
  }
  expect(errors).toEqual([])
})

test('no chão ele fica quieto; arrumado, cai de novo no ciclo de 30 segundos', async ({ page }) => {
  await openWithClock(page)
  await fall(page)
  const lying = await middle(page, 'Instagram')
  await page.clock.fastForward(31_000)
  await page.waitForTimeout(300)
  await settle(page)
  expect(apart(lying, await middle(page, 'Instagram'))).toBeLessThan(1)

  await tidy(page).click()
  await settle(page)
  await expect(holder(page, 'Instagram')).not.toHaveAttribute('data-fallen')
  expect(await aboveFloor(page, 'Instagram')).toBeGreaterThan(60)
  await fall(page, 30_000)
  expect(await aboveFloor(page, 'Instagram')).toBeLessThan(30)
})

test('levantado do chão, ele volta a esticar e cai de novo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Arrasto com o mouse')
  await openWithClock(page)
  await fall(page)
  const { x, y } = await centerOf(page, 'Instagram')
  await drag(page, 'Instagram', { x, y: y - 350 })
  await settle(page)
  await expect(holder(page, 'Instagram')).not.toHaveAttribute('data-fallen')
  expect(await aboveFloor(page, 'Instagram')).toBeGreaterThan(60)
  await fall(page, 30_000)
})

test('ele cai com o foco e o ponteiro nele, e o clique funciona durante e depois da queda', async ({ page, context, isMobile }) => {
  test.skip(isMobile, 'Ponteiro do mouse')
  await context.route(/instagram\.com/, (route) => route.fulfill({ body: 'ok' }))
  await openWithClock(page)
  const link = holder(page, 'Instagram').locator('a')
  await link.focus()
  const start = await centerOf(page, 'Instagram')
  await page.mouse.move(start.x, start.y)
  await page.clock.fastForward(3000)

  // Já caindo, mas ainda no ar.
  await expect.poll(async () => (await centerOf(page, 'Instagram')).y, { intervals: [16] }).toBeGreaterThan(start.y + 15)
  await expect(holder(page, 'Instagram')).not.toHaveAttribute('data-fallen')
  const popup = context.waitForEvent('page')
  const now = await centerOf(page, 'Instagram')
  await page.mouse.click(now.x, now.y)
  const opened = await popup
  expect(opened.url()).toContain('instagram.com/arthur_jaf')
  await opened.close()

  await page.bringToFront()
  await expect(holder(page, 'Instagram')).toHaveAttribute('data-fallen')
  await settle(page)
  await expect(link).toBeFocused()
  expect(await aboveFloor(page, 'Instagram')).toBeLessThan(30)

  const again = context.waitForEvent('page')
  await link.click()
  expect((await again).url()).toContain('instagram.com/arthur_jaf')
})

test('na mão na hora da queda, ele espera o ciclo seguinte', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Arrasto com o mouse')
  await openWithClock(page)
  const { x, y } = await centerOf(page, 'Instagram')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 60, y + 40, { steps: 6 })
  await page.clock.fastForward(3000)
  await page.waitForTimeout(300)
  await page.mouse.up()
  await settle(page)
  await expect(holder(page, 'Instagram')).not.toHaveAttribute('data-fallen')
  await fall(page, 30_000)
})

test('a contagem para com a seção fora da tela ou a aba oculta', async ({ page }) => {
  await openWithClock(page)
  const instagram = holder(page, 'Instagram')
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
  await page.waitForTimeout(400)
  await page.clock.fastForward(60_000)
  await showContact(page)
  await page.waitForTimeout(400)
  await expect(instagram).not.toHaveAttribute('data-fallen')

  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await hide(true)
  await page.clock.fastForward(60_000)
  await hide(false)
  await page.waitForTimeout(200)
  await expect(instagram).not.toHaveAttribute('data-fallen')
  await fall(page)
})

test('com menos movimento, ninguém cai nem se move, e os links funcionam', async ({ page, context, isMobile }) => {
  await context.route(/linkedin/, (route) => route.fulfill({ body: 'ok' }))
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openWithClock(page)
  const before = await Promise.all(IDS.map((id) => middle(page, id)))
  await page.clock.fastForward(60_000)
  if (!isMobile) {
    const { x, y } = await centerOf(page, 'GitHub')
    await drag(page, 'GitHub', { x: x + 150, y: y + 80 })
  }
  await page.waitForTimeout(300)
  for (const [index, id] of IDS.entries()) expect(apart(before[index], await middle(page, id)), id).toBeLessThan(1)
  await expect(tidy(page)).toBeHidden()
  const popup = context.waitForEvent('page')
  await holder(page, 'LinkedIn').locator('a').click()
  expect((await popup).url()).toContain('linkedin.com/in/arthur-jaf')
})
