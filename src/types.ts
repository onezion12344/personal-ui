/**
 * Typed `owner_attention` model.
 *
 * Each Personal OS bot publishes `AttentionItem`s. Personal UI only aggregates,
 * dedupes, ranks and renders them; domain judgment and permissions stay with the
 * owning bot. A `write` action is never executed by this UI — it emits a typed
 * intent (confirm payload) to the owning bot/tool layer.
 */

export type SectionId = 'decide' | 'today' | 'reply' | 'stuck' | 'protected'

export type ActionKind = 'read' | 'write' | 'protected'

export type Impact = 'high' | 'medium' | 'low'

export type Risk = 'none' | 'low' | 'medium' | 'high'

export type FeedMode = 'demo' | 'live'

/** An action attached to an attention item. */
export interface AttentionAction {
  id: string
  label: string
  kind: ActionKind
  /**
   * `read` only: where the action points. When absent, the UI opens an in-app
   * detail view instead.
   */
  href?: string
  /** `write` only: one human sentence describing the consequence. */
  confirm_summary?: string
  /**
   * `write` only: the exact payload that would be sent to the owning bot.
   * Shown verbatim in the confirmation modal before anything is simulated.
   */
  confirm_payload?: Record<string, unknown>
  /** `protected` only: the official page the owner must visit themselves. */
  official_url?: string
}

export interface AttentionItem {
  id: string
  section: SectionId
  /** Owning bot domain, e.g. "coo", "engineering", "calendar". */
  domain: string
  title: string
  why_now: string
  /** ISO 8601 timestamp; omitted when the item has no hard deadline. */
  deadline?: string | null
  impact: Impact
  risk: Risk
  source: string
  /** ISO 8601 timestamp: when the owning bot last verified this item. */
  last_verified: string
  detail?: string
  /**
   * Optional context for approval-style items: what changes, on which target,
   * and what happens on approve vs reject. Rendered before the action buttons.
   */
  decision?: DecisionContext
  /** Optional compact diff / payload preview, shown verbatim on the card. */
  preview?: string
  actions: AttentionAction[]
}

export interface DecisionConsequences {
  approve: string
  reject: string
}

export interface DecisionContext {
  /** The action being approved, e.g. "修改生产配置并发布". */
  action: string
  /** What it applies to, e.g. "示例应用 demo-app · 演示环境". */
  target: string
  consequences: DecisionConsequences
}

export interface AttentionFeed {
  mode: FeedMode
  /** ISO 8601 timestamp of the feed snapshot. */
  generated_at: string
  owner_label: string
  items: AttentionItem[]
}
