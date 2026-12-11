import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, ChevronDown, FolderOpen, Plus, RotateCcw, Save, Users, X } from 'lucide-react'
import type { MemberInput, Station } from '../types/transit'
import { createMemberId, createSampleMembers, nextMemberName } from '../utils/members'
import { StationSearchInput } from './StationSearchInput'

const MIN_MEMBERS = 2
const MAX_MEMBERS = 6
const EXTRA_MINUTE_OPTIONS = [0, 5, 10, 15, 20, 30]

interface MemberFormProps {
  stations: Station[]
  members: MemberInput[]
  onChange: (members: MemberInput[]) => void
  onOpenGroups: (intent: 'save' | 'load') => void
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
    >
      {children}
    </button>
  )
}

function ExtraMinutesButton({
  value,
  onChange,
}: {
  value: number
  onChange: (value: number) => void
}) {
  const [open, setOpen] = useState(false)
  const generatedId = useId()
  const listId = `${generatedId}-extra-minutes`
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`追加時間 +${value}分を変更`}
        onClick={() => setOpen((current) => !current)}
        className={`flex h-9 items-center gap-1 rounded-md border px-2 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal ${
          value > 0
            ? 'border-ink bg-surface text-ink'
            : 'border-line bg-surface text-muted hover:bg-canvas'
        }`}
      >
        <span className="font-num tabular-nums">+{value}分</span>
        <ChevronDown size={12} aria-hidden="true" />
      </button>

      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label="追加時間"
          className="absolute right-0 z-30 mt-1 w-40 rounded-md border border-line bg-surface p-1"
        >
          <p className="px-2 py-1.5 text-[10px] leading-4 text-muted">未収録駅の移動調整</p>
          {EXTRA_MINUTE_OPTIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              role="option"
              aria-selected={value === minutes}
              onClick={() => {
                onChange(minutes)
                setOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs tabular-nums ${
                value === minutes ? 'bg-canvas font-medium text-ink' : 'text-ink hover:bg-canvas'
              }`}
            >
              <span className="font-num">+{minutes}分</span>
              {value === minutes ? <Check size={12} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

export function MemberForm({ stations, members, onChange, onOpenGroups }: MemberFormProps) {
  const updateMember = (id: string, patch: Partial<MemberInput>) => {
    onChange(members.map((member) => (member.id === id ? { ...member, ...patch } : member)))
  }

  const removeMember = (id: string) => {
    if (members.length <= MIN_MEMBERS) return
    onChange(members.filter((member) => member.id !== id))
  }

  const addMember = () => {
    if (members.length >= MAX_MEMBERS) return
    onChange([
      ...members,
      { id: createMemberId(), name: nextMemberName(members), stationId: '', extraMinutes: 0 },
    ])
  }

  return (
    <section className="rounded-lg border border-line bg-surface" aria-labelledby="members-heading">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <div className="min-w-0">
          <h2 id="members-heading" className="text-sm font-bold">
            メンバーの出発駅
          </h2>
          <p className="mt-1 text-xs leading-5 text-muted">2〜6名。駅名は漢字・ひらがな・路線名で検索できます。</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <IconButton label="保存グループを読み込む" onClick={() => onOpenGroups('load')}>
            <FolderOpen size={15} aria-hidden="true" />
          </IconButton>
          <IconButton label="メンバー構成を保存" onClick={() => onOpenGroups('save')}>
            <Save size={15} aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <div className="px-4 py-4 sm:px-5">
        <div className="space-y-3">
          {members.map((member, index) => (
            <div key={member.id} className="rounded-md border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <Users size={14} className="shrink-0 text-muted" aria-hidden="true" />
                <input
                  type="text"
                  value={member.name}
                  maxLength={20}
                  aria-label={`メンバー${index + 1}の名前`}
                  onChange={(event) => updateMember(member.id, { name: event.target.value })}
                  className="min-w-0 flex-1 border-b border-transparent bg-transparent px-0.5 py-0.5 text-sm font-medium text-ink hover:border-line focus:border-ink focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`${member.name || `メンバー${index + 1}`}を削除`}
                  title={members.length <= MIN_MEMBERS ? '2名未満にはできません' : 'このメンバーを削除'}
                  disabled={members.length <= MIN_MEMBERS}
                  onClick={() => removeMember(member.id)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-2 flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <StationSearchInput
                    stations={stations}
                    stationId={member.stationId}
                    onSelect={(stationId) => updateMember(member.id, { stationId })}
                    ariaLabel={`${member.name || `メンバー${index + 1}`}の出発駅`}
                    placeholder="駅名・読み・路線名で検索"
                  />
                </div>
                <ExtraMinutesButton
                  value={member.extraMinutes}
                  onChange={(extraMinutes) => updateMember(member.id, { extraMinutes })}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addMember}
            disabled={members.length >= MAX_MEMBERS}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={13} aria-hidden="true" />
            メンバーを追加
          </button>
          <button
            type="button"
            onClick={() => onChange(createSampleMembers())}
            className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <RotateCcw size={12} aria-hidden="true" />
            サンプル入力
          </button>
          <span className="ml-auto text-[11px] text-muted">
            <span className="font-num tabular-nums">{members.length}</span> / {MAX_MEMBERS}名
          </span>
        </div>
      </div>
    </section>
  )
}
