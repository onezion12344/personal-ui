import demoFeedJson from './demo.json'
import type { AttentionFeed, AttentionItem, FeedMode } from '../types'

/**
 * Adapter interface: the only way the UI gets data.
 *
 * - `DemoAdapter` reads bundled synthetic fixtures (the public Pages demo).
 * - `LiveAdapter` calls the owner's A1-hosted, tailnet-only gateway at
 *   `GET /api/attention` with a bearer token. No token is ever compiled into
 *   the public demo bundle; the live build asks for it once and keeps it in
 *   this browser's localStorage.
 */
export interface AttentionAdapter {
  readonly mode: FeedMode
  load(): Promise<AttentionFeed>
}

export const GATEWAY_TOKEN_KEY = 'personal-ui-gateway-token'

/** The gateway rejected or is missing the token; the UI should ask for it. */
export class GatewayTokenError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GatewayTokenError'
  }
}

export function readGatewayToken(): string | null {
  try {
    const value = localStorage.getItem(GATEWAY_TOKEN_KEY)
    return value && value.trim() ? value.trim() : null
  } catch {
    return null
  }
}

export function saveGatewayToken(token: string): void {
  try {
    localStorage.setItem(GATEWAY_TOKEN_KEY, token.trim())
  } catch {
    // A browser with storage disabled can still retry in this session via the
    // adapter's in-memory token fallback below.
    memoryToken = token.trim()
  }
}

export function clearGatewayToken(): void {
  memoryToken = null
  try {
    localStorage.removeItem(GATEWAY_TOKEN_KEY)
  } catch {
    // ignore
  }
}

/** Storage-disabled fallback for the current page session only. */
let memoryToken: string | null = null

function currentToken(): string | null {
  return readGatewayToken() ?? memoryToken ?? readBuildToken()
}

/** Optional dev-only build token (`VITE_GATEWAY_TOKEN`); never set in CI/Pages. */
function readBuildToken(): string | null {
  const value = import.meta.env.VITE_GATEWAY_TOKEN as string | undefined
  return value && value.trim() ? value.trim() : null
}

const TZ = 'Asia/Shanghai'
const DAY_MS = 86_400_000

const dayKey = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Calendar day number (in Asia/Shanghai) for the given instant. */
function shanghaiDayNumber(date: Date): number {
  const parts = dayKey.formatToParts(date)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return Date.UTC(get('year'), get('month') - 1, get('day')) / DAY_MS
}

/**
 * Shift the fixture by **whole days** so it always reads as "today", while
 * keeping each item's authored clock time and day offsets intact.
 *
 * - Deadlines move by the number of calendar days between the fixture date and
 *   today (Asia/Shanghai), so "today 18:00" stays "today 18:00" on any day.
 * - `last_verified` moves by the exact elapsed time, so "3 小时前" stays 3 hours.
 */
function reanchor(feed: AttentionFeed): AttentionFeed {
  const base = Date.parse(feed.generated_at)
  const now = Date.now()
  if (!Number.isFinite(base)) return feed
  const baseDate = new Date(base)
  const dayDelta = shanghaiDayNumber(new Date(now)) - shanghaiDayNumber(baseDate)

  const shiftDeadline = (iso: string | null | undefined): string | null | undefined => {
    if (!iso) return iso
    const t = Date.parse(iso)
    return Number.isFinite(t) ? new Date(t + dayDelta * DAY_MS).toISOString() : iso
  }

  const shiftVerified = (iso: string): string => {
    const t = Date.parse(iso)
    if (!Number.isFinite(t)) return iso
    const age = base - t
    return new Date(now - age).toISOString()
  }

  return {
    ...feed,
    generated_at: new Date(now).toISOString(),
    items: feed.items.map(
      (item: AttentionItem): AttentionItem => ({
        ...item,
        deadline: shiftDeadline(item.deadline),
        last_verified: shiftVerified(item.last_verified),
      }),
    ),
  }
}

