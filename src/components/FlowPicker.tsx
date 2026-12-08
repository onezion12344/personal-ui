import type { FeedMode } from '../types'
import type { FlowDefinition } from '../flows/types'
import { MoonIcon, SunIcon } from './icons'

interface Props {
  flows: FlowDefinition[]
  current: FlowDefinition
  task: string
  mode: FeedMode
  itemCount: number
  protectedCount: number
  isDark: boolean
  onTaskChange: (value: string) => void
  onSubmit: () => void
  onSelect: (id: FlowDefinition['id']) => void
  onToggleTheme: () => void
  onOpenSpec: () => void
}

/**
 * Shell chrome only: the task input / flow picker, theme, and the spec control.
 * It deliberately renders no page title, count or dashboard structure — those
 * come from the current flow's OpenUI spec.
 */
export function FlowPicker({
  flows,
  current,
  task,
  mode,
  itemCount,
  protectedCount,
  isDark,
  onTaskChange,
  onSubmit,
  onSelect,
  onToggleTheme,
  onOpenSpec,
}: Props) {
  return (
    <header className="app-header flow-header" data-testid="flow-picker">
      <div className="header-top">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">Personal UI</span>
          <span className="brand-sub">Appless</span>
        </div>

        <div className="header-controls">
          {mode === 'live' ? (
            <span className="live-badge" title="来自 A1 gateway 的只读实时数据">
              <span className="live-dot" aria-hidden />
              Live · 只读
            </span>
          ) : (
            <span className="demo-badge" title="演示数据，不含任何真实信息">
              <span className="demo-dot" aria-hidden />
              Demo data
            </span>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
            title={isDark ? '切换到浅色模式' : '切换到深色模式'}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>

      <form
        className="flow-form"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <label className="sr-only" htmlFor="flow-task">
          任务描述
        </label>
        <input
          id="flow-task"
          className="flow-input"
          value={task}
          onChange={(event) => onTaskChange(event.target.value)}
          placeholder="描述你要处理的事，或选择下面的 flow…"
          data-testid="flow-task-input"
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary flow-submit">
          生成
        </button>
      </form>

      <div className="flow-chips" role="group" aria-label="Flows">
        {flows.map((flow) => (
          <button
            key={flow.id}
            type="button"
            className="flow-chip"
            aria-pressed={flow.id === current.id}
            data-flow-id={flow.id}
            onClick={() => onSelect(flow.id)}
          >
            {flow.shortLabel}
          </button>
        ))}
      </div>

      <p className="flow-note">
        <strong>{current.label}</strong> ·{' '}
        {mode === 'live'
          ? `${itemCount} 件 · ${protectedCount} 件受保护`
          : current.description}
        <span className="flow-static">
          {mode === 'live'
            ? '实时数据 · 只读 · 不执行写操作'
            : '静态预生成 spec · live 版由 agent 生成'}
        </span>
      </p>
      <p className="flow-spec-link">
        <span className="openui-badge" title="由 @openuidev/react-lang Renderer 渲染">
          OpenUI
        </span>{' '}
        <button type="button" className="spec-link" onClick={onOpenSpec}>
          查看当前 spec
        </button>
      </p>
    </header>
  )
}
