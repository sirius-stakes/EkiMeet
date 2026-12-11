import type {
  Edge,
  MemberInput,
  MemberRouteDetail,
  PathResult,
  PriorityMode,
  PurposeId,
  SearchRequest,
  SearchResult,
  Station,
  StationEvaluation,
  TransitData,
} from '../types/transit'
import { PURPOSE_LABELS } from './labels.ts'

const TRANSFER_PENALTY: Record<PriorityMode, number> = {
  balance: 5,
  fastest: 3,
  fewest_transfers: 15,
  richness: 4,
}

const PURPOSE_IDS: PurposeId[] = [
  'izakaya',
  'cafe_lunch',
  'karaoke',
  'cinema',
  'amusement',
  'shopping',
  'park',
]

interface GraphLink {
  to: string
  minutes: number
  lines: string[]
  groups: string[]
}

interface QueueState {
  nodeId: string
  /** 乗車中の路線または直通系統。未乗車は null */
  option: string | null
  cost: number
  minutes: number
  transfers: number
  /** 表示用に実際に乗車した路線の履歴 */
  usedLines: string[]
  /** 直近に乗車している路線（表示用） */
  displayLine: string | null
}

interface ScoredStation {
  evaluation: StationEvaluation
  memberCosts: number[]
  combinedScore: number
  commercialScore: number
}

class MinHeap {
  private heap: QueueState[] = []

  get size(): number {
    return this.heap.length
  }

  push(state: QueueState): void {
    this.heap.push(state)
    let index = this.heap.length - 1
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2)
      if (compareStates(this.heap[parent], state) <= 0) break
      this.heap[index] = this.heap[parent]
      index = parent
    }
    this.heap[index] = state
  }

  pop(): QueueState | undefined {
    if (this.heap.length === 0) return undefined
    const root = this.heap[0]
    const last = this.heap.pop()
    if (last && this.heap.length > 0) {
      let index = 0
      while (true) {
        const left = index * 2 + 1
        const right = left + 1
        if (left >= this.heap.length) break
        let child = left
        if (right < this.heap.length && compareStates(this.heap[right], this.heap[left]) < 0) {
          child = right
        }
        if (compareStates(last, this.heap[child]) <= 0) break
        this.heap[index] = this.heap[child]
        index = child
      }
      this.heap[index] = last
    }
    return root
  }
}

function compareStates(a: QueueState, b: QueueState): number {
  if (a.cost !== b.cost) return a.cost - b.cost
  if (a.transfers !== b.transfers) return a.transfers - b.transfers
  return a.minutes - b.minutes
}

function linkOptions(link: GraphLink): string[] {
  const options: string[] = []
  for (const line of link.lines) options.push(`line:${line}`)
  for (const group of link.groups) {
    const key = `group:${group}`
    if (!options.includes(key)) options.push(key)
  }
  return options
}

/** 直通系統は区間の代表路線名を表示に使う */
const GROUP_LINE_PATTERNS: Record<string, string[]> = {
  KEISEI: ['京成', '北総'],
  TOBU_HIBIYA: ['東武'],
  FUKUTOSHIN: ['副都心'],
  ODAKYU: ['小田急', '千代田'],
  SHONAN: ['湘南新宿', '上野東京'],
  MEGURO: ['目黒線'],
  MINATOMIRAI: ['みなとみらい'],
  KEIKYU: ['京急'],
}

function optionLabel(option: string, link: GraphLink): string {
  if (option.startsWith('line:')) return option.slice(5)
  const patterns = GROUP_LINE_PATTERNS[option.slice(6)] ?? []
  const matched = link.lines.find((line) => patterns.some((pattern) => line.includes(pattern)))
  return matched ?? link.lines[0] ?? option.slice(6)
}

/**
 * 表示用の乗車路線を積む。
 * 乗換時は新しい路線を追加し、直通の継続時は末尾の路線名だけを更新する。
 */
