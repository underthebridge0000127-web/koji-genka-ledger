import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { createApi, type ApiClient } from './api'
import { createSampleData } from './sample'
import type { LedgerData } from './types'

const STORAGE_KEY = 'koji-ledger:v1'

type Collection = 'customers' | 'vendors' | 'projects' | 'budgets' | 'costs' | 'receipts'
type Item<C extends Collection> = LedgerData[C][number]

export type Action =
  | { type: 'upsert'; collection: Collection; item: { id: string } }
  | { type: 'remove'; collection: Collection; id: string }
  | { type: 'replace'; data: LedgerData }

function reducer(state: LedgerData, action: Action): LedgerData {
  switch (action.type) {
    case 'upsert': {
      const list = state[action.collection] as { id: string }[]
      const exists = list.some((x) => x.id === action.item.id)
      const next = exists ? list.map((x) => (x.id === action.item.id ? action.item : x)) : [...list, action.item]
      return { ...state, [action.collection]: next }
    }
    case 'remove': {
      const list = state[action.collection] as { id: string }[]
      let next: LedgerData = { ...state, [action.collection]: list.filter((x) => x.id !== action.id) }
      // 工事を削除したら関連データも削除
      if (action.collection === 'projects') {
        next = {
          ...next,
          budgets: next.budgets.filter((x) => x.projectId !== action.id),
          costs: next.costs.filter((x) => x.projectId !== action.id),
          receipts: next.receipts.filter((x) => x.projectId !== action.id),
        }
      }
      return next
    }
    case 'replace':
      return action.data
  }
}

function load(): LedgerData {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const d = JSON.parse(raw) as LedgerData
      if (d && d.version === 1) return d
    }
  } catch {
    /* 破損時はサンプルで初期化 */
  }
  return createSampleData()
}

/**
 * 保存先
 * - cloud: Cloudflare (Worker + D1) に保存。同じURLを開く人全員で共有
 * - local: API が無い環境（ファイルを直接開いた場合など）。ブラウザ内にだけ保存
 */
export type SyncState =
  | { mode: 'loading' }
  | { mode: 'local' }
  | { mode: 'cloud'; status: 'saved' | 'saving' | 'error'; updatedAt: string | null; message?: string }

interface Store {
  data: LedgerData
  sync: SyncState
  upsert: <C extends Collection>(collection: C, item: Item<C>) => void
  remove: (collection: Collection, id: string) => void
  replace: (data: LedgerData) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children, api: apiProp }: { children: ReactNode; api?: ApiClient }) {
  const [data, dispatch] = useReducer(reducer, undefined, load)
  const [sync, setSync] = useState<SyncState>({ mode: 'loading' })
  const [api] = useState(() => apiProp ?? createApi())
  const version = useRef(0)
  const synced = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // 起動時: サーバーにデータがあれば読み込み、無ければ手元のデータで初期登録
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const remote = await api.load()
      if (cancelled) return
      if (!remote) return setSync({ mode: 'local' })
      if (remote.data) {
        version.current = remote.version
        synced.current = JSON.stringify(remote.data)
        dispatch({ type: 'replace', data: remote.data })
        setSync({ mode: 'cloud', status: 'saved', updatedAt: remote.updatedAt })
      } else {
        const initial = load()
        const r = await api.save(initial, 0)
        if (cancelled) return
        if (r.ok) {
          version.current = r.version
          synced.current = JSON.stringify(initial)
          dispatch({ type: 'replace', data: initial })
          setSync({ mode: 'cloud', status: 'saved', updatedAt: r.updatedAt })
        } else if (r.conflict) {
          version.current = r.conflict.version
          synced.current = JSON.stringify(r.conflict.data)
          if (r.conflict.data) dispatch({ type: 'replace', data: r.conflict.data })
          setSync({ mode: 'cloud', status: 'saved', updatedAt: r.conflict.updatedAt })
        } else setSync({ mode: 'local' })
      }
    })()
    return () => {
      cancelled = true
    }
  }, [api])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* 保存できない環境では画面上でのみ動作 */
    }
    if (sync.mode !== 'cloud') return
    const payload = JSON.stringify(data)
    if (payload === synced.current) return
    clearTimeout(timer.current)
    setSync((s) => (s.mode === 'cloud' ? { ...s, status: 'saving', message: undefined } : s))
    timer.current = setTimeout(async () => {
      const r = await api.save(data, version.current)
      if (r.ok) {
        version.current = r.version
        synced.current = payload
        setSync({ mode: 'cloud', status: 'saved', updatedAt: r.updatedAt })
      } else if (r.conflict && r.conflict.data) {
        // 他の人が先に更新していた: サーバーの最新を読み込む
        version.current = r.conflict.version
        synced.current = JSON.stringify(r.conflict.data)
        dispatch({ type: 'replace', data: r.conflict.data })
        setSync({ mode: 'cloud', status: 'error', updatedAt: r.conflict.updatedAt, message: '他の人の更新があったため最新を読み込みました。直前の変更はもう一度入力してください。' })
      } else {
        setSync((s) => (s.mode === 'cloud' ? { ...s, status: 'error', message: '保存に失敗しました。通信状況を確認してください。' } : s))
      }
    }, 600)
    // sync.mode の変化（loading→cloud）でも再評価する
  }, [data, sync.mode, api])

  const store: Store = {
    data,
    sync,
    upsert: (collection, item) => dispatch({ type: 'upsert', collection, item }),
    remove: (collection, id) => dispatch({ type: 'remove', collection, id }),
    replace: (d) => dispatch({ type: 'replace', data: d }),
  }
  return <Ctx.Provider value={store}>{sync.mode === 'loading' ? <div className="loading">読み込み中…</div> : children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider がありません')
  return s
}

// eslint-disable-next-line react-refresh/only-export-components
export { reducer as ledgerReducer }
