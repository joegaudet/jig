// Makes docs/site/social-card.png and docs/site/apple-touch-icon.png from their sources.
// Run it after a change to docs/social-card.html or docs/logo.svg: `pnpm site:images`.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const docs = resolve(import.meta.dirname, '../docs')
const browser = await chromium.launch()

const card = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await card.goto(pathToFileURL(resolve(docs, 'social-card.html')).href, { waitUntil: 'networkidle' })
await card.screenshot({ path: resolve(docs, 'site/social-card.png') })

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } })
await icon.goto(pathToFileURL(resolve(docs, 'logo.svg')).href)
await icon.screenshot({ path: resolve(docs, 'site/apple-touch-icon.png'), omitBackground: true })

await browser.close()
console.log('docs/site/social-card.png and docs/site/apple-touch-icon.png are up to date')
