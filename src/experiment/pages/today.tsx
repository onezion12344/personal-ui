import * as React from 'react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCw,
  AlarmClock,
  Sparkles,
  Timer,
  TrendingUp,
  Inbox as InboxIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/experiment/components/ui/card'
import { Avatar, AvatarFallback } from '@/experiment/components/ui/avatar'
import { Progress } from '@/experiment/components/ui/progress'
import { Skeleton } from '@/experiment/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/experiment/components/ui/tabs'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/experiment/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/experiment/components/ui/tooltip'
import { Separator } from '@/experiment/components/ui/separator'
import {
  impactLabels,
  statusLabels,
  weeklyDemoStats,
  type AttentionItem,
  type ItemStatus,
} from '@/experiment/lib/mock-data'
import { cn } from '@/experiment/lib/utils'

interface TodayPageProps {
  items: AttentionItem[]
  isLoading: boolean
  onOpenItem: (item: AttentionItem) => void
  onCompleteItem: (id: string) => void
  onReopenItem: (id: string) => void
  onClearDone: () => void
  onRefresh: () => void
}

export function EmptyState({
  title,
  description,
  action,
  icon: Icon = InboxIcon,
}: {
  title: string
  description: string
  action?: React.ReactNode
  icon?: typeof InboxIcon
}) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center sm:p-12"
      data-testid="empty-state"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted">
        <Icon className="h-5 w-5 text-muted-foreground" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

function ImpactBadge({ impact }: { impact: AttentionItem['impact'] }) {
  const styles: Record<AttentionItem['impact'], string> = {
    high: 'border-transparent bg-destructive/10 text-destructive dark:bg-destructive/25 dark:text-red-300',
    medium: 'border-transparent bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
    low: 'border-transparent bg-secondary text-secondary-foreground',
  }
  return (
    <Badge variant="outline" className={cn('border-transparent', styles[impact])}>
      {impactLabels[impact]}
    </Badge>
  )
}

function StatusBadge({ status }: { status: ItemStatus }) {
  const styles: Record<ItemStatus, string> = {
    needs_you: 'border-transparent bg-primary/90 text-primary-foreground',
    running: 'border-transparent bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
    done: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  }
  const dot: Record<ItemStatus, string> = {
    needs_you: 'bg-primary-foreground',
    running: 'bg-blue-500 animate-pulse',
    done: 'bg-emerald-500',
  }
  return (
    <Badge variant="outline" className={cn('gap-1.5 border-transparent', styles[status])}>
      <span className={cn('h-1.5 w-1.5 rounded-full', dot[status])} />
      {statusLabels[status]}
    </Badge>
  )
}

