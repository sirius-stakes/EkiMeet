import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { searchStations } from '../src/utils/pathfinder.ts'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const readJson = (name) => JSON.parse(readFileSync(resolve(ROOT, 'public/data', name), 'utf8'))

const stations = readJson('stations.json')
const edges = readJson('edges.json')
const osmStats = readJson('osm_stats.json')
const curatedSpots = readJson('curated_spots.json')

const PURPOSE_IDS = ['izakaya', 'cafe_lunch', 'karaoke', 'cinema', 'amusement', 'shopping', 'park']
const AREAS = new Set(['都心', '千葉', '埼玉', '神奈川', '多摩'])
const failures = []
let checks = 0

function check(condition, message) {
  checks += 1
  if (!condition) failures.push(message)
}

function section(name) {
  console.log(`\n[${name}]`)
}

section('駅データ')
check(stations.length >= 90 && stations.length <= 100, `駅数が90〜100の範囲外: ${stations.length}`)
const stationIds = new Set()
for (const station of stations) {
  check(typeof station.id === 'string' && station.id.length > 0, `駅IDが不正: ${station.name}`)
  check(!stationIds.has(station.id), `駅ID重複: ${station.id}`)
  stationIds.add(station.id)
  check(typeof station.name === 'string' && station.name.length > 0, `駅名が不正: ${station.id}`)
  check(typeof station.kana === 'string' && station.kana.length > 0, `かながない: ${station.id}`)
  check(AREAS.has(station.area), `エリアが不正: ${station.id} (${station.area})`)
  check(Number.isFinite(station.lat) && station.lat >= 30 && station.lat <= 46, `緯度が不正: ${station.id}`)
  check(Number.isFinite(station.lng) && station.lng >= 128 && station.lng <= 146, `経度が不正: ${station.id}`)
  check([1, 2, 3, 4, 5].includes(station.passengerRank), `passengerRankが不正: ${station.id}`)
  check(Array.isArray(station.lines) && station.lines.length > 0, `路線がない: ${station.id}`)
  check(station.lines.every((line) => typeof line === 'string' && line.length > 0), `路線名が不正: ${station.id}`)
  check(typeof station.summary === 'string' && station.summary.length > 0, `summaryがない: ${station.id}`)
}
console.log(`駅数: ${stations.length} / ユニークID: ${stationIds.size}`)

section('エッジデータ')
const links = new Map(stations.map((station) => [station.id, []]))
const seenPairs = new Set()
for (const edge of edges) {
  check(stationIds.has(edge.from), `存在しない駅ID(from): ${edge.from}`)
  check(stationIds.has(edge.to), `存在しない駅ID(to): ${edge.to}`)
  check(edge.from !== edge.to, `自己ループ: ${edge.from}`)
  check(Number.isFinite(edge.minutes) && edge.minutes > 0, `所要時間が不正: ${edge.from}-${edge.to}`)
  check(Array.isArray(edge.lines) && edge.lines.length > 0, `路線名がない: ${edge.from}-${edge.to}`)
  check(Array.isArray(edge.throughGroups ?? []), `throughGroupsが配列でない: ${edge.from}-${edge.to}`)
  const key = [edge.from, edge.to].sort().join('|')
  check(!seenPairs.has(key), `重複エッジ: ${key}`)
  seenPairs.add(key)
  if (stations.some((station) => station.id === edge.from) && stations.some((station) => station.id === edge.to)) {
    links.get(edge.from).push(edge.to)
    links.get(edge.to).push(edge.from)
  }
}
console.log(`エッジ数: ${edges.length}`)

section('グラフ到達性')
const start = stations[0].id
const visited = new Set([start])
const queue = [start]
while (queue.length > 0) {
  const current = queue.shift()
  for (const next of links.get(current) ?? []) {
    if (!visited.has(next)) {
      visited.add(next)
      queue.push(next)
    }
  }
}
const unreachable = stations.filter((station) => !visited.has(station.id))
check(unreachable.length === 0, `到達不能駅: ${unreachable.map((station) => station.name).join(', ')}`)
check(visited.size === stations.length, `到達駅数が不一致: ${visited.size}/${stations.length}`)
console.log(`到達可能: ${visited.size}/${stations.length}`)

section('施設統計・キュレーション')
for (const station of stations) {
  const counts = osmStats[station.id]
  check(Boolean(counts), `osm_statsがない: ${station.id}`)
  for (const purpose of PURPOSE_IDS) {
    check(Number.isInteger(counts?.[purpose]) && counts[purpose] >= 0, `施設件数が不正: ${station.id}/${purpose}`)
  }
  const curated = curatedSpots[station.id]
  check(Boolean(curated), `curated_spotsがない: ${station.id}`)
  check(Array.isArray(curated?.tags) && curated.tags.length > 0, `tagsがない: ${station.id}`)
  check(Boolean(curated?.facilities) && typeof curated.facilities === 'object', `facilitiesがない: ${station.id}`)
  check(Boolean(curated?.bonusScores) && typeof curated.bonusScores === 'object', `bonusScoresがない: ${station.id}`)
}
console.log(`osm_stats: ${Object.keys(osmStats).length}駅 / curated_spots: ${Object.keys(curatedSpots).length}駅`)

