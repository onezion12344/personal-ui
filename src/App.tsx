import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Renderer } from '@openuidev/react-lang'
import type { ActionEvent } from '@openuidev/react-lang'
import { ThemeProvider, createTheme } from '@openuidev/react-ui'
import type { AttentionFeed, FeedMode } from './types'
import {
  GatewayTokenError,
  clearGatewayToken,
  configuredMode,
  loadAttention,
  saveGatewayToken,
} from './data/adapter'
import { DEFAULT_FLOW_ID, FLOWS, flowById, matchFlow } from './flows'
import type { FlowActionContext, FlowId } from './flows/types'
import {
  GENERIC_LIBRARY_VERSION,
  GENERIC_PRIMITIVES,
  genericUiLibrary,
} from './openui/genericLibrary'
import { FlowPicker } from './components/FlowPicker'
import { ConfirmWriteModal } from './components/ConfirmWriteModal'
import { InfoModal } from './components/InfoModal'
import { SpecModal } from './components/SpecModal'

type ThemePref = 'light' | 'dark' | 'system'

const THEME_KEY = 'personal-ui-theme'

const LIGHT_THEME = createTheme({
  interactiveAccentDefault: '#4f46e5',
  interactiveAccentHover: '#4338ca',
  interactiveAccentPressed: '#3730a3',
})

const DARK_THEME = createTheme({
  interactiveAccentDefault: '#818cf8',
  interactiveAccentHover: '#a5b4fc',
  interactiveAccentPressed: '#c7d2fe',
})

function readTheme(): ThemePref {
  try {
    const value = localStorage.getItem(THEME_KEY)
    if (value === 'light' || value === 'dark') return value
  } catch {
    // ignore
  }
  return 'system'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

/** Form state arrives from OpenUI as { fieldName: { value, componentType } }. */
function normalizeForm(raw: unknown): Record<string, unknown> | null {
  if (!isRecord(raw)) return null
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    out[key] = isRecord(value) && 'value' in value ? value.value : value
  }
  return out
}

/** Combine the spec's payload template with the actual submitted form state. */
function buildPayload(context: FlowActionContext, event: ActionEvent): unknown {
  let payload: unknown = {}
  if (context.kind === 'write' && context.payloadJson) {
    try {
      payload = JSON.parse(context.payloadJson)
    } catch {
      payload = { raw: context.payloadJson }
    }
  }

  if (context.kind === 'write' && event.formState) {
    const formName = context.formName ?? event.formName
    const raw = formName
      ? (event.formState as Record<string, unknown>)[formName]
      : event.formState
    const form = normalizeForm(raw)
    if (form && Object.keys(form).length > 0) {
      payload = { ...(isRecord(payload) ? payload : { value: payload }), form }
    }
  }

  return payload
}

interface VerificationApi {
  getSpec: () => string
  renderSpec: (next: string) => void
  resetSpec: () => void
  flow: FlowId
  flows: FlowId[]
  primitives: string[]
  library: string
  renderer: string
}

declare global {
  interface Window {
    __PERSONAL_UI__?: VerificationApi
  }
}

