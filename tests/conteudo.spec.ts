import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { collectErrors, LANGS, open, openMenu } from './helpers'

const SECTIONS = ['inicio', 'sobre', 'experiencia', 'competencias', 'formacao', 'contato']

test('mostra as seções na ordem, com o abajur fora do menu e sem projetos', async ({ page }) => {
  const errors = collectErrors(page)
  await open(page)
  const ids = await page.locator('main > section').evaluateAll((sections) => sections.map((s) => s.id))
  expect(ids).toEqual(['inicio', 'abajur', ...SECTIONS.slice(1)])
  await openMenu(page)
  const nav = page.getByRole('navigation')
  await expect(nav.getByRole('link')).toHaveCount(SECTIONS.length)
  await expect(nav.getByRole('link', { name: /projeto/i })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('cada item do menu leva à seção e a marca como atual', async ({ page }) => {
  await open(page)
  for (const [index, id] of SECTIONS.entries()) {
    await openMenu(page)
    const link = page.getByRole('navigation').getByRole('link').nth(index)
    await link.click()
    await expect(page.locator(`#${id}`)).toBeInViewport()
    await expect(page.locator(`#nav-list a[href="#${id}"]`)).toHaveAttribute('aria-current', 'true')
  }
})

test('marca Contato no fim da página em tela alta', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await open(page)
  await openMenu(page)
  await page.getByRole('navigation').getByRole('link').last().click()
  await expect(page.locator('#nav-list a[href="#contato"]')).toHaveAttribute('aria-current', 'true')
})

test('troca todo o texto para inglês e lembra a escolha', async ({ page }) => {
  await open(page)
  await expect(page).toHaveTitle(/Desenvolvimento web/)
  const portuguese = await page.locator('main').innerText()
  await page.getByRole('button', { name: /^EN/ }).click()
  await expect(page).toHaveTitle(/Web development/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  const english = await page.locator('main').innerText()

  // Linhas iguais nos dois idiomas só podem ser nomes próprios, tecnologias ou contato.
  const same = english.split('\n').filter((line) => line.trim() && portuguese.split('\n').includes(line))
  const allowed =
    /^(ARTHUR|JARDIM|Grupo Águas do Brasil|Fortcode|Universidade Federal Fluminense|CEFET\/RJ|Frameworks|LinkedIn|GitHub|Instagram|arthurjaf@gmail\.com|Python|SQL|HTML|CSS|JavaScript|TypeScript|PHP|Bootstrap|React|Laravel|Selenium|TIR \(Protheus\)|Botmaker|Git|Hub|Power BI|Figma|2021 – 2023)$/i
  expect(same.filter((line) => !allowed.test(line.trim()))).toEqual([])

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('mostra empresa, cargo e período das três experiências', async ({ page }) => {
  await open(page)
  const jobs = page.locator('#experiencia .job')
  await expect(jobs).toHaveCount(3)
  const expected = [
    ['Grupo Águas do Brasil', 'Estagiário de TI', 'set/2025 – atual'],
    ['Fortcode', 'Estagiário front-end', 'jul/2024 – set/2025'],
    ['Universidade Federal Fluminense', 'Bolsista de iniciação científica', 'jan/2024 – jul/2024'],
  ]
  for (const [index, texts] of expected.entries()) {
    for (const text of texts) await expect(jobs.nth(index)).toContainText(text)
  }
})

test('links externos abrem em nova aba, sem WhatsApp', async ({ page }) => {
  await open(page)
  const links = {
    LinkedIn: 'https://www.linkedin.com/in/arthur-jaf',
    GitHub: 'https://github.com/ArthurJAF',
    Instagram: 'https://www.instagram.com/arthur_jaf',
  }
  for (const [name, url] of Object.entries(links)) {
    const link = page.locator('#contato').getByRole('link', { name })
    await expect(link).toHaveAttribute('href', url)
    await expect(link).toHaveAttribute('target', '_blank')
  }
  await expect(page.locator('a[href*="whatsapp"], a[href*="wa.me"], a[href^="tel:"]')).toHaveCount(0)
})

test('copia o e-mail e confirma', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  await page.getByRole('button', { name: 'Copiar e-mail' }).click()
  await expect(page.locator('.copy-status')).toHaveText('E-mail copiado')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('arthurjaf@gmail.com')
})

test('avisa quando não dá para copiar', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('bloqueado'))
  })
  await open(page)
  await page.getByRole('button', { name: 'Copiar e-mail' }).click()
  const status = page.locator('.copy-status')
  await expect(status).toHaveText('Não deu para copiar. O endereço é arthurjaf@gmail.com.')
  // O endereço no adesivo não dá para selecionar; o do aviso, sim.
  await status.evaluate((element) => getSelection()!.selectAllChildren(element))
  expect(await page.evaluate(() => getSelection()!.toString())).toContain('arthurjaf@gmail.com')
})

test('o botão do CV acompanha a existência do arquivo', async ({ page }) => {
  await open(page)
  const hasCv = readdirSync('src/assets/cv').some((file) => file.endsWith('.pdf'))
  const button = page.getByRole('link', { name: 'Baixar CV' })
  await expect(button).toHaveCount(hasCv ? 1 : 0)
  if (!hasCv) return
  const download = page.waitForEvent('download')
  await button.click()
  expect((await download).suggestedFilename()).toBe('CV Arthur Jardim.pdf')
})

// O repositório é público: os termos ficam fora dele, na pasta do projeto.
const TERMS_FILE = '../specs/redesign-portfolio/termos-proibidos.json'

