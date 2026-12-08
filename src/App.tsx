import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { AttentionAction, AttentionFeed, AttentionItem, SectionId } from './types'
import { loadAttention } from './data/adapter'
import { SECTION_ORDER } from './registry'
import { Header } from './components/Header'
import { SectionBlock } from './components/SectionBlock'
import { DetailModal } from './components/DetailModal'
import { ConfirmWriteModal } from './components/ConfirmWriteModal'
import { actionKey } from './components/AttentionCard'
import { RefreshIcon } from './components/icons'

type ThemePref = 'light' | 'dark' | 'system'

const DONE_KEY = 'personal-ui-demo-done'
const REMIND_KEY = 'personal-ui-demo-reminders'
const THEME_KEY = 'personal-ui-theme'

function readStringSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return new Set()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((value): value is string => typeof value === 'string'))
  } catch {
    return new Set()
  }
}

function writeStringSet(key: string, value: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...value]))
  } catch {
    // Storage can be unavailable (private mode, blocked cookies). Demo state is optional.
  }
}

function readTheme(): ThemePref {
  try {
    const value = localStorage.getItem(THEME_KEY)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // ignore
  }
  return 'system'
}

function LoadingScreen() {
  return (
    <div className="app">
      <div className="app-bg" aria-hidden />
      <div className="loading-wrap" role="status" aria-live="polite">
        <div className="loading-brand">
          <span className="brand-mark" aria-hidden>
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">Personal UI</span>
        </div>
        <p className="loading-text">正在汇集今天的事项…</p>
        <div className="skeleton-stack" aria-hidden>
          <div className="skeleton skeleton-header" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
          <div className="skeleton skeleton-card" />
        </div>
      </div>
    </div>
  )
}

export default function App() {
  const [feed, setFeed] = useState<AttentionFeed | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())
  const [detail, setDetail] = useState<AttentionItem | null>(null)
  const [confirm, setConfirm] = useState<{ item: AttentionItem; action: AttentionAction } | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(() => readStringSet(DONE_KEY))
  const [reminded, setReminded] = useState<Set<string>>(() => readStringSet(REMIND_KEY))
  const [themePref, setThemePref] = useState<ThemePref>(readTheme)
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  const toastTimer = useRef<number | undefined>(undefined)

  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const refresh = useCallback(
    async (announce = false) => {
      setLoading(true)
      setError(null)
      try {
        const next = await loadAttention()
        setFeed(next)
        setNow(new Date())
        if (announce) showToast('已刷新 · 仍为演示数据')
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : '无法加载注意力列表')
      } finally {
        setLoading(false)
      }
    },
    [showToast],
  )

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Keep relative times fresh without refetching.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimer.current !== undefined) window.clearTimeout(toastTimer.current)
    }
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    query.addEventListener('change', handler)
    return () => query.removeEventListener('change', handler)
  }, [])

  const isDark = themePref === 'system' ? systemDark : themePref === 'dark'

  useEffect(() => {
    const root = document.documentElement
    if (themePref === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', themePref)
    try {
      localStorage.setItem(THEME_KEY, themePref)
    } catch {
      // ignore
    }
  }, [themePref])

  const itemsBySection = useMemo(() => {
    const map = new Map<SectionId, AttentionItem[]>()
    for (const section of SECTION_ORDER) map.set(section, [])
    for (const item of feed?.items ?? []) map.get(item.section)?.push(item)
    return map
  }, [feed])

  const handleRead = useCallback((item: AttentionItem, action: AttentionAction) => {
    if (action.href) {
      window.open(action.href, '_blank', 'noopener,noreferrer')
      return
    }
    setDetail(item)
  }, [])

  const handleWrite = useCallback((item: AttentionItem, action: AttentionAction) => {
    setDetail(null)
    setConfirm({ item, action })
  }, [])

  const handleRemind = useCallback(
    (item: AttentionItem, action: AttentionAction) => {
      const key = actionKey(item, action)
      setReminded((previous) => {
        const next = new Set(previous)
        next.add(key)
        writeStringSet(REMIND_KEY, next)
        return next
      })
      showToast('已设提醒（演示，仅保存在本机）')
    },
    [showToast],
  )

  const markSimulated = useCallback(
    (item: AttentionItem, action: AttentionAction) => {
      const key = actionKey(item, action)
      setDone((previous) => {
        const next = new Set(previous)
        next.add(key)
        writeStringSet(DONE_KEY, next)
        return next
      })
      showToast('已模拟执行 · 未发送任何真实请求')
    },
    [showToast],
  )

  if (!feed && loading) return <LoadingScreen />

  if (!feed && error) {
    return (
      <div className="app">
        <div className="app-bg" aria-hidden />
        <div className="error-wrap" role="alert">
          <h1>加载失败</h1>
          <p>{error}</p>
          <button type="button" className="btn btn-primary" onClick={() => void refresh()}>
            <RefreshIcon />
            重试
          </button>
          <p className="error-hint">
            提示：v0 只有演示数据可用。若设置了 <code>VITE_ATTENTION_MODE=live</code>，需要 A1 上的
            Personal OS 网关，公开演示不包含它。
          </p>
        </div>
      </div>
    )
  }

  if (!feed) return <LoadingScreen />

  const activeFeed = feed

  return (
    <div className="app">
      <div className="app-bg" aria-hidden />
      <a className="skip-link" href="#attention">
        跳到注意力列表
      </a>

      <Header
        feed={activeFeed}
        now={now}
        loading={loading}
        isDark={isDark}
        onRefresh={() => void refresh(true)}
        onToggleTheme={() => setThemePref(isDark ? 'light' : 'dark')}
      />

      <main className="main" id="attention">
        {SECTION_ORDER.map((section) => (
          <SectionBlock
            key={section}
            section={section}
            items={itemsBySection.get(section) ?? []}
            now={now}
            done={done}
            reminded={reminded}
            onRead={handleRead}
            onWrite={handleWrite}
            onRemind={handleRemind}
          />
        ))}
      </main>

      <footer className="app-footer">
        <p>
          <strong>演示模式</strong> · 全部为合成数据，不含真实姓名、邮箱、令牌或事项，也不会执行任何真实操作。
        </p>
        <p>Personal UI v0 · 读直接打开，写先展示完整 payload，钱与身份只给官方入口。</p>
      </footer>

      {detail ? (
        <DetailModal
          item={detail}
          now={now}
          done={done}
          reminded={reminded}
          onClose={() => setDetail(null)}
          onRead={handleRead}
          onWrite={handleWrite}
          onRemind={handleRemind}
        />
      ) : null}

      {confirm ? (
        <ConfirmWriteModal
          item={confirm.item}
          action={confirm.action}
          onClose={() => setConfirm(null)}
          onSimulated={() => markSimulated(confirm.item, confirm.action)}
        />
      ) : null}

      {toast ? (
        <div className="toast" role="status">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
