import {
  Bot,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  Settings,
  Sparkles,
} from 'lucide-react'
import { cn } from '@/experiment/lib/utils'
import type { PageId } from '@/experiment/lib/types'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Separator } from '@/experiment/components/ui/separator'

export interface NavItem {
  id: PageId
  label: string
  icon: typeof Inbox
  badge?: string | number
}

export function buildNavItems(counts: { needsYou: number; unread: number; activeAgents: number }): NavItem[] {
  return [
    { id: 'today', label: '今天', icon: LayoutDashboard, badge: counts.needsYou || undefined },
    { id: 'inbox', label: '收件箱', icon: Inbox, badge: counts.unread || undefined },
    { id: 'calendar', label: '日历', icon: CalendarDays },
    { id: 'agents', label: '代理', icon: Bot, badge: counts.activeAgents || undefined },
    { id: 'settings', label: '设置', icon: Settings },
  ]
}

interface SidebarContentProps {
  page: PageId
  items: NavItem[]
  onNavigate: (page: PageId) => void
}

export function SidebarContent({ page, items, onNavigate }: SidebarContentProps) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4 pr-12 md:pr-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold leading-tight">Personal UI</div>
          <div className="truncate text-[11px] text-muted-foreground">每日注意力面板</div>
        </div>
        <Badge variant="secondary" className="ml-auto text-[10px]" data-testid="demo-badge">
          演示
        </Badge>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="主导航">
        {items.map((item) => {
          const Icon = item.icon
          const active = page === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              data-testid={`nav-${item.id}`}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge !== undefined && (
                <Badge variant={active ? 'default' : 'secondary'} className="h-5 px-1.5 text-[11px]">
                  {item.badge}
                </Badge>
              )}
            </button>
          )
        })}
      </nav>

      <div className="p-3">
        <div className="rounded-lg border border-sidebar-border bg-background/60 p-3">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            演示模式
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
            所有事项、邮件、日程与图表均为模拟数据，没有后端或真实操作。
          </p>
        </div>
        <Separator className="my-3" />
        <Button
          variant="ghost"
          className="h-auto w-full justify-start gap-2 px-2 py-2"
          onClick={() => onNavigate('settings')}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
            演
          </span>
          <span className="min-w-0 text-left">
            <span className="block truncate text-xs font-medium">演示用户</span>
            <span className="block truncate text-[11px] text-muted-foreground">demo@example.com</span>
          </span>
        </Button>
      </div>
    </div>
  )
}
