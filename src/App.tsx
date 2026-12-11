import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowDown, ArrowRight, MapPin } from 'lucide-react'
import type {
  MemberInput,
  PriorityMode,
  PurposeId,
  SavedGroup,
  SearchMode,
  SearchResult,
  TransitData,
} from './types/transit'
import { loadTransitData } from './utils/loadData'
import { searchStations } from './utils/pathfinder'
import { PURPOSE_LABELS, PRIORITY_LABELS } from './utils/labels'
import { createSampleMembers } from './utils/members'
import {
  createGroupId,
  loadSavedGroups,
  MAX_GROUPS,
  persistSavedGroups,
} from './utils/groups'
import { formatInteger } from './utils/format'
import {
  buildShareUrl,
  copyTextToClipboard,
  readShareState,
  syncUrlFromState,
  type ShareState,
} from './utils/urlShare'
import { Header } from './components/Header'
import { ModeTabs } from './components/ModeTabs'
import { MemberForm } from './components/MemberForm'
import { PurposeSelector } from './components/PurposeSelector'
import { ComparePanel } from './components/ComparePanel'
import { ConditionSummaryBar } from './components/ConditionSummaryBar'
import { ResultCard } from './components/ResultCard'
import { GroupDialog } from './components/GroupDialog'

interface SearchView {
  result: SearchResult | null
  error: string | null
  insufficient: 'members' | 'purposes' | 'compare' | null
}

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

