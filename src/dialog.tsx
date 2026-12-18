import { createContext, useContext, useState, type ReactNode } from 'react'
import { Modal } from './components/ui'

// ブラウザの confirm/alert の代わりに使う画面内ダイアログ（埋め込み表示でも動くように）
interface Dialog {
  confirm: (message: string) => Promise<boolean>
  notify: (message: string) => void
}
const Ctx = createContext<Dialog | null>(null)

export function DialogProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ message: string; ask: boolean; resolve: (v: boolean) => void } | null>(null)
  const close = (v: boolean) => {
    state?.resolve(v)
    setState(null)
  }
  const api: Dialog = {
    confirm: (message) => new Promise((resolve) => setState({ message, ask: true, resolve })),
    notify: (message) => setState({ message, ask: false, resolve: () => {} }),
  }
  return (
    <Ctx.Provider value={api}>
      {children}
      {state && (
        <Modal title={state.ask ? '確認' : 'お知らせ'} onClose={() => close(false)}>
          <p className="dialog-msg">{state.message}</p>
          <div className="form-actions">
            {state.ask && <button className="btn" onClick={() => close(false)}>キャンセル</button>}
            <button className={`btn ${state.ask ? 'danger-fill' : 'primary'}`} autoFocus onClick={() => close(true)}>
              {state.ask ? '実行する' : 'OK'}
            </button>
          </div>
        </Modal>
      )}
    </Ctx.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDialog(): Dialog {
  const d = useContext(Ctx)
  if (!d) throw new Error('DialogProvider がありません')
  return d
}
