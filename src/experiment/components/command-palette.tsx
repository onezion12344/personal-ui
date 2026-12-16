import {
  Bot,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  Moon,
  Plus,
  Settings,
  Sun,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/experiment/components/ui/command'
import { useTheme } from '@/experiment/components/theme-provider'
import type { PageId } from '@/experiment/lib/types'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onNavigate: (page: PageId) => void
}

const pages: { id: PageId; label: string; icon: typeof Inbox }[] = [
  { id: 'today', label: '今天', icon: LayoutDashboard },
  { id: 'inbox', label: '收件箱', icon: Inbox },
  { id: 'calendar', label: '日历', icon: CalendarDays },
  { id: 'agents', label: '代理', icon: Bot },
  { id: 'settings', label: '设置', icon: Settings },
]

export function CommandPalette({ open, onOpenChange, onNavigate }: CommandPaletteProps) {
  const { resolvedTheme, setTheme } = useTheme()

  const run = (action: () => void) => {
    onOpenChange(false)
    action()
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="搜索页面或快捷操作…" data-testid="command-input" />
      <CommandList>
        <CommandEmpty>没有匹配的结果。</CommandEmpty>
        <CommandGroup heading="页面">
          {pages.map((page) => {
            const Icon = page.icon
            return (
              <CommandItem
                key={page.id}
                value={`${page.label} ${page.id}`}
                onSelect={() => run(() => onNavigate(page.id))}
              >
                <Icon />
                <span>{page.label}</span>
              </CommandItem>
            )
          })}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="快捷操作">
          <CommandItem
            value="切换主题 深色 浅色 theme"
            onSelect={() =>
              run(() => {
                const next = resolvedTheme === 'dark' ? 'light' : 'dark'
                setTheme(next)
                toast(`已切换为${next === 'dark' ? '深色' : '浅色'}主题`)
              })
            }
          >
            {resolvedTheme === 'dark' ? <Sun /> : <Moon />}
            <span>切换主题</span>
            <CommandShortcut>
              {resolvedTheme === 'dark' ? '浅色' : '深色'}
            </CommandShortcut>
          </CommandItem>
          <CommandItem
            value="新建事项 添加 new item"
            onSelect={() => run(() => toast('新建事项（演示）', { description: '静态演示不会创建真实条目。' }))}
          >
            <Plus />
            <span>新建事项</span>
          </CommandItem>
          <CommandItem
            value="刷新演示数据 refresh"
            onSelect={() => run(() => toast('演示数据已是最新', { description: '全部为本地静态内容。' }))}
          >
            <Plus className="opacity-0" aria-hidden />
            <span>刷新演示数据</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