function nextUsedLines(
  current: QueueState,
  link: GraphLink,
  option: string,
  isTransfer: boolean,
): { usedLines: string[]; displayLine: string } {
  const label = optionLabel(option, link)

  if (!current.option || !current.displayLine) {
    return { usedLines: [label], displayLine: label }
  }

  if (!isTransfer) {
    if (current.displayLine === label) {
      return { usedLines: [...current.usedLines], displayLine: label }
    }
    const updated = [...current.usedLines]
    updated[updated.length - 1] = label
    return { usedLines: updated, displayLine: label }
  }

  if (current.usedLines.includes(label)) {
    return { usedLines: [...current.usedLines], displayLine: label }
  }
  return { usedLines: [...current.usedLines, label], displayLine: label }
}

function buildGraph(edges: Edge[]): Map<string, GraphLink[]> {
  const graph = new Map<string, GraphLink[]>()
  for (const edge of edges) {
    const forward: GraphLink = {
      to: edge.to,
      minutes: edge.minutes,
      lines: edge.lines,
      groups: edge.throughGroups ?? [],
    }
    const backward: GraphLink = {
      to: edge.from,
      minutes: edge.minutes,
      lines: edge.lines,
      groups: edge.throughGroups ?? [],
    }
    const fromList = graph.get(edge.from) ?? []
    fromList.push(forward)
    graph.set(edge.from, fromList)
    const toList = graph.get(edge.to) ?? []
    toList.push(backward)
    graph.set(edge.to, toList)
  }
  return graph
}

/**
 * 乗換考慮ダイクストラ。
 * 実際に乗車している路線（または直通系統）が変わるたびに乗換+1。
 * 同じ路線・同じ直通系統で乗り継げる場合は乗換なし。
 */
export function findShortestPaths(
  graph: Map<string, GraphLink[]>,
  originId: string,
  priority: PriorityMode,
): Map<string, PathResult> {
  const penalty = TRANSFER_PENALTY[priority]
  const queue = new MinHeap()
  const bestStateCost = new Map<string, number>()
  const bestByStation = new Map<string, PathResult>()

  const start: QueueState = {
    nodeId: originId,
    option: null,
    cost: 0,
    minutes: 0,
    transfers: 0,
    usedLines: [],
    displayLine: null,
  }
  queue.push(start)

  while (queue.size > 0) {
    const current = queue.pop()
    if (!current) break

    const stateKey = `${current.nodeId}|${current.option ?? ''}`
    const known = bestStateCost.get(stateKey)
    if (known !== undefined && known < current.cost) continue
    bestStateCost.set(stateKey, current.cost)

    const existing = bestByStation.get(current.nodeId)
    if (
      !existing ||
      current.cost < existing.cost ||
      (current.cost === existing.cost && current.transfers < existing.transfers)
    ) {
      bestByStation.set(current.nodeId, {
        stationId: current.nodeId,
        rideMinutes: current.minutes,
        transfers: current.transfers,
        cost: current.cost,
        usedLines: [...current.usedLines],
      })
    }

    const links = graph.get(current.nodeId)
    if (!links) continue

    for (const link of links) {
      for (const option of linkOptions(link)) {
        const isTransfer = current.option !== null && current.option !== option
        const nextCost = current.cost + link.minutes + (isTransfer ? penalty : 0)
        const display = nextUsedLines(current, link, option, isTransfer)
        const nextState: QueueState = {
          nodeId: link.to,
          option,
          cost: nextCost,
          minutes: current.minutes + link.minutes,
          transfers: current.transfers + (isTransfer ? 1 : 0),
          usedLines: display.usedLines,
          displayLine: display.displayLine,
        }

        const nextKey = `${nextState.nodeId}|${option}`
        const nextKnown = bestStateCost.get(nextKey)
        if (nextKnown !== undefined && nextKnown < nextCost) continue
        queue.push(nextState)
      }
    }
  }

  return bestByStation
}

function scoreToFive(count: number, maxCount: number): number {
  if (count <= 0 || maxCount <= 0) return 0
  return (Math.log1p(count) / Math.log1p(maxCount)) * 5
}

