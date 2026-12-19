import type { LedgerData } from './types'

export interface Remote {
  data: LedgerData | null
  version: number
  updatedAt: string | null
}
export type SaveResult =
  | { ok: true; version: number; updatedAt: string }
  | { ok: false; conflict?: Remote }

export interface ApiClient {
  /** API が使えない環境では null */
  load(): Promise<Remote | null>
  save(data: LedgerData, baseVersion: number): Promise<SaveResult>
}

export function createApi(base = './api'): ApiClient {
  return {
    async load() {
      if (typeof location !== 'undefined' && location.protocol === 'file:') return null
      try {
        const res = await fetch(`${base}/ledger`, { headers: { accept: 'application/json' } })
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('application/json')) return null
        return (await res.json()) as Remote
      } catch {
        return null
      }
    },
    async save(data, baseVersion) {
      try {
        const res = await fetch(`${base}/ledger`, {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ data, baseVersion }),
        })
        const body = await res.json()
        if (res.ok) return { ok: true, version: body.version, updatedAt: body.updatedAt }
        if (res.status === 409) return { ok: false, conflict: { data: body.data, version: body.version, updatedAt: body.updatedAt } }
        return { ok: false }
      } catch {
        return { ok: false }
      }
    },
  }
}
