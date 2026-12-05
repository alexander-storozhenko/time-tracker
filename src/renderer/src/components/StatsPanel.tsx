import {
  Badge,
  Button,
  Card,
  Empty,
  EmptyDescription,
  Meter,
  SectionHeader,
  Separator,
  Stat,
  StatGroup,
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@morze/ui'
import { accentTone } from '@/lib/accents'
import { t } from '@/lib/i18n'
import type { DayStats, TaskTotal } from '@shared/types'
import { useStats } from '@/lib/useStats'
import { formatCompact, formatDuration } from '@/lib/time'
import { ChartIcon, ClockIcon, DownloadIcon, FlameIcon } from './icons'

function TaskRow({ task, max }: { task: TaskTotal; max: number }): React.JSX.Element {
  return (
    <div className="stat-row" style={accentTone(task.accent)}>
      <span className="stat-row__title" title={task.title}>
        {task.title}
      </span>
      <span className="stat-row__value num">{formatCompact(task.seconds)}</span>
      <Meter className="stat-row__bar" size="sm" value={task.seconds} max={max || 1} />
    </div>
  )
}

function Sparkline({ stats }: { stats: DayStats }): React.JSX.Element {
  const peak = Math.max(...stats.bands, 1)
  const labels = ['8–10', '10–12', '12–14', '14–16', '16–18', '18–20', '20–22']
  const spoken = stats.bands
    .map((sec, i) => (sec > 0 ? `${labels[i]} — ${formatCompact(sec)}` : null))
    .filter(Boolean)
    .join(', ')

  return (
    <div style={{ ['--tone' as string]: 'var(--mz-primary-rgb)' }}>
      <div className="spark" role="img" aria-label={t().hoursAria(spoken || t().hoursEmpty)}>
        {stats.bands.map((seconds, index) => (
          <Tooltip key={index}>
            <TooltipTrigger asChild>
              <i
                data-empty={seconds === 0}
                style={{ height: `${Math.max(5, (seconds / peak) * 100)}%` }}
              />
            </TooltipTrigger>
            <TooltipContent>
              {labels[index]} · {formatCompact(seconds)}
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      {/* Bars without a scale are decoration; three ticks are enough to read them. */}
      <div className="spark-axis" aria-hidden="true">
        <span>08</span>
        <span>14</span>
        <span>22</span>
      </div>
    </div>
  )
}

function DayBlock({
  title,
  stats,
  limit,
  emptyText
}: {
  title: string
  stats: DayStats
  limit: number
  emptyText: string
}): React.JSX.Element {
  const max = stats.tasks[0]?.seconds ?? 0
  const shown = stats.tasks.slice(0, limit)
  const restSec = stats.tasks.slice(limit).reduce((sum, t) => sum + t.seconds, 0)

  return (
    <section className="stat-block">
      <SectionHeader
        as="h3"
        title={title}
        actions={<span className="num">{formatDuration(stats.totalSec)}</span>}
      />

      {stats.tasks.length === 0 ? (
        <Empty className="stat-block__empty">
          <EmptyDescription>{emptyText}</EmptyDescription>
        </Empty>
      ) : (
        <>
          {shown.map((task) => (
            <TaskRow key={task.key} task={task} max={max} />
          ))}
          {restSec > 0 && (
            <div className="stat-row" style={accentTone('slate')}>
              <span className="stat-row__title">{t().restRow(stats.tasks.length - limit)}</span>
              <span className="stat-row__value num">{formatCompact(restSec)}</span>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export function StatsPanel({
  inDrawer = false,
  onExport
}: {
  inDrawer?: boolean
  onExport?: () => void
}): React.JSX.Element {
  const { today: todayStats, yesterday: yesterdayStats, streak } = useStats()

  const delta = todayStats.totalSec - yesterdayStats.totalSec
  const hasComparison = yesterdayStats.totalSec > 0

  const body = (
    <div className="stats">
      {onExport &&
        (inDrawer ? (
          // The drawer's Sheet header already says «Статистика».
          <Button variant="ghost" size="xs" className="stats__export" onClick={onExport}>
            <DownloadIcon width={14} height={14} /> {t().exportWord}
          </Button>
        ) : (
          <SectionHeader
            title={t().stats}
            actions={
              <Button variant="ghost" size="xs" onClick={onExport}>
                <DownloadIcon width={14} height={14} /> {t().exportWord}
              </Button>
            }
          />
        ))}

      <DayBlock title={t().today} stats={todayStats} limit={5} emptyText={t().todayEmptyText} />

      {todayStats.totalSec > 0 && <Sparkline stats={todayStats} />}

      {hasComparison && (
        <Badge variant="soft" tone={delta >= 0 ? 'success' : undefined} className="stats__delta">
          <ChartIcon width={14} height={14} />
          {delta >= 0 ? '+' : '−'}
          {formatDuration(Math.abs(delta))} {t().vsYesterday}
        </Badge>
      )}

      <StatGroup minItemWidth={110}>
        <Stat
          label={
            <>
              <ClockIcon width={12} height={12} /> {t().byLimitKpi}
            </>
          }
          value={<span className="num">{todayStats.completed}</span>}
        />
        <Stat
          label={
            <>
              <FlameIcon width={12} height={12} /> {t().streakDays}
            </>
          }
          value={<span className="num">{streak}</span>}
        />
        <Stat
          label={t().longestKpi}
          value={<span className="num">{formatCompact(todayStats.longestSec)}</span>}
        />
        <Stat label={t().runsKpi} value={<span className="num">{todayStats.runs}</span>} />
      </StatGroup>

      <Separator />

      <DayBlock
        title={t().yesterday}
        stats={yesterdayStats}
        limit={4}
        emptyText={t().yesterdayEmptyText}
      />
    </div>
  )

  if (inDrawer) return <div className="stats-drawer scroll-y">{body}</div>

  return (
    <Card className="stats-col scroll-y" aria-label={t().stats}>
      {body}
    </Card>
  )
}
