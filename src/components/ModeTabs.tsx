import type { SearchMode } from '../types/transit'

interface ModeTabsProps {
  mode: SearchMode
  onChange: (mode: SearchMode) => void
}

const MODE_OPTIONS: { id: SearchMode; label: string }[] = [
  { id: 'recommend', label: 'おまかせ推薦' },
  { id: 'compare', label: '候補駅から比較' },
]

export function ModeTabs({ mode, onChange }: ModeTabsProps) {
  return (
    <div role="tablist" aria-label="検索モード" className="flex items-center gap-6 border-b border-line">
      {MODE_OPTIONS.map((option) => {
        const selected = mode === option.id
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(option.id)}
            className={`-mb-px border-b-2 px-0.5 pb-3 pt-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
              selected
                ? 'border-signal text-ink'
                : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