function LoadingScreen({ mode }: { mode: FeedMode }) {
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
          <span className="brand-sub">Appless</span>
        </div>
        <p className="loading-text">
          {mode === 'live' ? '正在从 A1 gateway 读取 Engineering 数据…' : '正在准备 demo flows…'}
        </p>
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

/**
 * The live build ships with no token. The owner pastes the A1 gateway token
 * once per browser; it stays in localStorage and never enters the bundle.
 */
function TokenGate({ error, onSubmit }: { error: string | null; onSubmit: (token: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <div className="app">
      <div className="app-bg" aria-hidden />
      <div className="error-wrap token-gate" role="status">
        <h1>需要访问令牌</h1>
        <p>
          这是 Tailscale 内网的<strong>实时只读</strong>页面。粘贴 A1 gateway 的访问令牌后，会加载
          Engineering 的真实 Orca items 与 worker/CI 状态。
        </p>
        <form
          className="token-form"
          onSubmit={(event) => {
            event.preventDefault()
            const token = value.trim()
            if (token) onSubmit(token)
          }}
        >
          <label className="sr-only" htmlFor="gateway-token">
            访问令牌
          </label>
          <input
            id="gateway-token"
            className="flow-input"
            type="password"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="粘贴 gateway token"
            autoComplete="off"
            spellCheck={false}
            data-testid="gateway-token-input"
          />
          <button type="submit" className="btn btn-primary" disabled={!value.trim()}>
            连接
          </button>
        </form>
        <p className="error-hint">
          令牌只保存在本机浏览器；不会写入构建产物或仓库。在 A1 上查看：
          <code>cat ~/.config/personal-ui/gateway-token</code>
        </p>
        {error ? <p className="error-hint">{error}</p> : null}
      </div>
    </div>
  )
}

export default function App() {
  const [mode, setMode] = useState<FeedMode>(configuredMode)
  const [feed, setFeed] = useState<AttentionFeed | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tokenRequired, setTokenRequired] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)
  const [now, setNow] = useState(() => new Date())

  const [flowId, setFlowId] = useState<FlowId>(DEFAULT_FLOW_ID)
  const [task, setTask] = useState(FLOWS[0].exampleTask)
  const [specOverride, setSpecOverride] = useState<string | null>(null)
  const [specOpen, setSpecOpen] = useState(false)
  const [renderErrors, setRenderErrors] = useState<string[]>([])

  const [detail, setDetail] = useState<{ title: string; body: string } | null>(null)
  const [confirm, setConfirm] = useState<{
    title: string
    summary?: string
    payload: unknown
  } | null>(null)
  const [toast, setToast] = useState<string | null>(null)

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

  const loadFeed = useCallback(
    async (nextMode: FeedMode = mode) => {
      setLoading(true)
      setError(null)
      setTokenRequired(false)
      try {
        const next = await loadAttention(nextMode)
        setFeed(next)
        setNow(new Date())
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : '无法加载数据'
        setError(message)
        if (cause instanceof GatewayTokenError) {
          setTokenRequired(true)
          setTokenError(message)
        }
      } finally {
        setLoading(false)
      }
    },
    [mode],
  )

  const submitToken = useCallback(
    (token: string) => {
      saveGatewayToken(token)
      setMode('live')
      setTokenError(null)
      setTokenRequired(false)
      void loadFeed('live')
    },
    [loadFeed],
  )

  const useDemoFallback = useCallback(() => {
    clearGatewayToken()
    setFeed(null)
    setTokenRequired(false)
    setTokenError(null)
    setError(null)
    setMode('demo')
  }, [])

  useEffect(() => {
    void loadFeed(mode)
  }, [loadFeed, mode])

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

  const flow = flowById(flowId)

  const generatedSpec = useMemo(
    () => (feed ? flow.buildSpec({ feed, now }) : ''),
    [flow, feed, now],
  )
  const renderedSpec = specOverride ?? generatedSpec

  const selectFlow = useCallback((id: FlowId) => {
    const next = flowById(id)
    setFlowId(id)
    setTask(next.exampleTask)
    setSpecOverride(null)
    setDetail(null)
    setConfirm(null)
  }, [])

  const submitTask = useCallback(() => {
    const value = task.trim()
    if (!value) {
      showToast('先描述一件要处理的事')
      return
    }
    const matched = matchFlow(value)
    if (matched) {
      selectFlow(matched.id)
      showToast(`已切换到：${matched.label}`)
      return
    }
    showToast('静态 demo 只有三个预生成 flow；live 版会按需生成 spec')
  }, [task, selectFlow, showToast])

  /** The generic action sink: every flow's buttons land here. */
  const handleAction = useCallback(
    (event: ActionEvent) => {
      if (event.type === 'open_url' && typeof event.params.url === 'string') {
        window.open(event.params.url, '_blank', 'noopener,noreferrer')
        return
      }

      const context = event.params.context
      if (!isRecord(context) || typeof context.kind !== 'string') return

      if (context.kind === 'write') {
        setConfirm({
          title: typeof context.title === 'string' ? context.title : '写操作',
          summary: typeof context.summary === 'string' ? context.summary : undefined,
          payload: buildPayload(context as unknown as FlowActionContext, event),
        })
        return
      }

      if (context.kind === 'detail') {
        setDetail({
          title: typeof context.title === 'string' ? context.title : '详情',
          body: typeof context.body === 'string' ? context.body : '',
        })
        return
      }

      if (context.kind === 'remind') {
        showToast(`已设提醒（演示）：${typeof context.title === 'string' ? context.title : ''}`)
        return
      }

      if (context.kind === 'protected-open' && typeof context.url === 'string') {
        window.open(context.url, '_blank', 'noopener,noreferrer')
      }
    },
    [showToast],
  )

  useEffect(() => {
    window.__PERSONAL_UI__ = {
      getSpec: () => renderedSpec,
      renderSpec: (next: string) => setSpecOverride(next),
      resetSpec: () => setSpecOverride(null),
      flow: flow.id,
      flows: FLOWS.map((definition) => definition.id),
      primitives: [...GENERIC_PRIMITIVES],
      library: GENERIC_LIBRARY_VERSION,
      renderer: '@openuidev/react-lang@1.3.0',
    }
    return () => {
      delete window.__PERSONAL_UI__
    }
  }, [renderedSpec, flow.id])

  if (!feed && tokenRequired && !loading) {
    return <TokenGate error={tokenError ?? error} onSubmit={submitToken} />
  }

  if (!feed && loading) return <LoadingScreen mode={mode} />

  if (!feed && error) {
    const liveError = mode === 'live'
    return (
      <div className="app">
        <div className="app-bg" aria-hidden />
        <div className="error-wrap" role="alert">
          <h1>{liveError ? 'A1 gateway 连接失败' : '加载失败'}</h1>
          <p>{error}</p>
          <div className="error-actions">
            <button type="button" className="btn btn-primary" onClick={() => void loadFeed(mode)}>
              重试
            </button>
            {liveError ? (
              <>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    clearGatewayToken()
                    setTokenRequired(true)
                    setTokenError(null)
                  }}
                >
                  更新令牌
                </button>
                <button type="button" className="btn" onClick={useDemoFallback}>
                  改用演示数据
                </button>
              </>
            ) : null}
          </div>
          <p className="error-hint">
            {liveError
              ? '实时页面只读；静态 demo 仍可在 GitHub Pages 使用，这里的数据不会影响它。'
              : '静态 demo 只提供预生成的 flow；live 版会由 agent 生成 spec。'}
          </p>
        </div>
      </div>
    )
  }

  if (!feed) return <LoadingScreen mode={mode} />

  return (
    <ThemeProvider
      mode={isDark ? 'dark' : 'light'}
      lightTheme={LIGHT_THEME}
      darkTheme={DARK_THEME}
    >
      <div className="app">
        <div className="app-bg" aria-hidden />
        <a className="skip-link" href="#flow-output">
          跳到 flow 输出
        </a>

        <FlowPicker
          flows={FLOWS}
          current={flow}
          task={task}
          mode={feed.mode}
          itemCount={feed.items.length}
          protectedCount={feed.items.filter((item) => item.section === 'protected').length}
          isDark={isDark}
          onTaskChange={setTask}
          onSubmit={submitTask}
          onSelect={selectFlow}
          onToggleTheme={() => setThemePref(isDark ? 'light' : 'dark')}
          onOpenSpec={() => setSpecOpen(true)}
        />

        <main className="main" id="flow-output">
          <div
            className="openui-root"
            data-testid="openui-renderer"
            data-openui-renderer="1"
            data-openui-library={GENERIC_LIBRARY_VERSION}
            data-openui-errors={renderErrors.length}
            data-flow={flow.id}
            data-feed-mode={feed.mode}
            data-feed-items={feed.items.length}
          >
            {renderErrors.length > 0 ? (
              <div className="render-error" role="alert">
                <strong>OpenUI spec 渲染告警</strong>
                <span>{renderErrors.slice(0, 3).join(' · ')}</span>
              </div>
            ) : null}

            <Renderer
              key={flow.id}
              response={renderedSpec}
              library={genericUiLibrary}
              isStreaming={false}
              onAction={handleAction}
              initialState={flow.initialState}
              onError={(errors) =>
                setRenderErrors(errors.map((error) => error.message ?? String(error)))
              }
            />
          </div>
        </main>

        <footer className="app-footer">
          {feed.mode === 'live' ? (
            <>
              <p>
                <strong>Live · 只读</strong> · Engineering 的真实 Orca items 与 worker/CI
                状态；来自 A1 gateway（Tailscale 内网）。
              </p>
              <p>
                不执行任何写操作 · 数据只读 ·{' '}
                <button type="button" className="footer-link" onClick={() => setSpecOpen(true)}>
                  查看 spec
                </button>
              </p>
            </>
          ) : (
            <>
              <p>
                <strong>Appless demo</strong> · 只有 generic primitives；页面结构由当前 flow
                的 OpenUI spec 生成。
              </p>
              <p>
                静态预生成 spec · 无后端 / 无真实操作 ·{' '}
                <button type="button" className="footer-link" onClick={() => setSpecOpen(true)}>
                  查看 spec
                </button>
              </p>
            </>
          )}
        </footer>

        {detail ? (
          <InfoModal title={detail.title} body={detail.body} onClose={() => setDetail(null)} />
        ) : null}

        {confirm ? (
          <ConfirmWriteModal
            title={confirm.title}
            summary={confirm.summary}
            payload={confirm.payload}
            onClose={() => setConfirm(null)}
            onSimulated={() => showToast('已模拟执行 · 未发送任何真实请求')}
          />
        ) : null}

        {specOpen ? (
          <SpecModal
            spec={renderedSpec}
            flowLabel={flow.label}
            onClose={() => setSpecOpen(false)}
          />
        ) : null}

        {toast ? (
          <div className="toast" role="status">
            {toast}
          </div>
        ) : null}
      </div>
    </ThemeProvider>
  )
}
