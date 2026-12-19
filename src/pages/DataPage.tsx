import { downloadText } from '../csv'
import { today } from '../format'
import { createSampleData } from '../sample'
import { useStore } from '../store'
import { useDialog } from '../dialog'
import type { LedgerData } from '../types'

export function DataPage() {
  const { data, replace, sync } = useStore()
  const { confirm, notify } = useDialog()
  const backup = () => downloadText(`工事収支ノート_バックアップ_${today()}.json`, JSON.stringify(data, null, 2), 'application/json')
  const restore = (f: File) => {
    f.text().then(async (t) => {
      try {
        const d = JSON.parse(t) as LedgerData
        if (d.version !== 1 || !Array.isArray(d.projects)) throw new Error('形式が違います')
        if (await confirm('現在のデータを、読み込んだバックアップで置き換えます。よろしいですか？')) replace(d)
      } catch (e) {
        notify(`読み込めませんでした: ${(e as Error).message}`)
      }
    })
  }
  return (
    <div className="page">
      <h2>データ管理</h2>
      <section className="card prose">
        {sync.mode === 'cloud' ? (
          <p>データは Cloudflare（D1 データベース）に保存され、このURLを開く人全員で共有されます。変更は自動で保存されます。</p>
        ) : (
          <p>いまはデータをお使いのブラウザ内（localStorage）にだけ保存しています。Cloudflare に配置すると、自動でクラウド保存に切り替わります。</p>
        )}
        <p>件数: 工事 {data.projects.length}／実行予算 {data.budgets.length} 行／原価 {data.costs.length} 件／入金 {data.receipts.length} 件</p>
        <div className="actions">
          <button className="btn" onClick={backup}>バックアップ（JSON）を保存</button>
          <label className="btn">
            バックアップから復元
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          </label>
          <button className="btn danger" onClick={async () => (await confirm('サンプルデータで初期化します。入力したデータは消えます。')) && replace(createSampleData())}>サンプルデータで初期化</button>
          <button className="btn danger" onClick={async () => (await confirm('すべてのデータを消去します。')) && replace({ version: 1, customers: [], vendors: [], projects: [], budgets: [], costs: [], receipts: [] })}>空の状態にする</button>
        </div>
      </section>
    </div>
  )
}
