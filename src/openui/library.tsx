import { createContext, useContext } from 'react'
import type { CSSProperties } from 'react'
import { defineComponent, useTriggerAction } from '@openuidev/react-lang'
import type { ComponentRenderProps } from '@openuidev/react-lang'
import { openuiLibrary } from '@openuidev/react-ui'
import { z } from 'zod/v4'
import type { SectionId } from '../types'
import { SECTION_META } from '../registry'
import { IMPACT_LABEL, RISK_LABEL } from '../lib/format'
import { DecisionSummary, DiffBlock } from '../components/decisionViews'
import { BellIcon, CheckIcon, ExternalIcon, PencilIcon } from '../components/icons'

/* ------------------------------------------------------------------ */
/* Shared demo state (write simulated / reminder set), read by buttons */
/* ------------------------------------------------------------------ */

export interface PersonalUiState {
  done: Set<string>
  reminded: Set<string>
}

const emptyState: PersonalUiState = { done: new Set(), reminded: new Set() }
export const PersonalUiContext = createContext<PersonalUiState>(emptyState)

export function usePersonalUiState(): PersonalUiState {
  return useContext(PersonalUiContext)
}

/* ------------------------------------------------------------------ */
/* Badges                                                              */
/* ------------------------------------------------------------------ */

const ImpactBadge = defineComponent({
  name: 'ImpactBadge',
  description: 'Impact badge for an attention card: high | medium | low.',
  props: z.object({ level: z.enum(['high', 'medium', 'low']) }),
  component: ({ props }: ComponentRenderProps<{ level: 'high' | 'medium' | 'low' }>) => (
    <span
      className={`chip chip-impact-${props.level}`}
      data-openui-component="ImpactBadge"
    >
      {IMPACT_LABEL[props.level] ?? props.level}
    </span>
  ),
})

const RiskBadge = defineComponent({
  name: 'RiskBadge',
  description: 'Risk badge for an attention card: low | medium | high.',
  props: z.object({ level: z.enum(['low', 'medium', 'high']) }),
  component: ({ props }: ComponentRenderProps<{ level: 'low' | 'medium' | 'high' }>) => (
    <span className={`chip chip-risk-${props.level}`} data-openui-component="RiskBadge">
      {RISK_LABEL[props.level] ?? props.level}
    </span>
  ),
})

/* ------------------------------------------------------------------ */
/* Diff / decision body                                                */
/* ------------------------------------------------------------------ */

const Diff = defineComponent({
  name: 'Diff',
  description: 'Verbatim diff or payload preview shown in a monospace block.',
  props: z.object({ title: z.string(), code: z.string() }),
  component: ({ props }: ComponentRenderProps<{ title: string; code: string }>) => (
    <div data-openui-component="Diff">
      <DiffBlock title={props.title} code={props.code} />
    </div>
  ),
})

const DecisionBlock = defineComponent({
  name: 'DecisionBlock',
  description: 'Approval context: the action, its target, and approve vs reject consequences.',
  props: z.object({
    action: z.string(),
    target: z.string(),
    approve: z.string(),
    reject: z.string(),
  }),
  component: ({
    props,
  }: ComponentRenderProps<{ action: string; target: string; approve: string; reject: string }>) => (
    <div data-openui-component="DecisionBlock">
      <DecisionSummary
        action={props.action}
        target={props.target}
        approve={props.approve}
        reject={props.reject}
      />
    </div>
  ),
})

/* ------------------------------------------------------------------ */
/* ActionButton — fires a typed custom action into the Renderer         */
/* ------------------------------------------------------------------ */

type ActionKind = 'read' | 'read-link' | 'write' | 'protected-open' | 'protected-remind'

interface ActionButtonProps {
  label: string
  actionId: string
  kind: ActionKind
  url?: string
}

const KIND_CLASS: Record<ActionKind, string> = {
  read: 'btn btn-read',
  'read-link': 'btn btn-read',
  write: 'btn btn-write',
  'protected-open': 'btn btn-protected',
  'protected-remind': 'btn btn-ghost',
}

function ActionGlyph({ kind, done, reminded }: { kind: ActionKind; done: boolean; reminded: boolean }) {
  if (kind === 'write') return done ? <CheckIcon /> : <PencilIcon />
  if (kind === 'protected-remind') return reminded ? <CheckIcon /> : <BellIcon />
  if (kind === 'protected-open' || kind === 'read-link') return <ExternalIcon />
  return null
}

