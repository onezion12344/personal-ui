import { useEffect, useRef, useState } from 'react'
import type { AttentionAction, AttentionItem } from '../types'
import { Modal } from './Modal'
import { CheckIcon } from './icons'

type Phase = 'confirm' | 'running' | 'done'

interface Props {
  item: AttentionItem
  action: AttentionAction
  onClose: () => void
  /** Called once, when the simulated execution finishes. */
  onSimulated: () => void
}

export function ConfirmWriteModal({ item, action, onClose, onSimulated }: Props) {
  const [phase, setPhase] = useState<Phase>('confirm')
  const timer = useRef<number | undefined>(undefined)
  const payload = action.confirm_payload ?? {}
  const payloadText = JSON.stringify(payload, null, 2)

  useEffect(() => {
    return () => {
      if (timer.current !== undefined) window.clearTimeout(timer.current)
    }
  }, [])

  function start() {
    setPhase('running')
    timer.current = window.setTimeout(() => {
      setPhase('done')
      onSimulated()
    }, 850)
  }

  const title = phase === 'done' ? '模拟执行完成' : '确认写操作'
  const subtitle = item.title

  return (
    <Modal
      title={title}
      subtitle={subtitle}
      onClose={phase === 'running' ? () => undefined : onClose}
      footer={
        phase === 'confirm' ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              取消
            </button>
            <button type="button" className="btn btn-primary" onClick={start}>
              确认并模拟执行
            </button>
          </>
        ) : phase === 'running' ? (
          <button type="button" className="btn btn-primary" disabled>
            正在模拟…
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onClose}>
            完成
          </button>
        )
      }
    >
      {phase === 'done' ? (
        <div className="write-done">
          <span className="done-mark" aria-hidden>
            <CheckIcon width={28} height={28} />
          </span>
          <p className="done-title">已在演示模式模拟成功</p>
          <p className="done-note">
            没有发送任何真实请求。真实模式下，下面的 payload 会交给负责的 bot，由它按自己的权限执行。
          </p>
          <pre className="payload payload-done">{payloadText}</pre>
        </div>
      ) : (
        <>
          {action.confirm_summary ? <p className="confirm-summary">{action.confirm_summary}</p> : null}

          <div className="demo-warning" role="note">
            <strong>演示模式</strong>
            <span>下面是将要发送的完整 payload；本页面不会发出任何真实请求。</span>
          </div>

          <p className="payload-label">将发送的完整内容（原样展示）</p>
          <pre className="payload">{payloadText}</pre>

          {phase === 'running' ? (
            <p className="running-line" role="status">
              <span className="spinner" aria-hidden /> 正在模拟执行…
            </p>
          ) : null}
        </>
      )}
    </Modal>
  )
}
