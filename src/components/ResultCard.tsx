import { useEffect, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MapPin,
  Route as RouteIcon,
} from 'lucide-react'
import type { StationEvaluation } from '../types/transit'
import { formatDecimal, formatInteger } from '../utils/format'
import {
  memberTransitUrl,
  spotSearchUrl,
  stationMapUrl,
  yahooTransitUrl,
} from '../utils/externalLinks'
import { RouteBar } from './RouteBar'

interface ResultCardProps {
  result: StationEvaluation
  rank: number
  routeScale: number
  compareNote: string
  meetTime?: string
}

export function ResultCard({ result, rank, routeScale, compareNote, meetTime }: ResultCardProps) {
  const [expanded, setExpanded] = useState(rank === 1)

  useEffect(() => {
    setExpanded(rank === 1)
  }, [rank])

  const isFirst = rank === 1
  const mapUrl = stationMapUrl(result.station, compareNote)
  const primaryRoute = result.memberRoutes[0]
  const detailsVisible = isFirst || expanded

  return (
    <article className="rounded-lg border border-line bg-surface" aria-label={`${rank}位 ${result.station.name}`}>
      <div className="px-4 py-4 sm:px-5">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md px-1.5 text-[11px] font-bold tabular-nums ${
              isFirst ? 'bg-signal text-white' : 'bg-canvas text-ink'
            }`}
          >
            {rank}位
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-bold leading-tight text-ink sm:text-xl">
              {result.station.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted sm:text-xs" title={result.station.lines.join('・')}>
              {result.station.area}・{result.station.lines.join('・')}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-md bg-canvas">
          <div className="px-3 py-2.5">
            <p className="text-[10px] leading-4 text-muted">平均移動時間</p>
            <p className="mt-0.5 font-num text-sm font-semibold tabular-nums text-ink">
              {formatInteger(result.averageMinutes)}分
            </p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-[10px] leading-4 text-muted">最大時間差</p>
            <p className="mt-0.5 font-num text-sm font-semibold tabular-nums text-ink">
              {formatInteger(result.maxTimeDifference)}分
            </p>
          </div>
          <div className="px-3 py-2.5">
            <p className="text-[10px] leading-4 text-muted">乗換回数</p>
            <p className="mt-0.5 font-num text-sm font-semibold tabular-nums text-ink">
              平均{formatDecimal(result.averageTransfers)}回
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {result.purposeCounts.map((item) => (
            <span
              key={item.purposeId}
              className="inline-flex items-center rounded-md border border-line bg-canvas px-2 py-1 text-[11px] text-ink"
            >
              <span className="text-muted">{item.label}</span>
              <span className="ml-1 font-num tabular-nums font-medium">約{item.count}件</span>
            </span>
          ))}
          <span className="inline-flex items-center rounded-md border border-line bg-canvas px-2 py-1 text-[11px] text-ink">
            <span className="text-muted">街の充実度</span>
            <span className="ml-1 font-num tabular-nums font-medium text-signal">{result.commercialGrade}</span>
          </span>
          {result.isFallback ? (
            <span className="text-[11px] text-muted">※一部条件の施設が少なめ</span>
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={mapUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-signal px-3 text-xs font-medium text-white hover:bg-signal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2"
          >
            <MapPin size={13} aria-hidden="true" />
            Googleマップで周辺を見る
            <ExternalLink size={11} aria-hidden="true" />
          </a>
          {primaryRoute ? (
            <a
              href={memberTransitUrl(primaryRoute.fromStationName, result.station.name)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-xs font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              <RouteIcon size={13} aria-hidden="true" />
              経路・ダイヤを見る
              <ExternalLink size={11} aria-hidden="true" />
            </a>
          ) : null}
          {!isFirst ? (
            <button
              type="button"
              onClick={() => setExpanded((current) => !current)}
              aria-expanded={expanded}
              className="inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
            >
              {expanded ? (
                <>
                  詳細を閉じる
                  <ChevronUp size={13} aria-hidden="true" />
                </>
              ) : (
                <>
                  詳細を見る
                  <ChevronDown size={13} aria-hidden="true" />
                </>
              )}
            </button>
          ) : null}
        </div>

        {detailsVisible ? (
          <div className="mt-4 space-y-4 border-t border-line pt-4">
            <div>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-medium text-ink">メンバー別の移動</p>
                <p className="text-[10px] text-muted">全カード共通の時間スケール</p>
              </div>
              <ul className="mt-2 space-y-3">
                {result.memberRoutes.map((route) => (
                  <li key={route.memberId}>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="min-w-0 truncate text-[11px] text-ink">
                        <span className="font-medium">{route.memberName || 'メンバー'}</span>
                        <span className="text-muted">
                          （{route.fromStationName}発{route.extraMinutes > 0 ? `＋${route.extraMinutes}分` : ''}）
                        </span>
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-2">
                        <a
                          href={yahooTransitUrl(route.fromStationName, result.station.name, meetTime)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] text-muted underline-offset-2 hover:text-ink hover:underline"
                          aria-label={`${route.memberName}のYahoo!乗換案内を開く`}
                        >
                          Yahoo!乗換
                          <ExternalLink size={9} aria-hidden="true" />
                        </a>
                        <a
                          href={memberTransitUrl(route.fromStationName, result.station.name)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[10px] text-muted underline-offset-2 hover:text-ink hover:underline"
                          aria-label={`${route.memberName}の経路をGoogleマップで開く`}
                        >
                          Google
                          <ExternalLink size={9} aria-hidden="true" />
                        </a>
                      </span>
                    </div>
                    <div className="mt-1">
                      <RouteBar
                        route={route}
                        maxMinutes={routeScale}
                        isOrigin={route.fromStationId === result.candidateStationId}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {result.matchedFacilities.length > 0 ? (
              <div>
                <p className="text-[11px] font-medium text-ink">目的に合うスポット</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.matchedFacilities.slice(0, 6).map((spot) => (
                    <a
                      key={spot}
                      href={spotSearchUrl(result.station, spot)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-line bg-surface px-2 py-1 text-[11px] text-muted hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      {spot}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            {result.aroundFacilities.length > 0 ? (
              <div>
                <p className="text-[11px] font-medium text-ink">周辺スポット</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.aroundFacilities.slice(0, 6).map((spot) => (
                    <a
                      key={spot}
                      href={spotSearchUrl(result.station, spot)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-line bg-canvas px-2 py-1 text-[11px] text-muted hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                    >
                      {spot}
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border-t border-line pt-3">
              <p className="text-[11px] font-medium text-ink">選定理由</p>
              <p className="mt-1 text-xs leading-6 text-muted">{result.reason}</p>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  )
}
