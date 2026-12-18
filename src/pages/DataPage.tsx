import { downloadText } from '../csv'
import { today } from '../format'
import { createSampleData } from '../sample'
import { useStore } from '../store'
import type { LedgerData } from '../types'

export function DataPage() {
  const { data, replace } = useStore()
  const backup = () => downloadText(`工事収支ノート_バックアップ_${today()}.json`, JSON.stringify(data, null, 2), 'application/json')
  const restore = (f: File) => {
    f.text().then((t) => {
      try {
        const d = JSON.parse(t) as LedgerData
        if (d.version !== 1 || !Array.isArray(d.projects)) throw new Error('形式が違います')
        if (confirm('現在のデータを、読み込んだバックアップで置き換えます。よろしいですか？')) replace(d)
      } catch (e) {
        alert(`読み込めませんでした: ${(e as Error).message}`)
      }
    })
  }
  return (
    <div className="page">
      <h2>データ管理</h2>
      <section className="card prose">
        <p>この模擬システムのデータは、お使いのブラウザ内（localStorage）にだけ保存されます。サーバーには送信されません。</p>
        <p>件数: 工事 {data.projects.length}／実行予算 {data.budgets.length} 行／原価 {data.costs.length} 件／入金 {data.receipts.length} 件</p>
        <div className="actions">
          <button className="btn" onClick={backup}>バックアップ（JSON）を保存</button>
          <label className="btn">
            バックアップから復元
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          </label>
          <button className="btn danger" onClick={() => confirm('サンプルデータで初期化します。入力したデータは消えます。') && replace(createSampleData())}>サンプルデータで初期化</button>
          <button className="btn danger" onClick={() => confirm('すべてのデータを消去します。') && replace({ version: 1, customers: [], vendors: [], projects: [], budgets: [], costs: [], receipts: [] })}>空の状態にする</button>
        </div>
      </section>
    </div>
  )
}
