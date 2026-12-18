export function downloadText(filename: string, text: string, mime = 'text/csv') {
  const bom = mime === 'text/csv' ? '\uFEFF' : ''
  const blob = new Blob([bom + text], { type: `${mime};charset=utf-8` })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

export function toCsv(rows: (string | number)[][]): string {
  return rows
    .map((r) => r.map((c) => (typeof c === 'number' ? String(c) : `"${String(c).replace(/"/g, '""')}"`)).join(','))
    .join('\r\n')
}