function EmptyState({ title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-line bg-surface px-5 py-10 text-center">
      <MapPin size={20} className="mx-auto text-muted" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-bold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-muted">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-signal px-3 text-xs font-medium text-white hover:bg-signal-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2"
        >
          {actionLabel}
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function App() {
  const shared = useMemo(
    () => (typeof window !== 'undefined' ? readShareState(window.location.search) : null),
    [],
  )

  const [data, setData] = useState<TransitData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [mode, setMode] = useState<SearchMode>(() => shared?.mode ?? 'recommend')
  const [members, setMembers] = useState<MemberInput[]>(() => shared?.members ?? createSampleMembers())
  const [purposes, setPurposes] = useState<PurposeId[]>(() => shared?.purposes ?? ['izakaya', 'karaoke'])
  const [priority, setPriority] = useState<PriorityMode>(() => shared?.priority ?? 'balance')
  const [meetTime, setMeetTime] = useState<string>(() => shared?.meetTime ?? '')
  const [compareStationIds, setCompareStationIds] = useState<string[]>(
    () => shared?.compareStationIds ?? ['ikebukuro', 'akihabara'],
  )
  const [compareNote, setCompareNote] = useState<string>(() => shared?.compareNote ?? '')
  const [groups, setGroups] = useState<SavedGroup[]>(() => loadSavedGroups())
  const [groupDialog, setGroupDialog] = useState<'save' | 'load' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [inputsInView, setInputsInView] = useState(true)
  const inputSectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    loadTransitData()
      .then((loaded) => {
        if (active) setData(loaded)
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'データを読み込めませんでした')
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 3800)
    return () => window.clearTimeout(timer)
  }, [notice])

  useEffect(() => {
    const updateVisibility = () => {
      const node = inputSectionRef.current
      if (!node) return
      const rect = node.getBoundingClientRect()
      setInputsInView(rect.bottom > 0 && rect.top < window.innerHeight)
    }
    updateVisibility()
    window.addEventListener('scroll', updateVisibility, { passive: true })
    window.addEventListener('resize', updateVisibility)
    return () => {
      window.removeEventListener('scroll', updateVisibility)
      window.removeEventListener('resize', updateVisibility)
    }
  }, [])

  const stationNameById = useMemo(
    () =>
      new Map<string, string>(
        (data?.stations ?? []).map((station): [string, string] => [station.id, station.name]),
      ),
    [data],
  )

  const activeMembers = useMemo(
    () => members.filter((member) => member.stationId.length > 0),
    [members],
  )

  const shareState = useMemo<ShareState>(
    () => ({
      mode,
      members,
      purposes,
      priority,
      compareStationIds,
      compareNote,
      meetTime,
    }),
    [mode, members, purposes, priority, compareStationIds, compareNote, meetTime],
  )

  useEffect(() => {
    syncUrlFromState(shareState)
  }, [shareState])

  const searchView = useMemo<SearchView>(() => {
    if (!data) return { result: null, error: null, insufficient: null }
    if (activeMembers.length < 2) {
      return { result: null, error: null, insufficient: 'members' }
    }
    if (mode === 'recommend' && purposes.length === 0) {
      return { result: null, error: null, insufficient: 'purposes' }
    }
    if (mode === 'compare' && compareStationIds.length < 2) {
      return { result: null, error: null, insufficient: 'compare' }
    }

    try {
      const result = searchStations(data, {
        members: activeMembers,
        purposes: purposes.length > 0 ? purposes.slice(0, 2) : ['izakaya'],
        priority,
        mode,
        compareStationIds: mode === 'compare' ? compareStationIds : undefined,
      })
      return { result, error: null, insufficient: null }
    } catch (error) {
      return {
        result: null,
        error: error instanceof Error ? error.message : '検索結果を計算できませんでした',
        insufficient: null,
      }
    }
  }, [data, activeMembers, purposes, priority, mode, compareStationIds])

  const routeScale = useMemo(() => {
    const routes = searchView.result?.results.flatMap((result) => result.memberRoutes) ?? []
    if (routes.length === 0) return 30
    return Math.max(30, ...routes.map((route) => route.totalMinutes))
  }, [searchView.result])

  const topResult = searchView.result?.results[0] ?? null
  const memberStationNames = members.map(
    (member) => stationNameById.get(member.stationId) ?? '駅未選択',
  )
  const purposeLabels = purposes.map((purpose) => PURPOSE_LABELS[purpose])
  const compareStationNames = compareStationIds.map(
    (stationId) => stationNameById.get(stationId) ?? '未設定',
  )

  const openGroupDialog = (intent: 'save' | 'load') => {
    setGroups(loadSavedGroups())
    setGroupDialog(intent)
  }

  const handleModeChange = (nextMode: SearchMode) => {
    if (nextMode === 'compare' && purposes.length === 0) {
      setPurposes(['izakaya'])
    }
    setMode(nextMode)
  }

  const handleCopyShare = async () => {
    const url = buildShareUrl(shareState)
    const ok = await copyTextToClipboard(url)
    if (ok) {
      setShareCopied(true)
      window.setTimeout(() => setShareCopied(false), 2000)
    } else {
      setNotice('URLをコピーできませんでした')
    }
  }

  const handleSaveGroup = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed) return
    const group: SavedGroup = {
      id: createGroupId(),
      name: trimmed,
      members: members.map((member) => ({ ...member })),
      createdAt: Date.now(),
    }
    const next = [group, ...groups].slice(0, MAX_GROUPS)
    setGroups(next)
    const persisted = persistSavedGroups(next)
    setGroupDialog(null)
    setNotice(
      persisted
        ? `「${trimmed}」を保存しました。`
        : '保存できませんでした。ブラウザの保存領域を確認してください。',
    )
  }

  const handleLoadGroup = (group: SavedGroup) => {
    setMembers(group.members.map((member) => ({ ...member })))
    setGroupDialog(null)
    setNotice(`「${group.name}」を読み込みました。`)
  }

  const handleDeleteGroup = (groupId: string) => {
    const target = groups.find((group) => group.id === groupId)
    const next = groups.filter((group) => group.id !== groupId)
    setGroups(next)
    persistSavedGroups(next)
    setNotice(`「${target?.name ?? 'グループ'}」を削除しました。`)
  }

  const handleShowResults = () => {
    scrollToSection('results')
  }

  let resultsContent: ReactNode
  if (loadError) {
    resultsContent = (
      <EmptyState
        title="データを読み込めませんでした"
        description={loadError}
      />
    )
  } else if (!data) {
    resultsContent = (
      <EmptyState
        title="駅データを読み込み中です"
        description="首都圏95駅の路線グラフと施設データを読み込んでいます。少しだけお待ちください。"
      />
    )
  } else if (searchView.error) {
    resultsContent = (
      <EmptyState
        title="検索結果を計算できませんでした"
        description={searchView.error}
      />
    )
  } else if (searchView.insufficient === 'members') {
    resultsContent = (
      <EmptyState
        title="あと1人以上の出発駅を入力してください"
        description="あと1人以上の出発駅を入力すると、ちょうどいい集合駅が表示されます。メンバー欄で駅名を選択するか、サンプル入力をお試しください。"
        actionLabel="出発駅を入力する"
        onAction={() => scrollToSection('inputs')}
      />
    )
  } else if (searchView.insufficient === 'purposes') {
    resultsContent = (
      <EmptyState
        title="目的を1つ以上選んでください"
        description="居酒屋やカラオケなど、今回の目的を1つ以上選ぶと、施設データを織り込んだ推薦が表示されます。"
        actionLabel="目的を選ぶ"
        onAction={() => scrollToSection('inputs')}
      />
    )
  } else if (searchView.insufficient === 'compare') {
    resultsContent = (
      <EmptyState
        title="比較する候補駅を2駅以上追加してください"
        description="候補駅の入力欄から駅名で検索して追加できます。まずは「例：池袋 vs 秋葉原」で雰囲気を確認することもできます。"
        actionLabel="例：池袋 vs 秋葉原を設定"
        onAction={() => setCompareStationIds(['ikebukuro', 'akihabara'])}
      />
    )
  } else if (searchView.result && searchView.result.results.length > 0) {
    resultsContent = (
      <div className="space-y-4">
        {searchView.result.results.map((result, index) => (
          <ResultCard
            key={result.candidateStationId}
            result={result}
            rank={index + 1}
            routeScale={routeScale}
            compareNote={mode === 'compare' ? compareNote : ''}
            meetTime={meetTime}
          />
        ))}
      </div>
    )
  } else {
    resultsContent = (
      <EmptyState
        title="条件に合う駅が見つかりませんでした"
        description="駅や目的を少し変えて、もう一度お試しください。候補比較モードなら、比較する駅を入れ替えるのもおすすめです。"
        actionLabel="条件を変更する"
        onAction={() => scrollToSection('inputs')}
      />
    )
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Header
        copied={shareCopied}
        onCopyShare={handleCopyShare}
        onOpenGroups={() => openGroupDialog('load')}
      />

      {notice ? (
        <div
          role="status"
          className="fixed left-1/2 top-20 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-md border border-line bg-surface px-4 py-2.5 text-center text-xs leading-5 text-ink"
        >
          {notice}
        </div>
      ) : null}

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
        <div className="lg:hidden">
          <ModeTabs mode={mode} onChange={handleModeChange} />
        </div>

        <div className="mt-5 lg:mt-0 lg:grid lg:grid-cols-[380px_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div id="inputs" ref={inputSectionRef} className="scroll-mt-20 space-y-4">
            <MemberForm
              stations={data?.stations ?? []}
              members={members}
              onChange={setMembers}
              onOpenGroups={openGroupDialog}
            />
            <PurposeSelector
              purposes={purposes}
              onPurposesChange={setPurposes}
              priority={priority}
              onPriorityChange={setPriority}
              meetTime={meetTime}
              onMeetTimeChange={setMeetTime}
              showPurposes={mode === 'recommend'}
            />
          </div>

          <section id="results" className="mt-6 scroll-mt-20 lg:mt-0" aria-label="検索結果">
            <div className="hidden lg:block">
              <ModeTabs mode={mode} onChange={handleModeChange} />
            </div>

            <div className="mt-4 space-y-4 lg:mt-6">
              <ConditionSummaryBar
                mode={mode}
                memberStationNames={memberStationNames}
                purposeLabels={purposeLabels}
                compareStationNames={compareStationNames}
                meetTime={meetTime}
                onEdit={() => scrollToSection('inputs')}
              />

              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-base font-bold sm:text-lg">
                    {mode === 'recommend' ? 'おすすめの集合駅' : '候補駅の比較結果'}
                  </h2>
                  <p className="mt-1 text-xs text-muted">
                    {mode === 'recommend'
                      ? `基準: ${PRIORITY_LABELS[priority]}${meetTime ? ` ・ ${meetTime} 集合` : ''}`
                      : `移動条件のみで比較${meetTime ? ` ・ ${meetTime} 集合` : ''}`}
                  </p>
                </div>
                {searchView.result ? (
                  <p className="text-[11px] text-muted">
                    <span className="font-num tabular-nums">{searchView.result.results.length}</span>駅を表示
                  </p>
                ) : null}
              </div>

              {mode === 'compare' ? (
                <ComparePanel
                  stations={data?.stations ?? []}
                  compareStationIds={compareStationIds}
                  onChange={setCompareStationIds}
                  note={compareNote}
                  onNoteChange={setCompareNote}
                />
              ) : null}

              {mode === 'compare' && searchView.result?.compareReason ? (
                <div className="rounded-md border border-line bg-surface px-3 py-2.5 text-[11px] leading-5 text-muted">
                  {searchView.result.compareReason}
                </div>
              ) : null}

              {resultsContent}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-5 text-[11px] leading-5 text-muted sm:px-6 lg:px-8">
          © OpenStreetMap contributors | 出典：国土数値情報（国土交通省） | 首都圏主要駅所要時間データ（日中標準・乗換目安含む概算）
        </div>
      </footer>

      {topResult && inputsInView ? (
        <button
          type="button"
          onClick={handleShowResults}
          aria-label={`1位 ${topResult.station.name}の結果を見る`}
          className="fixed inset-x-0 bottom-0 z-40 bg-signal px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 text-left text-white lg:hidden"
        >
          <span className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <span className="min-w-0 truncate font-num text-sm font-medium tabular-nums">
              1位: {topResult.station.name}（平均{formatInteger(topResult.averageMinutes)}分）
            </span>
            <span className="flex shrink-0 items-center gap-1 text-xs font-medium">
              ｜結果を見る
              <ArrowDown size={14} aria-hidden="true" />
            </span>
          </span>
        </button>
      ) : null}

      <GroupDialog
        open={groupDialog !== null}
        intent={groupDialog ?? 'load'}
        groups={groups}
        members={members}
        stations={data?.stations ?? []}
        onClose={() => setGroupDialog(null)}
        onSave={handleSaveGroup}
        onLoad={handleLoadGroup}
        onDelete={handleDeleteGroup}
      />
    </div>
  )
}
