import * as React from 'react'
import {
  CheckCircle2,
  Circle,
  Clock,
  Copy,
  ExternalLink,
  RotateCw,
  AlarmClock,
} from 'lucide-react'
import { toast } from 'sonner'
import { SidebarContent, buildNavItems } from '@/experiment/components/app-sidebar'
import { Topbar } from '@/experiment/components/topbar'
import { CommandPalette } from '@/experiment/components/command-palette'
import { ThemeProvider } from '@/experiment/components/theme-provider'
import { Toaster } from '@/experiment/components/ui/sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Avatar, AvatarFallback } from '@/experiment/components/ui/avatar'
import { Progress } from '@/experiment/components/ui/progress'
import { Separator } from '@/experiment/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/experiment/components/ui/sheet'
import { TooltipProvider } from '@/experiment/components/ui/tooltip'
import {
  agentsSeed,
  impactLabels,
  itemsSeed,
  mailSeed,
  statusLabels,
  type AgentInfo,
  type AttentionItem,
  type MailMessage,
} from '@/experiment/lib/mock-data'
import { PAGE_TITLES, type PageId } from '@/experiment/lib/types'
import { TodayPage } from '@/experiment/pages/today'
import { InboxPage } from '@/experiment/pages/inbox'
import { CalendarPage } from '@/experiment/pages/calendar'
import { AgentsPage } from '@/experiment/pages/agents'
import { SettingsPage } from '@/experiment/pages/settings'
import { cn } from '@/experiment/lib/utils'

