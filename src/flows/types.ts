import type { AttentionFeed } from '../types'

export type FlowId = 'triage' | 'approval' | 'reply'

export interface FlowBuildContext {
  feed: AttentionFeed
  now: Date
}

export interface FlowDefinition {
  id: FlowId
  label: string
  shortLabel: string
  exampleTask: string
  description: string
  buildSpec: (context: FlowBuildContext) => string
  /** Optional OpenUI Renderer form hydration for form-based flows. */
  initialState?: Record<string, unknown>
}

export interface WriteActionContext {
  kind: 'write'
  actionId: string
  title: string
  summary?: string
  /** Exact payload, JSON-encoded in the spec so it survives OpenUI Lang. */
  payloadJson?: string
  formName?: string
}

export interface DetailActionContext {
  kind: 'detail'
  title: string
  body: string
}

export interface RemindActionContext {
  kind: 'remind'
  actionId: string
  title: string
}

export interface ProtectedOpenActionContext {
  kind: 'protected-open'
  url: string
  title?: string
}

export type FlowActionContext =
  | WriteActionContext
  | DetailActionContext
  | RemindActionContext
  | ProtectedOpenActionContext