function computePurposeScores(
  data: TransitData,
  station: Station,
  purposes: PurposeId[],
  maxCounts: Record<PurposeId, number>,
): Partial<Record<PurposeId, number>> {
  const curated = data.curatedSpots[station.id]
  const scores: Partial<Record<PurposeId, number>> = {}

  for (const purpose of purposes) {
    const count = data.osmStats[station.id]?.[purpose] ?? 0
    const normalized = scoreToFive(count, maxCounts[purpose])
    const bonus = curated?.bonusScores[purpose] ?? 0
    const rankAdjustment = (5 - station.passengerRank) * 0.05
    scores[purpose] = Math.round(Math.min(5, normalized + bonus + rankAdjustment) * 100) / 100
  }

  return scores
}

function combinePurposeScores(scores: Partial<Record<PurposeId, number>>, purposes: PurposeId[]): number {
  if (purposes.length === 0) return 0
  const values = purposes.map((purpose) => scores[purpose] ?? 0)
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  if (values.some((value) => value <= 0)) return average * 0.25
  return average
}

function collectSpots(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): string[] {
  const curated = data.curatedSpots[stationId]
  const spots: string[] = []
  for (const purpose of purposes) {
    for (const facility of curated?.facilities[purpose] ?? []) {
      if (!spots.includes(facility)) spots.push(facility)
    }
  }
  return spots
}

function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function computeCommercialScore(data: TransitData, station: Station): number {
  const osm = data.osmStats[station.id]
  const totalOsm = PURPOSE_IDS.reduce((sum, purpose) => sum + (osm?.[purpose] ?? 0), 0)
  const maxTotalOsm = Math.max(
    1,
    ...data.stations.map((s) =>
      PURPOSE_IDS.reduce((sum, purpose) => sum + (data.osmStats[s.id]?.[purpose] ?? 0), 0),
    ),
  )
  const osmScore = (Math.log1p(totalOsm) / Math.log1p(maxTotalOsm)) * 3.5

  const curated = data.curatedSpots[station.id]
  const curatedCount = Object.values(curated?.facilities ?? {}).flat().length
  const maxCurated = Math.max(
    1,
    ...data.stations.map(
      (s) => Object.values(data.curatedSpots[s.id]?.facilities ?? {}).flat().length,
    ),
  )
  const curatedScore = (Math.log1p(curatedCount) / Math.log1p(maxCurated)) * 1.0

  const passengerScore = (6 - station.passengerRank) * 0.3

  return Math.round(Math.min(5, osmScore + curatedScore + passengerScore) * 100) / 100
}

function commercialGradeFromScore(score: number): 'S' | 'A' | 'B' | 'C' {
  if (score >= 4.2) return 'S'
  if (score >= 3.2) return 'A'
  if (score >= 2.0) return 'B'
  return 'C'
}

function collectMatchedFacilities(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): string[] {
  const curated = data.curatedSpots[stationId]
  const facilities: string[] = []
  for (const purpose of purposes) {
    for (const facility of curated?.facilities[purpose] ?? []) {
      if (!facilities.includes(facility)) facilities.push(facility)
    }
  }
  return facilities
}

function collectAroundFacilities(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): string[] {
  const curated = data.curatedSpots[stationId]
  if (!curated) return []
  const selected = new Set(purposes)
  const facilities: string[] = []
  for (const [purpose, list] of Object.entries(curated.facilities)) {
    if (selected.has(purpose as PurposeId)) continue
    for (const facility of list ?? []) {
      if (!facilities.includes(facility)) facilities.push(facility)
    }
  }
  return facilities
}

function computePurposeCounts(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): { purposeId: PurposeId; label: string; count: number }[] {
  return purposes.map((purpose) => ({
    purposeId: purpose,
    label: PURPOSE_LABELS[purpose],
    count: data.osmStats[stationId]?.[purpose] ?? 0,
  }))
}

function curatedFacilityCount(
  data: TransitData,
  stationId: string,
  purpose: PurposeId,
): number {
  return data.curatedSpots[stationId]?.facilities[purpose]?.length ?? 0
}