function ExperimentApp() {
  const [page, setPage] = React.useState<PageId>('today')
  const [items, setItems] = React.useState<AttentionItem[]>(() => itemsSeed.map((item) => ({ ...item })))
  const [messages, setMessages] = React.useState<MailMessage[]>(() => mailSeed.map((message) => ({ ...message })))
  const [agents, setAgents] = React.useState<AgentInfo[]>(() => agentsSeed.map((agent) => ({ ...agent })))
  const [loading, setLoading] = React.useState(true)
  const [commandOpen, setCommandOpen] = React.useState(false)
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false)
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null)
  const [detailOpen, setDetailOpen] = React.useState(false)

  React.useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 350)
    return () => window.clearTimeout(timer)
  }, [])

  React.useEffect(() => {
    document.title = `${PAGE_TITLES[page]} · Personal UI 实验页`
  }, [page])

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const navigate = React.useCallback((next: PageId) => {
    setPage(next)
    setMobileNavOpen(false)
  }, [])

  const unreadCount = messages.filter((message) => message.unread).length
  const needsYouCount = items.filter((item) => item.status === 'needs_you').length
  const activeAgents = agents.filter((agent) => agent.status === 'active').length
  const navItems = React.useMemo(
    () =>
      buildNavItems({
        needsYou: needsYouCount,
        unread: unreadCount,
        activeAgents,
      }),
    [needsYouCount, unreadCount, activeAgents],
  )

  const selectedItem = items.find((item) => item.id === selectedItemId) ?? null

  const openItem = (item: AttentionItem) => {
    setSelectedItemId(item.id)
    setDetailOpen(true)
  }

  const completeItem = (id: string) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id ? { ...item, status: 'done' as const, progress: 100 } : item,
      ),
    )
  }

  const reopenItem = (id: string) => {
    setItems((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'needs_you' as const,
              progress: Math.min(item.progress, 90),
            }
          : item,
      ),
    )
  }

  const resetDemoData = React.useCallback(() => {
    setItems(itemsSeed.map((item) => ({ ...item })))
    setMessages(mailSeed.map((message) => ({ ...message })))
    setAgents(agentsSeed.map((agent) => ({ ...agent })))
  }, [])

  const refreshDemo = () => {
    resetDemoData()
    setLoading(true)
    window.setTimeout(() => setLoading(false), 350)
    toast('已刷新演示数据', { description: '已恢复初始演示内容。' })
  }

  return (
    <div className="min-h-screen bg-background text-foreground" data-testid="experiment-app">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r md:block">
        <SidebarContent page={page} items={navItems} onNavigate={navigate} />
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col md:pl-60">
        <Topbar
          page={page}
          unreadCount={unreadCount}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenCommand={() => setCommandOpen(true)}
          onNavigate={navigate}
        />

        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-3 py-5 sm:px-5 sm:py-6 lg:px-8">
          {page === 'today' && (
            <TodayPage
              items={items}
              isLoading={loading}
              onOpenItem={openItem}
              onCompleteItem={completeItem}
              onReopenItem={reopenItem}
              onClearDone={() =>
                setItems((current) => current.filter((item) => item.status !== 'done'))
              }
              onRefresh={refreshDemo}
            />
          )}
          {page === 'inbox' && (
            <InboxPage
              messages={messages}
              onSetRead={(id, unread) =>
                setMessages((current) =>
                  current.map((message) => (message.id === id ? { ...message, unread } : message)),
                )
              }
              onArchive={(id) => setMessages((current) => current.filter((message) => message.id !== id))}
              onMarkAllRead={() => {
                setMessages((current) => current.map((message) => ({ ...message, unread: false })))
                toast('已全部标为已读（演示）')
              }}
            />
          )}
          {page === 'calendar' && <CalendarPage />}
          {page === 'agents' && (
            <AgentsPage
              agents={agents}
              onSetStatus={(id, status) =>
                setAgents((current) =>
                  current.map((agent) => (agent.id === id ? { ...agent, status } : agent)),
                )
              }
            />
          )}
          {page === 'settings' && <SettingsPage onResetDemoData={resetDemoData} />}
        </main>

        <footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
          Personal UI · shadcn/ui 实验页 · 全部为演示数据，没有后端或真实操作
        </footer>
      </div>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-[260px] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>导航菜单</SheetTitle>
          </SheetHeader>
          <SidebarContent page={page} items={navItems} onNavigate={navigate} />
        </SheetContent>
      </Sheet>

      <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} onNavigate={navigate} />

      <Sheet
        open={detailOpen}
        onOpenChange={(open) => {
          setDetailOpen(open)
          if (!open) setSelectedItemId(null)
        }}
      >
        <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-lg">
          {selectedItem && (
            <>
              <SheetHeader className="space-y-3 pr-6 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{statusLabels[selectedItem.status]}</Badge>
                  <Badge variant="outline">{impactLabels[selectedItem.impact]}</Badge>
                  <Badge variant="outline">{selectedItem.domain}</Badge>
                  <span className="text-xs text-muted-foreground">演示事项</span>
                </div>
                <SheetTitle className="text-lg leading-snug" data-testid="detail-title">
                  {selectedItem.title}
                </SheetTitle>
                <p className="text-sm text-muted-foreground">{selectedItem.why}</p>
              </SheetHeader>

              <Separator className="my-4" />

              <div className="space-y-5">
                <div className="rounded-lg border bg-muted/40 p-3 text-sm leading-relaxed">
                  {selectedItem.summary}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>进度（演示）</span>
                    <span className="tabular-nums">{selectedItem.progress}%</span>
                  </div>
                  <Progress value={selectedItem.progress} aria-label="事项进度" />
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-medium">处理步骤</h3>
                  <ul className="space-y-2">
                    {selectedItem.steps.map((step) => (
                      <li key={step.label} className="flex items-center gap-2 text-sm">
                        {step.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className={cn(step.done && 'text-muted-foreground line-through')}>
                          {step.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <div className="text-xs text-muted-foreground">截止时间</div>
                    <div className="mt-0.5 inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      {selectedItem.due}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">负责人</div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="text-[10px]">{selectedItem.owner.initials}</AvatarFallback>
                      </Avatar>
                      {selectedItem.owner.name}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">来源</div>
                    <div className="mt-0.5">{selectedItem.source}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">标签</div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedItem.tags.map((tag) => (
                        <Badge key={tag} variant="secondary" className="font-normal">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedItem.status !== 'done' ? (
                    <Button
                      data-testid="detail-complete"
                      onClick={() => {
                        completeItem(selectedItem.id)
                        toast.success('已标记为完成（演示）', { description: `「${selectedItem.title}」` })
                        setDetailOpen(false)
                      }}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      标记完成
                    </Button>
                  ) : (
                    <Button
                      data-testid="detail-reopen"
                      onClick={() => {
                        reopenItem(selectedItem.id)
                        toast('已重新打开事项（演示）', { description: `「${selectedItem.title}」` })
                      }}
                    >
                      <RotateCw className="h-4 w-4" />
                      重新打开
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    onClick={() =>
                      toast('已稍后提醒（演示）', { description: `将在今天 17:00 再次显示「${selectedItem.title}」。` })
                    }
                  >
                    <AlarmClock className="h-4 w-4" />
                    稍后提醒
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => toast('已复制演示链接', { description: `personal-ui://demo/${selectedItem.id}` })}
                  >
                    <Copy className="h-4 w-4" />
                    复制链接
                  </Button>
                  <Button variant="ghost" asChild>
                    <a
                      href="https://ui.shadcn.com/"
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => toast('将打开 shadcn/ui 官网')}
                    >
                      <ExternalLink className="h-4 w-4" />
                      shadcn/ui
                    </a>
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Toaster closeButton position="bottom-right" />
    </div>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <TooltipProvider delayDuration={200}>
        <ExperimentApp />
      </TooltipProvider>
    </ThemeProvider>
  )
}
