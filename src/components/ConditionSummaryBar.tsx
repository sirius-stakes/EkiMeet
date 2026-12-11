import { ChevronUp } from 'lucide-react'
import type { SearchMode } from '../types/transit'

interface ConditionSummaryBarProps {
  mode: SearchMode
  memberStationNames: string[]
  purposeLabels: string[]
  compareStationNames: string[]
  meetTime: string
  onEdit: () => void
}

export function ConditionSummaryBar({
  mode,
  memberStationNames,
  purposeLabels,
  compareStationNames,
  meetTime,
  onEdit,
}: ConditionSummaryBarProps) {
  const membersText =
    memberStationNames.length > 0 ? memberStationNames.join('・') : '出発駅が未入力です'
  const parts = [membersText]
  if (mode === 'compare') {
    parts.push(compareStationNames.length > 0 ? `比較: ${compareStationNames.join(' vs ')}` : '比較駅が未設定')
  } else {
    parts.push(purposeLabels.length > 0 ? purposeLabels.join('・') : '目的が未選択')
  }
  if (meetTime) parts.push(`${meetTime} 集合`)

  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-2.5 py-2 lg:hidden">
      <span className="shrink-0 text-[11px] text-muted">条件:</span>
      <p className="min-w-0 flex-1 truncate text-[11px] tabular-nums text-ink">{parts.join(' / ')}</p>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-line bg-surface px-1.5 py-1 text-[11px] font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
      >
        条件を変更
        <ChevronUp size={10} aria-hidden="true" />
      </button>
    </div>
  )
}
