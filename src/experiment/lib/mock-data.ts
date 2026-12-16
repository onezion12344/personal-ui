// All content in this file is synthetic demo data. No real people, accounts,
// emails, analytics or personal data. Dates are fixed around the demo day
// 2026-12-16 so screenshots and tests are stable.

export type ItemStatus = 'needs_you' | 'running' | 'done'
export type Impact = 'high' | 'medium' | 'low'

export interface AttentionItem {
  id: string
  title: string
  why: string
  summary: string
  domain: string
  impact: Impact
  status: ItemStatus
  progress: number
  due: string
  source: string
  owner: { name: string; initials: string }
  tags: string[]
  steps: { label: string; done: boolean }[]
}

export const DEMO_DAY = new Date(2026, 11, 16) // 2026-12-16, Wednesday

export const itemsSeed: AttentionItem[] = [
  {
    id: 'item-1',
    title: '确认 Personal UI v2 的首批范围',
    why: '阻塞本周的构建排期，已等待 2 天',
    summary:
      '设计稿和组件清单已经就绪，需要你确认第一版包含哪些页面，避免后续返工。默认建议先交付「今天」和「收件箱」两个视图。',
    domain: '产品',
    impact: 'high',
    status: 'needs_you',
    progress: 35,
    due: '今天 18:00',
    source: '示例事项 #310',
    owner: { name: '演示用户', initials: '演' },
    tags: ['决策', '阻塞'],
    steps: [
      { label: '组件清单已整理', done: true },
      { label: '确认首版页面范围', done: false },
      { label: '通知设计与构建方', done: false },
    ],
  },
  {
    id: 'item-2',
    title: '批准 staging 环境的发布单',
    why: '发布窗口今天关闭，等待审批人',
    summary:
      '这次发布只包含界面组件更新和演示数据，不涉及后端变更。审批后将按计划在今晚 22:00 部署到预发布环境。',
    domain: '工程',
    impact: 'high',
    status: 'needs_you',
    progress: 60,
    due: '今天 20:00',
    source: '示例发布单 #7',
    owner: { name: '发布机器人', initials: '发' },
    tags: ['审批', '部署'],
    steps: [
      { label: '自动化测试通过', done: true },
      { label: '变更影响已核对', done: true },
      { label: '等待人工批准', done: false },
    ],
  },
  {
    id: 'item-3',
    title: '回复 Anna 关于发布窗口的邮件',
    why: '对方在等待确认周五的时间',
    summary:
      'Anna 询问周五的发布窗口是否可以保持不变。建议回复确认时间不变，并附上演示环境链接供对方提前查看。',
    domain: '沟通',
    impact: 'medium',
    status: 'needs_you',
    progress: 20,
    due: '今天 15:30',
    source: '示例邮箱',
    owner: { name: 'Anna（示例）', initials: 'A' },
    tags: ['邮件', '回复'],
    steps: [
      { label: '阅读上下文', done: true },
      { label: '撰写回复', done: false },
      { label: '发送并归档', done: false },
    ],
  },
  {
    id: 'item-4',
    title: '为每周回顾挑选三个关注指标',
    why: '回顾会议在明天上午',
    summary:
      '本周回顾需要一个轻量的指标清单。这里只展示演示选项，不包含任何真实统计数据。',
    domain: '个人',
    impact: 'low',
    status: 'needs_you',
    progress: 10,
    due: '明天 10:00',
    source: '示例笔记',
    owner: { name: '演示用户', initials: '演' },
    tags: ['回顾', '低优先级'],
    steps: [
      { label: '列出候选指标', done: false },
      { label: '选定三个指标', done: false },
    ],
  },
  {
    id: 'item-5',
    title: '整理收件箱并归档旧线程',
    why: '代理正在按规则自动归类未读邮件',
    summary: '示例代理正在对演示收件箱进行分类，完成后会把需要你处理的内容放入「今天」。',
    domain: '自动化',
    impact: 'medium',
    status: 'running',
    progress: 72,
    due: '今天 14:00',
    source: '收件箱代理',
    owner: { name: '收件箱代理', initials: '收' },
    tags: ['代理', '收件箱'],
    steps: [
      { label: '扫描未读邮件', done: true },
      { label: '按标签归类', done: true },
      { label: '生成待处理列表', done: false },
    ],
  },
  {
    id: 'item-6',
    title: '同步日历与任务截止时间',
    why: '后台任务正在对齐今天的时间块',
    summary: '把今天的日程与待办截止时间对齐，冲突的条目会被标记出来供你确认。',
    domain: '自动化',
    impact: 'low',
    status: 'running',
    progress: 48,
    due: '今天 13:00',
    source: '日历代理',
    owner: { name: '日历代理', initials: '历' },
    tags: ['代理', '日历'],
    steps: [
      { label: '读取今日日程', done: true },
      { label: '比对截止时间', done: false },
      { label: '标记冲突', done: false },
    ],
  },
  {
    id: 'item-7',
    title: '生成每周注意力摘要草稿',
    why: '摘要代理正在汇总本周的演示事项',
    summary: '根据演示事项的状态变化生成一份草稿，供你在周五回顾前修改。',
    domain: '自动化',
    impact: 'low',
    status: 'running',
    progress: 88,
    due: '周五 09:00',
    source: '摘要代理',
    owner: { name: '摘要代理', initials: '摘' },
    tags: ['代理', '摘要'],
    steps: [
      { label: '收集每日事项', done: true },
      { label: '撰写草稿', done: true },
      { label: '等待人工校对', done: false },
    ],
  },
  {
    id: 'item-8',
    title: '更新组件库的按钮焦点样式',
    why: '已完成并验证键盘焦点可见',
    summary: '为按钮和菜单项补充清晰的键盘焦点样式，已通过无障碍检查（演示）。',
    domain: '工程',
    impact: 'medium',
    status: 'done',
    progress: 100,
    due: '今天 11:20',
    source: '示例事项 #298',
    owner: { name: '演示用户', initials: '演' },
    tags: ['无障碍', '组件'],
    steps: [
      { label: '检查对比度', done: true },
      { label: '补充焦点环', done: true },
      { label: '回归验证', done: true },
    ],
  },
  {
    id: 'item-9',
    title: '确认演示环境的数据说明文案',
    why: '已完成，所有页面均标注演示数据',
    summary: '确保演示页面明确说明数据均为模拟内容，不包含真实个人信息。',
    domain: '产品',
    impact: 'low',
    status: 'done',
    progress: 100,
    due: '昨天 17:40',
    source: '示例事项 #291',
    owner: { name: '演示用户', initials: '演' },
    tags: ['文案', '合规'],
    steps: [
      { label: '撰写说明文案', done: true },
      { label: '在页头与设置页展示', done: true },
    ],
  },
]

