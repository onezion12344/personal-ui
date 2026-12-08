import type { AttentionAction, AttentionItem, SectionId } from '../types'
import { domainLabel, formatDeadline, formatRelative, IMPACT_LABEL, RISK_LABEL } from '../lib/format'
import type { FlowBuildContext } from './types'
import { actionContext, openUrl, q, toAssistant } from './specUtils'

/**
 * Flow 1 — "今天要处理什么".
 *
 * One possible triage layout (a board), authored by the flow, not by the shell.
 * The five groups below are this flow's choice; the generic primitive contract
 * has no Section/AttentionCard component.
 */

interface Group {
  section: SectionId
  label: string
  short: string
}

const GROUPS: Group[] = [
  { section: 'decide', label: '要你拍板', short: '拍板' },
  { section: 'today', label: '今天与本周', short: '今天' },
  { section: 'reply', label: '要你回', short: '回信' },
  { section: 'stuck', label: '卡住了', short: '卡住' },
  { section: 'protected', label: '钱与身份（受保护）', short: '受保护' },
]

const IMPACT_VARIANT: Record<string, string> = {
  high: 'danger',
  medium: 'warning',
  low: 'success',
}

const RISK_VARIANT: Record<string, string> = {
  low: 'neutral',
  medium: 'warning',
  high: 'danger',
}

function actionButton(
  lines: string[],
  ref: string,
  item: AttentionItem,
  action: AttentionAction,
): string[] {
  const actionId = `${item.id}::${action.id}`

  if (action.kind === 'read') {
    if (action.href) {
      lines.push(`${ref} = Button(${q(action.label)}, ${openUrl(action.href)}, "tertiary", "normal", "small")`)
    } else {
      lines.push(
        `${ref} = Button(${q(action.label)}, ${toAssistant(
          action.label,
          actionContext({
            kind: 'detail',
            title: item.title,
            body: item.detail ?? item.why_now,
          }),
        )}, "tertiary", "normal", "small")`,
      )
    }
    return [ref]
  }

  if (action.kind === 'write') {
    const isReject = /reject|拒绝/i.test(action.id) || action.label.includes('拒绝')
    const variant = isReject ? '"secondary", "destructive"' : '"primary", "normal"'
    lines.push(
      `${ref} = Button(${q(action.label)}, ${toAssistant(
        action.label,
        actionContext({
          kind: 'write',
          actionId,
          title: item.title,
          summary: action.confirm_summary,
          payloadJson: JSON.stringify(action.confirm_payload ?? {}),
        }),
      )}, ${variant}, "small")`,
    )
    return [ref]
  }

  // protected: official page + local reminder only. No write/execute path.
  const openRef = `${ref}_open`
  const remindRef = `${ref}_remind`
  if (action.official_url) {
    lines.push(
      `${openRef} = Button(${q(action.label || '打开官方页面')}, ${openUrl(
        action.official_url,
      )}, "secondary", "normal", "small")`,
    )
  }
  lines.push(
    `${remindRef} = Button("设提醒", ${toAssistant(
      '设提醒',
      actionContext({
        kind: 'remind',
        actionId: `${item.id}::remind`,
        title: item.title,
      }),
    )}, "tertiary", "normal", "small")`,
  )
  return action.official_url ? [openRef, remindRef] : [remindRef]
}

