import { useEffect, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import type { Station } from '../types/transit'
import { findStation } from '../utils/stations'
import { StationSearchInput } from './StationSearchInput'

const MAX_COMPARE_STATIONS = 5
const EXAMPLE_STATIONS = ['ikebukuro', 'akihabara']

interface ComparePanelProps {
  stations: Station[]
  compareStationIds: string[]
  onChange: (stationIds: string[]) => void
  note: string
  onNoteChange: (note: string) => void
}

export function ComparePanel({
  stations,
  compareStationIds,
  onChange,
  note,
  onNoteChange,
}: ComparePanelProps) {
  const [pendingStationId, setPendingStationId] = useState('')

  useEffect(() => {
    setPendingStationId('')
  }, [compareStationIds.length])

  const addStation = (stationId: string) => {
    if (!stationId) return
    if (compareStationIds.includes(stationId)) {
      setPendingStationId('')
      return
    }
    if (compareStationIds.length >= MAX_COMPARE_STATIONS) return
    onChange([...compareStationIds, stationId])
    setPendingStationId('')
  }

  const removeStation = (stationId: string) => {
    onChange(compareStationIds.filter((id) => id !== stationId))
  }

  return (
    <section className="rounded-lg border border-line bg-surface px-4 py-4 sm:px-5" aria-labelledby="compare-heading">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 id="compare-heading" className="text-sm font-bold">
            候補駅から比較
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            2〜5駅を選ぶと、移動時間・時間差・乗換だけで並べます。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(EXAMPLE_STATIONS)}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 self-start rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <Sparkles size={12} aria-hidden="true" />
          例：池袋 vs 秋葉原
        </button>
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap gap-1.5">
          {compareStationIds.map((stationId) => {
            const station = findStation(stations, stationId)
            return (
              <span
                key={stationId}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink"
              >
                {station?.name ?? stationId}
                <button
                  type="button"
                  aria-label={`${station?.name ?? stationId}を比較候補から削除`}
                  onClick={() => removeStation(stationId)}
                  className="inline-flex h-4 w-4 items-center justify-center rounded-md text-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                >
                  <X size={11} aria-hidden="true" />
                </button>
              </span>
            )
          })}
          {compareStationIds.length === 0 ? (
            <span className="text-[11px] text-muted">まだ候補駅がありません。</span>
          ) : null}
        </div>

        <div className="mt-2 max-w-sm">
          <StationSearchInput
            key={`compare-${compareStationIds.length}`}
            stations={stations}
            stationId={pendingStationId}
            onSelect={addStation}
            ariaLabel="比較する候補駅を追加"
            placeholder={
              compareStationIds.length >= MAX_COMPARE_STATIONS
                ? '候補駅は5駅までです'
                : '候補駅を駅名で検索して追加'
            }
            disabled={compareStationIds.length >= MAX_COMPARE_STATIONS}
            emptyHint="候補駅が見つかりません。別の駅名・読み・路線名で検索してください。"
          />
        </div>
        <p className="mt-1.5 text-[11px] leading-5 text-muted">
          {compareStationIds.length < 2
            ? '2駅以上選ぶと比較結果が表示されます。'
            : `${compareStationIds.length}駅を比較中。チップの × で入れ替えできます。`}
        </p>
      </div>

      <div className="mt-4 border-t border-line pt-3">
        <label htmlFor="compare-note" className="text-[11px] font-medium text-ink">
          目的メモ（任意）
        </label>
        <input
          id="compare-note"
          type="text"
          value={note}
          maxLength={60}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="例：アニメイト、ラウンドワン"
          className="mt-1.5 h-9 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none"
        />
        <p className="mt-1 text-[11px] leading-5 text-muted">
          Googleマップの周辺検索に反映されます。
        </p>
      </div>
    </section>
  )
}
