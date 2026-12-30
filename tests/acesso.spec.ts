import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { LANGS, open } from './helpers'

for (const lang of LANGS) {
  test(`sem falhas graves de acessibilidade em ${lang}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page, lang)
    await page.getByRole('slider').first().fill('80')
    const { violations } = await new AxeBuilder({ page }).analyze()
    const serious = violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')
    expect(serious.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  })

  for (const width of [360, 768, 1440]) {
    test(`sem transbordo em ${lang} com ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, lang)
      const result = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        clipped: [...document.querySelectorAll('h1, h2, h3, p, li, a, button, output span')]
          .filter((element) => !element.closest('.sr-only, .hero-desk') && !element.classList.contains('skip-link'))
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

test('toda ação é alcançada pelo teclado, com foco visível', async ({ page }) => {
  await open(page)
  const total = await page.locator('a:visible, button:visible, input:visible').count()
  const reached = new Set<string>()
  for (let index = 0; index < total; index++) {
    await page.keyboard.press('Tab')
    const focused = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement
      const style = getComputedStyle(element)
      return {
        id: element.outerHTML.slice(0, 160),
        visible: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2,
      }
    })
    expect(focused.visible, focused.id).toBe(true)
    reached.add(focused.id)
  }
  expect(reached.size).toBe(total)
})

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
    fader: getComputedStyle(document.querySelector('.hero-desk .fader-cap')!).animationName,
  }))
  expect(motion).toEqual({ scroll: 'auto', title: 'none', fader: 'none' })
})

for (const height of [650, 900]) {
  test(`faders ficam inteiros acima do menu com ${height} px de altura`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'No celular, os canais são empilhados e a seção rola')
    await page.setViewportSize({ width: 1366, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open(page)
    await page.getByRole('navigation').getByRole('link', { name: 'Competências' }).click()
    const nav = (await page.locator('.nav').boundingBox())!
    for (const fader of await page.getByRole('slider').all()) {
      const box = (await fader.boundingBox())!
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(nav.y)
    }
  })
}

for (const width of [360, 768, 1440]) {
  test(`sem transbordo com ${width} px antes de a fonte carregar`, async ({ page }) => {
    await page.route('**/*.woff2', (route) => route.abort())
    await page.setViewportSize({ width, height: 800 })
    await open(page)
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(extra).toBe(0)
  })
}
