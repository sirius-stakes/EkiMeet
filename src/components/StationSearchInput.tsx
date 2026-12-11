import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Check, Search, X } from 'lucide-react'
import type { Station } from '../types/transit'
import { filterStations, findStation, normalizeStationQuery } from '../utils/stations'

interface StationSearchInputProps {
  stations: Station[]
  stationId: string
  onSelect: (stationId: string) => void
  placeholder?: string
  ariaLabel?: string
  inputId?: string
  disabled?: boolean
  emptyHint?: string
}

const DEFAULT_EMPTY_HINT =
  '見つからない場合は、最寄りの主要駅を選択し右の『+0分』で調整してください。'

function findExactStation(stations: Station[], value: string): Station | undefined {
  const query = normalizeStationQuery(value)
  if (!query) return undefined
  return stations.find(
    (station) =>
      normalizeStationQuery(station.name) === query || normalizeStationQuery(station.kana) === query,
  )
}

export function StationSearchInput({
  stations,
  stationId,
  onSelect,
  placeholder = '駅名・読み・路線名で検索',
  ariaLabel = '駅名を検索',
  inputId,
  disabled = false,
  emptyHint = DEFAULT_EMPTY_HINT,
}: StationSearchInputProps) {
  const generatedId = useId()
  const resolvedInputId = inputId ?? generatedId
  const listId = `${resolvedInputId}-list`
  const inputRef = useRef<HTMLInputElement>(null)
  const selected = findStation(stations, stationId)
  const selectedName = selected?.name
  const [query, setQuery] = useState(selectedName ?? '')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (selectedName) setQuery(selectedName)
  }, [selectedName])

  const matches = useMemo(() => filterStations(stations, query), [stations, query])
  const activeOptionId =
    open && matches.length > 0 ? `${resolvedInputId}-option-${activeIndex}` : undefined

  const choose = (station: Station) => {
    setQuery(station.name)
    onSelect(station.id)
    setOpen(false)
    setActiveIndex(0)
  }

  const handleChange = (value: string) => {
    setQuery(value)
    setOpen(true)
    setActiveIndex(0)
    const exact = findExactStation(stations, value)
    if (exact) {
      onSelect(exact.id)
      return
    }
    if (stationId) onSelect('')
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => (matches.length > 0 ? (index + 1) % matches.length : 0))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) =>
        matches.length > 0 ? (index - 1 + matches.length) % matches.length : 0,
      )
      return
    }
    if (event.key === 'Enter') {
      const station = matches[activeIndex]
      if (open && station && query.trim().length > 0) {
        event.preventDefault()
        choose(station)
      }
      return
    }
    if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const showClosedHint = !open && !selected && query.trim().length > 0 && matches.length === 0

  return (
    <div className="relative">
      <Search
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-3 text-muted"
      />
      <input
        ref={inputRef}
        id={resolvedInputId}
        type="text"
        role="combobox"
        aria-label={ariaLabel}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={activeOptionId}
        autoComplete="off"
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(event) => handleChange(event.target.value)}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKeyDown}
        className="h-9 w-full rounded-md border border-line bg-surface pl-8 pr-8 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none disabled:cursor-not-allowed disabled:bg-canvas"
      />
      {query ? (
        <button
          type="button"
          aria-label="入力をクリア"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            setQuery('')
            onSelect('')
            inputRef.current?.focus()
            setOpen(false)
          }}
          className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
        >
          <X size={13} aria-hidden="true" />
        </button>
      ) : null}
      {selected ? (
        <span className="pointer-events-none absolute right-8 top-2.5 text-signal" aria-hidden="true">
          <Check size={13} />
        </span>
      ) : null}

      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label="駅の検索結果"
          className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-md border border-line bg-surface"
        >
          {matches.length > 0 ? (
            matches.map((station, index) => (
              <button
                key={station.id}
                id={`${resolvedInputId}-option-${index}`}
                type="button"
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(station)}
                className={`block w-full border-b border-line px-3 py-2 text-left last:border-b-0 ${
                  index === activeIndex ? 'bg-canvas' : 'bg-surface hover:bg-canvas'
                }`}
              >
                <span className="flex min-w-0 items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">{station.name}</span>
                  <span className="shrink-0 text-[10px] text-muted">{station.area}</span>
                </span>
                <span className="mt-0.5 block truncate text-[11px] text-muted">
                  {station.kana}｜{station.lines.slice(0, 2).join('・')}
                </span>
              </button>
            ))
          ) : (
            <p className="px-3 py-3 text-[11px] leading-5 text-muted">{emptyHint}</p>
          )}
        </div>
      ) : null}

      {showClosedHint ? (
        <p className="mt-1 text-[10px] leading-4 text-muted">{emptyHint}</p>
      ) : null}
    </div>
  )
}