function meetsMinimumFacilityFilter(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): boolean {
  return purposes.every((purpose) => {
    const count = data.osmStats[stationId]?.[purpose] ?? 0
    const curatedCount = curatedFacilityCount(data, stationId, purpose)
    if (purpose === 'izakaya' || purpose === 'cafe_lunch') {
      return count >= 5
    }
    if (purpose === 'karaoke' || purpose === 'amusement' || purpose === 'shopping' || purpose === 'park') {
      return count >= 2 || curatedCount >= 1
    }
    // cinema
    return count >= 1 || curatedCount >= 1
  })
}

function meetsFallbackFilter(
  data: TransitData,
  stationId: string,
  purposes: PurposeId[],
): boolean {
  return purposes.every((purpose) => {
    const count = data.osmStats[stationId]?.[purpose] ?? 0
    const curatedCount = curatedFacilityCount(data, stationId, purpose)
    return count + curatedCount >= 1
  })
}

function buildEvaluation(
  data: TransitData,
  stationMap: Map<string, Station>,
  station: Station,
  members: MemberInput[],
  memberRoutes: Map<string, Map<string, PathResult>>,
  purposes: PurposeId[],
  maxCounts: Record<PurposeId, number>,
  priority: PriorityMode,
): ScoredStation {
  const routes: MemberRouteDetail[] = []
  const memberCosts: number[] = []

  for (const member of members) {
    const path = memberRoutes.get(member.id)?.get(station.id)
    if (!path) {
      throw new Error(`経路が見つかりません: ${member.stationId} -> ${station.id}`)
    }
    const totalMinutes = path.rideMinutes + member.extraMinutes
    const cost = path.cost + member.extraMinutes
    memberCosts.push(cost)
    routes.push({
      memberId: member.id,
      memberName: member.name,
      fromStationId: member.stationId,
      fromStationName: stationMap.get(member.stationId)?.name ?? member.stationId,
      totalMinutes,
      rideMinutes: path.rideMinutes,
      extraMinutes: member.extraMinutes,
      transfers: path.transfers,
      usedLines: path.usedLines,
    })
  }

  const purposeScores = computePurposeScores(data, station, purposes, maxCounts)
  const combinedScore = combinePurposeScores(purposeScores, purposes)
  const commercialScore = computeCommercialScore(data, station)
  const commercialGrade = commercialGradeFromScore(commercialScore)
  const averageCost = mean(memberCosts)
  const maxCostDifference = Math.max(...memberCosts) - Math.min(...memberCosts)
  const memberMinutes = routes.map((route) => route.totalMinutes)
  const maxTimeDifference = Math.max(...memberMinutes) - Math.min(...memberMinutes)
  const averageMinutes = mean(memberMinutes)
  const averageTransfers = mean(routes.map((route) => route.transfers))

  let totalCost: number
  if (priority === 'balance') {
    totalCost = averageCost + maxCostDifference * 0.6 - combinedScore * 7 - commercialScore * 3
  } else if (priority === 'fastest') {
    totalCost = averageCost - combinedScore * 5 - commercialScore * 2
  } else if (priority === 'fewest_transfers') {
    totalCost = averageCost + maxCostDifference * 0.4 - combinedScore * 5 - commercialScore * 2
  } else {
    // richness
    totalCost = averageCost * 0.6 + maxCostDifference * 0.3 - combinedScore * 11 - commercialScore * 6
  }

  return {
    evaluation: {
      candidateStationId: station.id,
      station,
      memberRoutes: routes,
      averageMinutes: round1(averageMinutes),
      averageCost: round1(averageCost),
      maxTimeDifference: round1(maxTimeDifference),
      averageTransfers: round1(averageTransfers),
      totalCost: round1(totalCost),
      purposeScores,
      spots: collectSpots(data, station.id, purposes),
      reason: '',
      purposeCounts: computePurposeCounts(data, station.id, purposes),
      commercialGrade,
      matchedFacilities: collectMatchedFacilities(data, station.id, purposes),
      aroundFacilities: collectAroundFacilities(data, station.id, purposes),
    },
    memberCosts,
    combinedScore,
    commercialScore,
  }
}

