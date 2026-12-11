import type { MemberRouteDetail } from '../types/transit'
import { formatInteger } from '../utils/format'

interface RouteBarProps {
  route: MemberRouteDetail
  maxMinutes: number
  isOrigin: boolean
}

export function RouteBar({ route, maxMinutes, isOrigin }: RouteBarProps) {
  const scale = Math.max(30, maxMinutes)
  const percent = Math.max(0, Math.min(100, (route.totalMinutes / scale) * 100))
  const visualTransfers = Math.min(route.transfers, 5)
  const transferPositions = Array.from({ length: visualTransfers }, (_, index) => {
    const fraction = (index + 1) / (visualTransfers + 1)
    return percent * fraction
  })

  const lineNames = route.usedLines.slice(0, 3).join('・')
  let label: string
  if (isOrigin) {
    label =
      route.extraMinutes > 0
        ? `${formatInteger(route.totalMinutes)}分（出発駅＋${route.extraMinutes}分）`
        : '0分（出発駅）'
  } else {
    label = `${formatInteger(route.totalMinutes)}分・乗換${route.transfers}回${
      lineNames ? `（${lineNames}）` : ''
    }`
  }

  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
      <div
        className="relative h-4 flex-1"
        aria-hidden="true"
      >
        <div
          className="absolute top-1/2 h-[2px] -translate-y-1/2 bg-ink"
          style={{ left: 0, width: `${percent}%` }}
        />
        <div
          className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink"
          style={{ left: `${percent}%` }}
        />
        {transferPositions.map((position, index) => (
          <div
            key={`${route.memberId}-transfer-${index}`}
            className="absolute top-1/2 h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rotate-45 border border-ink bg-surface"
            style={{ left: `${position}%` }}
          />
        ))}
      </div>
      <p className="shrink-0 text-right text-[11px] leading-4 text-muted font-num tabular-nums sm:max-w-[58%]">
        {label}
      </p>
    </div>
  )
}
