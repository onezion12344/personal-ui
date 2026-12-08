import type { AttentionAction, AttentionItem } from '../types'
import { ACTION_COMPONENTS } from './actions'
import { Modal } from './Modal'
import { DecisionBlock } from './DecisionBlock'
import { actionKey } from './AttentionCard'
import { domainLabel, formatDeadline, formatRelative, IMPACT_LABEL, RISK_LABEL } from '../lib/format'

interface Props {
  item: AttentionItem
  now: Date
  done: Set<string>
  reminded: Set<string>
  onClose: () => void
  onRead: (item: AttentionItem, action: AttentionAction) => void
  onWrite: (item: AttentionItem, action: AttentionAction) => void
  onRemind: (item: AttentionItem, action: AttentionAction) => void
}

export function DetailModal({ item, now, done, reminded, onClose, onRead, onWrite, onRemind }: Props) {
  return (
    <Modal title="事项详情" subtitle={item.title} onClose={onClose}>
      <div className="detail-chips">
        <span className="chip chip-domain">{domainLabel(item.domain)}</span>
        <span className={`chip chip-impact-${item.impact}`}>{IMPACT_LABEL[item.impact] ?? item.impact}</span>
        {item.risk !== 'none' ? (
          <span className={`chip chip-risk-${item.risk}`}>{RISK_LABEL[item.risk] ?? item.risk}</span>
        ) : null}
      </div>

      <p className="detail-why">
        <span className="card-why-label">为什么现在</span>
        {item.why_now}
      </p>

      {item.detail ? <p className="detail-text">{item.detail}</p> : null}

      <DecisionBlock item={item} />

      <dl className="detail-meta">
        <div>
          <dt>来源</dt>
          <dd>{item.source}</dd>
        </div>
        <div>
          <dt>截止</dt>
          <dd>{formatDeadline(item.deadline, now)}</dd>
        </div>
        <div>
          <dt>最后核实</dt>
          <dd>{formatRelative(item.last_verified, now)}</dd>
        </div>
        <div>
          <dt>事项 ID</dt>
          <dd className="mono">{item.id}</dd>
        </div>
      </dl>

      <div className="actions detail-actions">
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
    </Modal>
  )
}
