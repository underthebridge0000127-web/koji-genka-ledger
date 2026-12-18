const yenFmt = new Intl.NumberFormat('ja-JP')

export const yen = (n: number) => `${n < 0 ? "-" : ""}¥${yenFmt.format(Math.abs(Math.round(n)))}`
export const num = (n: number) => yenFmt.format(Math.round(n))
export const pct = (n: number | null) => (n === null || !Number.isFinite(n) ? '—' : `${(n * 100).toFixed(1)}%`)

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export const today = () => new Date().toISOString().slice(0, 10)