test('não expõe telefone nem dados internos', async ({ page }) => {
  expect(existsSync(TERMS_FILE), `Lista de termos não encontrada em ${TERMS_FILE}`).toBe(true)
  const terms = JSON.parse(readFileSync(TERMS_FILE, 'utf8')) as { pagina: string[]; arquivos: string[] }

  for (const lang of LANGS) {
    await page.goto('/')
    await page.getByRole('button', { name: new RegExp(`^${lang}`) }).click()
    const html = (await page.locator('body').innerHTML()).toLowerCase()
    const text = (await page.locator('body').innerText()).toLowerCase()
    expect(terms.pagina.filter((term) => text.includes(term.toLowerCase()))).toEqual([])
    expect(terms.arquivos.filter((term) => html.includes(term.toLowerCase()))).toEqual([])
    expect(text).not.toMatch(/\(?\d{2}\)?\s?9\d{4}[-\s]?\d{4}/)
  }

  const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(js|css|html|svg)$/.test(f))
  expect(files.length).toBeGreaterThan(2)
  for (const file of files) {
    const source = readFileSync(join('dist', file), 'utf8').toLowerCase()
    expect(terms.arquivos.filter((term) => source.includes(term.toLowerCase())), file).toEqual([])
  }
})

test('publica os avisos de licença de terceiros', async ({ request }) => {
  const response = await request.get('/THIRD-PARTY-NOTICES.txt')
  expect(response.ok()).toBe(true)
  const text = await response.text()
  for (const name of ['React Bits', 'David Haz', 'Commons Clause', 'Archivo', 'Motion']) expect(text).toContain(name)
  // O que saiu do site também sai do aviso.
  expect(text).not.toMatch(/SquishSwitch|three/i)
})

test('destaca as palavras-chave das experiências nos dois idiomas', async ({ page }) => {
  const words = {
    PT: [['testes automatizados', 'Python', 'chatbot', 'Power BI'], ['React', 'TypeScript', 'Laravel', 'TypeScript'], ['Figma']],
    EN: [['automated regression test', 'Python', 'chatbot', 'Power BI'], ['React', 'TypeScript', 'Laravel', 'TypeScript'], ['Figma']],
  }
  for (const lang of LANGS) {
    await page.goto('/')
    await page.getByRole('button', { name: new RegExp(`^${lang}`) }).click()
    for (const [index, expected] of words[lang].entries())
      await expect(page.locator('#experiencia .job').nth(index).locator('strong')).toHaveText(expected)
    await expect(page.locator('.job-highlight')).toContainText('50%')
  }
})

test('as 16 tecnologias estão em texto, sem nota de nível', async ({ page }) => {
  await open(page)
  const text = await page.locator('#competencias').innerText()
  for (const name of 'Python,SQL,HTML,CSS,JavaScript,TypeScript,PHP,Bootstrap,React,Laravel,Selenium,TIR (Protheus),Botmaker,Git,Power BI,Figma'.split(','))
    expect(text).toContain(name)
  expect(text).not.toMatch(/\d+\s?%|\*\*/)
})

test('a mesa de som e o 3D não existem mais, e o JavaScript é um arquivo só, leve', async ({ page }) => {
  await open(page)
  await page.locator('#contato').evaluate((section) => section.scrollIntoView({ behavior: 'instant' }))
  await page.waitForLoadState('networkidle')
  await expect(page.locator('canvas, input[type=range], [role=switch]')).toHaveCount(0)
  const scripts = readdirSync('dist/assets').filter((file) => file.endsWith('.js'))
  expect(scripts).toHaveLength(1)
  const main = readFileSync(join('dist/assets', scripts[0]), 'utf8')
  expect(main).not.toMatch(/AudioContext|WebGLRenderer|aquarium/i)
  expect(readFileSync('package.json', 'utf8')).not.toMatch(/"(@types\/)?three"/)
  expect(gzipSync(main).length).toBeLessThan(200 * 1024)
})

for (const id of ['experiencia', 'contato']) {
  test(`o endereço com #${id} abre direto na seção`, async ({ page }) => {
    await page.goto(`/#${id}`)
    await expect.poll(async () => Math.abs((await page.locator(`#${id}`).boundingBox())!.y)).toBeLessThanOrEqual(2)
  })
}

test('a abertura diz onde Arthur trabalha e não encosta no nome', async ({ page, isMobile }) => {
  for (const [width, height] of isMobile ? [[360, 740]] : [[1024, 700], [1200, 800], [1280, 720], [1366, 650], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height })
    for (const lang of LANGS) {
      await open(page, lang)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('.hero-text')).toContainText('Grupo Águas do Brasil')
      if (isMobile) continue
      // A linha do nome tem folga embaixo das letras: 6% da altura.
      const name = (await page.locator('.hero-word').first().boundingBox())!
      const text = (await page.locator('.hero-text').boundingBox())!
      expect(text.y, `${width} px ${lang}`).toBeGreaterThanOrEqual(name.y + name.height * 0.94)
      await page.evaluate(() => localStorage.clear())
    }
  }
})

test('as três experiências têm nomes de tamanho parecido, e a atual fica em um painel', async ({ page, isMobile }) => {
  await open(page)
  const jobs = await page.locator('#experiencia .job').evaluateAll((all) =>
    all.map((job) => ({ size: parseFloat(getComputedStyle(job.querySelector('h3')!).fontSize), color: getComputedStyle(job).backgroundColor })),
  )
  expect(jobs[0].size).toBeGreaterThan(jobs[1].size)
  expect(jobs[0].size).toBeLessThan(jobs[1].size * 1.5)
  expect(jobs[0].color).not.toBe(jobs[1].color)
  if (isMobile) return
  const share = await page.locator('#experiencia').evaluate((section) => (section as HTMLElement).offsetHeight / innerHeight)
  expect(share).toBeLessThan(1.1)
})
