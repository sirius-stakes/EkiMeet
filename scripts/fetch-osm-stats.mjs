/**
 * 開発時の事前生成専用スクリプト。
 * OpenStreetMap の Overpass API から各駅半径700mの用途別施設件数を取得し、
 * public/data/osm_stats.json を更新する。
 *
 * 実行は手動のみ:
 *   node scripts/fetch-osm-stats.mjs
 *
 * レート制限対策:
 *   - 1駅ごとに2秒待機
 *   - 429/5xx は指数バックオフでリトライ
 *   - User-Agent を明示
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(process.cwd())
const STATIONS_PATH = resolve(ROOT, 'public/data/stations.json')
const STATS_PATH = resolve(ROOT, 'public/data/osm_stats.json')
const OVERPASS_URL = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter'
const RADIUS_METERS = 700
const WAIT_MS = 2000
const MAX_RETRIES = 4
const PURPOSE_IDS = ['izakaya', 'cafe_lunch', 'karaoke', 'cinema', 'amusement', 'shopping', 'park']

const stations = JSON.parse(readFileSync(STATIONS_PATH, 'utf8'))
const stats = JSON.parse(readFileSync(STATS_PATH, 'utf8'))

const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))

function buildQuery(lat, lng) {
  return `[out:json][timeout:60];
(
  nwr["amenity"~"^(bar|pub|cafe|restaurant|fast_food|food_court|karaoke_box|cinema|theatre|nightclub|marketplace)$"](around:${RADIUS_METERS},${lat},${lng});
  nwr["shop"](around:${RADIUS_METERS},${lat},${lng});
  nwr["leisure"~"^(park|garden|playground|amusement_arcade|bowling_alley|water_park|karaoke)$"](around:${RADIUS_METERS},${lat},${lng});
  nwr["tourism"~"^(theme_park|museum|attraction)$"](around:${RADIUS_METERS},${lat},${lng});
);
out tags center;`
}

function includesAny(value, needles) {
  if (!value) return false
  return needles.some((needle) => value.includes(needle))
}

function classify(tags) {
  const amenity = tags.amenity ?? ''
  const leisure = tags.leisure ?? ''
  const tourism = tags.tourism ?? ''
  const cuisine = tags.cuisine ?? ''
  const shop = tags.shop ?? ''
  const name = tags.name ?? ''

  const counts = {
    izakaya: 0,
    cafe_lunch: 0,
    karaoke: 0,
    cinema: 0,
    amusement: 0,
    shopping: 0,
    park: 0,
  }

  if (amenity === 'bar' || amenity === 'pub' || includesAny(cuisine, ['izakaya', '居酒屋'])) {
    counts.izakaya += 1
  }
  if (['cafe', 'restaurant', 'fast_food', 'food_court'].includes(amenity)) {
    counts.cafe_lunch += 1
  }
  if (amenity === 'karaoke_box' || leisure === 'karaoke' || name.includes('カラオケ')) {
    counts.karaoke += 1
  }
  if (amenity === 'cinema') counts.cinema += 1
  if (
    ['amusement_arcade', 'bowling_alley', 'water_park'].includes(leisure) ||
    ['theme_park', 'museum'].includes(tourism) ||
    ['theatre', 'nightclub'].includes(amenity)
  ) {
    counts.amusement += 1
  }
  if (shop.length > 0 || amenity === 'marketplace') counts.shopping += 1
  if (['park', 'garden', 'playground'].includes(leisure)) counts.park += 1

  return counts
}

async function fetchJsonWithRetry(query) {
  let attempt = 0
  while (attempt <= MAX_RETRIES) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 120000)
    try {
      const response = await fetch(OVERPASS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'User-Agent': 'EkiMeet/0.1 (development data preparation; contact: local)',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      })
      clearTimeout(timeout)

      if (response.ok) {
        return await response.json()
      }

      if ([429, 500, 502, 503, 504].includes(response.status)) {
        const backoff = 5000 * 2 ** attempt
        console.warn(`  HTTP ${response.status}。${Math.round(backoff / 1000)}秒後にリトライ (${attempt + 1}/${MAX_RETRIES})`)
        await sleep(backoff)
        attempt += 1
        continue
      }

      throw new Error(`Overpass API エラー: HTTP ${response.status}`)
    } catch (error) {
      clearTimeout(timeout)
      if (attempt >= MAX_RETRIES) throw error
      const backoff = 5000 * 2 ** attempt
      console.warn(`  通信エラー: ${error.message}。${Math.round(backoff / 1000)}秒後にリトライ`)
      await sleep(backoff)
      attempt += 1
    }
  }
  throw new Error('Overpass API のリトライ上限に達しました')
}

async function main() {
  console.log(`対象駅: ${stations.length}`)
  console.log(`Overpass: ${OVERPASS_URL}`)
  console.log(`半径: ${RADIUS_METERS}m / 待機: ${WAIT_MS}ms`)

  let failed = 0
  for (const [index, station] of stations.entries()) {
    const prefix = `[${index + 1}/${stations.length}] ${station.name} (${station.id})`
    console.log(prefix)

    try {
      const payload = await fetchJsonWithRetry(buildQuery(station.lat, station.lng))
      const elements = Array.isArray(payload.elements) ? payload.elements : []
      const unique = new Map()
      for (const element of elements) {
        const key = `${element.type}/${element.id}`
        if (!unique.has(key)) unique.set(key, element)
      }

      const counts = {
        izakaya: 0,
        cafe_lunch: 0,
        karaoke: 0,
        cinema: 0,
        amusement: 0,
        shopping: 0,
        park: 0,
      }
      for (const element of unique.values()) {
        const classified = classify(element.tags ?? {})
        for (const purpose of PURPOSE_IDS) counts[purpose] += classified[purpose]
      }

      stats[station.id] = counts
      writeFileSync(STATS_PATH, `${JSON.stringify(stats, null, 2)}\n`)
      console.log(
        `  ${PURPOSE_IDS.map((purpose) => `${purpose}:${counts[purpose]}`).join(' ')}`,
      )
    } catch (error) {
      failed += 1
      console.error(`  失敗: ${error.message}（既存値を保持します）`)
    }

    await sleep(WAIT_MS)
  }

  console.log(`\n完了: 成功 ${stations.length - failed}駅 / 失敗 ${failed}駅`)
  if (failed > 0) process.exitCode = 1
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
