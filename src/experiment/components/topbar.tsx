import { Bell, Menu, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/experiment/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/experiment/components/ui/dropdown-menu'
import { ThemeToggle } from '@/experiment/components/theme-toggle'
import { PAGE_TITLES, type PageId } from '@/experiment/lib/types'

interface TopbarProps {
  page: PageId
  unreadCount: number
  onOpenMobileNav: () => void
  onOpenCommand: () => void
  onNavigate: (page: PageId) => void
}

export function Topbar({
  page,
  unreadCount,
  onOpenMobileNav,
  onOpenCommand,
  onNavigate,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur supports-[backdrop-filter]:bg-background/60 sm:px-5">
      <SheetTriggerButton onOpenMobileNav={onOpenMobileNav} />

      <div className="flex min-w-0 items-center gap-2">
        <span className="hidden text-sm text-muted-foreground sm:inline">Personal UI</span>
        <span className="hidden text-muted-foreground sm:inline">/</span>
        <h1 className="truncate text-sm font-semibold" data-testid="topbar-title">
          {PAGE_TITLES[page]}
        </h1>
      </div>

      <button
        type="button"
        onClick={onOpenCommand}
        data-testid="command-trigger"
        className="ml-auto flex h-9 w-9 items-center justify-center rounded-md border bg-background text-sm text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:w-56 sm:justify-start sm:gap-2 sm:px-3"
        aria-label="打开命令面板"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">搜索或跳转…</span>
        <kbd className="ml-auto hidden items-center gap-0.5 rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex">
          ⌘K
        </kbd>
      </button>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="通知"
            className="relative"
            onClick={() =>
              toast('没有新的真实通知', { description: `收件箱中有 ${unreadCount} 封未读演示邮件。` })
            }
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>通知（演示）</TooltipContent>
      </Tooltip>

      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="账户菜单" className="hidden sm:inline-flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
              演
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span>演示用户</span>
              <span className="text-xs font-normal text-muted-foreground">demo@example.com</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => onNavigate('settings')}>设置</DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast('这是演示账户，无需登录', { description: '所有数据均为本地模拟。' })}>
            切换账户
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}

function SheetTriggerButton({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="md:hidden"
      aria-label="打开导航菜单"
      onClick={onOpenMobileNav}
      data-testid="mobile-nav-trigger"
    >
      <Menu className="h-4 w-4" />
    </Button>
  )
}

export function DemoTag() {
  return (
    <Badge variant="outline" className="text-[11px]">
      演示数据
    </Badge>
  )
}
