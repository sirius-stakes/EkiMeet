import { Copy, FolderOpen, TrainFront } from 'lucide-react'

interface HeaderProps {
  onCopyShare: () => void
  onOpenGroups: () => void
  copied?: boolean
}

export function Header({ onCopyShare, onOpenGroups, copied = false }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-canvas">
            <TrainFront size={18} strokeWidth={1.8} className="text-ink" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-none tracking-tight text-ink">EkiMeet</h1>
            <p className="mt-1 truncate text-[11px] text-muted sm:text-xs">首都圏・集合駅ファインダー</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onCopyShare}
            aria-label={copied ? 'コピーしました' : '共有URLをコピー'}
            title={copied ? 'コピーしました' : '共有URLをコピー'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal sm:px-3 ${
              copied
                ? 'border-signal bg-signal text-white hover:bg-signal-hover'
                : 'border-line bg-surface text-ink hover:bg-canvas'
            }`}
          >
            <Copy size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{copied ? 'コピーしました' : '共有URLをコピー'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenGroups}
            aria-label="保存グループを開く"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-ink hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal sm:px-3"
          >
            <FolderOpen size={14} aria-hidden="true" />
            <span className="hidden sm:inline">保存グループ</span>
          </button>
        </div>
      </div>
    </header>
  )
}
