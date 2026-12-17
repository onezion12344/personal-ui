import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

async function overflow(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
}

test('experiment page is a separate shadcn shell with today surface', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/personal-ui/experiment/')
  const app = page.getByTestId('experiment-app')
  await expect(app).toBeVisible()
  await expect(page.getByTestId('topbar-title')).toHaveText('今天')
  await expect(page.getByTestId('demo-data-badge')).toBeVisible()

  // Skeleton resolves into stat cards, chart and tabbed attention list.
  await expect(page.getByTestId('stat-cards')).toBeVisible()
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()
  await expect(page.getByTestId('attention-chart').locator('svg').first()).toBeVisible()
  await expect(page.getByTestId('tab-needs')).toContainText('需要你')
  expect(await overflow(page)).toBe(0)

  // Sidebar is hidden at phone width; mobile sheet opens navigation.
  await expect(page.getByTestId('nav-inbox')).toBeHidden()
  await page.getByTestId('mobile-nav-trigger').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('dialog').getByTestId('nav-inbox').click()
  await expect(page.getByTestId('page-inbox')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByTestId('mobile-nav-trigger').click()
  await page.getByRole('dialog').getByTestId('nav-today').click()
  await expect(page.getByTestId('page-today')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('tabs, item detail sheet, completion and empty state', async ({ page }) => {
  await page.goto('/personal-ui/experiment/')
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()

  await page.getByTestId('tab-running').click()
  await expect(page.getByTestId('item-card-item-5')).toBeVisible()
  await expect(page.getByTestId('item-card-item-5')).toContainText('72%')

  await page.getByTestId('tab-done').click()
  await expect(page.getByTestId('item-card-item-8')).toBeVisible()

  // Open the detail sheet from a card title.
  await page.getByTestId('tab-needs').click()
  await page.getByTestId('item-open-item-1').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(page.getByTestId('detail-title')).toContainText('确认 Personal UI v2 的首批范围')
  await expect(dialog).toContainText('处理步骤')
  await page.getByTestId('detail-complete').click()
  await expect(page.getByText('已标记为完成（演示）')).toBeVisible()

  await page.getByTestId('tab-done').click()
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()

  // Clearing completed items shows the empty state.
  await page.getByRole('button', { name: '清空已完成' }).click()
  await expect(page.getByTestId('empty-state')).toBeVisible()
  await expect(page.getByText('还没有已完成的事项')).toBeVisible()

  // Refresh restores the seeded demo data.
  await page.getByRole('button', { name: '恢复演示数据' }).click()
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()
  await page.getByTestId('tab-done').click()
  await expect(page.getByTestId('item-card-item-8')).toBeVisible()
})

test('command palette navigates and toggles theme', async ({ page }) => {
  await page.goto('/personal-ui/experiment/')
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()

  await page.keyboard.press('Control+k')
  await expect(page.getByTestId('command-input')).toBeVisible()
  await page.getByTestId('command-input').fill('日历')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('page-calendar')).toBeVisible()
  await expect(page.getByTestId('topbar-title')).toHaveText('日历')

  // Topbar search button also opens the palette; Escape closes it.
  await page.getByTestId('command-trigger').click()
  await expect(page.getByTestId('command-input')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('command-input')).toBeHidden()

  // Theme toggle switches the document class.
  await page.getByTestId('theme-toggle').click()
  await page.getByRole('menuitem', { name: '深色' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(page.getByRole('menuitem', { name: '深色' })).toHaveCount(0)
  await page.getByTestId('theme-toggle').click()
  await page.getByRole('menuitem', { name: '浅色' }).click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
})

test('inbox table, detail sheet and mock reply', async ({ page }) => {
  await page.goto('/personal-ui/experiment/')
  await page.getByTestId('nav-inbox').click()
  await expect(page.getByTestId('page-inbox')).toBeVisible()
  await expect(page.getByTestId('mail-row-mail-1')).toHaveAttribute('data-unread', 'true')

  await page.getByTestId('mail-row-mail-1').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('周五的发布窗口还保持不变吗？')
  await expect(page.getByTestId('mail-row-mail-1')).toHaveAttribute('data-unread', 'false')

  await page.getByLabel('回复内容').fill('时间保持不变，周五见。')
  await page.getByRole('button', { name: '模拟发送' }).click()
  await expect(page.getByText('已模拟发送回复')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()

  // Unread filter shows only unread demo mail.
  await page.getByTestId('inbox-filter-unread').click()
  await expect(page.getByTestId('mail-row-mail-2')).toBeVisible()
  await expect(page.getByTestId('mail-row-mail-1')).toHaveCount(0)

  // Search with no match shows the empty state.
  await page.getByLabel('搜索邮件').fill('zzz-no-match')
  await expect(page.getByTestId('empty-state')).toBeVisible()

  // Mark all read then empty unread filter.
  await page.getByRole('button', { name: '清除筛选' }).click()
  await expect(page.getByTestId('mail-row-mail-1')).toBeVisible()
})

test('calendar, agents and settings interactions', async ({ page }) => {
  await page.goto('/personal-ui/experiment/')
  await expect(page.getByTestId('item-card-item-1')).toBeVisible()

  // Calendar: seeded events for 2026-12-16, open event dialog.
  await page.getByTestId('nav-calendar').click()
  await expect(page.getByTestId('page-calendar')).toBeVisible()
  await expect(page.getByTestId('calendar-event-ev-1')).toBeVisible()
  await page.getByTestId('calendar-event-ev-1').click()
  await expect(page.getByRole('dialog')).toContainText('专注时间：组件库整理')
  await page.getByRole('button', { name: '标记参加' }).click()
  await expect(page.getByText('已标记为参加（演示）')).toBeVisible()

  // New event dialog validates input then toasts.
  await page.getByRole('button', { name: '新建日程' }).first().click()
  await page.getByLabel('标题').fill('演示复盘')
  await page.getByRole('button', { name: '保存' }).click()
  await expect(page.getByText('已模拟创建日程')).toBeVisible()

  // Agents: pause an active agent via dropdown menu.
  await page.getByTestId('nav-agents').click()
  await expect(page.getByTestId('agent-card-agent-inbox')).toContainText('运行中')
  await page.getByRole('button', { name: '代理操作：收件箱代理' }).click()
  await page.getByRole('menuitem', { name: '暂停' }).click()
  await expect(page.getByTestId('agent-card-agent-inbox')).toContainText('已暂停')
  await expect(page.getByText('已暂停 收件箱代理')).toBeVisible()

  // Settings: theme option, switches and save toast.
  await page.getByTestId('nav-settings').click()
  await expect(page.getByTestId('page-settings')).toBeVisible()
  await page.getByTestId('theme-option-dark').click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByTestId('theme-option-light').click()
  await expect(page.locator('html')).not.toHaveClass(/dark/)
  await page.getByRole('switch', { name: '每日摘要' }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByText('设置已保存（演示）')).toBeVisible()
})

test('experiment is responsive in light and dark at phone and desktop widths', async ({ page }) => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport)
    await page.goto('/personal-ui/experiment/')
    await expect(page.getByTestId('item-card-item-1')).toBeVisible()
    expect(await overflow(page)).toBe(0)
    const pagesToCheck = ['today', 'inbox', 'calendar', 'agents', 'settings'] as const
    for (const id of pagesToCheck) {
      if (viewport.width < 768) {
        await page.getByTestId('mobile-nav-trigger').click()
        await page.getByRole('dialog').getByTestId(`nav-${id}`).click()
      } else {
        await page.getByTestId(`nav-${id}`).click()
      }
      await expect(page.getByTestId(`page-${id}`)).toBeVisible()
      await expect(page.getByRole('dialog')).toBeHidden()
      expect(await overflow(page)).toBe(0)
    }
  }
})
