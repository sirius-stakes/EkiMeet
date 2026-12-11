import type { MemberInput } from '../types/transit'

export function createMemberId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `member-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function createSampleMembers(): MemberInput[] {
  return [
    { id: createMemberId(), name: 'Aさん', stationId: 'kitasenju', extraMinutes: 0 },
    { id: createMemberId(), name: 'Bさん', stationId: 'yokohama', extraMinutes: 0 },
    { id: createMemberId(), name: 'Cさん', stationId: 'kichijoji', extraMinutes: 0 },
  ]
}

export function nextMemberName(members: MemberInput[]): string {
  const used = new Set(members.map((member) => member.name.trim()))
  for (let index = 0; index < 26; index += 1) {
    const name = `${String.fromCharCode(65 + index)}さん`
    if (!used.has(name)) return name
  }
  return `メンバー${members.length + 1}`
}
