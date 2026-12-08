import { actionContext, q, toAssistant } from './specUtils'

/**
 * Flow 2 — "审批这个部署".
 *
 * A single approval screen: one card, one verbatim diff, two actions. No board,
 * no form, no five-section dashboard. Same generic primitives as every flow.
 */

const APPROVE_PAYLOAD = {
  approval: 'demo-501',
  decision: 'approve',
  target: 'demo-app/demo',
  changes: { legacy_panel: false, max_items: 16 },
  expected_revision: 7,
}

const REJECT_PAYLOAD = {
  approval: 'demo-501',
  decision: 'reject',
  target: 'demo-app/demo',
  reason: '本周不调整演示配置',
  expected_revision: 7,
}

export function buildApprovalSpec(): string {
  const lines: string[] = []

  lines.push(`root = Stack([top, card, note], "column", "l", "center")`)
  lines.push(`top = Stack([title, sub, tags], "column", "xs", "center")`)
  lines.push(`title = TextContent("审批这个部署", "large-heavy")`)
  lines.push(`sub = TextContent("单屏审批 flow：一个决定、一个 diff、两个动作。", "small")`)
  lines.push(`tags = Stack([envTag, riskTag, revTag], "row", "xs", "center")`)
  lines.push(`envTag = Tag("production", null, "sm", "danger")`)
  lines.push(`riskTag = Tag("风险：中", null, "sm", "warning")`)
  lines.push(`revTag = Tag("demo-app@2026.12.08", null, "sm", "neutral")`)

  lines.push(`card = Card([cardHead, summary, why, diffLabel, diff, impactTable, actions], "card", "column", "m")`)
  lines.push(`cardHead = CardHeader("发布 4 个示例配置变更", "等待 owner 批准")`)
  lines.push(`summary = Stack([summaryAction, summaryTarget], "column", "xs")`)
  lines.push(`summaryAction = TextContent("操作：修改生产配置并发布", "small")`)
  lines.push(`summaryTarget = TextContent("对象：示例应用 demo-app · 演示环境", "small")`)
  lines.push(
    `why = Callout("warning", "为什么现在", "发布窗口今晚关闭；不处理就顺延到下周，演示环境继续使用旧配置。")`,
  )
  lines.push(`diffLabel = TextContent("变更预览（原样展示）", "small-heavy")`)
  lines.push(
    `diff = CodeBlock("diff", ${q(
      '- legacy_panel = true\n+ legacy_panel = false\n- max_items = 15\n+ max_items = 16',
    )})`,
  )
  lines.push(`impactTable = Table([impactCol0, impactCol1])`)
  lines.push(`impactCol0 = Col("影响", ["演示环境", "回滚", "预计耗时"])`)
  lines.push(`impactCol1 = Col("说明", ["仅演示", "下个窗口", "约 3 分钟"])`)
  lines.push(`actions = Buttons([approveBtn, rejectBtn], "row")`)

  lines.push(
    `approveBtn = Button("批准并部署", ${toAssistant(
      '批准并部署',
      actionContext({
        kind: 'write',
        actionId: 'approval:approve',
        title: '批准部署 demo-app@2026.12.08',
        summary: '批准后由负责的 bot 执行部署；演示模式不会真的执行。',
        payloadJson: JSON.stringify(APPROVE_PAYLOAD),
      }),
    )}, "primary", "normal", "medium")`,
  )
  lines.push(
    `rejectBtn = Button("拒绝并说明", ${toAssistant(
      '拒绝并说明',
      actionContext({
        kind: 'write',
        actionId: 'approval:reject',
        title: '拒绝部署 demo-app@2026.12.08',
        summary: '拒绝后保留现状，并把原因记录回审批项。',
        payloadJson: JSON.stringify(REJECT_PAYLOAD),
      }),
    )}, "secondary", "destructive", "medium")`,
  )

  lines.push(`note = TextContent("Demo：静态预生成 spec；live 版由 agent 按这个 flow 生成。", "small")`)

  return `${lines.join('\n')}\n`
}