const data = {
  stations,
  edges,
  osmStats,
  curatedSpots,
}

const members = [
  { id: 'm1', name: 'Aさん', stationId: 'kitasenju', extraMinutes: 0 },
  { id: 'm2', name: 'Bさん', stationId: 'yokohama', extraMinutes: 0 },
  { id: 'm3', name: 'Cさん', stationId: 'kichijoji', extraMinutes: 0 },
]

section('代表ケース: 北千住・横浜・吉祥寺 / 居酒屋＆カラオケ / おまかせ')
const recommend = searchStations(data, {
  members,
  purposes: ['izakaya', 'karaoke'],
  priority: 'balance',
  mode: 'recommend',
})
check(recommend.results.length === 5, `おまかせの返却数が5でない: ${recommend.results.length}`)
check(
  recommend.results.every((result) => result.memberRoutes.length === 3),
  '全メンバーの経路が返却されていない',
)
check(
  recommend.results.every((result) => result.purposeScores.izakaya >= 1 && result.purposeScores.karaoke >= 1),
  '用途スコア1未満の駅が推薦結果に含まれている',
)
for (let index = 1; index < recommend.results.length; index += 1) {
  check(
    recommend.results[index - 1].totalCost <= recommend.results[index].totalCost,
    `おまかせ結果が総合コスト昇順でない: ${index}`,
  )
}
for (const result of recommend.results) {
  console.log(
    `${result.station.name}: 平均${result.averageMinutes}分 / 時間差${result.maxTimeDifference}分 / 乗換${result.averageTransfers}回 / スポット${result.spots.length}件`,
  )
}

section('代表ケース: 比較モード / 用途非依存')
const compareIds = ['shibuya', 'shinjuku', 'ikebukuro', 'yokohama', 'kitasenju']
const compareA = searchStations(data, {
  members,
  purposes: ['izakaya'],
  priority: 'fastest',
  mode: 'compare',
  compareStationIds: compareIds,
})
const compareB = searchStations(data, {
  members,
  purposes: ['cinema'],
  priority: 'fastest',
  mode: 'compare',
  compareStationIds: compareIds,
})
check(compareA.results.length === 5, '比較モードの返却数が5でない')
check(Boolean(compareA.compareReason && compareA.compareReason.includes('おすすめです')), '比較理由が生成されていない')
check(
  compareA.results.map((result) => result.candidateStationId).join(',') ===
    compareB.results.map((result) => result.candidateStationId).join(','),
  '比較モードの順位が用途スコアに依存している',
)
console.log(`1位: ${compareA.results[0].station.name} / 2位: ${compareA.results[1].station.name}`)
console.log(`比較理由: ${compareA.compareReason}`)

section('代表ケース: 同一駅・追加時間')
const extraMembers = [
  { id: 'x1', name: 'Xさん', stationId: 'kitasenju', extraMinutes: 10 },
  { id: 'x2', name: 'Yさん', stationId: 'yokohama', extraMinutes: 0 },
]
const sameStation = searchStations(data, {
  members: extraMembers,
  purposes: ['izakaya'],
  priority: 'balance',
  mode: 'compare',
  compareStationIds: ['kitasenju', 'shibuya', 'yokohama'],
})
const kitasenjuResult = sameStation.results.find((result) => result.candidateStationId === 'kitasenju')
const selfRoute = kitasenjuResult?.memberRoutes.find((route) => route.memberId === 'x1')
check(Boolean(selfRoute), '北千住の経路がない')
check(selfRoute?.rideMinutes === 0, `同一駅の乗車時間が0でない: ${selfRoute?.rideMinutes}`)
check(selfRoute?.transfers === 0, `同一駅の乗換が0でない: ${selfRoute?.transfers}`)
check(selfRoute?.totalMinutes === 10, `追加時間が加算されていない: ${selfRoute?.totalMinutes}`)
console.log(`北千住（追加10分）: 乗車${selfRoute?.rideMinutes}分 / 合計${selfRoute?.totalMinutes}分 / 乗換${selfRoute?.transfers}回`)

const longest = recommend.results[0]?.memberRoutes ?? []
check(longest.every((route) => route.totalMinutes >= route.rideMinutes), '合計時間が乗車時間を下回っている')

if (failures.length > 0) {
  console.error(`\n不合格: ${failures.length}件`)
  for (const failure of failures) console.error(`- ${failure}`)
  process.exit(1)
}

console.log(`\n全チェック合格 (${checks}件)`)
