import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Database,
  GitBranch,
  MapPin,
  Route,
  Search,
  TrainFront,
} from 'lucide-react'
import type { TransitData } from './types/transit'
import { loadTransitData } from './utils/loadData'

const foundations = [
  {
    icon: MapPin,
    title: '駅データ',
    body: '都心・千葉・埼玉・神奈川・多摩の主要95駅。読み・座標・路線・規模指標を収録。',
  },
  {
    icon: GitBranch,
    title: '双方向グラフ',
    body: '主要路線181区間を実所要時間で接続。相互直通系統もエッジ単位で保持。',
  },
  {
    icon: Database,
    title: '3層データ',
    body: '施設件数、実在スポットのキュレーション、駅規模の微補正を組み合わせて用途スコアを算出。',
  },
  {
    icon: Route,
    title: '探索エンジン',
    body: '乗換ペナルティ付きダイクストラと、おまかせ推薦・候補比較の2モードを実装。',
  },
]

const engineRows = [
  { label: '乗換考慮ダイクストラ', value: '準備完了' },
  { label: '用途スコア（最大2用途）', value: '準備完了' },
  { label: 'おまかせ推薦（上位5駅）', value: '準備完了' },
  { label: '候補比較（2〜5駅）', value: '準備完了' },
]

function Metric({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <div className="px-5 py-4">
      <div className="flex items-baseline gap-1.5">
        <span className="font-num text-2xl font-semibold tabular-nums text-ink">{value}</span>
        <span className="text-xs text-muted">{unit}</span>
      </div>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  )
}

export default function App() {
  const [data, setData] = useState<TransitData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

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

  const stationCount = data ? String(data.stations.length) : '—'
  const edgeCount = data ? String(data.edges.length) : '—'

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-ink text-surface">
              <TrainFront size={18} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold leading-none tracking-tight">EkiMeet</p>
              <p className="mt-1 text-xs text-muted">用途別 集合駅ファインダー</p>
            </div>
          </div>
          <span className="rounded-md border border-line px-2.5 py-1 text-xs text-muted">
            首都圏 95駅
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <p className="text-xs font-medium text-muted">フェーズ1 基盤・データ・探索ロジック</p>
        <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight sm:text-3xl">
          みんなの駅が、公平になる。
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
          首都圏95駅の路線グラフと用途別の施設データから、乗換負担まで含めて公平な集合駅を計算します。
          フェーズ1では、検索画面の土台となる静的データと探索エンジンを整備しました。
        </p>

        <section
          className="mt-8 grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface sm:grid-cols-4 sm:divide-y-0"
          aria-label="収録データ"
        >
          <Metric value={stationCount} unit="駅" label="駅メタデータ" />
          <Metric value={edgeCount} unit="区間" label="双方向の路線エッジ" />
          <Metric value="7" unit="用途" label="居酒屋から公園まで" />
          <Metric value="3" unit="層" label="施設・スポット・規模" />
        </section>

        {loadError ? (
          <p className="mt-4 rounded-md border border-line bg-surface px-4 py-3 text-xs text-muted">
            データ読み込み: {loadError}
          </p>
        ) : null}

        <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-bold">探索エンジンの状態</h2>
              <p className="mt-1 text-xs text-muted">フェーズ1で実装した計算ロジック</p>
            </div>
            <ul className="divide-y divide-line">
              {engineRows.map((row) => (
                <li key={row.label} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <span className="flex items-center gap-2.5 text-sm">
                    <CheckCircle2 size={15} className="text-muted" aria-hidden="true" />
                    {row.label}
                  </span>
                  <span className="shrink-0 rounded-md border border-line px-2 py-1 text-[11px] text-muted">
                    {row.value}
                  </span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-5 py-4">
              <p className="text-xs leading-6 text-muted">
                検証は <span className="font-num text-ink">node scripts/validate-data.mjs</span> で実行。
                グラフ到達性、未定義駅ID、代表3駅の探索、比較モードの用途非依存性を確認します。
              </p>
            </div>
          </section>

          <section className="rounded-lg border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-bold">フェーズ1の構成</h2>
              <p className="mt-1 text-xs text-muted">アプリ実行時の外部API通信はありません</p>
            </div>
            <ul className="divide-y divide-line">
              {foundations.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.title} className="flex gap-3 px-5 py-4">
                    <Icon size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="mt-1 text-xs leading-6 text-muted">{item.body}</p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <section className="mt-8 rounded-lg border border-line bg-surface px-5 py-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Search size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold">次のフェーズ</h2>
                <p className="mt-1 text-xs leading-6 text-muted">
                  メンバー・出発駅・用途・優先モードを選ぶ検索UIと、候補駅の比較表示を実装します。
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-md border border-line px-2.5 py-1.5 text-xs text-muted">
              検索UIはフェーズ2
            </span>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-4xl flex-col gap-1 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>EkiMeet — 首都圏の用途別 集合駅ファインダー</p>
          <p>静的JSONのみで動作。外部APIキーは不要です。</p>
        </div>
      </footer>
    </div>
  )
}
