import * as React from 'react'
import { Monitor, Moon, Save, ShieldCheck, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/experiment/components/ui/card'
import { Input } from '@/experiment/components/ui/input'
import { Label } from '@/experiment/components/ui/label'
import { Separator } from '@/experiment/components/ui/separator'
import { Switch } from '@/experiment/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/experiment/components/ui/select'
import { useTheme, type Theme } from '@/experiment/components/theme-provider'
import { cn } from '@/experiment/lib/utils'

interface SettingsPageProps {
  onResetDemoData: () => void
}

const themeOptions: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: '浅色', icon: Sun },
  { value: 'dark', label: '深色', icon: Moon },
  { value: 'system', label: '跟随系统', icon: Monitor },
]

export function SettingsPage({ onResetDemoData }: SettingsPageProps) {
  const { theme, setTheme } = useTheme()
  const [displayName, setDisplayName] = React.useState('演示用户')
  const [email, setEmail] = React.useState('demo@example.com')
  const [language, setLanguage] = React.useState('zh-CN')
  const [timezone, setTimezone] = React.useState('Asia/Shanghai')
  const [digest, setDigest] = React.useState(true)
  const [attentionAlerts, setAttentionAlerts] = React.useState(true)
  const [agentAlerts, setAgentAlerts] = React.useState(false)

  return (
    <div className="space-y-6" data-testid="page-settings">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-2xl font-semibold tracking-tight">设置</h2>
          <Badge variant="secondary" className="text-[11px]">
            演示数据
          </Badge>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          这些选项只保存在当前浏览器，用于展示交互，不影响任何真实服务
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">外观</CardTitle>
            <CardDescription>选择浅色、深色或跟随系统</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map((option) => {
              const Icon = option.icon
              const active = theme === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setTheme(option.value)
                    toast(`已切换为${option.label}主题`)
                  }}
                  data-testid={`theme-option-${option.value}`}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-2 rounded-lg border p-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-accent/50',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {option.label}
                </button>
              )
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">通知（演示）</CardTitle>
            <CardDescription>控制哪些模拟提醒会出现</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="notify-digest">每日摘要</Label>
                <p className="text-xs text-muted-foreground">每天早上汇总需要关注的事项</p>
              </div>
              <Switch id="notify-digest" checked={digest} onCheckedChange={setDigest} />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="notify-attention">需要你处理时提醒</Label>
                <p className="text-xs text-muted-foreground">有待决定事项时给出提示</p>
              </div>
              <Switch id="notify-attention" checked={attentionAlerts} onCheckedChange={setAttentionAlerts} />
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label htmlFor="notify-agents">代理完成通知</Label>
                <p className="text-xs text-muted-foreground">后台演示任务结束时通知</p>
              </div>
              <Switch id="notify-agents" checked={agentAlerts} onCheckedChange={setAgentAlerts} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">个人资料与区域</CardTitle>
            <CardDescription>示例内容，请勿填写真实个人信息</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="display-name">显示名称</Label>
                <Input
                  id="display-name"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">邮箱</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="language">界面语言</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger id="language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="zh-CN">简体中文</SelectItem>
                    <SelectItem value="en">English（演示）</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="timezone">时区</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger id="timezone">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Shanghai">Asia/Shanghai</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="America/Los_Angeles">America/Los_Angeles</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                onClick={() =>
                  toast.success('设置已保存（演示）', {
                    description: '仅保存在当前页面会话，不会上传到任何服务器。',
                  })
                }
              >
                <Save className="h-4 w-4" />
                保存设置
              </Button>
              <span className="text-xs text-muted-foreground">
                当前：{displayName || '未命名'} · {language} · {timezone}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4" />
              演示数据
            </CardTitle>
            <CardDescription>此实验页面不连接后端，不包含真实个人信息</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-xl text-sm text-muted-foreground">
              所有事项、邮件、日程、代理与图表均为固定示例内容，刷新页面或重置即可恢复初始状态。
            </p>
            <Button
              variant="outline"
              onClick={() => {
                onResetDemoData()
                toast.success('已恢复初始演示数据')
              }}
            >
              重置演示数据
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
