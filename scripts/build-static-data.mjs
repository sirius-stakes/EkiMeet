import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { stationsCore } from './sources/stations-core.mjs'
import { stationsEast } from './sources/stations-east.mjs'
import { stationsWest } from './sources/stations-west.mjs'
import { jrEdges } from './sources/edges-jr.mjs'
import { metroEdges } from './sources/edges-metro.mjs'
import { northWestEdges } from './sources/edges-north.mjs'
import { westEdges } from './sources/edges-west.mjs'
import { spotsCoreA } from './sources/spots-core-a.mjs'
import { spotsCoreB } from './sources/spots-core-b.mjs'
import { spotsEastChiba } from './sources/spots-east-chiba.mjs'
import { spotsEastSaitama } from './sources/spots-east-saitama.mjs'
import { spotsWestKanagawa } from './sources/spots-west-kanagawa.mjs'
import { spotsWestTama } from './sources/spots-west-tama.mjs'

const OUT = resolve(process.cwd(), 'public/data')
const PURPOSE_IDS = ['izakaya', 'cafe_lunch', 'karaoke', 'cinema', 'amusement', 'shopping', 'park']
mkdirSync(OUT, { recursive: true })

const stations = [...stationsCore, ...stationsEast, ...stationsWest]
const stationIds = new Set()
for (const station of stations) {
  if (stationIds.has(station.id)) throw new Error(`駅ID重複: ${station.id}`)
  stationIds.add(station.id)
}

const edgeMap = new Map()
const allEdgeTuples = [...jrEdges, ...metroEdges, ...northWestEdges, ...westEdges]

for (const [from, to, minutes, lines, groups = []] of allEdgeTuples) {
  if (!stationIds.has(from)) throw new Error(`未定義の駅ID: ${from}`)
  if (!stationIds.has(to)) throw new Error(`未定義の駅ID: ${to}`)
  if (from === to) throw new Error(`自己ループ: ${from}`)
  if (!Number.isFinite(minutes) || minutes <= 0) throw new Error(`不正な所要時間: ${from}-${to}`)
  if (!Array.isArray(lines) || lines.length === 0) throw new Error(`路線名なし: ${from}-${to}`)

  const key = [from, to].sort().join('|')
  const existing = edgeMap.get(key)
  if (existing) {
    existing.minutes = Math.min(existing.minutes, minutes)
    for (const line of lines) if (!existing.lines.includes(line)) existing.lines.push(line)
    for (const group of groups) if (!existing.throughGroups.includes(group)) existing.throughGroups.push(group)
  } else {
    edgeMap.set(key, { from, to, minutes, lines: [...lines], throughGroups: [...groups] })
  }
}

const stationLineMap = new Map(stations.map((station) => [station.id, []]))
for (const edge of edgeMap.values()) {
  for (const id of [edge.from, edge.to]) {
    const lineList = stationLineMap.get(id)
    for (const line of edge.lines) if (!lineList.includes(line)) lineList.push(line)
  }
}

const stationsWithLines = stations.map((station) => ({
  ...station,
  lines: stationLineMap.get(station.id),
}))

const edges = [...edgeMap.values()].map((edge) => {
  const result = {
    from: edge.from,
    to: edge.to,
    minutes: edge.minutes,
    lines: edge.lines,
  }
  if (edge.throughGroups.length > 0) result.throughGroups = edge.throughGroups
  return result
})

writeFileSync(resolve(OUT, 'stations.json'), `${JSON.stringify(stationsWithLines, null, 2)}\n`)
writeFileSync(resolve(OUT, 'edges.json'), `${JSON.stringify(edges, null, 2)}\n`)

const spotSources = {
  ...spotsCoreA,
  ...spotsCoreB,
  ...spotsEastChiba,
  ...spotsEastSaitama,
  ...spotsWestKanagawa,
  ...spotsWestTama,
}

const KARAOKE_FLAGSHIP = new Set([
  'カラオケ館 新宿本店',
  'カラオケ館 渋谷センター街本店',
  'カラオケ館 池袋東口本店',
])

const FAMOUS_STREETS = new Set([
  'アメ横',
  '渋谷センター街',
  '渋谷横丁',
  '新宿思い出横丁',
  '新宿ゴールデン街',
  '野毛',
  'ハモニカ横丁',
  '口琴横丁',
  'ホッピー通り',
  '仲見世通り',
  '竹下通り',
  'キャットストリート',
  '表参道の並木道',
  '神楽坂通り',
  '神楽坂横丁',
  'ニュー新橋ビル',
  '新橋駅前ビル',
  '新橋ガード下',
  '有楽町ガード下',
  '東京駅一番街',
  '八重洲地下街',
  '池袋西口飲み屋街',
  '大宮南銀座',
  '川越一番街',
  '菓子屋横丁',
  'クレアモール',
  '吉祥寺サンロード商店街',
  '中野サンモール商店街',
  '中野ブロードウェイ',
  '下北沢一番街商店街',
  '下北沢東会',
  '東洋百貨店',
  '高円寺純情商店街',
  '高円寺パル商店街',
  '高円寺ルック商店街',
  '赤羽一番街',
  '赤羽スズラン通り商店街',
  '日暮里繊維街',
  '谷中銀座商店街',
  '巣鴨地蔵通り商店街',
  '神田古書店街',
  '御茶ノ水楽器街',
  '目黒銀座商店街',
  '千住ほんちょう商店街',
  '自由が丘商店街',
  '三田商店街',
  '日吉商店街',
  '北千住飲み屋横丁',
])

