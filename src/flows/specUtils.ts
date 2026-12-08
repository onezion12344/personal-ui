/** Small helpers for emitting OpenUI Lang text from TypeScript. */

export const q = (value: string): string => JSON.stringify(value)

export const refList = (refs: string[]): string => `[${refs.join(', ')}]`

/**
 * Emit an object literal for an action context. Keys must be identifiers and
 * values are strings (a payload is JSON-encoded as a string).
 */
export function actionContext(entries: Record<string, string | undefined>): string {
  const parts = Object.entries(entries)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([key, value]) => `${key}: ${q(value)}`)
  return `{${parts.join(', ')}}`
}

export function toAssistant(message: string, context: string): string {
  return `@ToAssistant(${q(message)}, ${context})`
}

export function openUrl(url: string): string {
  return `@OpenUrl(${q(url)})`
}
