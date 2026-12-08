import { Modal } from './Modal'
import {
  GENERIC_LIBRARY_VERSION,
  GENERIC_PRIMITIVES,
} from '../openui/genericLibrary'

interface Props {
  spec: string
  flowLabel: string
  onClose: () => void
}

export function SpecModal({ spec, flowLabel, onClose }: Props) {
  const lines = spec.split('\n').filter(Boolean).length
  const chars = spec.length

  return (
    <Modal
      title="OpenUI spec"
      subtitle={`当前 flow：${flowLabel} · 只读`}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          关闭
        </button>
      }
    >
      <div className="spec-meta">
        <span>
          <strong>@openuidev/react-lang@1.3.0</strong> · Renderer
        </span>
        <span>{GENERIC_LIBRARY_VERSION}</span>
        <span>
          {lines} 条语句 · {chars} 字符
        </span>
      </div>

      <p className="spec-note">
        页面结构完全由这段 spec 决定；切换 flow 会得到不同的树。React 外壳只负责 flow
        选择、spec 加载、<code>onAction</code>、模态框与主题。
      </p>

      <p className="spec-note spec-note-primitives">
        固定层只有 generic primitive 契约，没有 <code>AttentionCard</code>、<code>Section</code>、
        <code>DecisionBlock</code> 之类的领域组件：
      </p>
      <div className="primitive-chips">
        {GENERIC_PRIMITIVES.map((primitive) => (
          <span key={primitive} className="primitive-chip">
            {primitive}
          </span>
        ))}
      </div>

      <pre className="spec-pre" data-testid="openui-spec-text">
        {spec}
      </pre>
    </Modal>
  )
}
