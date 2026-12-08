import { Modal } from './Modal'

interface Props {
  title: string
  body: string
  onClose: () => void
}

/** Generic read/detail modal; content comes from the spec's action context. */
export function InfoModal({ title, body, onClose }: Props) {
  return (
    <Modal
      title="详情"
      subtitle={title}
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          关闭
        </button>
      }
    >
      <p className="detail-text detail-body">{body}</p>
    </Modal>
  )
}
