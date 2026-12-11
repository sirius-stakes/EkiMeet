import type { PriorityMode, PurposeId } from '../types/transit'

export const PURPOSE_LABELS: Record<PurposeId, string> = {
  izakaya: '居酒屋',
  cafe_lunch: 'カフェ・ランチ',
  karaoke: 'カラオケ',
  cinema: '映画',
  amusement: 'ボーリング・ゲーセン',
  shopping: '買い物・街ブラ',
  park: '公園',
}

export const PURPOSE_OPTIONS: { id: PurposeId; label: string }[] = [
  { id: 'izakaya', label: PURPOSE_LABELS.izakaya },
  { id: 'cafe_lunch', label: PURPOSE_LABELS.cafe_lunch },
  { id: 'karaoke', label: PURPOSE_LABELS.karaoke },
  { id: 'cinema', label: PURPOSE_LABELS.cinema },
  { id: 'amusement', label: PURPOSE_LABELS.amusement },
  { id: 'shopping', label: PURPOSE_LABELS.shopping },
  { id: 'park', label: PURPOSE_LABELS.park },
]

export const PRIORITY_LABELS: Record<PriorityMode, string> = {
  balance: 'バランス重視',
  fastest: '時間最短',
  fewest_transfers: '乗換少なめ',
  richness: '充実度重視',
}

export const PRIORITY_OPTIONS: { id: PriorityMode; label: string }[] = [
  { id: 'balance', label: PRIORITY_LABELS.balance },
  { id: 'fastest', label: PRIORITY_LABELS.fastest },
  { id: 'fewest_transfers', label: PRIORITY_LABELS.fewest_transfers },
  { id: 'richness', label: PRIORITY_LABELS.richness },
]
