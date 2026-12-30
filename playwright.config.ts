import { defineConfig, devices } from '@playwright/test'

// Usa o Edge já instalado, sem baixar outro navegador.
const edge = { channel: 'msedge' }

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: '60%',
  timeout: 20_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: false,
  },
  projects: [
    { name: 'computador', use: { ...devices['Desktop Edge'], ...edge, viewport: { width: 1440, height: 900 } } },
    { name: 'celular', use: { ...devices['Pixel 7'], ...edge } },
  ],
})
