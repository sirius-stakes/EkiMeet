import type { CuratedSpotData, Edge, OsmStationStats, Station, TransitData } from '../types/transit'

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    throw new Error(`データ取得に失敗しました: ${path} (HTTP ${response.status})`)
  }
  const data = (await response.json()) as unknown
  return data as T
}

export async function loadTransitData(): Promise<TransitData> {
  const [stations, edges, osmStats, curatedSpots] = await Promise.all([
    fetchJson<Station[]>('/data/stations.json'),
    fetchJson<Edge[]>('/data/edges.json'),
    fetchJson<OsmStationStats>('/data/osm_stats.json'),
    fetchJson<CuratedSpotData>('/data/curated_spots.json'),
  ])

  return { stations, edges, osmStats, curatedSpots }
}
