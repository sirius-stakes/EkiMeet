import { Check, Clock, X } from 'lucide-react'
import type { PriorityMode, PurposeId } from '../types/transit'
import { PRIORITY_OPTIONS, PURPOSE_OPTIONS } from '../utils/labels'

interface PurposeSelectorProps {
  purposes: PurposeId[]
  onPurposesChange: (purposes: PurposeId[]) => void
  priority: PriorityMode
  onPriorityChange: (priority: PriorityMode) => void
  meetTime: string
  onMeetTimeChange: (meetTime: string) => void
  showPurposes: boolean
}

export function PurposeSelector({
  purposes,
  onPurposesChange,
  priority,
  onPriorityChange,
  meetTime,
  onMeetTimeChange,
  showPurposes,
}: PurposeSelectorProps) {
  const togglePurpose = (purpose: PurposeId) => {
    if (purposes.includes(purpose)) {
      onPurposesChange(purposes.filter((item) => item !== purpose))
      return
    }
    if (purposes.length < 2) {
      onPurposesChange([...purposes, purpose])
      return
    }
    onPurposesChange([purposes[1], purpose])
  }

  const purposeHint =
    purposes.length === 0
      ? '1つ以上選ぶと推薦を計算できます。'
      : purposes.length === 2
        ? '2つ選択中。3つ目を選ぶと古い選択と入れ替わります。'
        : '最大2つまで選べます。'

  return (
    <section className="rounded-lg border border-line bg-surface" aria-label="検索条件">
      {showPurposes ? (
        <div className="border-b border-line px-4 py-4 sm:px-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-sm font-bold">今回の目的</h2>
            <span className="text-[11px] text-muted">最大2つ</span>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PURPOSE_OPTIONS.map((option) => {
              const selected = purposes.includes(option.id)
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => togglePurpose(option.id)}
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
                    selected
                      ? 'border-signal bg-signal text-white'
                      : 'border-line bg-surface text-ink hover:bg-canvas'
                  }`}
                >
                  {selected ? <Check size={12} aria-hidden="true" /> : null}
                  {option.label}
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 text-[11px] leading-5 text-muted">{purposeHint}</p>
        </div>
      ) : null}

      <div className="border-b border-line px-4 py-4 sm:px-5">
        <h2 className="text-sm font-bold">決め方の基準</h2>
        <div
          role="group"
          aria-label="決め方の基準"
          className="mt-3 grid grid-cols-2 gap-1 rounded-md border border-line bg-canvas p-1 sm:grid-cols-4"
        >
          {PRIORITY_OPTIONS.map((option) => {
            const selected = priority === option.id
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onPriorityChange(option.id)}
                className={`rounded-md px-1 py-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
                  selected ? 'bg-signal text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {option.label}
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] leading-5 text-muted">
          {priority === 'balance'
            ? '移動時間の平均と最大時間差の両方を重視します。'
            : priority === 'fastest'
              ? '全員の平均移動時間が短くなる駅を優先します。'
              : priority === 'fewest_transfers'
                ? '乗り換えの負担を強く抑えて選びます。'
                : '周辺施設の充実度と目的達成しやすさを最も重視します。'}
        </p>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-sm font-bold">集合予定時刻</h2>
          <span className="text-[11px] text-muted">任意</span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <div className="relative flex h-9 flex-1 items-center rounded-md border border-line bg-surface focus-within:border-ink">
            <Clock size={14} className="ml-2.5 shrink-0 text-muted" aria-hidden="true" />
            <input
              type="time"
              value={meetTime}
              aria-label="集合予定時刻"
              onChange={(event) => onMeetTimeChange(event.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent px-2 font-num text-sm tabular-nums text-ink focus:outline-none"
            />
            {meetTime ? (
              <button
                type="button"
                aria-label="集合時刻をクリア"
                onClick={() => onMeetTimeChange('')}
                className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>
          <span className="w-14 shrink-0 text-right text-[11px] text-muted">
            {meetTime ? `${meetTime} 集合` : '指定なし'}
          </span>
        </div>
      </div>
    </section>
  )
}
