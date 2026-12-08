import type { ReactNode } from 'react'

export interface DecisionSummaryProps {
  action: string
  target: string
  approve: string
  reject: string
  children?: ReactNode
}

/** Action / target rows plus approve-vs-reject consequences. */
export function DecisionSummary({ action, target, approve, reject }: DecisionSummaryProps) {
  return (
    <div className="decision-block">
      <div className="decision-row">
        <span>操作</span>
        <span>{action}</span>
      </div>
      <div className="decision-row">
        <span>对象</span>
        <span>{target}</span>
      </div>
      <div className="consequences">
        <div className="consequence consequence-approve">
          <span className="tag">批准</span>
          <p>{approve}</p>
        </div>
        <div className="consequence consequence-reject">
          <span className="tag">拒绝</span>
          <p>{reject}</p>
        </div>
      </div>
    </div>
  )
}

/** Verbatim diff / payload preview. */
export function DiffBlock({ title, code }: { title: string; code: string }) {
  return (
    <div className="diff-block">
      <p className="decision-label">{title}</p>
      <pre className="card-diff">{code}</pre>
    </div>
  )
}
