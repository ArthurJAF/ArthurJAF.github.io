import { expect, test, type Page } from '@playwright/test'
import { collectErrors, LANGS, open } from './helpers'

const WORDS = [
  'Python', 'SQL', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'PHP', 'React', 'Bootstrap', 'Laravel',
  'Selenium', 'TIR (Protheus)', 'Botmaker', 'Git', 'Power BI', 'Figma',
]
const LIGHT = { PT: /Acender a luz/, EN: /Turn on the light/ }

const showField = (page: Page) =>
  page.locator('.field').evaluate((field) => field.scrollIntoView({ behavior: 'instant', block: 'end' }))

const spotOf = (page: Page, word: string) =>
  page.locator(`.hidden-word[data-name="${word}"]`).evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect()
    return { x: x + width / 2, y: y + height / 2 }
  })

test('as 16 palavras são achadas primeiro e só depois formam as quatro frases', async ({ page, isMobile }) => {
  test.skip(isMobile, 'No celular, a lanterna segue o dedo')
  const errors = collectErrors(page)
  await open(page)
  const phrases = page.locator('.phrase-text')
  const found = page.locator('.hidden-word[data-found]')
  await expect(phrases).toHaveCount(0)
  await expect(page.locator('.skills-count')).toHaveText('0 de 16 palavras')

  const hidden = page.locator('.hidden-word:not([data-found])')
  while (await hidden.count()) {
    await expect(phrases).toHaveCount(0)
    const word = (await hidden.first().getAttribute('data-name'))!
    const spot = page.locator(`.hidden-word[data-name="${word}"]`)
    await spot.evaluate((element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }))
    const { x, y } = await spotOf(page, word)
    await page.mouse.move(x, y)
    // A palavra fica acesa no lugar em que foi achada, sem frase ainda.
    await expect(spot).toHaveAttribute('data-found', 'true')
  }
  await expect(phrases).toHaveCount(4)
  await expect(page.locator('.phrase-text .word')).toHaveText(WORDS)
  await expect(found).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a seção escurece conforme a rolagem e é mais alta que a tela', async ({ page }) => {
  await open(page)
  const dusk = page.locator('.skills-dusk')
  const opacity = () => dusk.evaluate((element) => Number(getComputedStyle(element).opacity))
  /** Leva o topo da seção até uma fração da altura da tela. */
  const topAt = (share: number) =>
    page.locator('#competencias').evaluate((section, value) => {
      scrollTo({ top: scrollY + section.getBoundingClientRect().top - innerHeight * value, behavior: 'instant' })
    }, share)
  await topAt(0.98)
  await expect.poll(opacity).toBeGreaterThan(0.95)
  await topAt(0.5)
  await expect.poll(opacity).toBeLessThan(0.75)
  expect(await opacity()).toBeGreaterThan(0.25)
  await topAt(0)
  await expect.poll(opacity).toBe(0)
  const share = await page.locator('#competencias').evaluate((section) => (section as HTMLElement).offsetHeight / innerHeight)
  expect(share).toBeGreaterThanOrEqual(1.17)
})

for (const lang of LANGS) {
  test(`acender a luz completa as frases em ${lang}, pelo clique e pelo teclado`, async ({ page }) => {
    await open(page, lang)
    const words = page.locator('.phrase-text .word')
    const button = page.locator('.skills-bar button')
    await expect(button).toHaveText(LIGHT[lang])
    await button.click()
    await expect(words).toHaveText(WORDS)
    // Apagar recomeça o jogo, e o foco continua no botão.
    await button.press('Enter')
    await expect(words).toHaveCount(0)
    await expect(button).toBeFocused()
    await button.press('Enter')
    await expect(words).toHaveText(WORDS)
  })
}

test('o leitor de tela recebe as frases completas sem jogar', async ({ page }) => {
  await open(page)
  const tree = await page.locator('#competencias').ariaSnapshot()
  for (const word of WORDS) expect(tree).toContain(word)
  expect(tree).not.toContain('Procure as palavras')
  expect(tree).not.toMatch(/de 16/)
})

test('com menos movimento, a luz já começa acesa', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  await expect(page.locator('.phrase-text .word')).toHaveText(WORDS)
  await expect(page.locator('.skills-dusk')).toHaveCount(0)
  await expect(page.locator('.field')).toHaveCount(0)
})

for (const [width, height] of [[360, 740], [768, 1024], [1024, 700], [1366, 650], [1440, 900]]) {
  test(`as palavras escondidas cabem no campo sem sobreposição em ${width} px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Basta um projeto')
    await page.setViewportSize({ width, height })
    await open(page)
    const problems = await page.locator('.field').evaluate((field) => {
      const area = field.getBoundingClientRect()
      const all = [...field.querySelectorAll<HTMLElement>('.hidden-word')].map((element) => ({
        name: element.dataset.name,
        box: element.getBoundingClientRect(),
      }))
      return all.flatMap(({ name, box }, index) => [
        ...(box.left < 0 || box.right > innerWidth || box.top < area.top || box.bottom > area.bottom ? [`fora: ${name}`] : []),
        ...all
          .slice(index + 1)
          .filter((other) => box.left < other.box.right && other.box.left < box.right && box.top < other.box.bottom && other.box.top < box.bottom)
          .map((other) => `${name} x ${other.name}`),
      ])
    })
    expect(problems).toEqual([])
  })
}

test('no celular, o dedo na horizontal acha a palavra e na vertical rola a página', async ({ page, context, isMobile }) => {
  test.skip(!isMobile, 'Só em tela de toque')
  await open(page)
  await showField(page)
  const touch = await context.newCDPSession(page)
  const drag = async (from: { x: number; y: number }, dx: number, dy: number) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] })
    for (let step = 1; step <= 12; step++)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: from.x + (dx * step) / 12, y: from.y + (dy * step) / 12 }],
      })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }

  const scroll = await page.evaluate(() => scrollY)
  const spot = await spotOf(page, 'JavaScript')
  // A luz fica acima do dedo.
  await drag({ x: spot.x + 110, y: spot.y + 56 }, -110, 0)
  await expect(page.locator('.hidden-word[data-name=JavaScript]')).toHaveAttribute('data-found', 'true')
  expect(await page.evaluate(() => scrollY)).toBe(scroll)

  const screen = page.viewportSize()!
  await drag({ x: screen.width / 2, y: screen.height * 0.7 }, 0, -180)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(scroll + 80)
})

test('os idiomas só aparecem depois das palavras, logo abaixo das frases', async ({ page }) => {
  await open(page)
  await expect(page.locator('.spoken')).toHaveCount(0)
  // O leitor de tela os recebe desde o início.
  expect(await page.locator('#competencias').ariaSnapshot()).toContain('Inglês')
  await page.locator('.skills-bar button').click()
  const phrases = (await page.locator('.phrases').boundingBox())!
  const spoken = (await page.locator('.spoken').boundingBox())!
  expect(spoken.y - (phrases.y + phrases.height)).toBeLessThan(80)
})