function emitItem(
  lines: string[],
  section: SectionId,
  index: number,
  item: AttentionItem,
  now: Date,
) {
  const key = `item_${section}_${index}`

  const badgeRefs: string[] = []
  const impactRef = `${key}_impact`
  lines.push(
    `${impactRef} = Tag(${q(IMPACT_LABEL[item.impact] ?? item.impact)}, null, "sm", ${q(
      IMPACT_VARIANT[item.impact] ?? 'neutral',
    )})`,
  )
  badgeRefs.push(impactRef)

  if (item.risk !== 'none') {
    const riskRef = `${key}_risk`
    lines.push(
      `${riskRef} = Tag(${q(RISK_LABEL[item.risk] ?? item.risk)}, null, "sm", ${q(
        RISK_VARIANT[item.risk] ?? 'neutral',
      )})`,
    )
    badgeRefs.push(riskRef)
  }

  const domainRef = `${key}_domain`
  lines.push(`${domainRef} = Tag(${q(domainLabel(item.domain))}, null, "sm", "neutral")`)
  badgeRefs.push(domainRef)

  const actionRefs: string[] = []
  item.actions.forEach((action, actionIndex) => {
    actionRefs.push(...actionButton(lines, `${key}_act_${actionIndex}`, item, action))
  })

  lines.push(`${key}_top = Stack([${badgeRefs.join(', ')}], "row", "xs")`)
  lines.push(`${key}_title = TextContent(${q(item.title)}, "small-heavy")`)
  lines.push(`${key}_why = TextContent(${q(item.why_now)}, "small")`)
  lines.push(
    `${key}_meta = TextContent(${q(
      `来源 ${item.source} · 截止 ${formatDeadline(item.deadline, now)} · 核实 ${formatRelative(
        item.last_verified,
        now,
      )}`,
    )}, "small")`,
  )
  lines.push(`${key}_actions = Buttons([${actionRefs.join(', ')}], "row")`)
  lines.push(
    `${key} = Card([${key}_top, ${key}_title, ${key}_why, ${key}_meta, ${key}_actions], "card", "column", "xs")`,
  )
}

export function buildTriageSpec({ feed, now }: FlowBuildContext): string {
  const lines: string[] = []
  const counts = GROUPS.map(
    (group) => feed.items.filter((item) => item.section === group.section).length,
  )
  const protectedCount =
    feed.items.filter((item) => item.section === 'protected').length

  lines.push(`root = Stack([hero, summary, board, note], "column", "l")`)
  lines.push(`hero = Stack([heroTitle, heroSub], "column", "xs")`)
  lines.push(`heroTitle = TextContent("今天要处理什么？", "large-heavy")`)
  lines.push(
    `heroSub = TextContent("OpenUI triage board · 五组只是这次 flow 的选择，不是固定页面。", "small")`,
  )
  lines.push(`summary = Card([summaryHead, summaryChart], "sunk", "column", "s")`)
  lines.push(
    `summaryHead = CardHeader("负载分布", ${q(
      `${feed.items.length} 件 · ${protectedCount} 件受保护`,
    )})`,
  )
  lines.push(
    `summaryChart = BarChart([${GROUPS.map((group) => q(group.short)).join(
      ', ',
    )}], [summarySeries], "grouped", "", "", 160)`,
  )
  lines.push(`summarySeries = Series("件数", [${counts.join(', ')}])`)
  lines.push(`board = Grid([${GROUPS.map((group) => `col_${group.section}`).join(', ')}], 260, "m")`)

  for (const group of GROUPS) {
    const items = feed.items.filter((item) => item.section === group.section)
    lines.push(`col_${group.section} = Card([head_${group.section}, list_${group.section}], "sunk", "column", "s")`)
    lines.push(
      `head_${group.section} = CardHeader(${q(group.label)}, ${q(`${items.length} 件`)})`,
    )
    if (items.length === 0) {
      lines.push(`list_${group.section} = TextContent("这一栏现在是空的。", "small")`)
    } else {
      lines.push(
        `list_${group.section} = Stack([${items
          .map((_, index) => `item_${group.section}_${index}`)
          .join(', ')}], "column", "s")`,
      )
      items.forEach((item, index) => emitItem(lines, group.section, index, item, now))
    }
  }

  lines.push(
    `note = Callout("info", "这只是其中一种输出", "同一个 generic primitive 集也可以生成单屏审批页或 thread + form 邮件页。切换 flow 看看。")`,
  )

  return `${lines.join('\n')}\n`
}
