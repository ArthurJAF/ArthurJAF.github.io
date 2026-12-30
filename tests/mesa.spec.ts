import { expect, test } from '@playwright/test'
import { open } from './helpers'

const GROUPS = {
  'Linguagens e web': ['Python', 'SQL', 'HTML', 'CSS', 'JavaScript', 'TypeScript', 'PHP'],
  Frameworks: ['Bootstrap', 'React', 'Laravel'],
  'Testes e automação': ['Selenium', 'TIR (Protheus)', 'Botmaker'],
  Ferramentas: ['Git', 'Power BI', 'Figma'],
}

for (const [group, technologies] of Object.entries(GROUPS)) {
  test(`canal ${group} liga pelo teclado e mostra só as suas tecnologias`, async ({ page }) => {
    await open(page)
    const fader = page.getByRole('slider', { name: group })
    const display = page.locator('.display')
    await expect(fader).toHaveAttribute('aria-valuetext', 'Desligado')
    await expect(display).toHaveText('Suba um fader')

    await fader.focus()
    await page.keyboard.press('End')
    await expect(fader).toHaveAttribute('aria-valuetext', 'Ligado')
    await expect(display.locator('span')).toHaveText(technologies)

    await page.keyboard.press('Home')
    await expect(fader).toHaveAttribute('aria-valuetext', 'Desligado')
    await expect(display).toHaveText('Suba um fader')
  })
}

test('o canal só liga depois da metade do curso', async ({ page }) => {
  await open(page)
  const fader = page.getByRole('slider', { name: 'Frameworks' })
  await fader.fill('50')
  await expect(fader).toHaveAttribute('aria-valuetext', 'Desligado')
  await fader.fill('51')
  await expect(fader).toHaveAttribute('aria-valuetext', 'Ligado')
})

test('o fader responde ao arraste', async ({ page, isMobile }) => {
  await open(page)
  const fader = page.getByRole('slider', { name: 'Ferramentas' })
  await fader.scrollIntoViewIfNeeded()
  const box = (await fader.boundingBox())!
  // Vertical no computador, horizontal no celular.
  const vertical = box.height > box.width
  const at = (part: number): [number, number] =>
    vertical
      ? [box.x + box.width / 2, box.y + box.height * (1 - part)]
      : [box.x + box.width * part, box.y + box.height / 2]
  expect(vertical).toBe(!isMobile)
  await page.mouse.move(...at(0.05))
  await page.mouse.down()
  await page.mouse.move(...at(0.8), { steps: 5 })
  await expect(fader).toHaveAttribute('aria-valuetext', 'Ligado')
  await page.mouse.move(...at(0.2), { steps: 5 })
  await page.mouse.up()
  await expect(fader).toHaveAttribute('aria-valuetext', 'Desligado')
})

test('todas as competências estão em texto, sem nota de nível', async ({ page }) => {
  await open(page)
  for (const [index, names] of Object.values(GROUPS).entries()) {
    const items = page.locator('#competencias .strip').nth(index).getByRole('listitem')
    await expect(items).toHaveText(names)
    await expect(items.last()).toBeVisible()
  }
  await expect(page.locator('#competencias')).toContainText('Inglês (avançado, B2/C1, CNA)')
  expect(await page.locator('#competencias').innerText()).not.toMatch(/\d+\s?%/)
})
