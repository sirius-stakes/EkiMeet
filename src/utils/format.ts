export function formatInteger(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return String(Math.round(value))
}

export function formatDecimal(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
