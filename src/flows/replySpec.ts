import { actionContext, toAssistant } from './specUtils'

/**
 * Flow 3 — "回复 Anna 的邮件".
 *
 * A thread plus a draft/form. Visibly different from the triage board and the
 * single approval card, using the same generic primitives.
 */

const REPLY_PAYLOAD = {
  to: 'anna@example.com',
  subject: 'Re: 周五的发布计划',
  body: 'Anna，周五的发布窗口保持不变。我们会在周四给出最终确认。',
}

/** Hydrates the OpenUI form so the demo draft is prefilled. */
export const REPLY_INITIAL_STATE = {
  reply: {
    to: { value: 'anna@example.com', componentType: 'Input' },
    subject: { value: 'Re: 周五的发布计划', componentType: 'Input' },
    body: {
      value: 'Anna，周五的发布窗口保持不变。我们会在周四给出最终确认。',
      componentType: 'TextArea',
    },
  },
}

export function buildReplySpec(): string {
  const lines: string[] = []

  lines.push(`root = Stack([header, thread, composer, note], "column", "l")`)
  lines.push(`header = Stack([title, sub, tags], "column", "xs")`)
  lines.push(`title = TextContent("回复 Anna 的邮件", "large-heavy")`)
  lines.push(`sub = TextContent("thread + 草稿 form flow：先看上下文，再写回复。", "small")`)
  lines.push(`tags = Stack([threadTag, needTag], "row", "xs")`)
  lines.push(`threadTag = Tag("Anna · 示例线程", null, "sm", "info")`)
  lines.push(`needTag = Tag("需要回复", null, "sm", "warning")`)

  lines.push(`thread = Card([threadHead, msg1, msg2], "card", "column", "s")`)
  lines.push(`threadHead = CardHeader("周五的发布计划", "2 封邮件 · 最近一封 1 小时前")`)

  lines.push(`msg1 = Card([msg1Top, msg1Body], "sunk", "column", "xs")`)
  lines.push(`msg1Top = Stack([msg1Who, msg1When], "row", "s")`)
  lines.push(`msg1Who = Tag("Anna", null, "sm", "info")`)
  lines.push(`msg1When = TextContent("周一 09:12", "small")`)
  lines.push(
    `msg1Body = TextContent("周五的发布窗口还能保持吗？我们这边需要提前确认，好安排值班。", "small")`,
  )

  lines.push(`msg2 = Card([msg2Top, msg2Body], "sunk", "column", "xs")`)
  lines.push(`msg2Top = Stack([msg2Who, msg2When], "row", "s")`)
  lines.push(`msg2Who = Tag("我", null, "sm", "neutral")`)
  lines.push(`msg2When = TextContent("周一 10:40", "small")`)
  lines.push(
    `msg2Body = TextContent("我去确认发布窗口，今天内给你答复。", "small")`,
  )

  lines.push(`composer = Card([composerHead, form], "card", "column", "s")`)
  lines.push(`composerHead = CardHeader("回复草稿", "发送前会显示完整 payload")`)
  lines.push(`form = Form("reply", submitButtons, [toField, subjectField, bodyField])`)
  lines.push(`submitButtons = Buttons([sendBtn, saveBtn], "row")`)
  lines.push(`toField = FormControl("收件人", Input("to", "anna@example.com"))`)
  lines.push(`subjectField = FormControl("主题", Input("subject", "Re: 周五的发布计划"))`)
  lines.push(
    `bodyField = FormControl("正文", TextArea("body", "Anna，周五的发布窗口保持不变...", 4))`,
  )

  lines.push(
    `sendBtn = Button("发送回复", ${toAssistant(
      '发送回复',
      actionContext({
        kind: 'write',
        actionId: 'reply:send',
        title: '回复 Anna：周五的发布计划',
        summary: '发送下面这封邮件；演示模式不会真的发出。',
        payloadJson: JSON.stringify(REPLY_PAYLOAD),
        formName: 'reply',
      }),
    )}, "primary", "normal", "medium")`,
  )
  lines.push(
    `saveBtn = Button("存为草稿", ${toAssistant(
      '存为草稿',
      actionContext({
        kind: 'detail',
        title: '草稿已保存',
        body: '演示模式：草稿只保存在本机，没有写入任何邮箱。',
      }),
    )}, "secondary", "normal", "medium")`,
  )

  lines.push(
    `note = Callout("info", "thread + form", "这个页面同样由 OpenUI spec 生成，不是固定模板。")`,
  )

  return `${lines.join('\n')}\n`
}
