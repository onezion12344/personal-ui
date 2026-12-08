import type { AttentionAction, AttentionFeed, AttentionItem } from '../types'

/** Globally unique key for an action, used by the spec and the onAction dispatcher. */
export function attentionActionKey(itemId: string, actionId: string): string {
  return `${itemId}::${actionId}`
}

export interface IndexedAction {
  item: AttentionItem
  action: AttentionAction
}

export function buildActionIndex(feed: AttentionFeed | null): Map<string, IndexedAction> {
  const index = new Map<string, IndexedAction>()
  for (const item of feed?.items ?? []) {
    for (const action of item.actions) {
      index.set(attentionActionKey(item.id, action.id), { item, action })
    }
  }
  return index
}