export interface MailMessage {
  id: string
  from: string
  initials: string
  email: string
  subject: string
  preview: string
  body: string
  time: string
  unread: boolean
  label: string
  attachment?: string
}

export const mailSeed: MailMessage[] = [
  {
    id: 'mail-1',
    from: 'Anna（示例）',
    initials: 'A',
    email: 'anna@example.com',
    subject: '周五的发布窗口还保持不变吗？',
    preview: '我们这边已经准备好预发布检查，想确认周五的时间窗口是否照常……',
    body: '你好，\n\n我们这边已经准备好预发布检查，想确认周五的发布窗口是否保持不变。如果时间有调整，请告诉我，方便我们同步安排。\n\n谢谢！\nAnna（演示联系人）',
    time: '10:24',
    unread: true,
    label: '需要回复',
  },
  {
    id: 'mail-2',
    from: '发布机器人（示例）',
    initials: '发',
    email: 'release@example.com',
    subject: 'staging 发布单 #7 等待批准',
    preview: '变更内容：界面组件更新与演示数据。自动化检查已全部通过……',
    body: '发布单 #7 已准备好等待人工批准。\n\n变更内容：界面组件更新与演示数据。\n自动化检查：全部通过（演示）。\n计划部署时间：今晚 22:00。\n\n这是一封演示邮件。',
    time: '09:12',
    unread: true,
    label: '审批',
    attachment: 'changelog-demo.md',
  },
  {
    id: 'mail-3',
    from: '设计搭档（示例）',
    initials: '设',
    email: 'design@example.com',
    subject: '新侧边栏稿子已上传',
    preview: '按照上周讨论的导航结构更新了稿子，重点调整了移动端抽屉……',
    body: '按照上周讨论的导航结构更新了稿子，重点调整了移动端抽屉和键盘焦点的表现。\n\n有空时帮忙看一眼，周四前给我反馈就好。\n\n（演示内容）',
    time: '昨天',
    unread: false,
    label: '设计',
  },
  {
    id: 'mail-4',
    from: '日历助手（示例）',
    initials: '历',
    email: 'calendar@example.com',
    subject: '今天的三个时间块已预留',
    preview: '上午专注块 09:30–11:30，下午评审 15:00–16:00……',
    body: '今天的三个时间块已预留：\n\n09:30–11:30 专注块\n13:30–14:30 组件评审\n15:00–16:00 发布窗口确认\n\n这是一条演示通知。',
    time: '昨天',
    unread: false,
    label: '日历',
  },
  {
    id: 'mail-5',
    from: '摘要代理（示例）',
    initials: '摘',
    email: 'digest@example.com',
    subject: '每周注意力摘要草稿已生成',
    preview: '草稿包含本周完成事项与仍在进行中的代理任务，等待你校对……',
    body: '每周摘要草稿已生成，包含本周完成事项与仍在进行中的代理任务。\n\n请在周五回顾前校对并补充备注。\n\n（演示内容）',
    time: '周一',
    unread: false,
    label: '代理',
    attachment: 'weekly-digest-demo.txt',
  },
]

