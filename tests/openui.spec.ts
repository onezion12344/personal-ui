import { test, expect } from '@playwright/test'

const RENDERER = '[data-testid="openui-renderer"]'

test('the whole attention surface is rendered by OpenUI components', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  await expect(page.locator(RENDERER)).toBeVisible()
  await expect(page.locator('[data-openui-component="Section"]')).toHaveCount(5)
  await expect(page.locator('[data-openui-component="AttentionCard"]')).toHaveCount(16)
  await expect(page.locator('[data-openui-component="ActionButton"]')).toHaveCount(33)
  await expect(page.locator('[data-openui-component="Diff"]')).toHaveCount(1)
  await expect(page.locator('[data-openui-component="DecisionBlock"]')).toHaveCount(1)

  // Built-in OpenUI components used in the spec.
  await expect(page.locator('[data-openui-component="AttentionCard"] table')).toHaveCount(1)
  await expect(
    page.locator('[data-openui-component="AttentionCard"] .openui-bar-chart-container svg'),
  ).toHaveCount(1)

  // The Renderer reported no spec errors.
  await expect(page.locator(RENDERER)).toHaveAttribute('data-openui-errors', '0')
  await expect(page.locator(RENDERER)).toHaveAttribute(
    'data-openui-library',
    'personal-ui-registry@1',
  )

  const spec = await page.evaluate(() => window.__PERSONAL_UI__!.getSpec())
  expect(spec).toContain('root = Stack(')
  expect(spec).toContain('AttentionCard(')
  expect(spec).toContain('ActionButton(')
  expect(spec).toContain('Table(')
  expect(spec).toContain('BarChart(')

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
})

test('the visible OpenUI spec control shows the exact rendered spec', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(RENDERER)).toBeVisible()

  const spec = await page.evaluate(() => window.__PERSONAL_UI__!.getSpec())
  await page.getByRole('button', { name: '查看 spec' }).first().click()

  const shown = page.locator('[data-testid="openui-spec-text"]')
  await expect(shown).toBeVisible()
  await expect(shown).toHaveText(spec)
  await expect(shown).toContainText('root = Stack(')
  await expect(shown).toContainText('AttentionCard(')
})

test('a spec-only change re-renders the DOM', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('[data-openui-component="AttentionCard"]')).toHaveCount(16)

  const marker = 'SPEC-ONLY-CHANGE-证明'
  const originalTitle = '批准「示例应用」生产配置变更'
  const original = await page.evaluate(() => window.__PERSONAL_UI__!.getSpec())
  expect(original).toContain(originalTitle)

  await page.evaluate(
    ({ next }) => window.__PERSONAL_UI__!.renderSpec(next),
    { next: original.replace(originalTitle, marker) },
  )

  await expect(page.getByText(marker)).toBeVisible()
  await expect(page.getByText(originalTitle, { exact: true })).toHaveCount(0)
  await expect(page.locator('[data-openui-component="AttentionCard"]')).toHaveCount(16)
})

test('read actions open the in-app demo detail', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '查看完整变更' }).first().click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('事项详情')
  await expect(dialog).toContainText('修改生产配置并发布')
  await expect(dialog).toContainText('批准')
  await expect(dialog).toContainText('拒绝')
})

test('write actions show the exact payload then simulate success', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '批准并发布' }).first().click()

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('pre.payload')).toContainText('"approval": "demo-501"')
  await expect(dialog.locator('pre.payload')).toContainText('"decision": "approve"')
  await expect(dialog.locator('pre.payload')).toContainText('"expected_revision": 7')

  await page.getByRole('button', { name: '确认并模拟执行' }).click()
  await expect(page.getByText('已在演示模式模拟成功')).toBeVisible()
  await expect(page.getByText('没有发送任何真实请求')).toBeVisible()
})

test('protected section offers official links and reminders, never execute', async ({ page }) => {
  await page.goto('/')

  const protectedSection = page.locator('[data-section="protected"]')
  await expect(protectedSection).toBeVisible()
  await expect(protectedSection.getByRole('link', { name: /打开官方页面/ })).toHaveCount(3)
  await expect(protectedSection.getByRole('button', { name: '设提醒' })).toHaveCount(3)

  // No execute/confirm/pay/renew button of any kind.
  await expect(
    protectedSection.getByRole('button', { name: /执行|支付|购买|续费|确认|批准/ }),
  ).toHaveCount(0)
  await expect(protectedSection.locator('button[aria-haspopup="dialog"]')).toHaveCount(0)
})

test('demo opens offline after the first load', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.locator('[data-openui-component="AttentionCard"]')).toHaveCount(16)
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) await navigator.serviceWorker.ready
  })
  await page.waitForTimeout(1000)

  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('h1')).toContainText('16')
  await expect(page.locator('[data-openui-component="AttentionCard"]')).toHaveCount(16)
  await expect(page.locator('[data-openui-component="AttentionCard"] table')).toHaveCount(1)
  await expect(
    page.locator('[data-openui-component="AttentionCard"] .openui-bar-chart-container svg'),
  ).toHaveCount(1)
  await context.setOffline(false)
})
