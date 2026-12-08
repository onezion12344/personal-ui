import type { FlowDefinition, FlowId } from './types'
import { buildTriageSpec } from './triageSpec'
import { buildApprovalSpec } from './approvalSpec'
import { buildReplySpec, REPLY_INITIAL_STATE } from './replySpec'

export const FLOWS: FlowDefinition[] = [
  {
    id: 'triage',
    label: '今天要处理什么',
    shortLabel: '今天要处理什么',
    exampleTask: '今天要处理什么？',
    description: 'triage board · 5 组 · 16 件',
    buildSpec: buildTriageSpec,
  },
  {
    id: 'approval',
    label: '审批这个部署',
    shortLabel: '审批部署',
    exampleTask: '审批这个部署',
    description: '单屏审批 · diff · 批准/拒绝',
    buildSpec: () => buildApprovalSpec(),
  },
  {
    id: 'reply',
    label: '回复 Anna 的邮件',
    shortLabel: '回复邮件',
    exampleTask: '回复 Anna 的邮件',
    description: 'thread + 草稿 form',
    buildSpec: () => buildReplySpec(),
    initialState: REPLY_INITIAL_STATE,
  },
]

export const DEFAULT_FLOW_ID: FlowId = 'triage'

export function flowById(id: FlowId): FlowDefinition {
  return FLOWS.find((flow) => flow.id === id) ?? FLOWS[0]
}

/**
 * Static demo only: a keyword match stands in for the live agent's flow
 * routing. Anything unmatched stays where it is and the shell says so.
 */
export function matchFlow(input: string): FlowDefinition | null {
  const text = input.toLowerCase()
  if (/审批|批准|部署|approve|deploy/.test(text)) return flowById('approval')
  if (/回复|邮件|anna|email|reply|thread/.test(text)) return flowById('reply')
  if (/今天|处理|待办|triage|attention|dashboard/.test(text)) return flowById('triage')
  return null
}
