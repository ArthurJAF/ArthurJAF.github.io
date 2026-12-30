import { expect, test } from '@playwright/test'
import { open, openMenu } from './helpers'

for (const theme of ['claro', 'escuro']) {
  test(`cada seção ocupa a tela e difere da vizinha no modo ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('modo', value), theme)
    await open(page)
    const sections = await page.locator('main > section').evaluateAll((all) =>
      all.map((section) => ({ height: section.getBoundingClientRect().height, color: getComputedStyle(section).backgroundColor })),
    )
    const viewport = await page.evaluate(() => innerHeight)
    for (const [index, { height, color }] of sections.entries()) {
      expect(height).toBeGreaterThanOrEqual(viewport - 1)
      if (index) expect(color).not.toBe(sections[index - 1].color)
    }
  })
}

test('o menu fica no topo, opaco no início e translúcido ao rolar', async ({ page }) => {
  await open(page)
  const nav = page.getByRole('navigation')
  const alpha = () => nav.evaluate((element) => Number(getComputedStyle(element).backgroundColor.match(/[\d.]+/g)![3] ?? 1))
  expect(await alpha()).toBe(1)
  for (const part of [0.2, 0.4, 0.6, 0.8, 1]) {
    await page.evaluate((value) => scrollTo({ top: document.documentElement.scrollHeight * value, behavior: 'instant' }), part)
    await expect.poll(alpha).toBeLessThan(0.8)
    expect((await nav.boundingBox())!.y).toBe(0)
  }
})

test('o menu não cobre o título da seção', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const bar = (await page.getByRole('navigation').boundingBox())!.height
  for (const id of ['sobre', 'experiencia', 'competencias', 'formacao', 'contato']) {
    await openMenu(page)
    await page.locator(`#nav-list a[href="#${id}"]`).click()
    await expect.poll(async () => Math.round((await page.locator(`#${id}`).boundingBox())!.y)).toBeLessThanOrEqual(1)
    expect((await page.locator(`#${id} h2`).boundingBox())!.y).toBeGreaterThan(bar)
  }
})

test('a foto é redonda e não domina a seção', async ({ page }) => {
  await open(page)
  const photo = page.getByRole('img', { name: /Arthur Jardim/ })
  await photo.scrollIntoViewIfNeeded()
  const box = (await photo.boundingBox())!
  const section = (await page.locator('#sobre').boundingBox())!
  expect(box.width).toBeLessThanOrEqual(260)
  expect(Math.abs(box.width - box.height)).toBeLessThan(1)
  await expect(photo).toHaveCSS('border-radius', '50%')
  expect((box.width * box.height) / (section.width * section.height)).toBeLessThan(0.25)
})

test('sobre o nome, o mouse continua sendo a seta normal', async ({ page }) => {
  await open(page)
  await expect(page.locator('.hero-word [data-word] > span').first()).toHaveCSS('cursor', 'default')
})

test('nenhum link tem sublinhado, em repouso, com foco ou com o ponteiro', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page)
  const links = page.locator('a')
  expect(await links.count()).toBeGreaterThan(8)
  const line = (index: number) =>
    links.nth(index).evaluate((link) => [link, ...link.querySelectorAll('*')].map((part) => getComputedStyle(part).textDecorationLine))
  for (let index = 0; index < (await links.count()); index++) {
    expect(new Set(await line(index))).toEqual(new Set(['none']))
    await links.nth(index).focus()
    expect(new Set(await line(index))).toEqual(new Set(['none']))
    if (isMobile || !(await links.nth(index).isVisible())) continue
    await links.nth(index).hover()
    expect(new Set(await line(index))).toEqual(new Set(['none']))
  }
})

for (const [theme, color] of [['claro', 'rgb(232, 162, 125)'], ['escuro', 'rgb(67, 32, 15)']]) {
  test(`Contato tem fundo próprio no modo ${theme}`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('modo', value), theme)
    await open(page)
    await expect(page.locator('#contato')).toHaveCSS('background-color', color)
  })
}
