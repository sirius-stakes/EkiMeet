import type { Station } from '../types/transit'

/** カタカナをひらがなに寄せて、駅名・読みの表記ゆれを吸収する */
export function toHiragana(value: string): string {
  return value.replace(/[\u30a1-\u30f6]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  )
}

export function normalizeStationQuery(value: string): string {
  return toHiragana(value).toLowerCase().replace(/\s+/g, '')
}

function matchScore(station: Station, query: string): number {
  const name = normalizeStationQuery(station.name)
  const kana = normalizeStationQuery(station.kana)

  if (name === query) return 0
  if (name.startsWith(query)) return 1
  if (kana.startsWith(query)) return 2
  if (name.includes(query)) return 3
  if (kana.includes(query)) return 4
  if (station.lines.some((line) => normalizeStationQuery(line).includes(query))) return 5
  return Number.POSITIVE_INFINITY
}

export function filterStations(stations: Station[], query: string, limit = 8): Station[] {
  const normalized = normalizeStationQuery(query)
  if (!normalized) {
    return [...stations].sort((a, b) => a.passengerRank - b.passengerRank).slice(0, limit)
  }

  return stations
    .map((station) => ({ station, score: matchScore(station, normalized) }))
    .filter((entry) => Number.isFinite(entry.score))
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((entry) => entry.station)
}

export function findStation(stations: Station[], stationId: string): Station | undefined {
  return stations.find((station) => station.id === stationId)
}
