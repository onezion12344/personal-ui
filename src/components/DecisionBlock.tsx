import type { AttentionItem } from '../types'

/** Approval context: action, target, verbatim diff, and both outcomes. */
export function DecisionBlock({ item }: { item: AttentionItem }) {
  const decision = item.decision
  if (!decision) return null

  return (
    <div className="decision-block">
      <div className="decision-row">
        <span>操作</span>
        <span>{decision.action}</span>
      </div>
      <div className="decision-row">
        <span>对象</span>
        <span>{decision.target}</span>
      </div>

      {item.preview ? (
        <>
          <p className="decision-label">变更预览（原样展示）</p>
          <pre className="card-diff">{item.preview}</pre>
        </>
      ) : null}

      <div className="consequences">
        <div className="consequence consequence-approve">
          <span className="tag">批准</span>
          <p>{decision.consequences.approve}</p>
        </div>
        <div className="consequence consequence-reject">
          <span className="tag">拒绝</span>
          <p>{decision.consequences.reject}</p>
        </div>
      </div>
    </div>
  )
}
