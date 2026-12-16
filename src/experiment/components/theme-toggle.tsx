import { Monitor, Moon, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { useTheme, type Theme } from '@/experiment/components/theme-provider'
import { Button } from '@/experiment/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/experiment/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/experiment/components/ui/tooltip'

const options: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor },
]

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const Icon = resolvedTheme === 'dark' ? Moon : Sun

  const choose = (next: Theme, label: string) => {
    setTheme(next)
    toast(`已切换为${label}主题`, { description: '演示偏好仅保存在此浏览器。' })
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="切换主题" data-testid="theme-toggle">
              <Icon className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>切换主题</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-40">
        {options.map((option) => {
          const OptionIcon = option.icon
          return (
            <DropdownMenuItem
              key={option.value}
              onClick={() => choose(option.value, option.label)}
              className="justify-between"
            >
              <span className="flex items-center gap-2">
                <OptionIcon className="h-4 w-4" />
                {option.label}
              </span>
              {theme === option.value && <span className="text-xs text-muted-foreground">当前</span>}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
