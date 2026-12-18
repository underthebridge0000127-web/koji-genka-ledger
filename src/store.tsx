import { createContext, useContext, useEffect, useReducer, type ReactNode } from 'react'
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

interface Store {
  data: LedgerData
  upsert: <C extends Collection>(collection: C, item: Item<C>) => void
  remove: (collection: Collection, id: string) => void
  replace: (data: LedgerData) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, load)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* 保存できない環境では画面上でのみ動作 */
    }
  }, [data])
  const store: Store = {
    data,
    upsert: (collection, item) => dispatch({ type: 'upsert', collection, item }),
    remove: (collection, id) => dispatch({ type: 'remove', collection, id }),
    replace: (d) => dispatch({ type: 'replace', data: d }),
  }
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider がありません')
  return s
}

// eslint-disable-next-line react-refresh/only-export-components
export { reducer as ledgerReducer }
