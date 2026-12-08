const TZ = 'Asia/Shanghai'

const dateFull = new Intl.DateTimeFormat('zh-CN', {
  timeZone: TZ,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  weekday: 'long',
})

const dayKey = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const monthDay = new Intl.DateTimeFormat('zh-CN', {
  timeZone: TZ,
  month: 'long',
  day: 'numeric',
})

const weekday = new Intl.DateTimeFormat('zh-CN', {
  timeZone: TZ,
  weekday: 'short',
})

const clock = new Intl.DateTimeFormat('zh-CN', {
  timeZone: TZ,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null
  const t = Date.parse(iso)
  return Number.isFinite(t) ? new Date(t) : null
}

export function formatHeaderDate(now: Date): string {
  return dateFull.format(now)
}

export function formatClock(iso: string): string {
  const d = parse(iso)
  return d ? clock.format(d) : ''
}

export function formatDeadline(iso: string | null | undefined, now: Date): string {
  const d = parse(iso)
  if (!d) return '无硬性截止'

  const diffMs = d.getTime() - now.getTime()
  const abs = Math.abs(diffMs)
  const minutes = Math.round(abs / 60_000)
  const hours = Math.round(abs / 3_600_000)
  const days = Math.round(abs / 86_400_000)

  if (diffMs < 0) {
    if (minutes < 60) return `已逾期 ${minutes} 分钟`
    if (hours < 24) return `已逾期 ${hours} 小时`
    return `已逾期 ${days} 天`
  }

  const nowKey = dayKey.format(now)
  const thenKey = dayKey.format(d)
  const time = clock.format(d)

  if (nowKey === thenKey) return `今天 ${time}`

  const tomorrow = new Date(now.getTime() + 86_400_000)
  if (thenKey === dayKey.format(tomorrow)) return `明天 ${time}`

  const inDays = Math.round((d.getTime() - now.getTime()) / 86_400_000)
  if (inDays > 0 && inDays <= 6) return `${weekday.format(d)} ${time}`

  return `${monthDay.format(d)} ${time}`
}

export function formatRelative(iso: string, now: Date): string {
  const d = parse(iso)
  if (!d) return '未知'
  const diff = now.getTime() - d.getTime()
  if (diff < 0) return `刚刚`
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return '刚刚'
  if (minutes < 60) return `${minutes} 分钟前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小时前`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} 天前`
  return monthDay.format(d)
}

export function isOverdue(iso: string | null | undefined, now: Date): boolean {
  const d = parse(iso)
  return d ? d.getTime() < now.getTime() : false
}

export const IMPACT_LABEL: Record<string, string> = {
  high: '高影响',
  medium: '中影响',
  low: '低影响',
}

export const RISK_LABEL: Record<string, string> = {
  none: '风险：无',
  low: '风险：低',
  medium: '风险：中',
  high: '风险：高',
}

export const DOMAIN_LABEL: Record<string, string> = {
  coo: 'COO',
  engineering: '工程',
  calendar: '日历',
  mail: '邮件',
  community: '社区',
  ops: '运维',
  finance: '财务',
  academics: '学业',
  identity: '身份',
}

export function domainLabel(domain: string): string {
  return DOMAIN_LABEL[domain] ?? domain
}
