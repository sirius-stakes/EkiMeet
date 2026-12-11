export type PurposeId =
  | 'izakaya'
  | 'cafe_lunch'
  | 'karaoke'
  | 'cinema'
  | 'amusement'
  | 'shopping'
  | 'park'

export type PriorityMode = 'balance' | 'fastest' | 'fewest_transfers' | 'richness'

export type SearchMode = 'recommend' | 'compare'

export type StationArea = '都心' | '千葉' | '埼玉' | '神奈川' | '多摩'

export type PassengerRank = 1 | 2 | 3 | 4 | 5

export interface Station {
  id: string
  name: string
  kana: string
  area: StationArea
  lines: string[]
  lat: number
  lng: number
  passengerRank: PassengerRank
  summary: string
}

export interface Edge {
  from: string
  to: string
  /** 日中の標準乗車時間（分） */
  minutes: number
  /** 表示用の路線名 */
  lines: string[]
  /** 相互直通系統ID（例: 京成本線・北総線・都営浅草線） */
  throughGroups?: string[]
}

export type OsmStationStats = Record<string, Record<PurposeId, number>>

export interface CuratedStationSpots {
  /** 実在する大型ランドマーク・定番施設のみ */
  facilities: Partial<Record<PurposeId, string[]>>
  /** 駅の特徴タグ */
  tags: string[]
  /** 用途別キュレーション補正スコア */
  bonusScores: Partial<Record<PurposeId, number>>
}

export type CuratedSpotData = Record<string, CuratedStationSpots>

export interface MemberInput {
  id: string
  name: string
  stationId: string
  /** 未収録駅からの移動などに加算する時間（0〜60分） */
  extraMinutes: number
}

export interface SavedGroup {
  id: string
  name: string
  members: MemberInput[]
  createdAt: number
}

export interface MemberRouteDetail {
  memberId: string
  memberName: string
  fromStationId: string
  fromStationName: string
  /** 乗車時間 + 追加時間 */
  totalMinutes: number
  rideMinutes: number
  extraMinutes: number
  transfers: number
  usedLines: string[]
}

export interface StationEvaluation {
  candidateStationId: string
  station: Station
  memberRoutes: MemberRouteDetail[]
  /** メンバーの実所要時間の平均（分） */
  averageMinutes: number
  /** 乗換ペナルティを含む移動コスト C_i の平均（分） */
  averageCost: number
  /** 移動コスト C_i の最大値と最小値の差（分） */
  maxTimeDifference: number
  averageTransfers: number
  /** 用途スコアを織り込んだ総合コスト。低いほど上位 */
  totalCost: number
  /** 選択用途ごとの 0〜5 スコア */
  purposeScores: Partial<Record<PurposeId, number>>
  /** 選択用途に該当する実在スポット名 */
  spots: string[]
  reason: string
  /** 選択した各用途の周辺施設件数目安 */
  purposeCounts: { purposeId: PurposeId; label: string; count: number }[]
  /** 街の商業・寄り道充実度ランク */
  commercialGrade: 'S' | 'A' | 'B' | 'C'
  /** 選択した用途に直接合致する施設名リスト */
  matchedFacilities: string[]
  /** 選択用途以外の大型商業施設・寄り道スポット */
  aroundFacilities: string[]
  /** 最低件数フィルタを緩めて補完した駅の場合 true */
  isFallback?: boolean
}

export interface SearchRequest {
  members: MemberInput[]
  purposes: PurposeId[]
  priority: PriorityMode
  mode: SearchMode
  /** compare モードで比較する 2〜5 駅 */
  compareStationIds?: string[]
}

export interface SearchResult {
  mode: SearchMode
  priority: PriorityMode
  purposes: PurposeId[]
  results: StationEvaluation[]
  /** compare モードで1位と2位の差分を説明するテキスト */
  compareReason?: string
}

export interface TransitData {
  stations: Station[]
  edges: Edge[]
  osmStats: OsmStationStats
  curatedSpots: CuratedSpotData
}

export interface PathResult {
  stationId: string
  rideMinutes: number
  transfers: number
  /** 乗換ペナルティ込みの移動コスト（追加時間を除く） */
  cost: number
  usedLines: string[]
}
