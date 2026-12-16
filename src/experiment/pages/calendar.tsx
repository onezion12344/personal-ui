import * as React from 'react'
import { CalendarDays, Clock, MapPin, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/experiment/components/ui/card'
import { zhCN } from 'date-fns/locale'
import { Calendar } from '@/experiment/components/ui/calendar'
import { Input } from '@/experiment/components/ui/input'
import { Label } from '@/experiment/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/experiment/components/ui/dialog'
import { EmptyState } from '@/experiment/pages/today'
import { DEMO_DAY, calendarSeed, type CalendarEvent } from '@/experiment/lib/mock-data'
import { cn } from '@/experiment/lib/utils'

const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']

function dateKey(date: Date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const kindLabels: Record<CalendarEvent['kind'], string> = {
  focus: '专注',
  review: '评审',
  meeting: '会议',
  personal: '个人',
}

const kindStyles: Record<CalendarEvent['kind'], string> = {
  focus: 'border-transparent bg-violet-500/15 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300',
  review: 'border-transparent bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  meeting: 'border-transparent bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300',
  personal: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
}

export function CalendarPage() {
  const [selected, setSelected] = React.useState<Date>(DEMO_DAY)
  const [detail, setDetail] = React.useState<CalendarEvent | null>(null)
  const [newOpen, setNewOpen] = React.useState(false)
  const [newTitle, setNewTitle] = React.useState('')
  const [newTime, setNewTime] = React.useState('')

  const eventDates = React.useMemo(
    () => calendarSeed.map((event) => new Date(`${event.date}T00:00:00`)),
    [],
  )

  const selectedKey = dateKey(selected)
  const dayEvents = calendarSeed.filter((event) => event.date === selectedKey)
  const eventDateKeys = new Set(calendarSeed.map((event) => event.date))

  return (
    <div className="space-y-6" data-testid="page-calendar">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">日历</h2>
            <Badge variant="secondary" className="text-[11px]">
              演示数据
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">2026年12月 · 示例日程与时间块，均非真实安排</p>
        </div>
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <Plus className="h-4 w-4" />
          新建日程
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4" />
              选择日期
            </CardTitle>
            <CardDescription>高亮日期有演示日程</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center px-2 pb-4 sm:px-4">
            <Calendar
              mode="single"
              defaultMonth={DEMO_DAY}
              selected={selected}
              onSelect={(day) => day && setSelected(day)}
              locale={zhCN}
              modifiers={{ hasEvent: eventDates }}
              modifiersClassNames={{ hasEvent: 'font-semibold text-primary' }}
              className="w-full"
              data-testid="calendar-grid"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">
              {selected.getMonth() + 1}月{selected.getDate()}日 · {WEEKDAYS[selected.getDay()]}
            </CardTitle>
            <CardDescription>
              {dayEvents.length > 0
                ? `${dayEvents.length} 个演示日程`
                : '这一天没有安排，点击其他带标记的日期看看'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {dayEvents.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="空闲的一天"
                description="没有演示日程。也许可以留作专注时间或休息。"
                action={
                  <Button size="sm" variant="outline" onClick={() => setNewOpen(true)}>
                    <Plus className="h-4 w-4" />
                    新建日程
                  </Button>
                }
              />
            ) : (
              <div className="space-y-3">
                {dayEvents.map((event) => (
                  <button
                    key={event.id}
                    type="button"
                    onClick={() => setDetail(event)}
                    data-testid={`calendar-event-${event.id}`}
                    className="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-4"
                  >
                    <div className="flex w-14 shrink-0 flex-col items-center rounded-md bg-muted px-2 py-1.5">
                      <Clock className="mb-1 h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-[11px] font-medium leading-tight tabular-nums">
                        {event.time.split(' – ')[0]}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{event.title}</span>
                        <Badge variant="outline" className={cn('font-normal', kindStyles[event.kind])}>
                          {kindLabels[event.kind]}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {event.time}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {event.location}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">本月示例日程</CardTitle>
          <CardDescription>共 {calendarSeed.length} 个演示日程，分布在 {eventDateKeys.size} 天</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {calendarSeed.map((event) => (
            <button
              key={`chip-${event.id}`}
              type="button"
              onClick={() => {
                setSelected(new Date(`${event.date}T00:00:00`))
                setDetail(event)
              }}
              className="rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="mr-1.5 text-muted-foreground">{event.date.slice(5)}</span>
              {event.title}
            </button>
          ))}
        </CardContent>
      </Card>

      <Dialog open={detail !== null} onOpenChange={(next) => !next && setDetail(null)}>
        <DialogContent>
          {detail && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={cn('font-normal', kindStyles[detail.kind])}>
                    {kindLabels[detail.kind]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">演示日程</span>
                </div>
                <DialogTitle className="pt-1">{detail.title}</DialogTitle>
                <DialogDescription>{detail.description}</DialogDescription>
              </DialogHeader>
              <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>
                    {detail.date} · {detail.time}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <span>{detail.location}</span>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setDetail(null)}>
                  关闭
                </Button>
                <Button
                  onClick={() => {
                    toast.success('已标记为参加（演示）', { description: `「${detail.title}」` })
                    setDetail(null)
                  }}
                >
                  标记参加
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建日程（演示）</DialogTitle>
            <DialogDescription>只会在当前演示会话中给出提示，不会创建真实日程。</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="event-title">标题</Label>
              <Input
                id="event-title"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="例如：整理本周笔记"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="event-time">时间</Label>
              <Input
                id="event-time"
                value={newTime}
                onChange={(event) => setNewTime(event.target.value)}
                placeholder="例如：16:00 – 16:30"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setNewOpen(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (!newTitle.trim()) {
                  toast.error('请先填写日程标题')
                  return
                }
                toast.success('已模拟创建日程', {
                  description: `${newTitle.trim()}${newTime.trim() ? ` · ${newTime.trim()}` : ''}`,
                })
                setNewTitle('')
                setNewTime('')
                setNewOpen(false)
              }}
            >
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
