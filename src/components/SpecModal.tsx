import { Modal } from './Modal'
import { PERSONAL_UI_LIBRARY_VERSION } from '../openui/library'

interface Props {
  spec: string
  onClose: () => void
}

export function SpecModal({ spec, onClose }: Props) {
  const lines = spec.split('\n').filter(Boolean).length
  const chars = spec.length

  return (
    <Modal
      title="OpenUI spec"
      subtitle="这是页面正在渲染的完整 OpenUI Lang 字符串（只读）。"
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
        <span>{PERSONAL_UI_LIBRARY_VERSION}</span>
        <span>
          {lines} 条语句 · {chars} 字符
        </span>
      </div>

      <p className="spec-note">
        页面上的每个 <code>Section</code>、<code>AttentionCard</code>、<code>Diff</code> 与{' '}
        <code>ActionButton</code> 都由这段 spec 定义；修改 spec 会直接改变页面。React
        外壳只负责加载数据、主题、模态框和 <code>onAction</code>。
      </p>

      <pre className="spec-pre" data-testid="openui-spec-text">
        {spec}
      </pre>
    </Modal>
  )
}
