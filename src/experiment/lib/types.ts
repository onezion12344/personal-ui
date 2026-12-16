export type PageId = 'today' | 'inbox' | 'calendar' | 'agents' | 'settings'

export const PAGE_TITLES: Record<PageId, string> = {
  today: '今天',
  inbox: '收件箱',
  calendar: '日历',
  agents: '代理',
  settings: '设置',
}