function purposeLabel(purposes: PurposeId[]): string {
  return purposes.map((purpose) => PURPOSE_LABELS[purpose]).join('・')
}

function makeRecommendReason(
  evaluation: StationEvaluation,
  purposes: PurposeId[],
  rank: number,
): string {
  const average = Math.round(evaluation.averageMinutes)
  const difference = Math.round(evaluation.maxTimeDifference)
  const transfers = evaluation.averageTransfers
  const countsText = evaluation.purposeCounts
    .map((item) => `${item.label}約${item.count}件`)
    .join('・')
  const gradeText = `街の充実度${evaluation.commercialGrade}ランク`
  const matchedLead =
    evaluation.matchedFacilities.length > 0
      ? `${purposeLabel(purposes)}向けの定番スポットが${evaluation.matchedFacilities.length}件。`
      : ''
  const transferText = transfers > 0 ? `平均乗換${round1(transfers)}回。` : '全員が乗換なしで集合できます。'
  const fallbackText = evaluation.isFallback ? '（※一部条件の施設が少なめ）' : ''
  const lead = `${countsText}、${gradeText}。${matchedLead}`
  if (rank === 1) {
    return `${lead}平均${average}分、最大時間差${difference}分。${transferText}最もバランスの良い集合駅です。${fallbackText}`
  }
  return `${lead}平均${average}分、最大時間差${difference}分。${transferText}上位候補のひとつです。${fallbackText}`
}

function makeCompareReason(first: StationEvaluation, second: StationEvaluation, priority: PriorityMode): string {
  const averageDiff = second.averageMinutes - first.averageMinutes
  const rangeDiff = second.maxTimeDifference - first.maxTimeDifference
  const transferDiff = second.averageTransfers - first.averageTransfers
  const items: { continuative: string; plain: string }[] = []

  if (averageDiff >= 0.5) {
    const value = Math.round(averageDiff)
    items.push({
      continuative: `平均移動時間が${value}分短く`,
      plain: `平均移動時間が${value}分短い`,
    })
  }
  if (rangeDiff >= 0.5) {
    const value = Math.round(rangeDiff)
    items.push({
      continuative: `最大時間差が${value}分小さく`,
      plain: `最大時間差が${value}分小さい`,
    })
  }
  if (transferDiff >= 0.5) {
    const value = round1(transferDiff)
    items.push({
      continuative: `平均乗換回数が${value}回少なく`,
      plain: `平均乗換回数が${value}回少ない`,
    })
  }

  const concession =
    priority === 'fewest_transfers' && transferDiff <= -0.5
      ? `乗換は${round1(Math.abs(transferDiff))}回多いものの、`
      : ''

  if (items.length === 0) {
    return `${second.station.name}と移動条件がほぼ同等のため、${first.station.name}がおすすめです。`
  }

  const last = items[items.length - 1]
  const lead = items.length === 1 ? last.plain : `${items.slice(0, -1).map((item) => item.continuative).join('、')}、${last.plain}`
  return `${second.station.name}より${concession}${lead}点で、${first.station.name}がおすすめです。`
}

