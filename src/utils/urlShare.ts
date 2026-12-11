import type { MemberInput, PriorityMode, PurposeId, SearchMode } from '../types/transit'
import { createMemberId } from './members'

export interface ShareState {
  mode: SearchMode
  members: MemberInput[]
  purposes: PurposeId[]
  priority: PriorityMode
  compareStationIds: string[]
  compareNote: string
  meetTime: string
}

const SEARCH_MODES: SearchMode[] = ['recommend', 'compare']
const PRIORITIES: PriorityMode[] = ['balance', 'fastest', 'fewest_transfers', 'richness']
const PURPOSE_IDS: PurposeId[] = [
  'izakaya',
  'cafe_lunch',
  'karaoke',
  'cinema',
  'amusement',
  'shopping',
  'park',
]

const SHARE_PARAM_KEYS = ['mode', 'm', 'p', 'prio', 'c', 'memo', 'time'] as const
const MAX_MEMBERS = 6
const MAX_COMPARE_STATIONS = 5
const MAX_NOTE_LENGTH = 60
const MAX_MEMBER_NAME_LENGTH = 20

function isSearchMode(value: string): value is SearchMode {
  return (SEARCH_MODES as readonly string[]).includes(value)
}

function isPriorityMode(value: string): value is PriorityMode {
  return (PRIORITIES as readonly string[]).includes(value)
}

function isPurposeId(value: string): value is PurposeId {
  return (PURPOSE_IDS as readonly string[]).includes(value)
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** `<input type="time">` や URL パラメータの時刻を HH:mm に正規化する */
export function normalizeMeetTime(value: string): string | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

function encodeMember(member: MemberInput): string {
  const stationId = member.stationId.trim()
  const extraMinutes = Math.min(60, Math.max(0, Math.round(member.extraMinutes)))
  const name = encodeURIComponent(member.name.slice(0, MAX_MEMBER_NAME_LENGTH))
  return `${stationId}:${extraMinutes}:${name}`
}

function decodeMember(raw: string): MemberInput | null {
  if (!raw) return null
  const [stationId = '', extraRaw = '0', ...nameParts] = raw.split(':')
  const extraValue = Number(extraRaw)
  const extraMinutes = Number.isFinite(extraValue)
    ? Math.min(60, Math.max(0, Math.round(extraValue)))
    : 0
  const name = safeDecode(nameParts.join(':')).slice(0, MAX_MEMBER_NAME_LENGTH)

  return {
    id: createMemberId(),
    name,
    stationId: stationId.trim(),
    extraMinutes,
  }
}

function decodeStationIdList(value: string, limit: number): string[] {
  const ids = value
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0)
  return Array.from(new Set(ids)).slice(0, limit)
}

/**
 * URL クエリから共有状態を復元する。
 * 共有パラメータが1つもなければ null を返し、呼び出し側の初期値を使う。
 */
export function readShareState(search: string): Partial<ShareState> | null {
  const params = new URLSearchParams(search)
  const hasShareParam = SHARE_PARAM_KEYS.some((key) => params.has(key))
  if (!hasShareParam) return null

  const state: Partial<ShareState> = {}

  const mode = params.get('mode')
  if (mode && isSearchMode(mode)) state.mode = mode

  const membersRaw = params.get('m')
  if (membersRaw !== null) {
    const members = membersRaw
      .split(',')
      .map(decodeMember)
      .filter((member): member is MemberInput => member !== null)
      .slice(0, MAX_MEMBERS)
    if (members.length > 0) state.members = members
  }

  if (params.has('p')) {
    state.purposes = Array.from(
      new Set((params.get('p') ?? '').split(',').filter(isPurposeId)),
    ).slice(0, 2)
  }

  const priority = params.get('prio')
  if (priority && isPriorityMode(priority)) state.priority = priority

  if (params.has('c')) {
    state.compareStationIds = decodeStationIdList(params.get('c') ?? '', MAX_COMPARE_STATIONS)
  }

  if (params.has('memo')) {
    state.compareNote = (params.get('memo') ?? '').slice(0, MAX_NOTE_LENGTH)
  }

  if (params.has('time')) {
    const meetTime = normalizeMeetTime(params.get('time') ?? '')
    if (meetTime) state.meetTime = meetTime
  }

  return state
}

/** 現在の検索条件を URL クエリ文字列（先頭の ? なし）に変換する */
export function buildShareQuery(state: ShareState): string {
  const params = new URLSearchParams()
  params.set('mode', state.mode)
  params.set('m', state.members.map(encodeMember).join(','))
  params.set('p', state.purposes.join(','))
  params.set('prio', state.priority)

  if (state.mode === 'compare') {
    params.set('c', state.compareStationIds.join(','))
    if (state.compareNote.trim()) {
      params.set('memo', state.compareNote.slice(0, MAX_NOTE_LENGTH))
    }
  }

  const meetTime = state.meetTime ? normalizeMeetTime(state.meetTime) : null
  if (meetTime) params.set('time', meetTime)

  return params.toString()
}

/** 共有用の完全な URL を生成する */
export function buildShareUrl(state: ShareState, baseHref?: string): string {
  const base =
    baseHref ??
    (typeof window !== 'undefined' ? window.location.href : 'https://ekimeet.example/')
  const url = new URL(base)
  url.search = buildShareQuery(state)
  return url.toString()
}

/** ブラウザ履歴を増やさず、現在の URL を検索条件に同期する */
export function syncUrlFromState(state: ShareState): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.search = buildShareQuery(state)
  window.history.replaceState(window.history.state, '', url.toString())
}

/** クリップボード API が使えない環境では textarea + execCommand にフォールバックする */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // フォールバックへ
    }
  }

  if (typeof document === 'undefined') return false

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
  }
}
