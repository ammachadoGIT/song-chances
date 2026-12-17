import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const URL = process.env.APP_URL ?? 'http://localhost:5173'

mkdirSync('docs', { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })

const errors = []
page.on('console', (msg) => console.log(`[page:${msg.type()}]`, msg.text()))
page.on('pageerror', (err) => { errors.push(err.message); console.error('[pageerror]', err.message) })
page.on('requestfailed', (req) => console.error('[requestfailed]', req.url(), req.failure()?.errorText))

const resp = await page.goto(URL, { waitUntil: 'networkidle' })
console.log('status:', resp?.status(), 'url:', page.url())

// Wait for the app to actually render its header.
try {
await page.getByText('Song Chances').waitFor({ timeout: 15000 })
} catch (err) {
  console.error('--- could not find "Song Chances". Dumping page state ---')
  console.error('errors:', JSON.stringify(errors, null, 2))
  console.error('root innerHTML:', await page.locator('#root').innerHTML())
  console.error('body text:', (await page.locator('body').innerText()).slice(0, 1000))
  throw err
}

// Draw cards so the screenshot shows content.
await page.getByRole('button', { name: 'Draw 4' }).click()
await page.waitForTimeout(500)

const cards = await page.locator('[class*="card"]').count()
console.log('rendered cards:', cards)

await page.screenshot({ path: 'docs/screenshot.png', fullPage: true })
await browser.close()
console.log('saved docs/screenshot.png')