export function searchStations(data: TransitData, request: SearchRequest): SearchResult {
  if (request.members.length === 0) throw new Error('メンバーを1人以上指定してください')
  if (new Set(request.members.map((member) => member.id)).size !== request.members.length) {
    throw new Error('メンバーIDが重複しています')
  }
  if (request.purposes.length === 0 || request.purposes.length > 2) {
    throw new Error('用途は1〜2件指定してください')
  }
  if (request.purposes.some((purpose) => !PURPOSE_IDS.includes(purpose))) {
    throw new Error('不正な用途が指定されています')
  }
  if (!['recommend', 'compare'].includes(request.mode)) {
    throw new Error(`不正な検索モード: ${request.mode}`)
  }
  if (!['balance', 'fastest', 'fewest_transfers', 'richness'].includes(request.priority)) {
    throw new Error(`不正な優先モード: ${request.priority}`)
  }

  const stationMap = new Map(data.stations.map((station) => [station.id, station]))
  for (const member of request.members) {
    if (!stationMap.has(member.stationId)) throw new Error(`未収録の駅ID: ${member.stationId}`)
    if (member.extraMinutes < 0 || member.extraMinutes > 60) {
      throw new Error(`追加時間は0〜60分: ${member.name}`)
    }
  }

  const graph = buildGraph(data.edges)
  const memberRoutes = new Map<string, Map<string, PathResult>>()
  for (const member of request.members) {
    memberRoutes.set(member.id, findShortestPaths(graph, member.stationId, request.priority))
  }

  const maxCounts: Record<PurposeId, number> = PURPOSE_IDS.reduce((acc, purpose) => {
    acc[purpose] = Math.max(
      1,
      ...data.stations.map((station) => data.osmStats[station.id]?.[purpose] ?? 0),
    )
    return acc
  }, {} as Record<PurposeId, number>)

  const evaluate = (station: Station): ScoredStation =>
    buildEvaluation(
      data,
      stationMap,
      station,
      request.members,
      memberRoutes,
      request.purposes,
      maxCounts,
      request.priority,
    )

  if (request.mode === 'compare') {
    const candidateIds = request.compareStationIds ?? []
    if (candidateIds.length < 2 || candidateIds.length > 5) {
      throw new Error('比較モードでは2〜5駅を指定してください')
    }
    if (new Set(candidateIds).size !== candidateIds.length) {
      throw new Error('比較駅が重複しています')
    }
    const candidates = candidateIds.map((id) => {
      const station = stationMap.get(id)
      if (!station) throw new Error(`未収録の駅ID: ${id}`)
      return station
    })

    const scored = candidates.map(evaluate)
    for (const item of scored) {
      const evaluation = item.evaluation
      if (request.priority === 'balance' || request.priority === 'richness') {
        evaluation.totalCost = round1(evaluation.averageCost + evaluation.maxTimeDifference * 0.6)
      } else if (request.priority === 'fastest') {
        evaluation.totalCost = round1(evaluation.averageCost)
      } else {
        evaluation.totalCost = round1(evaluation.averageCost + evaluation.maxTimeDifference * 0.4)
      }
    }
    scored.sort((a, b) => a.evaluation.totalCost - b.evaluation.totalCost)

    const results = scored.map((item, index) => {
      item.evaluation.reason =
        index === 0
          ? `${purposeLabel(request.purposes)}の条件を混ぜず、移動時間・時間差・乗換だけで比較した1位です。`
          : `${purposeLabel(request.purposes)}の条件を混ぜず、移動条件だけで比較した${index + 1}位です。`
      return item.evaluation
    })

    const compareReason = results.length >= 2 ? makeCompareReason(results[0], results[1], request.priority) : undefined

    return {
      mode: request.mode,
      priority: request.priority,
      purposes: request.purposes,
      results,
      compareReason,
    }
  }

  const allScored = data.stations.map(evaluate)

  const firstCandidates = allScored
    .filter((item) => meetsMinimumFacilityFilter(data, item.evaluation.candidateStationId, request.purposes))
    .sort((a, b) => a.evaluation.totalCost - b.evaluation.totalCost)
    .slice(0, 5)

  let scored = firstCandidates
  if (firstCandidates.length < 5) {
    const selectedIds = new Set(firstCandidates.map((item) => item.evaluation.candidateStationId))
    const needed = 5 - firstCandidates.length
    const fallbackCandidates = allScored
      .filter(
        (item) =>
          !selectedIds.has(item.evaluation.candidateStationId) &&
          meetsFallbackFilter(data, item.evaluation.candidateStationId, request.purposes),
      )
      .sort((a, b) => a.evaluation.totalCost - b.evaluation.totalCost)
      .slice(0, needed)
      .map((item) => {
        item.evaluation.isFallback = true
        return item
      })
    scored = [...firstCandidates, ...fallbackCandidates]
  }

  const results = scored.map((item, index) => {
    item.evaluation.reason = makeRecommendReason(item.evaluation, request.purposes, index + 1)
    return item.evaluation
  })

  return {
    mode: request.mode,
    priority: request.priority,
    purposes: request.purposes,
    results,
  }
}
