import type { ComponentType } from 'react'
import type { ActionKind, AttentionAction, AttentionItem } from '../types'
import { BellIcon, CheckIcon, ExternalIcon, PencilIcon } from './icons'

export interface ActionProps {
  item: AttentionItem
  action: AttentionAction
  done: boolean
  reminded: boolean
  onRead: (item: AttentionItem, action: AttentionAction) => void
  onWrite: (item: AttentionItem, action: AttentionAction) => void
  onRemind: (item: AttentionItem, action: AttentionAction) => void
}

function ReadAction({ item, action, onRead }: ActionProps) {
  if (action.href) {
    return (
      <a className="btn btn-read" href={action.href} target="_blank" rel="noopener noreferrer">
        {action.label}
        <ExternalIcon />
      </a>
    )
  }
  return (
    <button type="button" className="btn btn-read" onClick={() => onRead(item, action)}>
      {action.label}
    </button>
  )
}

function WriteAction({ item, action, done, onWrite }: ActionProps) {
  return (
    <button
      type="button"
      className="btn btn-write"
      onClick={() => onWrite(item, action)}
      disabled={done}
      aria-haspopup="dialog"
    >
      {done ? <CheckIcon /> : <PencilIcon />}
      {done ? '已模拟执行' : action.label}
    </button>
  )
}

/**
 * Protected actions are deliberately limited: open the official page yourself,
 * or set a local reminder. There is no execute button, ever.
 */
function ProtectedAction({ item, action, reminded, onRemind }: ActionProps) {
  return (
    <div className="protected-actions">
      {action.official_url ? (
        <a
          className="btn btn-protected"
          href={action.official_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalIcon />
          {action.label || '打开官方页面'}
        </a>
      ) : null}
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => onRemind(item, action)}
        disabled={reminded}
      >
        {reminded ? <CheckIcon /> : <BellIcon />}
        {reminded ? '已设提醒' : '设提醒'}
      </button>
    </div>
  )
}

/** Component registry: action kind -> renderer. */
export const ACTION_COMPONENTS: Record<ActionKind, ComponentType<ActionProps>> = {
  read: ReadAction,
  write: WriteAction,
  protected: ProtectedAction,
}
