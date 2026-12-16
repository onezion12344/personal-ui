import { Bot, Info, MoreHorizontal, Pause, Play, RefreshCw, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/experiment/components/ui/card'
import { Avatar, AvatarFallback } from '@/experiment/components/ui/avatar'
import { Progress } from '@/experiment/components/ui/progress'
import { Separator } from '@/experiment/components/ui/separator'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/experiment/components/ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/experiment/components/ui/dropdown-menu'
import type { AgentInfo } from '@/experiment/lib/mock-data'
import { cn } from '@/experiment/lib/utils'

interface AgentsPageProps {
  agents: AgentInfo[]
  onSetStatus: (id: string, status: AgentInfo['status']) => void
}

const statusLabels: Record<AgentInfo['status'], string> = {
  active: '运行中',
  idle: '空闲',
  paused: '已暂停',
}

const statusStyles: Record<AgentInfo['status'], string> = {
  active: 'border-transparent bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
  idle: 'border-transparent bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300',
  paused: 'border-transparent bg-secondary text-secondary-foreground',
}

const statusDots: Record<AgentInfo['status'], string> = {
  active: 'bg-emerald-500 animate-pulse',
  idle: 'bg-amber-500',
  paused: 'bg-muted-foreground',
}

export function AgentsPage({ agents, onSetStatus }: AgentsPageProps) {
  const activeCount = agents.filter((agent) => agent.status === 'active').length

  return (
    <div className="space-y-6" data-testid="page-agents">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">代理</h2>
            <Badge variant="secondary" className="text-[11px]">
              演示数据
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeCount} 个代理在运行 · 所有任务均为模拟，不会触发真实操作
          </p>
        </div>
        <Button size="sm" onClick={() => toast('已模拟运行全部代理', { description: '演示模式不会执行真实任务。' })}>
          <Play className="h-4 w-4" />
          运行全部
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {agents.map((agent) => (
          <Card key={agent.id} className="transition-shadow hover:shadow-md" data-testid={`agent-card-${agent.id}`}>
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <Avatar>
                  <AvatarFallback>{agent.initials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{agent.name}</CardTitle>
                    <Badge variant="outline" className={cn('gap-1.5 font-normal', statusStyles[agent.status])}>
                      <span className={cn('h-1.5 w-1.5 rounded-full', statusDots[agent.status])} />
                      {statusLabels[agent.status]}
                    </Badge>
                  </div>
                  <CardDescription className="mt-0.5">{agent.role}</CardDescription>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="-mr-2 -mt-1 h-8 w-8 shrink-0" aria-label={`代理操作：${agent.name}`}>
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuLabel>代理操作（演示）</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {agent.status === 'paused' ? (
                      <DropdownMenuItem
                        onClick={() => {
                          onSetStatus(agent.id, 'active')
                          toast(`已恢复 ${agent.name}`, { description: '演示状态仅保存在当前页面。' })
                        }}
                      >
                        <Play className="h-4 w-4" />
                        恢复运行
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem
                        onClick={() => {
                          onSetStatus(agent.id, 'paused')
                          toast(`已暂停 ${agent.name}`, { description: '演示状态仅保存在当前页面。' })
                        }}
                      >
                        <Pause className="h-4 w-4" />
                        暂停
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onClick={() =>
                        onSetStatus(agent.id, agent.status === 'active' ? 'idle' : 'active')
                      }
                    >
                      <RefreshCw className="h-4 w-4" />
                      切换空闲 / 运行
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => toast('查看运行日志（演示）', { description: `${agent.name} 最近一次：${agent.lastRun}` })}
                    >
                      <Sparkles className="h-4 w-4" />
                      查看日志
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">{agent.description}</p>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">当前任务进度（演示）</span>
                  <span className="font-medium tabular-nums">{agent.progress}%</span>
                </div>
                <Progress
                  value={agent.progress}
                  aria-label={`${agent.name} 进度`}
                  className={cn(agent.status === 'paused' && 'opacity-50')}
                />
              </div>
              <Separator />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Bot className="h-3.5 w-3.5" />
                  {agent.tasks}
                </span>
                <span>最近运行：{agent.lastRun}</span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="ml-auto inline-flex cursor-help items-center gap-1">
                      <Info className="h-3.5 w-3.5" />
                      说明
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>所有代理输出均为静态演示内容</TooltipContent>
                </Tooltip>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
