import type { CSSProperties } from 'react'
import type { AttentionAction, AttentionItem, SectionId } from '../types'
import { SECTION_META } from '../registry'
import { AttentionCard } from './AttentionCard'

interface Props {
  section: SectionId
  items: AttentionItem[]
  now: Date
  done: Set<string>
  reminded: Set<string>
  onRead: (item: AttentionItem, action: AttentionAction) => void
  onWrite: (item: AttentionItem, action: AttentionAction) => void
  onRemind: (item: AttentionItem, action: AttentionAction) => void
}

export function SectionBlock({ section, items, now, done, reminded, onRead, onWrite, onRemind }: Props) {
  const meta = SECTION_META[section]
  const Icon = meta.icon
  const style = { '--accent': meta.accent } as CSSProperties

  return (
    <section
      className="section"
      style={style}
      data-section={section}
      aria-labelledby={`section-${section}`}
    >
      <div className="section-head">
        <span className="section-icon" aria-hidden>
          <Icon width={20} height={20} />
        </span>
        <div className="section-heading">
          <h2 id={`section-${section}`}>
            {meta.label}
            <span className="section-count">{items.length}</span>
          </h2>
          <p>{meta.description}</p>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="card-list">
          {items.map((item) => (
            <AttentionCard
              key={item.id}
              item={item}
              now={now}
              done={done}
              reminded={reminded}
              onRead={onRead}
              onWrite={onWrite}
              onRemind={onRemind}
            />
          ))}
        </div>
      ) : (
        <p className="section-empty">这一栏现在是空的。</p>
      )}
    </section>
  )
}
