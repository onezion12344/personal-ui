// Capture preview screenshots of the shadcn/ui experiment page.
// Usage: node scripts/capture-experiment-preview.mjs [baseUrl] [outDir]
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const baseUrl = process.argv[2] || 'http://127.0.0.1:4173/personal-ui'
const outDir = process.argv[3] || 'docs'
const url = `${baseUrl}/experiment/`

mkdirSync(outDir, { recursive: true })

const pages = ['today', 'inbox', 'calendar', 'agents', 'settings']

async function openPage(page, id, mobile) {
  if (mobile) {
    await page.getByTestId('mobile-nav-trigger').click()
    await page.getByRole('dialog').getByTestId(`nav-${id}`).click()
  } else {
    await page.getByTestId(`nav-${id}`).click()
  }
  await page.getByTestId(`page-${id}`).waitFor({ state: 'visible' })
  if (mobile) {
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
}

const browser = await chromium.launch()

for (const theme of ['light', 'dark']) {
  for (const [label, viewport] of [
    ['desktop', { width: 1280, height: 860 }],
    ['phone', { width: 390, height: 844 }],
  ]) {
    const mobile = label === 'phone'
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      colorScheme: theme,
    })
    await context.addInitScript((t) => {
      try {
        localStorage.setItem('personal-ui-theme', t)
      } catch {}
    }, theme)
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.getByTestId('page-today').waitFor()
    await page.getByTestId('item-card-item-1').waitFor()

    for (const id of pages) {
      await openPage(page, id, mobile)
      await page.waitForTimeout(350)
      await page.screenshot({
        path: `${outDir}/experiment-${label}-${theme}-${id}.png`,
        fullPage: true,
      })
    }

    if (!mobile) {
      // Extra interaction states on desktop.
      await openPage(page, 'today', false)
      await page.getByTestId('command-trigger').click()
      await page.getByTestId('command-input').waitFor()
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${outDir}/experiment-desktop-${theme}-command-palette.png` })
      await page.keyboard.press('Escape')

      await page.getByTestId('item-open-item-1').click()
      await page.getByTestId('detail-title').waitFor()
      await page.waitForTimeout(750)
      await page.screenshot({ path: `${outDir}/experiment-desktop-${theme}-item-sheet.png` })
      await page.keyboard.press('Escape')
    } else {
      await page.getByTestId('mobile-nav-trigger').click()
      await page.getByRole('dialog').waitFor()
      await page.waitForTimeout(750)
      await page.screenshot({ path: `${outDir}/experiment-phone-${theme}-navigation.png` })
      await page.keyboard.press('Escape')
    }

    await context.close()
    console.log(`captured ${label} ${theme}`)
  }
}

await browser.close()
