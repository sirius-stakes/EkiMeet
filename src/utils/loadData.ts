import type { CuratedSpotData, Edge, OsmStationStats, Station, TransitData } from '../types/transit'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function assertArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label}は配列ではありません`)
  }
  return value
}

function assertRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${label}はオブジェクトではありません`)
  }
  return value
}

async function fetchJson(path: string): Promise<unknown> {
  const response = await fetch(path)
  if (!response.ok) {
    throw new Error(`データ取得に失敗しました: ${path} (HTTP ${response.status})`)
  }
  return response.json()
}

function validateStations(value: unknown): Station[] {
  const items = assertArray(value, 'stations')
  return items.map((item, index): Station => {
    const record = assertRecord(item, `stations[${index}]`)
    if (
      typeof record.id !== 'string' ||
      typeof record.name !== 'string' ||
      typeof record.kana !== 'string' ||
      typeof record.area !== 'string' ||
      !Array.isArray(record.lines) ||
      record.lines.some((line) => typeof line !== 'string') ||
      typeof record.lat !== 'number' ||
      typeof record.lng !== 'number' ||
      typeof record.passengerRank !== 'number' ||
      typeof record.summary !== 'string'
    ) {
      throw new Error(`stations[${index}]の形式が不正です`)
    }
    return record as unknown as Station
  })
}

function validateEdges(value: unknown): Edge[] {
  const items = assertArray(value, 'edges')
  return items.map((item, index): Edge => {
    const record = assertRecord(item, `edges[${index}]`)
    if (
      typeof record.from !== 'string' ||
      typeof record.to !== 'string' ||
      typeof record.minutes !== 'number' ||
      !Array.isArray(record.lines) ||
      record.lines.some((line) => typeof line !== 'string')
    ) {
      throw new Error(`edges[${index}]の形式が不正です`)
    }
    return record as unknown as Edge
  })
}

function validateOsmStats(value: unknown): OsmStationStats {
  const record = assertRecord(value, 'osmStats')
  return record as unknown as OsmStationStats
}

function validateCuratedSpots(value: unknown): CuratedSpotData {
  const record = assertRecord(value, 'curatedSpots')
  return record as unknown as CuratedSpotData
}

export async function loadTransitData(): Promise<TransitData> {
  const [stationsRaw, edgesRaw, osmStatsRaw, curatedSpotsRaw] = await Promise.all([
    fetchJson('/data/stations.json'),
    fetchJson('/data/edges.json'),
    fetchJson('/data/osm_stats.json'),
    fetchJson('/data/curated_spots.json'),
  ])

  return {
    stations: validateStations(stationsRaw),
    edges: validateEdges(edgesRaw),
    osmStats: validateOsmStats(osmStatsRaw),
    curatedSpots: validateCuratedSpots(curatedSpotsRaw),
  }
}
