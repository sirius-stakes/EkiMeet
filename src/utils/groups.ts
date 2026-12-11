import type { MemberInput, SavedGroup } from '../types/transit'

const STORAGE_KEY = 'ekimeet.saved-groups.v1'
const MAX_GROUPS = 30

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isMemberInput(value: unknown): value is MemberInput {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.stationId === 'string' &&
    typeof value.extraMinutes === 'number'
  )
}

function isSavedGroup(value: unknown): value is SavedGroup {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.createdAt === 'number' &&
    Array.isArray(value.members) &&
    value.members.every(isMemberInput)
  )
}

export function createGroupId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `group-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function loadSavedGroups(): SavedGroup[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isSavedGroup).slice(0, MAX_GROUPS)
  } catch {
    return []
  }
}

export function persistSavedGroups(groups: SavedGroup[]): boolean {
  if (typeof window === 'undefined') return false
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(groups.slice(0, MAX_GROUPS)))
    return true
  } catch {
    return false
  }
}

export { MAX_GROUPS }
