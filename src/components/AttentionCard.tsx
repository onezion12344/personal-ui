import type { CSSProperties } from 'react'
import type { AttentionAction, AttentionItem } from '../types'
import { SECTION_META } from '../registry'
import { ACTION_COMPONENTS } from '../components/actions'
import { DecisionBlock } from './DecisionBlock'
import { formatDeadline, formatRelative, domainLabel, IMPACT_LABEL, RISK_LABEL, isOverdue } from '../lib/format'

interface Props {
  item: AttentionItem
  now: Date
  done: Set<string>
  reminded: Set<string>
  onRead: (item: AttentionItem, action: AttentionAction) => void
  onWrite: (item: AttentionItem, action: AttentionAction) => void
  onRemind: (item: AttentionItem, action: AttentionAction) => void
}

export function actionKey(item: AttentionItem, action: AttentionAction): string {
  return `${item.id}::${action.id}`
}

export function AttentionCard({ item, now, done, reminded, onRead, onWrite, onRemind }: Props) {
  const meta = SECTION_META[item.section]
  const overdue = isOverdue(item.deadline, now)
  const style = { '--accent': meta.accent } as CSSProperties

  return (
    <article className="card" style={style} aria-labelledby={`title-${item.id}`}>
      <div className="card-top">
        <span className="chip chip-domain">{domainLabel(item.domain)}</span>
        <span className="chip-group">
          <span className={`chip chip-impact-${item.impact}`}>{IMPACT_LABEL[item.impact] ?? item.impact}</span>
          {item.risk !== 'none' ? (
            <span className={`chip chip-risk-${item.risk}`}>{RISK_LABEL[item.risk] ?? item.risk}</span>
          ) : null}
        </span>
      </div>

      <h3 className="card-title" id={`title-${item.id}`}>
        {item.title}
      </h3>

      <p className="card-why">
        <span className="card-why-label">为什么现在</span>
        {item.why_now}
      </p>

      <DecisionBlock item={item} />

      <dl className="card-meta">
        <div className="meta-row">
          <dt>来源</dt>
          <dd>{item.source}</dd>
        </div>
        <div className="meta-row">
          <dt>截止</dt>
          <dd className={overdue ? 'deadline is-overdue' : 'deadline'}>
            {formatDeadline(item.deadline, now)}
          </dd>
        </div>
        <div className="meta-row">
          <dt>核实</dt>
          <dd title={item.last_verified}>{formatRelative(item.last_verified, now)}</dd>
        </div>
      </dl>

      <div className="actions">
        {item.actions.map((action) => {
          const Renderer = ACTION_COMPONENTS[action.kind]
          if (!Renderer) return null
          const key = actionKey(item, action)
          return (
            <Renderer
              key={action.id}
              item={item}
              action={action}
              done={done.has(key)}
              reminded={reminded.has(key)}
              onRead={onRead}
              onWrite={onWrite}
              onRemind={onRemind}
            />
          )
        })}
      </div>
    </article>
  )
}
