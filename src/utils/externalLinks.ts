import type { Station } from '../types/transit'

const GOOGLE_MAPS_SEARCH = 'https://www.google.com/maps/search/?api=1&query='
const GOOGLE_MAPS_DIR = 'https://www.google.com/maps/dir/?api=1'
const YAHOO_TRANSIT = 'https://transit.yahoo.co.jp/search/result'

function encodeQuery(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+')
}

/** 駅周辺のスポットをGoogleマップで検索するURL */
export function stationMapUrl(station: Station, note = ''): string {
  const trimmed = note.trim()
  if (!trimmed) {
    return `${GOOGLE_MAPS_SEARCH}${station.lat},${station.lng}`
  }
  return `${GOOGLE_MAPS_SEARCH}${encodeQuery(`${station.name} ${trimmed}`)}`
}

/** 個別の施設・スポット名をGoogleマップで検索するURL */
export function spotSearchUrl(station: Station, spotName: string): string {
  return `${GOOGLE_MAPS_SEARCH}${encodeQuery(`${station.name} ${spotName}`)}`
}

/** メンバーの出発駅から集合駅までのGoogleマップ経路URL */
export function memberTransitUrl(fromStationName: string, toStationName: string): string {
  const params = new URLSearchParams({
    origin: `${fromStationName}駅`,
    destination: `${toStationName}駅`,
    travelmode: 'transit',
  })
  return `${GOOGLE_MAPS_DIR}?${params.toString()}`
}

function parseMeetTime(meetTime: string): { hour: number; minute: number } | null {
  const normalized = meetTime.trim()
  const match = /^(\d{1,2}):(\d{2})$/.exec(normalized)
  if (!match) return null
  const hour = Number(match[1])
  const minute = Number(match[2])
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null
  return { hour, minute }
}

function formatTwoDigits(value: number): string {
  return String(value).padStart(2, '0')
}

function yahooTransitDate(): { year: string; month: string; day: string } {
  const now = new Date()
  return {
    year: String(now.getFullYear()),
    month: formatTwoDigits(now.getMonth() + 1),
    day: formatTwoDigits(now.getDate()),
  }
}

/**
 * Yahoo!乗換案内の到着時刻指定（type=4）URLを生成する。
 * meetTime が未設定または不正な場合は、出発時刻指定（type=1）のURLを返す。
 */
export function yahooTransitUrl(
  fromStationName: string,
  toStationName: string,
  meetTime?: string,
): string {
  const time = meetTime ? parseMeetTime(meetTime) : null
  const { year, month, day } = yahooTransitDate()
  const params = new URLSearchParams({
    from: `${fromStationName}駅`,
    to: `${toStationName}駅`,
    y: year,
    mon: month,
    d: day,
  })

  if (time) {
    params.set('type', '4')
    params.set('hh', formatTwoDigits(time.hour))
    params.set('m1', String(Math.floor(time.minute / 10)))
    params.set('m2', String(time.minute % 10))
  } else {
    params.set('type', '1')
  }

  return `${YAHOO_TRANSIT}?${params.toString()}`
}