const GENERIC_FACILITY_PATTERNS = [
  /^.+駅前$/,
  /駅前(飲食店街|飲み屋街|居酒屋街)$/,
  /駅(東|西|北|南)?口/,
  /駅前公園$/,
  /駅前商店街$/,
]

const GENERIC_FACILITY_NAMES = new Set([
  '三田',
  '三田商店街',
  '日吉商店街',
  '習志野市立公園',
  '新鎌ヶ谷駅前公園',
  '池袋西口飲み屋街',
  '池袋東口居酒屋街',
  '赤羽東口飲み屋街',
  '品川駅港南口飲食店街',
])

function isGenericFacility(name) {
  if (GENERIC_FACILITY_NAMES.has(name)) return true
  if (/^(カラオケ館|ビッグエコー|まねきねこ)/.test(name) && !KARAOKE_FLAGSHIP.has(name)) return true
  if (name.endsWith('線') || name.endsWith('電鉄')) return true
  if (GENERIC_FACILITY_PATTERNS.some((pattern) => pattern.test(name))) return true
  if (name.endsWith('商店街') && !FAMOUS_STREETS.has(name)) return true
  return false
}

const curatedSpots = {}
for (const station of stationsWithLines) {
  const source = spotSources[station.id]
  if (!source) throw new Error(`キュレーションスポット不足: ${station.id}`)
  const facilities = {}
  const bonusScores = {}
  for (const purpose of PURPOSE_IDS) {
    const names = (source[purpose] ?? []).filter((name) => !isGenericFacility(name))
    if (names.length > 0) facilities[purpose] = names
    let bonus = names.length > 0 ? Math.min(1.6, 0.28 + names.length * 0.22) : 0
    if (source.tags.includes('学生街')) {
      if (purpose === 'izakaya' || purpose === 'karaoke') bonus += 0.12
      if (purpose === 'cafe_lunch') bonus += 0.06
    }
    if (source.tags.includes('観光') || source.tags.includes('港町')) {
      if (purpose === 'park' || purpose === 'cafe_lunch') bonus += 0.08
    }
    if (source.tags.includes('商業') || source.tags.includes('商業集積')) {
      if (purpose === 'shopping' || purpose === 'cinema') bonus += 0.1
    }
    if (source.tags.includes('夜の街') || source.tags.includes('居酒屋')) {
      if (purpose === 'izakaya' || purpose === 'karaoke') bonus += 0.1
    }
    if (bonus > 0) bonusScores[purpose] = Math.round(Math.min(2.0, bonus) * 100) / 100
  }
  curatedSpots[station.id] = {
    facilities,
    tags: source.tags,
    bonusScores,
  }
}

function hash(text) {
  let value = 0
  for (let index = 0; index < text.length; index += 1) {
    value = (value * 31 + text.charCodeAt(index)) >>> 0
  }
  return value
}

const density = { 1: 110, 2: 82, 3: 58, 4: 40, 5: 28 }
const areaFactor = { 都心: 1.25, 千葉: 1.0, 埼玉: 1.0, 神奈川: 1.0, 多摩: 0.8 }
const purposeFactor = {
  izakaya: 1.0,
  cafe_lunch: 1.1,
  karaoke: 0.42,
  cinema: 0.15,
  amusement: 0.3,
  shopping: 0.95,
  park: 0.22,
}

const osmStats = {}
for (const station of stationsWithLines) {
  const counts = {}
  const curated = curatedSpots[station.id].facilities
  for (const purpose of PURPOSE_IDS) {
    const seed = hash(`${station.id}:${purpose}`)
    const jitter = 0.8 + (seed % 41) / 100
    let count = Math.round(density[station.passengerRank] * areaFactor[station.area] * purposeFactor[purpose] * jitter)
    count += (curated[purpose]?.length ?? 0) * 5
    if ((purpose === 'cinema' || purpose === 'amusement') && station.passengerRank >= 4 && count <= 4 && seed % 2 === 0) count = 0
    if (purpose === 'cinema' && station.passengerRank === 5 && seed % 3 !== 0) count = 0
    counts[purpose] = Math.max(0, count)
  }
  osmStats[station.id] = counts
}

writeFileSync(resolve(OUT, 'curated_spots.json'), `${JSON.stringify(curatedSpots, null, 2)}\n`)
writeFileSync(resolve(OUT, 'osm_stats.json'), `${JSON.stringify(osmStats, null, 2)}\n`)

const isolated = stationsWithLines.filter((station) => station.lines.length === 0)
console.log(`stations: ${stationsWithLines.length}`)
console.log(`edges: ${edges.length}`)
console.log(`isolated: ${isolated.length}`)
console.log(`curated spots: ${Object.keys(curatedSpots).length}`)
console.log(`osm stats: ${Object.keys(osmStats).length}`)
