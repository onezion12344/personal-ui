import type { ReactNode } from 'react'
import type { SectionId } from './types'
import { ACTION_COMPONENTS } from './components/actions'
import type { IconProps } from './components/icons'

export interface SectionMeta {
  id: SectionId
  label: string
  description: string
  accent: string
  /** Short glyph used next to the section title. */
  icon: (props: IconProps) => ReactNode
}

function DecideIcon(props: IconProps) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9.1 9a3 3 0 1 1 4.8 2.4c-.9.7-1.4 1.3-1.4 2.6" />
      <path d="M12 17h.01" />
    </svg>
  )
}

function TodayIcon(props: IconProps) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 11h18" />
      <path d="M8 15h3v3H8z" />
    </svg>
  )
}

function ReplyIcon(props: IconProps) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      <path d="M8 9h8M8 13h5" />
    </svg>
  )
}

function StuckIcon(props: IconProps) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  )
}

function ProtectedIcon(props: IconProps) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6l-8-3Z" />
      <path d="M9 12h6M12 9v6" />
    </svg>
  )
}

/** Section registry: the five attention sections, in display order. */
export const SECTION_META: Record<SectionId, SectionMeta> = {
  decide: {
    id: 'decide',
    label: '要你拍板',
    description: '等你做决定：提案、范围、阻塞项。',
    accent: '#6366f1',
    icon: DecideIcon,
  },
  today: {
    id: 'today',
    label: '今天与本周',
    description: '截止日期、日程与时间敏感事项。',
    accent: '#0ea5e9',
    icon: TodayIcon,
  },
  reply: {
    id: 'reply',
    label: '要你回',
    description: '等你回复的消息与线程。',
    accent: '#10b981',
    icon: ReplyIcon,
  },
  stuck: {
    id: 'stuck',
    label: '卡住了',
    description: '失败、停滞或需要人介入的工程与运维。',
    accent: '#f59e0b',
    icon: StuckIcon,
  },
  protected: {
    id: 'protected',
    label: '钱与身份（受保护）',
    description: '续费、支付与身份操作。只展示提醒与官方入口，绝不代执行。',
    accent: '#ef4444',
    icon: ProtectedIcon,
  },
}

export const SECTION_ORDER: SectionId[] = ['decide', 'today', 'reply', 'stuck', 'protected']

/** Action registry re-export, so one module is the renderer map. */
export { ACTION_COMPONENTS }