const ActionButton = defineComponent({
  name: 'ActionButton',
  description:
    'Personal UI action. kind: read | read-link | write | protected-open | protected-remind. write opens a confirmation modal; protected-open is a plain official link; protected-remind only sets a local reminder.',
  props: z.object({
    label: z.string(),
    actionId: z.string(),
    kind: z.enum(['read', 'read-link', 'write', 'protected-open', 'protected-remind']),
    url: z.string().optional(),
  }),
  component: ({ props }: ComponentRenderProps<ActionButtonProps>) => {
    const triggerAction = useTriggerAction()
    const { done, reminded } = usePersonalUiState()
    const isDone = props.kind === 'write' && done.has(props.actionId)
    const isReminded = props.kind === 'protected-remind' && reminded.has(props.actionId)
    const disabled = isDone || isReminded
    const label = isDone ? '已模拟执行' : isReminded ? '已设提醒' : props.label
    const className = KIND_CLASS[props.kind]

    if ((props.kind === 'read-link' || props.kind === 'protected-open') && props.url) {
      return (
        <a
          className={className}
          href={props.url}
          target="_blank"
          rel="noopener noreferrer"
          data-openui-component="ActionButton"
          data-action-kind={props.kind}
          data-action-id={props.actionId}
        >
          <ActionGlyph kind={props.kind} done={isDone} reminded={isReminded} />
          {label}
        </a>
      )
    }

    return (
      <button
        type="button"
        className={className}
        disabled={disabled}
        aria-haspopup={props.kind === 'write' ? 'dialog' : undefined}
        data-openui-component="ActionButton"
        data-action-kind={props.kind}
        data-action-id={props.actionId}
        onClick={() =>
          triggerAction(props.label, undefined, {
            type: 'custom',
            params: { actionId: props.actionId, kind: props.kind, label: props.label },
          })
        }
      >
        <ActionGlyph kind={props.kind} done={isDone} reminded={isReminded} />
        {label}
      </button>
    )
  },
})

/* ------------------------------------------------------------------ */
/* Section / AttentionCard                                             */
/* ------------------------------------------------------------------ */

const Section = defineComponent({
  name: 'Section',
  description:
    'One of the five Personal UI attention sections. Renders its heading, description, count and cards.',
  props: z.object({
    id: z.string(),
    label: z.string(),
    description: z.string(),
    accent: z.string(),
    count: z.number(),
    cards: z.array(z.any()),
  }),
  component: ({
    props,
    renderNode,
  }: ComponentRenderProps<{
    id: string
    label: string
    description: string
    accent: string
    count: number
    cards: unknown[]
  }>) => {
    const meta = SECTION_META[props.id as SectionId]
    const Icon = meta?.icon
    return (
      <section
        className="section"
        data-openui-component="Section"
        data-section={props.id}
        style={{ '--accent': props.accent } as CSSProperties}
        aria-labelledby={`section-${props.id}`}
      >
        <div className="section-head">
          <span className="section-icon" aria-hidden>
            {Icon ? <Icon width={20} height={20} /> : null}
          </span>
          <div className="section-heading">
            <h2 id={`section-${props.id}`}>
              {props.label}
              <span className="section-count">{props.count}</span>
            </h2>
            <p>{props.description}</p>
          </div>
        </div>
        <div className="card-list">{renderNode(props.cards)}</div>
      </section>
    )
  },
})

const AttentionCard = defineComponent({
  name: 'AttentionCard',
  description:
    'A Personal UI attention card: title, domain, why_now, source, deadline, last_verified, badges, body and actions.',
  props: z.object({
    title: z.string(),
    domain: z.string(),
    whyNow: z.string(),
    source: z.string(),
    deadline: z.string(),
    lastVerified: z.string(),
    badges: z.array(z.any()),
    body: z.array(z.any()),
    actions: z.array(ActionButton.ref),
    itemId: z.string().optional(),
  }),
  component: ({
    props,
    renderNode,
  }: ComponentRenderProps<{
    title: string
    domain: string
    whyNow: string
    source: string
    deadline: string
    lastVerified: string
    badges: unknown[]
    body: unknown[]
    actions: unknown[]
    itemId?: string
  }>) => {
    const overdue = props.deadline.startsWith('已逾期')
    return (
      <article
        className="card"
        data-openui-component="AttentionCard"
        data-item-id={props.itemId}
        aria-labelledby={`title-${props.itemId ?? props.title}`}
      >
        <div className="card-top">
          <span className="chip chip-domain">{props.domain}</span>
          <span className="chip-group">{renderNode(props.badges)}</span>
        </div>

        <h3 className="card-title" id={`title-${props.itemId ?? props.title}`}>
          {props.title}
        </h3>

        <p className="card-why">
          <span className="card-why-label">为什么现在</span>
          {props.whyNow}
        </p>

        {props.body.length > 0 ? <div className="card-body">{renderNode(props.body)}</div> : null}

        <dl className="card-meta">
          <div className="meta-row">
            <dt>来源</dt>
            <dd>{props.source}</dd>
          </div>
          <div className="meta-row">
            <dt>截止</dt>
            <dd className={overdue ? 'deadline is-overdue' : 'deadline'}>{props.deadline}</dd>
          </div>
          <div className="meta-row">
            <dt>核实</dt>
            <dd>{props.lastVerified}</dd>
          </div>
        </dl>

        <div className="actions">{renderNode(props.actions)}</div>
      </article>
    )
  },
})

/* ------------------------------------------------------------------ */
/* Library                                                             */
/* ------------------------------------------------------------------ */

/**
 * Versioned Personal UI component registry layered on the prebuilt
 * `openuiLibrary` (Table, BarChart, Series, Stack, Card, … stay available).
 */
export const PERSONAL_UI_LIBRARY_VERSION = 'personal-ui-registry@1'

export const personalUiLibrary = openuiLibrary.extend({
  components: {
    add: [Section, AttentionCard, ImpactBadge, RiskBadge, Diff, DecisionBlock, ActionButton],
  },
})
