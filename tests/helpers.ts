import { expect, type Page } from '@playwright/test'

export const LANGS = ['PT', 'EN'] as const

export async function open(page: Page, lang: (typeof LANGS)[number] = 'PT') {
  await page.goto('/')
  if (lang === 'EN') await page.getByRole('button', { name: /^EN/ }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', lang === 'EN' ? 'en' : 'pt-BR')
}

/** No celular, a lista de seções fica atrás de um botão. */
export async function openMenu(page: Page) {
  const toggle = page.locator('.nav-toggle')
  if (await toggle.isVisible()) await toggle.click()
}

/** Falha com qualquer erro de console ou exceção da página. */
export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
