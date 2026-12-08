import type { AttentionAction, AttentionItem } from '../types'
import { Modal } from './Modal'
import { DecisionSummary, DiffBlock } from './decisionViews'
import { attentionActionKey } from '../lib/actions'
import { domainLabel, formatDeadline, formatRelative, IMPACT_LABEL, RISK_LABEL } from '../lib/format'
import { BellIcon, CheckIcon, ExternalIcon, PencilIcon } from './icons'

interface Props {
  item: AttentionItem
  now: Date
  done: Set<string>
  reminded: Set<string>
  onClose: () => void
  onRead: (item: AttentionItem, action: AttentionAction) => void
  onWrite: (item: AttentionItem, action: AttentionAction) => void
  onRemind: (actionId: string) => void
}

/**
 * Chrome around the OpenUI surface: a detail view opened by a `read` action.
 * The attention cards themselves are rendered from the OpenUI spec, not here.
 */
export function DetailModal({ item, now, done, reminded, onClose, onRead, onWrite, onRemind }: Props) {
  const remindKey = attentionActionKey(item.id, 'remind')

  return (
    <Modal title="事项详情" subtitle={item.title} onClose={onClose}>
      <div className="detail-chips">
        <span className="chip chip-domain">{domainLabel(item.domain)}</span>
        <span className={`chip chip-impact-${item.impact}`}>
          {IMPACT_LABEL[item.impact] ?? item.impact}
        </span>
        {item.risk !== 'none' ? (
          <span className={`chip chip-risk-${item.risk}`}>{RISK_LABEL[item.risk] ?? item.risk}</span>
        ) : null}
      </div>

      <p className="detail-why">
        <span className="card-why-label">为什么现在</span>
        {item.why_now}
      </p>

      {item.detail ? <p className="detail-text">{item.detail}</p> : null}

      {item.decision ? (
        <DecisionSummary
          action={item.decision.action}
          target={item.decision.target}
          approve={item.decision.consequences.approve}
          reject={item.decision.consequences.reject}
        />
      ) : null}

      {item.preview ? <DiffBlock title="变更预览（原样展示）" code={item.preview} /> : null}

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

      {item.section === 'protected' ? (
        <div className="actions detail-actions">
          {item.actions
            .filter((action) => action.official_url)
            .map((action) => (
              <a
                key={action.id}
                className="btn btn-protected"
                href={action.official_url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalIcon />
                {action.label || '打开官方页面'}
              </a>
            ))}
          <button
            type="button"
            className="btn btn-ghost"
            disabled={reminded.has(remindKey)}
            onClick={() => onRemind(remindKey)}
          >
            {reminded.has(remindKey) ? <CheckIcon /> : <BellIcon />}
            {reminded.has(remindKey) ? '已设提醒' : '设提醒'}
          </button>
        </div>
      ) : (
        <div className="actions detail-actions">
          {item.actions.map((action) => {
            const key = attentionActionKey(item.id, action.id)
            if (action.kind === 'write') {
              const isDone = done.has(key)
              return (
                <button
                  key={action.id}
                  type="button"
                  className="btn btn-write"
                  disabled={isDone}
                  onClick={() => onWrite(item, action)}
                >
                  {isDone ? <CheckIcon /> : <PencilIcon />}
                  {isDone ? '已模拟执行' : action.label}
                </button>
              )
            }
            return (
              <button
                key={action.id}
                type="button"
                className="btn btn-read"
                onClick={() => onRead(item, action)}
              >
                {action.label}
              </button>
            )
          })}
        </div>
      )}
    </Modal>
  )
}