/** Minimal runtime shape check so a malformed fixture fails loudly, not silently. */
function assertFeed(value: unknown): asserts value is AttentionFeed {
  if (!value || typeof value !== 'object') throw new Error('Attention feed is not an object')
  const feed = value as Partial<AttentionFeed>
  if (feed.mode !== 'demo' && feed.mode !== 'live') throw new Error('Attention feed has invalid mode')
  if (typeof feed.generated_at !== 'string') throw new Error('Attention feed is missing generated_at')
  if (!Array.isArray(feed.items)) throw new Error('Attention feed is missing items')
  for (const item of feed.items) {
    if (!item.id || !item.title || !item.section || !item.why_now) {
      throw new Error('Attention item is missing required fields')
    }
    if (!Array.isArray(item.actions)) throw new Error(`Attention item ${item.id} has no actions`)
  }
}

export class DemoAdapter implements AttentionAdapter {
  readonly mode = 'demo' as const

  async load(): Promise<AttentionFeed> {
    const raw = demoFeedJson as unknown
    assertFeed(raw)
    // Simulate a short network hop so the refresh affordance is visible.
    await new Promise((resolve) => setTimeout(resolve, 260))
    return reanchor(raw)
  }
}

/**
 * Live mode: read-only `GET /api/attention` from the A1 gateway.
 *
 * The gateway binds the tailnet only (100.71.21.59:8092) and requires a bearer
 * token from a 0600 file. This adapter sends that token and validates the
 * `owner_attention` shape before the flow builder sees it. It never writes.
 */
export class LiveAdapter implements AttentionAdapter {
  readonly mode = 'live' as const

  async load(): Promise<AttentionFeed> {
    const token = currentToken()
    if (!token) {
      throw new GatewayTokenError(
        '需要 A1 gateway 的访问令牌。令牌只保存在本机浏览器，不会进入构建产物。',
      )
    }

    const base = String(import.meta.env.VITE_GATEWAY_URL ?? '').replace(/\/+$/, '')
    const endpoint = `${base}/api/attention`
    const timeoutMs = Number(import.meta.env.VITE_GATEWAY_TIMEOUT_MS ?? 12_000)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    let response: Response
    try {
      response = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
        signal: controller.signal,
      })
    } catch (cause) {
      if (controller.signal.aborted) {
        throw new Error(`连接 A1 gateway 超时（${Math.round(timeoutMs / 1000)} 秒）。`)
      }
      throw new Error('无法连接 A1 gateway。请确认 Tailscale 已连接、网关服务正在运行。')
    } finally {
      clearTimeout(timer)
    }

    if (response.status === 401 || response.status === 403) {
      throw new GatewayTokenError('访问令牌无效或已轮换。请粘贴 A1 上新的 gateway token。')
    }
    if (!response.ok) {
      throw new Error(
        `A1 gateway 返回 ${response.status}。Orca 数据源可能暂时不可读；可以重试或改用演示数据。`,
      )
    }

    let raw: unknown
    try {
      raw = await response.json()
    } catch {
      throw new Error('A1 gateway 返回的不是有效 JSON。')
    }

    assertFeed(raw)
    if (raw.mode !== 'live') throw new Error('A1 gateway 返回了非 live 数据。')
    return raw
  }
}

/** The mode baked into this build by Vite (defaults to the public demo). */
export function configuredMode(): FeedMode {
  const value = import.meta.env.VITE_ATTENTION_MODE as FeedMode | undefined
  return value === 'live' ? 'live' : 'demo'
}

export function createAdapter(mode: FeedMode = 'demo'): AttentionAdapter {
  return mode === 'live' ? new LiveAdapter() : new DemoAdapter()
}

/** The single entry point the UI uses. */
export async function loadAttention(mode: FeedMode = configuredMode()): Promise<AttentionFeed> {
  return createAdapter(mode).load()
}
