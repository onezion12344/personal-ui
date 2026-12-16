import * as React from 'react'
import {
  Archive,
  CheckCheck,
  Mail,
  MailOpen,
  MoreHorizontal,
  Paperclip,
  Reply,
  Search,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/experiment/components/ui/button'
import { Badge } from '@/experiment/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/experiment/components/ui/card'
import { Input } from '@/experiment/components/ui/input'
import { Textarea } from '@/experiment/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/experiment/components/ui/avatar'
import { Separator } from '@/experiment/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/experiment/components/ui/tabs'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/experiment/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/experiment/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/experiment/components/ui/sheet'
import { EmptyState } from '@/experiment/pages/today'
import type { MailMessage } from '@/experiment/lib/mock-data'
import { cn } from '@/experiment/lib/utils'

interface InboxPageProps {
  messages: MailMessage[]
  onSetRead: (id: string, unread: boolean) => void
  onArchive: (id: string) => void
  onMarkAllRead: () => void
}

export function InboxPage({ messages, onSetRead, onArchive, onMarkAllRead }: InboxPageProps) {
  const [filter, setFilter] = React.useState<'all' | 'unread'>('all')
  const [query, setQuery] = React.useState('')
  const [openId, setOpenId] = React.useState<string | null>(null)
  const [reply, setReply] = React.useState('')

  const openMessage = messages.find((message) => message.id === openId) ?? null
  const unreadCount = messages.filter((message) => message.unread).length

  const visible = messages.filter((message) => {
    if (filter === 'unread' && !message.unread) return false
    if (!query.trim()) return true
    const q = query.trim().toLowerCase()
    return (
      message.subject.toLowerCase().includes(q) ||
      message.from.toLowerCase().includes(q) ||
      message.preview.toLowerCase().includes(q) ||
      message.label.toLowerCase().includes(q)
    )
  })

  const open = (message: MailMessage) => {
    setOpenId(message.id)
    setReply('')
    if (message.unread) onSetRead(message.id, false)
  }

  return (
    <div className="space-y-6" data-testid="page-inbox">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">收件箱</h2>
            <Badge variant="secondary" className="text-[11px]">
              演示数据
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {unreadCount} 封未读 · 全部为模拟邮件，不会发送任何内容
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={onMarkAllRead} disabled={unreadCount === 0}>
          <CheckCheck className="h-4 w-4" />
          全部标为已读
        </Button>
      </div>

      <Card>
        <CardHeader className="gap-3 space-y-0 pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">消息列表</CardTitle>
              <CardDescription className="mt-1">点击主题查看内容并模拟回复</CardDescription>
            </div>
            <Tabs value={filter} onValueChange={(value) => setFilter(value as 'all' | 'unread')}>
              <TabsList>
                <TabsTrigger value="all" data-testid="inbox-filter-all">
                  全部
                </TabsTrigger>
                <TabsTrigger value="unread" data-testid="inbox-filter-unread">
                  未读
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-[11px]">
                      {unreadCount}
                    </Badge>
                  )}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="在演示邮件中搜索…"
              className="pl-8"
              aria-label="搜索邮件"
            />
          </div>
        </CardHeader>
        <CardContent className="px-0 pb-0 sm:px-0">
          {visible.length === 0 ? (
            <div className="px-4 pb-4 sm:px-5">
              <EmptyState
                icon={Mail}
                title="没有匹配的邮件"
                description="试试清空搜索词，或切换到「全部」查看演示邮件。"
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuery('')
                      setFilter('all')
                    }}
                  >
                    清除筛选
                  </Button>
                }
              />
            </div>
          ) : (
            <>
            <div className="hidden sm:block">
            <Table className="min-w-[620px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">发件人</TableHead>
                  <TableHead>主题</TableHead>
                  <TableHead className="hidden md:table-cell">标签</TableHead>
                  <TableHead className="w-[80px]">时间</TableHead>
                  <TableHead className="w-[52px] pr-5 text-right">
                    <span className="sr-only">操作</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((message) => (
                  <TableRow
                    key={message.id}
                    data-testid={`mail-row-${message.id}`}
                    data-unread={message.unread ? 'true' : 'false'}
                    className="cursor-pointer"
                    onClick={() => open(message)}
                  >
                    <TableCell className="pl-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback
                            className={cn(
                              message.unread && 'bg-primary text-primary-foreground',
                            )}
                          >
                            {message.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className={cn('text-sm', message.unread && 'font-semibold')}>
                            {message.from}
                          </div>
                          <div className="max-w-[120px] truncate text-xs text-muted-foreground">
                            {message.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <div className="flex items-center gap-2">
                        {message.unread && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-label="未读" />
                        )}
                        <span className={cn('truncate text-sm', message.unread && 'font-semibold')}>
                          {message.subject}
                        </span>
                        {message.attachment && (
                          <Paperclip className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground sm:block" />
                        )}
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                        {message.preview}
                      </p>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={message.unread ? 'default' : 'secondary'} className="font-normal">
                        {message.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {message.time}
                    </TableCell>
                    <TableCell className="pr-5 text-right" onClick={(event) => event.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`邮件操作：${message.subject}`}
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <DropdownMenuLabel>邮件操作（演示）</DropdownMenuLabel>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => onSetRead(message.id, !message.unread)}>
                            {message.unread ? (
                              <>
                                <MailOpen className="h-4 w-4" />
                                标为已读
                              </>
                            ) : (
                              <>
                                <Mail className="h-4 w-4" />
                                标为未读
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              onArchive(message.id)
                              toast('已归档（演示）', { description: `「${message.subject}」已从列表移除。` })
                            }}
                          >
                            <Archive className="h-4 w-4" />
                            归档
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
            <div className="divide-y sm:hidden" data-testid="inbox-mobile-list">
              {visible.map((message) => (
                <button
                  key={`mobile-${message.id}`}
                  type="button"
                  onClick={() => open(message)}
                  data-testid={`mail-mobile-row-${message.id}`}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:bg-muted"
                >
                  <Avatar className="mt-0.5 h-8 w-8">
                    <AvatarFallback className={cn(message.unread && 'bg-primary text-primary-foreground')}>
                      {message.initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cn('truncate text-sm', message.unread && 'font-semibold')}>
                        {message.from}
                      </span>
                      <span className="ml-auto shrink-0 text-xs text-muted-foreground">{message.time}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      {message.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" aria-label="未读" />}
                      <span className={cn('truncate text-sm', message.unread && 'font-semibold')}>
                        {message.subject}
                      </span>
                      {message.attachment && <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{message.preview}</p>
                    <Badge variant={message.unread ? 'default' : 'secondary'} className="mt-1.5 font-normal">
                      {message.label}
                    </Badge>
                  </div>
                </button>
              ))}
            </div>
            </>
          )}
        </CardContent>
      </Card>

      <Sheet open={openId !== null} onOpenChange={(next) => !next && setOpenId(null)}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-lg">
          {openMessage && (
            <>
              <SheetHeader className="space-y-3 pr-6 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{openMessage.label}</Badge>
                  <span className="text-xs text-muted-foreground">{openMessage.time}</span>
                </div>
                <SheetTitle className="text-lg leading-snug">{openMessage.subject}</SheetTitle>
                <SheetDescription className="flex items-center gap-2.5">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{openMessage.initials}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{openMessage.from}</span>
                    <span className="block truncate text-xs">{openMessage.email}</span>
                  </span>
                </SheetDescription>
              </SheetHeader>

              <Separator className="my-4" />

              <div className="space-y-4 text-sm leading-relaxed">
                <p className="whitespace-pre-line text-foreground/90">{openMessage.body}</p>
                {openMessage.attachment && (
                  <div className="flex items-center gap-2 rounded-md border bg-muted/40 px-3 py-2 text-xs">
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{openMessage.attachment}</span>
                    <Badge variant="outline" className="ml-auto text-[10px]">
                      演示附件
                    </Badge>
                  </div>
                )}
              </div>

              <Separator className="my-4" />

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Reply className="h-4 w-4" />
                  回复（演示）
                </div>
                <Textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="写一条模拟回复，不会真的发送…"
                  rows={4}
                  aria-label="回复内容"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    onClick={() => {
                      if (!reply.trim()) {
                        toast.error('请先写一点回复内容')
                        return
                      }
                      toast.success('已模拟发送回复', {
                        description: `收件人：${openMessage.email}（演示，不会真实发送）`,
                      })
                      setReply('')
                      setOpenId(null)
                    }}
                  >
                    <Send className="h-4 w-4" />
                    模拟发送
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => onSetRead(openMessage.id, !openMessage.unread)}
                  >
                    {openMessage.unread ? '标为已读' : '标为未读'}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setOpenId(null)
                      toast('收件箱内容仅为演示数据')
                    }}
                  >
                    关闭
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
