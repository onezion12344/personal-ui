import demoFeedJson from './demo.json'
import type { AttentionFeed, AttentionItem, FeedMode } from '../types'

/**
 * Adapter interface: the only way the UI gets data.
 *
 * - `DemoAdapter` is implemented below and reads bundled synthetic fixtures.
 * - `LiveAdapter` is an **interface-only stub**. A live mode would call the
 *   owner's A1-hosted Personal OS gateway (behind Tailscale), which is
 *   deliberately NOT implemented for the public demo. See README.
 */
export interface AttentionAdapter {
  readonly mode: FeedMode
  load(): Promise<AttentionFeed>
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
 * Live mode is intentionally not implemented in v0.
 *
 * A live adapter would:
 *   1. fetch `${VITE_PERSONAL_OS_GATEWAY}/attention` with the owner's session;
 *   2. POST typed action intents back to the owning bot;
 *   3. never receive raw private data beyond the `owner_attention` contract.
 *
 * The gateway lives on A1 behind Tailscale and therefore cannot serve the
 * public demo audience. Keeping it as a stub is a feature, not a gap.
 */
export class LiveAdapter implements AttentionAdapter {
  readonly mode = 'live' as const

  async load(): Promise<AttentionFeed> {
    throw new Error(
      'LiveAdapter is not implemented in v0. The public demo uses synthetic demo data only.',
    )
  }
}

export function createAdapter(mode: FeedMode = 'demo'): AttentionAdapter {
  return mode === 'live' ? new LiveAdapter() : new DemoAdapter()
}

/** The single entry point the UI uses. */
export async function loadAttention(): Promise<AttentionFeed> {
  const configured = import.meta.env.VITE_ATTENTION_MODE as FeedMode | undefined
  return createAdapter(configured ?? 'demo').load()
}
