import { useEffect, useRef, useState } from 'react'
import { FolderOpen, Save, Trash2, X } from 'lucide-react'
import type { MemberInput, SavedGroup, Station } from '../types/transit'

interface GroupDialogProps {
  open: boolean
  intent: 'save' | 'load'
  groups: SavedGroup[]
  members: MemberInput[]
  stations: Station[]
  onClose: () => void
  onSave: (name: string) => void
  onLoad: (group: SavedGroup) => void
  onDelete: (groupId: string) => void
}

function memberSummary(members: MemberInput[], stations: Station[]): string {
  if (members.length === 0) return 'メンバーなし'
  return members
    .map((member) => {
      const station = stations.find((item) => item.id === member.stationId)
      const stationLabel = station?.name ?? '駅未設定'
      const extra = member.extraMinutes > 0 ? `＋${member.extraMinutes}分` : ''
      return `${member.name || 'メンバー'}（${stationLabel}${extra}）`
    })
    .join(' / ')
}

export function GroupDialog({
  open,
  intent,
  groups,
  members,
  stations,
  onClose,
  onSave,
  onLoad,
  onDelete,
}: GroupDialogProps) {
  const [name, setName] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setName('')
    const timer = window.setTimeout(() => nameRef.current?.focus(), 50)
    return () => window.clearTimeout(timer)
  }, [open, intent])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  const currentSummary = memberSummary(members, stations)
  const canSave = name.trim().length > 0

  return (
    <div
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-dialog-title"
        className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-lg border border-line bg-surface sm:rounded-lg"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
          <div>
            <h2 id="group-dialog-title" className="text-sm font-bold">
              保存グループ
            </h2>
            <p className="mt-1 text-[11px] leading-5 text-muted">
              メンバー構成をこのブラウザに保存・呼び出しできます。
            </p>
          </div>
          <button
            type="button"
            aria-label="閉じる"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (canSave) onSave(name.trim())
            }}
          >
            <div className="flex items-center gap-1.5">
              <Save size={13} className="text-muted" aria-hidden="true" />
              <p className="text-[11px] font-medium text-ink">
                {intent === 'save' ? '現在のメンバーを保存' : '現在のメンバーに名前を付けて保存'}
              </p>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-muted">{currentSummary}</p>
            <div className="mt-2 flex gap-2">
              <input
                ref={nameRef}
                type="text"
                value={name}
                maxLength={30}
                onChange={(event) => setName(event.target.value)}
                placeholder="例：大学サークル"
                aria-label="グループ名"
                className="h-9 min-w-0 flex-1 rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-muted/70 focus:border-ink focus:outline-none"
              />
              <button
                type="submit"
                disabled={!canSave}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-signal px-3 text-xs font-medium text-white hover:bg-signal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Save size={13} aria-hidden="true" />
                保存
              </button>
            </div>
          </form>

          <div className="mt-5 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <FolderOpen size={13} className="text-muted" aria-hidden="true" />
                <p className="text-[11px] font-medium text-ink">保存済みグループ</p>
              </div>
              <span className="font-num text-[10px] tabular-nums text-muted">{groups.length}件</span>
            </div>

            {groups.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {groups.map((group) => (
                  <li key={group.id} className="rounded-md border border-line px-3 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{group.name}</p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-muted">
                          {memberSummary(group.members, stations)}
                        </p>
                        <p className="mt-1 text-[10px] text-muted">
                          <span className="font-num tabular-nums">{group.members.length}</span>名
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLoad(group)}
                          className="inline-flex h-8 items-center rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                        >
                          呼び出す
                        </button>
                        <button
                          type="button"
                          aria-label={`${group.name}を削除`}
                          title="このグループを削除"
                          onClick={() => {
                            if (window.confirm(`「${group.name}」を削除しますか？`)) onDelete(group.id)
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-line text-muted hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-md border border-line bg-canvas px-3 py-3 text-[11px] leading-5 text-muted">
                保存済みグループはまだありません。上のフォームから名前を付けて保存してください。
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
