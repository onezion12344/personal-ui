import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

const RENDERER = '[data-testid="openui-renderer"]'

interface Fingerprint {
  flow: string | null
  grid: number
  cards: number
  tables: number
  codeBlocks: number
  formControls: number
  inputs: number
  textareas: number
  errors: string | null
  overflow: number
}

async function fingerprint(page: Page): Promise<Fingerprint> {
  return page.evaluate(() => {
    const root = document.querySelector('[data-testid="openui-renderer"]') as HTMLElement
    return {
      flow: root.getAttribute('data-flow'),
      grid: root.querySelectorAll('[data-openui-component="Grid"]').length,
      cards: root.querySelectorAll('.openui-card').length,
      tables: root.querySelectorAll('table').length,
      codeBlocks: root.querySelectorAll('.openui-code-block-wrapper').length,
      formControls: root.querySelectorAll('.openui-form-control').length,
      inputs: root.querySelectorAll('input').length,
      textareas: root.querySelectorAll('textarea').length,
      errors: root.getAttribute('data-openui-errors'),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    }
  })
}

async function selectFlow(page: Page, id: 'triage' | 'approval' | 'reply') {
  await page.locator(`[data-flow-id="${id}"]`).click()
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', id)
  await expect(page.locator(RENDERER)).toHaveAttribute('data-openui-errors', '0')
}

test('three flows produce three different DOM structures from generic primitives', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator(RENDERER)).toBeVisible()

  const triage = await fingerprint(page)
  expect(triage.flow).toBe('triage')
  expect(triage.grid).toBe(1)
  expect(triage.cards).toBeGreaterThanOrEqual(10)
  expect(triage.formControls).toBe(0)
  expect(triage.tables).toBe(0)
  expect(triage.codeBlocks).toBe(0)
  expect(triage.errors).toBe('0')
  expect(triage.overflow).toBe(0)

  await selectFlow(page, 'approval')
  const approval = await fingerprint(page)
  expect(approval.grid).toBe(0)
  expect(approval.cards).toBe(1)
  expect(approval.tables).toBe(1)
  expect(approval.codeBlocks).toBe(1)
  expect(approval.formControls).toBe(0)
  expect(approval.overflow).toBe(0)

  await selectFlow(page, 'reply')
  const reply = await fingerprint(page)
  expect(reply.grid).toBe(0)
  expect(reply.cards).toBeGreaterThanOrEqual(3)
  expect(reply.formControls).toBe(3)
  expect(reply.inputs).toBe(2)
  expect(reply.textareas).toBe(1)
  expect(reply.overflow).toBe(0)

  // The structures are genuinely different, not one template with new text.
  expect(new Set([triage.grid, approval.grid, reply.grid]).size).toBeGreaterThan(1)
  expect(triage.cards).not.toBe(approval.cards)
  expect(approval.codeBlocks).not.toBe(reply.codeBlocks)
  expect(reply.formControls).not.toBe(approval.formControls)
})

test('the registry has no domain components', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator(RENDERER)).toBeVisible()

  const primitives = await page.evaluate(() => window.__PERSONAL_UI__!.primitives)
  for (const forbidden of [
    'AttentionCard',
    'Section',
    'DecisionBlock',
    'ApprovalCard',
    'ImpactBadge',
    'RiskBadge',
    'Diff',
    'ActionButton',
  ]) {
    expect(primitives).not.toContain(forbidden)
  }

  for (const required of ['Stack', 'Grid', 'TextContent', 'Tag', 'Table', 'BarChart', 'Form', 'Input', 'Button']) {
    expect(primitives).toContain(required)
  }

  await expect(
    page.locator(
      '[data-openui-component="AttentionCard"], [data-openui-component="Section"], [data-openui-component="DecisionBlock"], [data-openui-component="ApprovalCard"]',
    ),
  ).toHaveCount(0)
})

test('the task input routes to a flow', async ({ page }) => {
  await page.goto('/')
  const input = page.getByTestId('flow-task-input')

  await input.fill('审批这个部署')
  await page.getByRole('button', { name: '生成' }).click()
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'approval')
  await expect(page.getByRole('button', { name: '批准并部署' })).toBeVisible()

  await input.fill('回复 Anna 的邮件')
  await page.getByRole('button', { name: '生成' }).click()
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'reply')
  await expect(page.getByRole('button', { name: '发送回复' })).toBeVisible()

  await input.fill('今天要处理什么')
  await page.getByRole('button', { name: '生成' }).click()
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'triage')

  await input.fill('做一件没有预生成 spec 的事')
  await page.getByRole('button', { name: '生成' }).click()
  await expect(page.getByText('静态 demo 只有三个预生成 flow', { exact: false })).toBeVisible()
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'triage')
})