export interface CalendarEvent {
  id: string
  date: string // YYYY-MM-DD
  title: string
  time: string
  kind: 'focus' | 'review' | 'meeting' | 'personal'
  location: string
  description: string
}

export const calendarSeed: CalendarEvent[] = [
  {
    id: 'ev-1',
    date: '2026-12-16',
    title: '专注时间：组件库整理',
    time: '09:30 – 11:30',
    kind: 'focus',
    location: '专注块',
    description: '整理界面组件与主题变量，不被打断的两小时（演示日程）。',
  },
  {
    id: 'ev-2',
    date: '2026-12-16',
    title: '组件评审',
    time: '13:30 – 14:30',
    kind: 'review',
    location: '线上会议（演示）',
    description: '过一遍新的卡片、抽屉与命令面板交互。',
  },
  {
    id: 'ev-3',
    date: '2026-12-16',
    title: '回复 Anna 的邮件',
    time: '15:30',
    kind: 'personal',
    location: '收件箱',
    description: '确认周五发布窗口保持不变（演示待办）。',
  },
  {
    id: 'ev-4',
    date: '2026-12-17',
    title: '每周回顾',
    time: '10:00 – 11:00',
    kind: 'review',
    location: '书房（演示）',
    description: '挑选三个关注指标，回顾本周的注意力分配。',
  },
  {
    id: 'ev-5',
    date: '2026-12-18',
    title: '发布窗口',
    time: '22:00 – 22:30',
    kind: 'meeting',
    location: '发布频道（演示）',
    description: 'staging 发布单 #7 的计划部署窗口。',
  },
  {
    id: 'ev-6',
    date: '2026-12-16',
    title: '散步与充电',
    time: '17:30 – 18:00',
    kind: 'personal',
    location: '附近公园',
    description: '短暂离开屏幕，给注意力留一点空白（演示日程）。',
  },
  {
    id: 'ev-7',
    date: '2026-12-10',
    title: '首版范围讨论',
    time: '14:00 – 15:00',
    kind: 'meeting',
    location: '线上会议（演示）',
    description: '已经结束的演示日程。',
  },
  {
    id: 'ev-8',
    date: '2026-12-22',
    title: 'Personal UI v2 演示',
    time: '16:00 – 16:30',
    kind: 'meeting',
    location: '线上会议（演示）',
    description: '向团队展示新的演示页面（演示日程）。',
  },
]

export interface AgentInfo {
  id: string
  name: string
  role: string
  description: string
  status: 'active' | 'idle' | 'paused'
  progress: number
  tasks: string
  lastRun: string
  initials: string
}

export const agentsSeed: AgentInfo[] = [
  {
    id: 'agent-inbox',
    name: '收件箱代理',
    role: '邮件分类与摘要',
    description: '把演示收件箱里的未读邮件按标签整理，并挑出需要你亲自回复的内容。',
    status: 'active',
    progress: 72,
    tasks: '3 封待处理',
    lastRun: '2 分钟前',
    initials: '收',
  },
  {
    id: 'agent-calendar',
    name: '日历代理',
    role: '日程对齐',
    description: '对齐演示日历与任务截止时间，标记时间冲突并预留专注块。',
    status: 'active',
    progress: 48,
    tasks: '8 个日程',
    lastRun: '5 分钟前',
    initials: '历',
  },
  {
    id: 'agent-digest',
    name: '摘要代理',
    role: '每周回顾草稿',
    description: '汇总本周演示事项的状态变化，生成一份供你校对的回顾草稿。',
    status: 'idle',
    progress: 88,
    tasks: '1 份草稿',
    lastRun: '今天 09:00',
    initials: '摘',
  },
  {
    id: 'agent-guard',
    name: '守护代理',
    role: '受保护操作提醒',
    description: '涉及支付、身份等受保护操作时只给出提醒和官方入口，不代为执行。',
    status: 'paused',
    progress: 100,
    tasks: '0 个待办',
    lastRun: '昨天 18:20',
    initials: '守',
  },
]

// Weekly demo activity, purely synthetic.
export const weeklyDemoStats = [
  { day: '周三', surfaced: 9, resolved: 6 },
  { day: '周四', surfaced: 12, resolved: 9 },
  { day: '周五', surfaced: 8, resolved: 7 },
  { day: '周六', surfaced: 4, resolved: 3 },
  { day: '周日', surfaced: 3, resolved: 2 },
  { day: '周一', surfaced: 11, resolved: 8 },
  { day: '周二', surfaced: 10, resolved: 7 },
]

export const statusLabels: Record<ItemStatus, string> = {
  needs_you: '需要你',
  running: '进行中',
  done: '已完成',
}

export const impactLabels: Record<Impact, string> = {
  high: '高影响',
  medium: '中影响',
  low: '低影响',
}
