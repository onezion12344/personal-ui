import type { CSSProperties } from 'react'
import { defineComponent } from '@openuidev/react-lang'
import type { ComponentRenderProps } from '@openuidev/react-lang'
import { openuiLibrary } from '@openuidev/react-ui'
import { z } from 'zod/v4'

/**
 * Minimal generic primitive contract.
 *
 * There are no domain components here — no Section, AttentionCard,
 * DecisionBlock, ApprovalCard, etc. The only extra layout primitive is Grid;
 * everything else is the generic OpenUI library (Stack, text, Card, Tag,
 * Table, Chart, CodeBlock, Form/Field, Button, Separator, Image, Callout).
 * Flow structure lives in the spec, not in React components.
 */
const Grid = defineComponent({
  name: 'Grid',
  description:
    'Generic responsive grid layout. children are components; minColumnWidth in px; gap s | m | l.',
  props: z.object({
    children: z.array(z.any()),
    minColumnWidth: z.number().optional(),
    gap: z.enum(['s', 'm', 'l']).optional(),
  }),
  component: ({
    props,
    renderNode,
  }: ComponentRenderProps<{ children: unknown[]; minColumnWidth?: number; gap?: 's' | 'm' | 'l' }>) => (
    <div
      className="generic-grid"
      data-openui-component="Grid"
      style={
        {
          '--grid-min': `${props.minColumnWidth ?? 240}px`,
          '--grid-gap': `var(--openui-space-${props.gap ?? 'm'})`,
        } as CSSProperties
      }
    >
      {renderNode(props.children)}
    </div>
  ),
})

export const GENERIC_LIBRARY_VERSION = 'generic-ui@1'

/** The fixed contract the renderer is allowed to use. Generic names only. */
export const GENERIC_PRIMITIVES = [
  'Stack',
  'Grid',
  'Card',
  'CardHeader',
  'TextContent',
  'MarkDownRenderer',
  'Tag',
  'TagBlock',
  'Separator',
  'Callout',
  'CodeBlock',
  'Table',
  'Col',
  'BarChart',
  'Series',
  'Image',
  'Form',
  'FormControl',
  'Input',
  'TextArea',
  'Button',
  'Buttons',
] as const

export type GenericPrimitive = (typeof GENERIC_PRIMITIVES)[number]

/** openuiLibrary + one generic layout primitive. No app-specific components. */
export const genericUiLibrary = openuiLibrary.extend({
  components: { add: [Grid] },
})
