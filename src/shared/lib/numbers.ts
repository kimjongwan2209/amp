export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}
export function parsePercent(text: string): number | null {
  return /^(?:100|[0-9]{1,2})$/.test(text) ? Number(text) : null
}
