import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { LANGS, open } from './helpers'

for (const lang of LANGS) {
  for (const theme of ['claro', 'escuro']) {
    test(`sem falhas graves de acessibilidade em ${lang}, modo ${theme}`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('modo', value), theme)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await open(page, lang)
      const { violations } = await new AxeBuilder({ page }).analyze()
      const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')
      expect(serious.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
    })
  }

  for (const width of [360, 768, 1440]) {
    test(`sem transbordo em ${lang} com ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, lang)
      const result = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        clipped: [...document.querySelectorAll('h1, h2, h3, p, li, a, button, img')]
          .filter((element) => !element.closest('.sr-only') && !element.classList.contains('skip-link'))
          .filter((element) => {
            const { left, right, width } = element.getBoundingClientRect()
            return width > 0 && (left < -1 || right > innerWidth + 1)
          })
          .map((element) => element.textContent),
      }))
      expect(result).toEqual({ page: 0, clipped: [] })
    })
  }
}

for (const theme of ['claro', 'escuro']) {
  test(`toda ação é alcançada pelo teclado, com foco visível no modo ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('modo', value), theme)
    await open(page)
    const total = await page.locator('a:visible, button:visible, input:visible').count()
    const reached = new Set<string>()
    for (let index = 0; index < total; index++) {
      await page.keyboard.press('Tab')
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement
        const style = getComputedStyle(element)
        const light = (color: string) => {
          const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((value) => {
            const v = Number(value) / 255
            return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
          })
          return 0.2126 * r + 0.7152 * g + 0.0722 * b
        }
        // O contorno fica por fora do elemento, sobre o fundo da seção.
        const section = element.closest('main > section')
        // Nos adesivos, quem marca o foco é um anel que acompanha o recorte.
        const ring = element.querySelector('.sticker-ring')
        const ringStyle = ring && getComputedStyle(ring)
        const color = ringStyle ? ringStyle.stroke : style.outlineColor
        const [dark, bright] = section
          ? [light(color), light(getComputedStyle(section).backgroundColor)].sort((a, b) => a - b)
          : [0, 1]
        return {
          id: element.outerHTML.slice(0, 160),
          visible: ringStyle ? ringStyle.opacity === '1' : style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2,
          contrast: (bright + 0.05) / (dark + 0.05),
        }
      })
      expect(focused.visible, focused.id).toBe(true)
      expect(focused.contrast, focused.id).toBeGreaterThanOrEqual(3)
      reached.add(focused.id)
    }
    expect(reached.size).toBe(total)
  })
}

test('Esc fecha o menu do celular e devolve o foco', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'O menu recolhido só existe em telas pequenas')
  await open(page)
  const toggle = page.locator('.nav-toggle')
  await toggle.click()
  await expect(page.locator('#nav-list')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#nav-list')).toBeHidden()
  await expect(toggle).toBeFocused()
})

test('menos movimento desliga rolagem suave e animações', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const motion = await page.evaluate(() => ({
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
    title: getComputedStyle(document.querySelector('.hero-word [data-word] > span')!).animationName,
  }))
  expect(motion).toEqual({ scroll: 'auto', title: 'none' })

  const running = () =>
    page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getComputedTiming().duration) > 1).length)
  for (const heading of await page.locator('h1, h2').all()) {
    await heading.scrollIntoViewIfNeeded()
    expect(await running()).toBe(0)
  }
})

for (const width of [360, 768, 1440]) {
  test(`sem transbordo com ${width} px antes de a fonte carregar`, async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort())
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(extra).toBe(0)
  })
}
