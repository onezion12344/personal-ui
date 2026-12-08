import type { AttentionAction, AttentionFeed, AttentionItem, SectionId } from '../types'
import { SECTION_META, SECTION_ORDER } from '../registry'
import { domainLabel, formatDeadline, formatRelative } from '../lib/format'
import { attentionActionKey } from '../lib/actions'

/**
 * Deterministic OpenUI Lang spec builder.
 *
 * The entire attention surface — five sections and all cards — is expressed as
 * OpenUI Lang and rendered by `<Renderer>` from `@openuidev/react-lang`.
 * The React shell never maps items to card JSX; it only supplies this string.
 *
 * Demo-only visuals (one Table, one BarChart) are keyed by synthetic item id so
 * the built-in OpenUI components are exercised in the real page.
 */

type DemoVisual =
  | { kind: 'chart'; labels: string[]; series: string; values: number[] }
  | { kind: 'table'; columns: { label: string; values: string[] }[] }

const DEMO_VISUALS: Record<string, DemoVisual> = {
  'demo:engineering:ci-9001': {
    kind: 'chart',
    labels: ['周一', '周二', '周三', '周四', '周五'],
    series: '失败次数',
    values: [0, 1, 1, 0, 1],
  },
  'demo:coo:monthly-report': {
    kind: 'table',
    columns: [
      { label: '部分', values: ['完成', '阻塞', '下月'] },
      { label: '状态', values: ['已填', '待补', '草稿'] },
    ],
  },
}

const q = (value: string): string => JSON.stringify(value)
const strArray = (values: string[]): string => `[${values.map(q).join(', ')}]`
const numArray = (values: number[]): string => `[${values.join(', ')}]`

interface EmitContext {
  lines: string[]
  now: Date
}

function emitAction(
  ctx: EmitContext,
  cardKey: string,
  index: number,
  item: AttentionItem,
  action: AttentionAction,
): string {
  const ref = `${cardKey}_act_${index}`
  const actionId = attentionActionKey(item.id, action.id)

  if (action.kind === 'read') {
    ctx.lines.push(
      action.href
        ? `${ref} = ActionButton(${q(action.label)}, ${q(actionId)}, "read-link", ${q(action.href)})`
        : `${ref} = ActionButton(${q(action.label)}, ${q(actionId)}, "read")`,
    )
    return ref
  }

  if (action.kind === 'write') {
    ctx.lines.push(`${ref} = ActionButton(${q(action.label)}, ${q(actionId)}, "write")`)
    return ref
  }

  // protected: official page only, never an execute/confirm button
  if (action.official_url) {
    ctx.lines.push(
      `${ref} = ActionButton(${q(action.label || '打开官方页面')}, ${q(actionId)}, "protected-open", ${q(action.official_url)})`,
    )
    return ref
  }

  // A protected item without an official URL still gets no execute path.
  ctx.lines.push(`${ref} = ActionButton(${q(action.label)}, ${q(actionId)}, "read")`)
  return ref
}

function emitBody(ctx: EmitContext, cardKey: string, item: AttentionItem): string[] {
  const body: string[] = []

  if (item.decision) {
    const ref = `${cardKey}_decision`
    ctx.lines.push(
      `${ref} = DecisionBlock(${q(item.decision.action)}, ${q(item.decision.target)}, ${q(
        item.decision.consequences.approve,
      )}, ${q(item.decision.consequences.reject)})`,
    )
    body.push(ref)
  }

  if (item.preview) {
    const ref = `${cardKey}_diff`
    ctx.lines.push(`${ref} = Diff(${q('变更预览（原样展示）')}, ${q(item.preview)})`)
    body.push(ref)
  }

  const visual = DEMO_VISUALS[item.id]
  if (visual?.kind === 'chart') {
    const seriesRef = `${cardKey}_series`
    const chartRef = `${cardKey}_chart`
    ctx.lines.push(`${seriesRef} = Series(${q(visual.series)}, ${numArray(visual.values)})`)
    ctx.lines.push(
      `${chartRef} = BarChart(${strArray(visual.labels)}, [${seriesRef}], "grouped")`,
    )
    body.push(chartRef)
  }
  if (visual?.kind === 'table') {
    const colRefs = visual.columns.map((column, index) => {
      const ref = `${cardKey}_col_${index}`
      ctx.lines.push(`${ref} = Col(${q(column.label)}, ${strArray(column.values)})`)
      return ref
    })
    const tableRef = `${cardKey}_table`
    ctx.lines.push(`${tableRef} = Table([${colRefs.join(', ')}])`)
    body.push(tableRef)
  }

  return body
}

function emitCard(ctx: EmitContext, section: SectionId, index: number, item: AttentionItem) {
  const key = `card_${section}_${index}`
  const badgeRefs: string[] = []

  const impactRef = `${key}_impact`
  ctx.lines.push(`${impactRef} = ImpactBadge(${q(item.impact)})`)
  badgeRefs.push(impactRef)

  if (item.risk !== 'none') {
    const riskRef = `${key}_risk`
    ctx.lines.push(`${riskRef} = RiskBadge(${q(item.risk)})`)
    badgeRefs.push(riskRef)
  }

  const bodyRefs = emitBody(ctx, key, item)
  const actionRefs = item.actions.map((action, actionIndex) =>
    emitAction(ctx, key, actionIndex, item, action),
  )

  if (item.section === 'protected') {
    const remindRef = `${key}_remind`
    ctx.lines.push(
      `${remindRef} = ActionButton(${q('设提醒')}, ${q(
        attentionActionKey(item.id, 'remind'),
      )}, "protected-remind")`,
    )
    actionRefs.push(remindRef)
  }

  ctx.lines.push(
    `${key} = AttentionCard(${q(item.title)}, ${q(domainLabel(item.domain))}, ${q(
      item.why_now,
    )}, ${q(item.source)}, ${q(formatDeadline(item.deadline, ctx.now))}, ${q(
      formatRelative(item.last_verified, ctx.now),
    )}, [${badgeRefs.join(', ')}], [${bodyRefs.join(', ')}], [${actionRefs.join(', ')}], ${q(
      item.id,
    )})`,
  )
}

export function buildSpec(feed: AttentionFeed, now: Date): string {
  const ctx: EmitContext = { lines: [], now }

  ctx.lines.push(
    `root = Stack([${SECTION_ORDER.map((section) => `section_${section}`).join(
      ', ',
    )}], "column", "none")`,
  )

  for (const section of SECTION_ORDER) {
    const items = feed.items.filter((item) => item.section === section)
    const cardRefs = items.map((_, index) => `card_${section}_${index}`)
    const meta = SECTION_META[section]
    ctx.lines.push(
      `section_${section} = Section(${q(section)}, ${q(meta.label)}, ${q(
        meta.description,
      )}, ${q(meta.accent)}, ${items.length}, [${cardRefs.join(', ')}])`,
    )
  }

  for (const section of SECTION_ORDER) {
    const items = feed.items.filter((item) => item.section === section)
    items.forEach((item, index) => emitCard(ctx, section, index, item))
  }

  return `${ctx.lines.join('\n')}\n`
}