test('the visible spec control shows the exact current spec', async ({ page }) => {
  await page.goto('/')

  const cases: Array<{ id: 'triage' | 'approval' | 'reply'; marker: string }> = [
    { id: 'triage', marker: 'Grid(' },
    { id: 'approval', marker: 'CodeBlock(' },
    { id: 'reply', marker: 'Form(' },
  ]

  for (const item of cases) {
    await selectFlow(page, item.id)
    const spec = await page.evaluate(() => window.__PERSONAL_UI__!.getSpec())
    expect(spec).toContain('root = Stack(')
    expect(spec).toContain(item.marker)
    expect(spec).not.toContain('AttentionCard(')
    expect(spec).not.toContain('DecisionBlock(')

    await page.getByRole('button', { name: '查看当前 spec' }).first().click()
    const shown = page.getByTestId('openui-spec-text')
    await expect(shown).toBeVisible()
    await expect(shown).toHaveText(spec)
    await page.getByLabel('关闭').click()
  }
})

test('a spec-only change re-renders the DOM', async ({ page }) => {
  await page.goto('/')
  await selectFlow(page, 'reply')

  const original = await page.evaluate(() => window.__PERSONAL_UI__!.getSpec())
  const phrase = '先看上下文，再写回复。'
  const marker = 'SPEC-ONLY-CHANGE-证明'
  expect(original).toContain(phrase)

  await page.evaluate(
    ({ next }) => window.__PERSONAL_UI__!.renderSpec(next),
    { next: original.replace(phrase, marker) },
  )

  await expect(page.getByText(marker)).toBeVisible()
  await expect(page.getByText(phrase, { exact: false })).toHaveCount(0)
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'reply')
})

test('write actions show the exact payload and simulate success', async ({ page }) => {
  await page.goto('/')

  // Triage: a normal write carries its exact payload, without a phantom form.
  await page.getByRole('button', { name: '批准并发布' }).first().click()
  let dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('pre.payload')).toContainText('"approval": "demo-501"')
  await expect(dialog.locator('pre.payload')).toContainText('"decision": "approve"')
  await expect(dialog.locator('pre.payload')).not.toContainText('"form"')
  await page.getByRole('button', { name: '取消' }).click()

  // Approval: approve and reject each carry their own exact payload.
  await selectFlow(page, 'approval')
  await page.getByRole('button', { name: '批准并部署' }).click()
  dialog = page.getByRole('dialog')
  await expect(dialog.locator('pre.payload')).toContainText('"decision": "approve"')
  await expect(dialog.locator('pre.payload')).toContainText('"expected_revision": 7')
  await page.getByRole('button', { name: '确认并模拟执行' }).click()
  await expect(page.getByText('已在演示模式模拟成功')).toBeVisible()
  await page.getByRole('button', { name: '完成' }).click()

  await page.getByRole('button', { name: '拒绝并说明' }).click()
  await expect(page.getByRole('dialog').locator('pre.payload')).toContainText(
    '"decision": "reject"',
  )
  await page.getByRole('button', { name: '取消' }).click()

  // Reply: the submitted form values are part of the exact payload.
  await selectFlow(page, 'reply')
  await page.getByRole('button', { name: '发送回复' }).click()
  dialog = page.getByRole('dialog')
  await expect(dialog.locator('pre.payload')).toContainText('"to": "anna@example.com"')
  await expect(dialog.locator('pre.payload')).toContainText('"form"')
  await expect(dialog.locator('pre.payload')).toContainText('周五的发布窗口保持不变')
  await page.getByRole('button', { name: '取消' }).click()
})

test('protected actions offer only official links and reminders', async ({ page }) => {
  await page.goto('/')

  const protectedColumn = page.locator('.openui-card', { hasText: '钱与身份（受保护）' }).last()
  await expect(protectedColumn).toBeVisible()

  await expect(protectedColumn.getByRole('button', { name: '打开官方页面' })).toHaveCount(3)
  await expect(protectedColumn.getByRole('button', { name: '设提醒' })).toHaveCount(3)
  await expect(
    protectedColumn.getByRole('button', { name: /执行|批准|确认|支付|续费|购买/ }),
  ).toHaveCount(0)
  await expect(protectedColumn.locator('button[aria-haspopup="dialog"]')).toHaveCount(0)

  await protectedColumn.getByRole('button', { name: '设提醒' }).first().click()
  await expect(page.getByText('已设提醒（演示）', { exact: false })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('demo opens offline after the first load', async ({ page, context }) => {
  await page.goto('/')
  await expect(page.locator('[data-openui-component="Grid"]')).toHaveCount(1)
  await page.evaluate(async () => {
    if ('serviceWorker' in navigator) await navigator.serviceWorker.ready
  })
  await page.waitForTimeout(1000)

  await context.setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator(RENDERER)).toHaveAttribute('data-flow', 'triage')
  await expect(page.locator('[data-openui-component="Grid"]')).toHaveCount(1)
  await expect(page.getByText('今天要处理什么？').first()).toBeVisible()
  await context.setOffline(false)
})