function ItemCard({
  item,
  onOpen,
  onComplete,
  onReopen,
}: {
  item: AttentionItem
  onOpen: (item: AttentionItem) => void
  onComplete: (id: string) => void
  onReopen: (id: string) => void
}) {
  const complete = () => {
    onComplete(item.id)
    toast.success('已标记为完成（演示）', {
      description: `「${item.title}」已移入已完成。`,
    })
  }

  return (
    <Card
      className="transition-shadow hover:shadow-md"
      data-testid={`item-card-${item.id}`}
      data-status={item.status}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar className="mt-0.5 hidden sm:flex">
            <AvatarFallback>{item.owner.initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  data-testid={`item-open-${item.id}`}
                  className="rounded-sm text-left text-sm font-semibold leading-snug hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                >
                  {item.title}
                </button>
                <p className="text-xs text-muted-foreground sm:text-sm">{item.why}</p>
              </div>
              <DropdownMenu>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        aria-label={`更多操作：${item.title}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                  </TooltipTrigger>
                  <TooltipContent>更多操作</TooltipContent>
                </Tooltip>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel>操作（演示）</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onOpen(item)}>查看详情</DropdownMenuItem>
                  {item.status !== 'done' ? (
                    <DropdownMenuItem onClick={complete}>标记完成</DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => onReopen(item.id)}>重新打开</DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() =>
                      toast('已稍后提醒（演示）', { description: `将在今天 17:00 再次显示「${item.title}」。` })
                    }
                  >
                    <AlarmClock className="h-4 w-4" />
                    稍后提醒
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => toast('已复制演示链接', { description: `personal-ui://demo/${item.id}` })}
                  >
                    <Copy className="h-4 w-4" />
                    复制链接
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={item.status} />
              <ImpactBadge impact={item.impact} />
              <Badge variant="outline">{item.domain}</Badge>
              {item.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="font-normal">
                  #{tag}
                </Badge>
              ))}
              <span className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {item.due}
              </span>
            </div>

            {item.status === 'running' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-blue-500" />
                    代理执行中
                  </span>
                  <span>{item.progress}%</span>
                </div>
                <Progress value={item.progress} aria-label={`${item.title} 进度`} />
              </div>
            )}

            {item.status === 'done' && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                已完成 · 来源 {item.source}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Button size="sm" variant={item.status === 'needs_you' ? 'default' : 'outline'} onClick={() => onOpen(item)}>
                {item.status === 'needs_you' ? '处理' : '查看详情'}
              </Button>
              {item.status === 'needs_you' && (
                <Button size="sm" variant="outline" onClick={complete}>
                  <Check className="h-4 w-4" />
                  标记完成
                </Button>
              )}
              {item.status === 'done' && (
                <Button size="sm" variant="ghost" onClick={() => onReopen(item.id)}>
                  <RotateCw className="h-4 w-4" />
                  重新打开
                </Button>
              )}
              {item.status !== 'done' && (
                <span className="ml-auto text-xs text-muted-foreground">{item.source}</span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const statCards = [
  { key: 'needs', label: '需要你处理', hint: '等待决定或回复', icon: AlertCircle },
  { key: 'running', label: '进行中', hint: '代理正在后台执行', icon: Timer },
  { key: 'done', label: '今天已完成', hint: '含演示历史记录', icon: CheckCircle2 },
  { key: 'focus', label: '专注时间块', hint: '演示日程合计', icon: Sparkles },
] as const

export function TodayPage({
  items,
  isLoading,
  onOpenItem,
  onCompleteItem,
  onReopenItem,
  onClearDone,
  onRefresh,
}: TodayPageProps) {
  const needsYou = items.filter((item) => item.status === 'needs_you')
  const running = items.filter((item) => item.status === 'running')
  const done = items.filter((item) => item.status === 'done')

  const counts = {
    needs: needsYou.length,
    running: running.length,
    done: done.length,
    focus: '2.5h',
  }

  const renderList = (list: AttentionItem[], status: ItemStatus) => {
    if (list.length === 0) {
      return (
        <EmptyState
          title={status === 'done' ? '还没有已完成的事项' : status === 'running' ? '没有正在运行的代理任务' : '全部处理完了'}
          description={
            status === 'done'
              ? '完成的事项会出现在这里，方便回顾今天推进了什么。'
              : '新的演示任务会在出现时自动列在这里。'
          }
          action={
            <Button variant="outline" size="sm" onClick={onRefresh}>
              <RefreshCw className="h-4 w-4" />
              恢复演示数据
            </Button>
          }
        />
      )
    }
    return (
      <div className="space-y-3">
        {list.map((item) => (
          <ItemCard
            key={item.id}
            item={item}
            onOpen={onOpenItem}
            onComplete={onCompleteItem}
            onReopen={onReopenItem}
          />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6" data-testid="page-today">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">今天</h2>
            <Badge variant="secondary" className="text-[11px]" data-testid="demo-data-badge">
              演示数据
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">2026年12月16日 · 星期三 · 这里只显示模拟内容</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onRefresh}>
            <RefreshCw className="h-4 w-4" />
            刷新
          </Button>
          <Button
            size="sm"
            onClick={() => toast('新建事项（演示）', { description: '静态演示不会创建真实条目。' })}
          >
            <Plus className="h-4 w-4" />
            新建事项
          </Button>
        </div>
      </div>

      {isLoading ? (
        <TodaySkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4" data-testid="stat-cards">
            {statCards.map((stat) => {
              const Icon = stat.icon
              return (
                <Card key={stat.key}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground sm:text-sm">{stat.label}</span>
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="mt-2 text-2xl font-semibold tabular-nums">{counts[stat.key]}</div>
                    <p className="mt-1 text-[11px] text-muted-foreground sm:text-xs">{stat.hint}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2" data-testid="attention-chart">
              <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                <div className="space-y-1">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <TrendingUp className="h-4 w-4" />
                    本周注意力趋势
                  </CardTitle>
                  <CardDescription>新出现与已处理事项数量（模拟数据，不代表真实统计）</CardDescription>
                </div>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  Mock
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="mb-2 flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[hsl(var(--chart-1))]" />
                    新出现
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-sm bg-[hsl(var(--chart-2))]" />
                    已处理
                  </span>
                </div>
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={weeklyDemoStats} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="fillSurfaced" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-1))" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="hsl(var(--chart-1))" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="fillResolved" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis
                        dataKey="day"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                      />
                      <RechartsTooltip
                        cursor={{ stroke: 'hsl(var(--border))' }}
                        content={({ active, payload, label }: any) => {
                          if (!active || !payload?.length) return null
                          return (
                            <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                              <div className="mb-1 font-medium">{label}</div>
                              {payload.map((entry: any) => (
                                <div key={entry.dataKey} className="flex items-center gap-2">
                                  <span
                                    className="h-2 w-2 rounded-sm"
                                    style={{ backgroundColor: entry.color }}
                                  />
                                  <span>{entry.dataKey === 'surfaced' ? '新出现' : '已处理'}</span>
                                  <span className="ml-auto font-medium tabular-nums">{entry.value}</span>
                                </div>
                              ))}
                            </div>
                          )
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="surfaced"
                        stroke="hsl(var(--chart-1))"
                        strokeWidth={2}
                        fill="url(#fillSurfaced)"
                        isAnimationActive={false}
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        stroke="hsl(var(--chart-2))"
                        strokeWidth={2}
                        fill="url(#fillResolved)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">今日节奏</CardTitle>
                <CardDescription>来自演示日历的时间块</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { time: '09:30', title: '专注时间：组件库整理', tag: '专注' },
                  { time: '13:30', title: '组件评审', tag: '会议' },
                  { time: '17:30', title: '散步与充电', tag: '个人' },
                ].map((slot, index) => (
                  <React.Fragment key={slot.time}>
                    {index > 0 && <Separator />}
                    <div className="flex items-start gap-3">
                      <span className="w-11 shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                        {slot.time}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{slot.title}</div>
                        <Badge variant="secondary" className="mt-1 text-[10px]">
                          {slot.tag}
                        </Badge>
                      </div>
                    </div>
                  </React.Fragment>
                ))}
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="needs_you" data-testid="attention-tabs">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <TabsList className="grid w-full grid-cols-3 sm:inline-flex sm:w-auto">
                <TabsTrigger value="needs_you" data-testid="tab-needs">
                  需要你
                  <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[11px]">
                    {needsYou.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="running" data-testid="tab-running">
                  进行中
                  <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[11px]">
                    {running.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="done" data-testid="tab-done">
                  已完成
                  <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[11px]">
                    {done.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>
              {done.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onClearDone()
                    toast('已清空演示中的已完成事项', { description: '可用「刷新」恢复初始演示数据。' })
                  }}
                >
                  清空已完成
                </Button>
              )}
            </div>
            <TabsContent value="needs_you" className="mt-4">
              {renderList(needsYou, 'needs_you')}
            </TabsContent>
            <TabsContent value="running" className="mt-4">
              {renderList(running, 'running')}
            </TabsContent>
            <TabsContent value="done" className="mt-4">
              {renderList(done, 'done')}
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  )
}

function TodaySkeleton() {
  return (
    <div className="space-y-6" data-testid="today-skeleton" aria-hidden>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-10" />
              <Skeleton className="h-3 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-[200px] w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-4 p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
              <div className="flex gap-2">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-8 w-24" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
