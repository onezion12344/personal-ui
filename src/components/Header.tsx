import type { AttentionFeed } from '../types'
import { formatHeaderDate, formatRelative } from '../lib/format'
import { MoonIcon, RefreshIcon, SunIcon } from './icons'

interface Props {
  feed: AttentionFeed
  now: Date
  loading: boolean
  isDark: boolean
  onRefresh: () => void
  onToggleTheme: () => void
  onOpenSpec: () => void
}

export function Header({
  feed,
  now,
  loading,
  isDark,
  onRefresh,
  onToggleTheme,
  onOpenSpec,
}: Props) {
  const count = feed.items.length
  const protectedCount = feed.items.filter((item) => item.section === 'protected').length

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">Personal UI</span>
        </div>

        <div className="header-controls">
          {feed.mode === 'demo' ? (
            <span className="demo-badge" title="演示数据，不含任何真实信息">
              <span className="demo-dot" aria-hidden />
              Demo data
            </span>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
            title={isDark ? '切换到浅色模式' : '切换到深色模式'}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
          <button
            type="button"
            className={loading ? 'icon-btn is-spinning' : 'icon-btn'}
            onClick={onRefresh}
            aria-label="刷新注意力列表"
            title="刷新"
            disabled={loading}
          >
            <RefreshIcon />
          </button>
        </div>
      </div>

      <p className="header-date">{formatHeaderDate(now)}</p>
      <h1 className="header-title">
        今天需要你处理的 <span className="header-count">{count}</span> 件事
      </h1>
      <p className="header-sub">
        Personal OS 每日注意力面板 · 更新于 {formatRelative(feed.generated_at, now)}
        {protectedCount > 0 ? ` · 其中 ${protectedCount} 件受保护` : ''}
        {' · '}
        <span className="openui-badge" title="由 @openuidev/react-lang Renderer 渲染">
          OpenUI
        </span>{' '}
        <button type="button" className="spec-link" onClick={onOpenSpec}>
          查看 spec
        </button>
      </p>
    </header>
  )
}
